"""Synthesize the approved Mandarin voice cues; keep exact narration sources separate from the mix."""
from __future__ import annotations

import argparse
import asyncio
import json
import os
from pathlib import Path

import edge_tts

HERE = Path(__file__).resolve().parent


async def run(plan: Path, dest: Path, voice: str, selected: str | None):
    dest.mkdir(parents=True, exist_ok=True)
    cues = json.loads(plan.read_text(encoding="utf-8"))["speech"]
    semaphore = asyncio.Semaphore(3)

    async def line(cue: dict):
        if selected and cue["id"] != selected:
            return
        out = dest / f"{cue['id']}.mp3"
        if out.exists() and out.stat().st_size > 300:
            return
        async with semaphore:
            for attempt in range(3):
                try:
                    session = edge_tts.Communicate(
                        cue["verbatim"], voice, rate="-3%", pitch="-1Hz",
                        connect_timeout=15, receive_timeout=40,
                    )
                    partial = out.with_suffix(".partial.mp3")
                    await session.save(str(partial))
                    if partial.stat().st_size <= 300:
                        raise RuntimeError("Empty voice track")
                    os.replace(partial, out)
                    print(cue["id"], out.stat().st_size, flush=True)
                    return
                except Exception as err:
                    print(cue["id"], type(err).__name__, str(err)[:200], flush=True)
                    if attempt == 2:
                        raise
                    await asyncio.sleep(2 + attempt)

    await asyncio.gather(*(line(cue) for cue in cues))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", type=Path, default=HERE / "audio_plan.json")
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--voice", default="zh-CN-YunxiNeural")
    parser.add_argument("--only")
    args = parser.parse_args()
    asyncio.run(run(args.plan, args.out, args.voice, args.only))
