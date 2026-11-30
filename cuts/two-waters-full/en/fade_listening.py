"""Add a half-cosine fade to twelve solo guqin endings in the PR #12 master.

The accompanying index locates the two eight-bit AAC-LC global_gain fields in
each affected stereo access unit. Each row gives the first field's absolute bit
offset in the verified MP4, the distance to the second, and, when needed, the
maximum legal decrement for the original scalefactors. All other bits, including
spectral data, perceptual noise substitution and MP4 timestamps, are preserved.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE_SHA256 = "4e77a47d69408fb101c793dd47ef38a175102208ab944d9d29a18f7d5ad6176e"
RATE = 48_000
FRAME = 1024
OPENING = {"harmonics": 1.10, "rolls": 1.45, "figure_a": .30,
           "figure_b": .50, "figures_joined": .50, "coda": 1.10}
LATER = {"rolls": 1.35, "transition": .90, "comparison": .75,
         "return": 1.35, "qinAnswer": 1.00}


def read_json(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def listening_cues():
    music = {cue["id"]: cue for cue in read_json("opening/cues.json")["music"]}
    plan = read_json("music_plan.json")
    cuts = {"opening." + key: (music[key]["end"], duration) for key, duration in OPENING.items()}
    cuts.update({key: (plan["clips"][key]["filmEnd"], duration) for key, duration in LATER.items()})
    cuts["comparisonReplay"] = (plan["comparisonReplay"]["filmEnd"], LATER["comparison"])
    return cuts


def lower_gain(file, bit, steps):
    offset, shift = divmod(bit, 8)
    file.seek(offset)
    pair = int.from_bytes(file.read(2), "big")
    shift = 8 - shift
    gain = (pair >> shift) & 255
    if gain < steps:
        raise ValueError("AAC global gain is outside the indexed range")
    patched = (pair & ~(255 << shift)) | ((gain - steps) << shift)
    file.seek(offset)
    file.write(patched.to_bytes(2, "big"))


def finish(source, output):
    if source.resolve() == output.resolve():
        raise ValueError("Choose a separate output file")
    cues = listening_cues()
    index = read_json("listening-gain-map.json")
    if cues.keys() != index.keys():
        raise ValueError("The cue sheet and AAC index disagree")
    output.parent.mkdir(parents=True, exist_ok=True)
    changed = 0
    # Stage beside the output so the MP4 inherits the viewing directory's access rights.
    with tempfile.NamedTemporaryFile(dir=output.parent, prefix=".guqin-fades-", suffix=".mp4",
                                     delete=False) as pending:
        candidate = Path(pending.name)
    try:
        shutil.copyfile(source, candidate)
        with candidate.open("r+b") as film:
            if hashlib.file_digest(film, "sha256").hexdigest() != SOURCE_SHA256:
                raise ValueError("Input must be the unmodified PR #12 gold-caption MP4")
            for name, (end_seconds, duration) in cues.items():
                start = round((end_seconds - duration) * RATE)
                end = round(end_seconds * RATE)
                first = index[name]["firstFrame"]
                fields = index[name]["gainFields"]
                if first != start // FRAME or first + len(fields) != math.ceil(end / FRAME) + 1:
                    raise ValueError(f"Timing has moved outside the verified AAC index for {name}")
                for frame, (left, distance, *limit) in enumerate(fields, first):
                    # Adjacent AAC transforms overlap at 1024-sample intervals.
                    phase = min(1.0, ((frame + 1) * FRAME - start) / (end - start))
                    gain = (1 + math.cos(math.pi * phase)) / 2
                    # One global_gain step is a quarter octave in amplitude.
                    steps = round(-4 * math.log2(max(2 ** -18, gain)))
                    if limit:
                        steps = min(steps, limit[0])
                    if steps:
                        lower_gain(film, left, steps)
                        lower_gain(film, left + distance, steps)
                        changed += 1
        os.replace(candidate, output)
    finally:
        candidate.unlink(missing_ok=True)
    print(f"Applied {len(cues)} fades in {changed} original stereo AAC packets.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="PR #12 gold-caption MP4")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    finish(args.source, args.output)
