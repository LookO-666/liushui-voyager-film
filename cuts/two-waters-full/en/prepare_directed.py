"""Shape word stress in whole-sentence takes and align them with the approved picture."""

import argparse
from bisect import bisect_left
import json
from pathlib import Path
import re
import shutil
import subprocess
import unicodedata

import numpy as np
import parselmouth
from parselmouth.praat import call
from scipy.integrate import cumulative_trapezoid
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, resample_poly, sosfilt

HERE = Path(__file__).resolve().parent
RATE = 24000  # Native sample rate of the narrator.


def decode(ffmpeg, filename):
    data = subprocess.check_output(
        [
            ffmpeg,
            "-nostdin",
            "-v",
            "error",
            "-i",
            str(filename),
            "-map",
            "0:a:0",
            "-ac",
            "1",
            "-ar",
            str(RATE),
            "-f",
            "f32le",
            "-",
        ]
    )
    return np.frombuffer(data, dtype="<f4").astype(float)


def rms_windows(samples, hop):
    frames = samples[: len(samples) // hop * hop].reshape(-1, hop)
    return np.sqrt(np.mean(frames**2, axis=1) + 1e-12)


def trimmed(samples):
    levels = rms_windows(samples, 120)
    active = np.flatnonzero(levels > max(0.0006, levels.max() * 0.009))
    start = max(0, active[0] * 120 - round(0.045 * RATE))
    end = min(len(samples), (active[-1] + 1) * 120 + round(0.085 * RATE))
    return samples[start:end], start / RATE


def letters(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text.casefold()) if c.isalnum())


def marker_starts(words):
    return np.cumsum([0] + [len(letters(w["word"])) for w in words])


def caption_word_indices(parts, words):
    # The opening subtitles romanize a few Mandarin words. The later chapters
    # already supply a bilingual spoken transcript for each individual caption.
    names = {"guan pinghu": "管平湖", "guqin": "古琴", "gǔn": "滚", "fú": "拂"}
    spoken = []
    for part in parts:
        phrase = part.casefold()
        for printed, voice in names.items():
            phrase = phrase.replace(printed, voice)
        spoken.append(letters(phrase))
    offsets = marker_starts(words)
    combined = "".join(letters(w["word"]) for w in words)
    if "".join(spoken) != combined:
        raise ValueError(f"Caption text and recorded words differ: {parts} / {combined}")
    indices = []
    for cursor in np.cumsum([len(part) for part in spoken[:-1]]):
        index = bisect_left(offsets, cursor)
        if offsets[index] != cursor:
            raise ValueError(f"Caption starts inside recorded word {words[index - 1]['word']!r}")
        indices.append(index)
    return indices


def accent_shapes(words, direction, grid, energies, lead):
    count = len(grid)
    pitch = np.zeros(count)
    gain = np.zeros(count)
    stretch = np.ones(count)
    tokens = [letters(w["word"]) for w in words]
    for focus in direction["focus"]:
        keys = [letters(w) for w in focus.split()]
        hits = [i for i in range(len(tokens) - len(keys) + 1) if tokens[i : i + len(keys)] == keys]
        if len(hits) != 1:
            raise ValueError(
                f"Focus {focus!r} matches {len(hits)} times in {tokens}; specify a unique phrase"
            )
        word = words[hits[0] + len(keys) - 1]
        a, duration = word["t"] - lead, word["d"]
        # Peak on voiced energy inside the word. Ease in and out so consonants keep their attack.
        inside = np.flatnonzero((grid >= a + 0.14 * duration) & (grid <= a + 0.85 * duration))
        if not len(inside):
            continue
        vowel = grid[inside[np.argmax(energies[inside])]]
        width = min(0.19, max(0.056, 0.31 * duration))
        bump = np.exp(-0.5 * ((grid - vowel) / width) ** 2)
        pitch += 1.65 * bump
        gain += 1.35 * bump
        stretch += 0.17 * bump
    # Protect Mandarin tone contours, including multi-character words adjacent to an English accent.
    for word in words:
        if re.search(r"[\u3400-\u9fff]", word["word"]):
            a, b = word["t"] - lead, word["t"] + word["d"] - lead
            away = np.clip(np.maximum(a - grid, grid - b) / 0.055, 0, 1)
            pitch *= away
    last = words[-1]
    if re.search(r"[a-z]", last["word"], re.I):
        a = last["t"] - lead
        phase = np.clip((grid - a) / max(0.01, last["d"]), 0, 1)
        end_shape = phase**2 * (3 - 2 * phase)
        pitch += (
            dict(settle=-1.10, open=0.75, invite=0.35).get(direction.get("landing"), 0) * end_shape
        )
        if direction.get("landing") == "settle":
            gain -= 0.8 * end_shape
    return pitch, gain, stretch


def clock(grid, stretch, source, target):
    # A continuous duration curve through the original caption entry points. Preserve
    # the time spent on accented vowels; distribute the remaining time over the phrase.
    duration_scale = stretch.copy()
    for a, b, y, z in zip(source, source[1:], target, target[1:]):
        select = (grid >= a) & (grid < b)
        if b <= a or z <= y or not np.any(select):
            raise ValueError(f"Invalid caption clock: {a, b, y, z}")
        duration_scale[select] *= (z - y) / (b - a) / stretch[select].mean()
    duration_scale[-1] = duration_scale[-2]
    duration_scale = gaussian_filter1d(duration_scale, 1.5, mode="nearest")
    when = cumulative_trapezoid(duration_scale, grid, initial=0)
    duration_scale *= target[-1] / when[-1]
    when *= target[-1] / when[-1]
    return duration_scale, when


