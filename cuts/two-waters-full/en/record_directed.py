"""Record directed Brian takes and their word boundaries from the spoken-text score."""
import argparse
import asyncio
from hashlib import sha256
import html
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unicodedata

HERE = Path(__file__).resolve().parent
VOICE = "en-US-BrianMultilingualNeural"


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def letters(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum())


def current(folder, name, recipe):
    try:
        saved = json.loads((folder / f"{name}.meta.json").read_text("utf-8"))
        return saved["recipe"] == recipe and all(
            sha256((folder / f"{name}{ext}").read_bytes()).hexdigest() == saved["sha256"][ext]
            for ext in (".mp3", ".json"))
    except (OSError, KeyError, ValueError):
        return False


async def generate(recipe):
    import aiohttp
    import edge_tts

    async with aiohttp.TCPConnector(resolver=aiohttp.ThreadedResolver()) as connector:
        stream = edge_tts.Communicate(
            recipe["text"], recipe["voice"], rate=f'{recipe["rate"]:+d}%',
            pitch=f'{recipe["pitch"]:+d}Hz', boundary="WordBoundary",
            connect_timeout=12, receive_timeout=30, connector=connector)
        audio = bytearray()
        marks = []
        async for part in stream.stream():
            if part["type"] == "audio":
                audio.extend(part["data"])
            elif part["type"] == "WordBoundary":
                marks.append(dict(word=html.unescape(part["text"]),
                                  t=part["offset"] / 1e7, d=part["duration"] / 1e7))
    if not audio or not marks:
        raise ValueError("The service returned incomplete audio or no word boundaries")
    spoken = letters(" ".join(w["word"] for w in marks))
    if spoken != letters(recipe["text"]):
        raise ValueError(f"Word boundaries differ from the directed text: {spoken!r}")
    if any(w["d"] <= 0 or w["t"] < 0 for w in marks) or any(
            a["t"] >= b["t"] for a, b in zip(marks, marks[1:])):
        raise ValueError("Invalid word boundary timestamps")
    return {".mp3": bytes(audio), ".json": json_bytes(marks)}


async def record_all(jobs, output, workers):
    import edge_tts
    limit = asyncio.Semaphore(workers)

    async def record(group, name, direction):
        label = f"{group}/{name}"
        recipe = dict(engine=f"edge-tts/{edge_tts.__version__}", voice=VOICE,
                      text=direction["text"], rate=direction["rate"], pitch=direction["pitch"])
        folder = output / group
        folder.mkdir(parents=True, exist_ok=True)
        if current(folder, name, recipe):
            print("Cached", label, flush=True)
            return
        for attempt in range(4):
            try:
                async with limit:
                    files = await generate(recipe)
                break
            except Exception as err:
                if attempt == 3:
                    raise RuntimeError(f"{label}: {err}") from err
                print("Retrying", label, type(err).__name__, str(err)[:160], flush=True)
                await asyncio.sleep(2 ** attempt)
        hashes = {ext: sha256(data).hexdigest() for ext, data in files.items()}
        files[".meta.json"] = json_bytes(dict(recipe=recipe, sha256=hashes))
        # Keep any previously verified take usable during a failed recording.
        # Replace the verification record last so an interrupted write is retried.
        with TemporaryDirectory(dir=folder, prefix=f".{name}-") as temp:
            for ext, data in files.items():
                (Path(temp) / (name + ext)).write_bytes(data)
            for ext in files:
                (Path(temp) / (name + ext)).replace(folder / (name + ext))
        print("Recorded", label, flush=True)

    results = await asyncio.gather(*(record(*job) for job in jobs), return_exceptions=True)
    errors = [str(result) for result in results if isinstance(result, BaseException)]
    if errors:
        raise RuntimeError("\n".join(errors))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--direction", type=Path, default=HERE / "voice-direction.json")
    parser.add_argument("--out", required=True, type=Path, help="Output root for prefix/ and tail/")
    parser.add_argument("--only", nargs="+", help="Record selected takes, e.g. tail/story tail/quiet")
    parser.add_argument("--workers", type=int, default=3)
    args = parser.parse_args()
    if args.workers < 1:
        parser.error("--workers must be positive")
    direction = json.loads(args.direction.read_text("utf-8-sig"))
    expected = {group: {c["id"] for c in json.loads(source.read_text("utf-8"))["speech"]}
                for group, source in (("prefix", HERE / "opening/cues.json"),
                                      ("tail", HERE / "narration_plan.json"))}
    selected = set(args.only or [f"{group}/{name}" for group in expected for name in expected[group]])
    jobs = []
    for group, name in (key.split("/", 1) for key in sorted(selected)):
        if name not in expected.get(group, set()) or name not in direction.get(group, {}):
            parser.error(f"No directed take for {group}/{name}")
        item = direction[group][name]
        if (not isinstance(item.get("text"), str) or not item["text"].strip() or
                type(item.get("rate")) is not int or type(item.get("pitch")) is not int):
            parser.error(f"Invalid text, rate or pitch for {group}/{name}")
        jobs.append((group, name, item))
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(record_all(jobs, args.out, args.workers))


if __name__ == "__main__":
    main()
