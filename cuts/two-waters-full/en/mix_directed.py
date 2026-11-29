"""Mix finished narration takes on the approved bilingual picture and music clock."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import shutil
import tempfile

import numpy as np
from scipy.io import wavfile

import mix_tail


HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1] / "two-waters-01-02"
RATE = mix_tail.RATE


def load_module(name, path):
    spec = spec_from_file_location(name, path)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def place_takes(track, takes, cues, origin, fades, lib):
    """The WAVs start at their approved cue, already trimmed, timed and levelled."""
    for cue in cues:
        path = takes / (cue["id"] + ".wav")
        rate, pcm = wavfile.read(path)
        if rate != RATE or pcm.dtype != np.int16 or pcm.ndim not in (1, 2):
            raise ValueError(f"Expected mono or stereo 48 kHz PCM16: {path}")
        if pcm.ndim == 1:
            pcm = pcm[:, None]
        if pcm.shape[1] not in (1, 2):
            raise ValueError(f"Unsupported channel layout: {path}")
        expected = round((cue["end"] - cue["start"]) * RATE)
        # The original cue sheet rounds both timestamps to the nearest millisecond.
        if abs(len(pcm) - expected) > RATE // 1000:
            raise ValueError(f"{path.name}: expected {expected} frames, received {len(pcm)}")
        lib.write_clip(track, cue["start"] - origin, pcm.astype(np.float32) / 32767, *fades)


def write_pcm(path, track):
    peak = np.abs(track).max()
    if peak >= .995:
        raise ValueError(f"{path.name} exceeds headroom at {peak:.4f}")
    wavfile.write(path, RATE, np.rint(track * 32767).astype("<i2"))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--takes", type=Path, required=True, help="Directory with prefix/ and tail/ WAVs")
    p.add_argument("--principal", type=Path, required=True)
    p.add_argument("--comparison", type=Path, required=True)
    p.add_argument("--surf", type=Path, required=True)
    p.add_argument("--out-dir", type=Path, required=True)
    p.add_argument("--ffmpeg", default=os.getenv("FFMPEG") or shutil.which("ffmpeg"))
    args = p.parse_args()
    if not args.ffmpeg:
        p.error("Supply --ffmpeg or set FFMPEG")

    lib = load_module("audio_base", BASE / "audio_build.py")
    prefix = load_module("opening_mix", BASE / "en/mix_en.py")
    music_plan = read_json(HERE / "music_plan.json")
    sources = {
        name: mix_tail.decode(args.ffmpeg, getattr(args, name), spec["sha256"])
        for name, spec in music_plan["sources"].items()
    }
    opening, music, _ = prefix.music_track(
        sources["principal"], sources["surf"], read_json(BASE / "audio_plan.json"),
        read_json(HERE / "opening/prefix_changes.json"), lib
    )
    cues = read_json(HERE / "opening/cues.json")["speech"]
    for cue in cues:
        if any(cue["start"] < m["end"] and cue["end"] > m["start"] for m in music):
            raise ValueError(f"Opening narration overlaps a listening excerpt: {cue['id']}")
    place_takes(opening, args.takes / "prefix", cues, 0, (.006, .022), lib)
    prefix.teaching_bed(opening, sources["principal"], cues, lib)
    args.out_dir.mkdir(parents=True, exist_ok=True)
    opening_file = args.out_dir / "opening-mix.wav"
    write_pcm(opening_file, opening)
    del opening

    narration = np.zeros(((mix_tail.END - mix_tail.ORIGIN) * RATE, 2), np.float32)
    place_takes(narration, args.takes / "tail", read_json(HERE / "narration_cues.json")["speech"],
                mix_tail.ORIGIN, (.005, .018), lib)
    gains = mix_tail.original_gain(sources, music_plan["sources"]["comparison"]["gainLinear"])
    clips = mix_tail.cut_sources(music_plan, sources, gains)
    with tempfile.TemporaryDirectory(dir=args.out_dir) as temp:
        voice = Path(temp) / "narrator.wav"
        write_pcm(voice, narration)
        del narration
        opts = argparse.Namespace(voice=voice, approved_pcm=opening_file,
                                  out=args.out_dir / "tail-mix.wav", report=None)
        mix_tail.assemble(music_plan, clips, sources, gains, opts)


if __name__ == "__main__":
    main()