def prepare(ff, raw, options, line, captions, parts, output):
    name = line["id"]
    room = round((line["end"] - line["start"]) * 48000) / 48000
    words = json.loads((raw / (name + ".json")).read_text("utf8"))
    src, lead = trimmed(decode(ff, raw / (name + ".mp3")))
    duration = len(src) / RATE
    grid = np.linspace(0, duration, round(duration / 0.01) + 1)
    energy = rms_windows(src, 240)
    energies = np.interp(grid, (np.arange(len(energy)) + 0.5) * 0.01, energy)
    pitch, gain, stretch = accent_shapes(words, options, grid, energies, lead)
    source = [0.0]
    target = [0.0]
    if len(parts) != len(captions) or not parts:
        raise ValueError(f"{name}: subtitle count differs from the spoken script")
    for caption, index in zip(
        captions[1:], caption_word_indices(parts, words) if len(parts) > 1 else []
    ):
        source.append(words[index]["t"] - lead)
        target.append(caption["start"] - line["start"])
    source.append(duration)
    # Let a short line finish and breathe. The stored tail is silent until the next cue.
    last_natural = duration - source[-2]
    last_slot = room - target[-1]
    finish = room - min(0.32, max(0, last_slot - last_natural))
    target.append(finish)
    duration_scale, when = clock(grid, stretch, source, target)
    if min(duration_scale) < 0.68 or max(duration_scale) > 1.48:
        raise ValueError(f"Extreme fit for {name}: {np.round(source, 3)} -> {np.round(target, 3)}")
    sound = parselmouth.Sound(src, RATE)
    manip = call(sound, "To Manipulation", 0.01, 65, 405)
    original = call(manip, "Extract pitch tier")
    revised = call("Create PitchTier", "intonation", 0, duration)
    for i in range(1, call(original, "Get number of points") + 1):
        t = call(original, "Get time from index", i)
        f = call(original, "Get value at index", i)
        call(revised, "Add point", t, f * 2 ** (np.interp(t, grid, pitch) / 12))
    call([revised, manip], "Replace pitch tier")
    tempo = call("Create DurationTier", "phrasing", 0, duration)
    for t, factor in zip(grid, duration_scale):
        call(tempo, "Add point", t, float(factor))
    call([tempo, manip], "Replace duration tier")
    result = call(manip, "Get resynthesis (overlap-add)").values[0].copy()
    seconds = np.arange(len(result)) / RATE
    result *= 10 ** (np.interp(seconds, when, gain) / 20)
    result = resample_poly(result, 2, 1)
    result = sosfilt(butter(2, 62, fs=48000, btype="highpass", output="sos"), result)
    levels = rms_windows(result, 480)
    active = levels[levels > max(levels.max() * 0.07, 0.0001)]
    tone = {"settle": -0.55, "invite": -0.20, "open": 0.15}.get(options.get("landing"), 0)
    scale = min(
        10 ** ((-18.8 + tone) / 20) / np.sqrt(np.mean(active**2)), 0.83 / np.max(abs(result))
    )
    result *= scale
    n = round(room * 48000)
    if len(result) > n + 4:
        raise ValueError(f"Overrun {name}: {len(result) - n} samples")
    pcm = np.zeros(n, dtype="<i2")
    used = min(n, len(result))
    pcm[:used] = np.rint(result[:used] * 32767).astype("<i2")
    wavfile.write(output / (name + ".wav"), 48000, pcm)

    def wordtime(t):
        return round(line["start"] + np.interp(t - lead, grid, when), 3)

    actual = [
        dict(word=w["word"], start=wordtime(w["t"]), end=wordtime(w["t"] + w["d"])) for w in words
    ]
    return dict(
        cue=name,
        start=line["start"],
        end=line["end"],
        words=actual,
        captionAnchorErrorMs=round(1000 * max(abs(np.interp(source, grid, when) - target)), 1),
        timeScale=[round(float(duration_scale.min()), 3), round(float(duration_scale.max()), 3)],
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--direction", type=Path, default=HERE / "voice-direction.json")
    ap.add_argument("--ffmpeg", default=shutil.which("ffmpeg") or "ffmpeg")
    ap.add_argument("--only", nargs="+")
    opt = ap.parse_args()
    directions = json.loads(opt.direction.read_text("utf8"))
    opt.out.mkdir(parents=True, exist_ok=True)
    records = {}
    plan = json.loads((HERE / "narration_plan.json").read_text("utf8"))
    tail_parts = {line["id"]: [part["spoken"] for part in line["parts"]] for line in plan["speech"]}
    for stem, path in [
        ("prefix", HERE / "opening/cues.json"),
        ("tail", HERE / "narration_cues.json"),
    ]:
        timeline = json.loads(path.read_text("utf8"))
        out = opt.out / stem
        out.mkdir(exist_ok=True)
        records[stem] = []
        for line in timeline["speech"]:
            key = line["id"]
            if opt.only and key not in opt.only:
                continue
            captions = [
                c for c in timeline["captions"] if line["start"] <= c["start"] < line["end"]
            ]
            parts = tail_parts[key] if stem == "tail" else [c["en"] for c in captions]
            record = prepare(
                opt.ffmpeg, opt.raw / stem, directions[stem][key], line, captions, parts, out
            )
            records[stem].append(record)
            print(stem, key, record["timeScale"], record["captionAnchorErrorMs"], flush=True)
    (opt.out / ("word-preview.json" if opt.only else "directed-words.json")).write_text(
        json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    main()
