"""Sound master for the 80-second water-listening cut. Python 3.10+, NumPy, SciPy, FFmpeg."""
from pathlib import Path
from argparse import ArgumentParser
import hashlib
import json
import os
import shutil
import subprocess

import numpy as np
from scipy import signal
from scipy.io import wavfile


RATE = 48000
DURATION = 80
SOURCE_START = 388.90
REENTRY = 400.90
SOURCE_END = 420.90
SHA_MUSIC = "3b8d7fd7c1c88d37e846d408077ec743d73bb9f6ec7c68ef3334e590006d2ae4"
SHA_ARCHIVE = "359d0daee9b84dd96d86c8971c20fadb6b536e0e9ba7499d3f29eea6ab57dc56"


def decode(ffmpeg, path, start=None, length=None):
    args = [ffmpeg, "-nostdin", "-v", "error", "-i", str(path)]
    if start is not None:
        args.extend(["-ss", str(start), "-t", str(length)])
    args.extend(["-map", "0:a:0", "-ar", str(RATE), "-ac", "2", "-f", "f32le", "-"])
    p = subprocess.run(args, capture_output=True, check=True)
    return np.frombuffer(p.stdout, "<f4").reshape(-1, 2)


def verify_file(path, expected):
    with path.open("rb") as file:
        digest = hashlib.sha256()
        for block in iter(lambda: file.read(1 << 20), b""):
            digest.update(block)
    if digest.hexdigest() != expected:
        raise ValueError(f"Source differs from the edit reference: {path.name}")


def seconds(s):
    return round(s * RATE)


def mix_in(master, at, samples, gain, fade_in, fade_out):
    audio = np.asarray(samples, dtype=np.float32).copy() * gain
    for n, end in ((seconds(fade_in), False), (seconds(fade_out), True)):
        if n:
            envelope = np.sin(np.linspace(0, np.pi / 2, n)) ** 2
            if end:
                audio[-n:] *= envelope[::-1, None]
            else:
                audio[:n] *= envelope[:, None]
    start = seconds(at)
    master[start:start + len(audio)] += audio


def tactile(master, start, length, peak, frequency, seed, pan, attack):
    """A finite friction sound for moving the cut, confined to editorial gaps."""
    rng = np.random.default_rng(seed)
    t = np.arange(seconds(length)) / RATE
    band = signal.butter(2, frequency, btype="bandpass", fs=RATE, output="sos")
    raw = signal.sosfilt(band, rng.normal(0, 1, len(t)))
    body = (1 - np.exp(-t / attack)) * np.exp(-3.6*t / length)
    texture = .80 + .20 * np.cos(2*np.pi*(12*t + 13*t*t))
    raw *= body * texture
    raw *= peak / max(np.max(np.abs(raw)), .001)
    hand = np.column_stack((raw * (1-pan), raw * (1+pan)))
    mix_in(master, start, hand, 1, .004, .05)


def measure(db_input):
    mono = db_input.mean(axis=1).astype(np.float64)
    return round(float(20 * np.log10(np.sqrt(np.mean(mono*mono)) + 1.e-12)), 2)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--music", type=Path, required=True)
    parser.add_argument("--greeting", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--ffmpeg", default=os.getenv("FFMPEG", "ffmpeg"))
    args = parser.parse_args()
    ffmpeg = shutil.which(args.ffmpeg)
    if not ffmpeg:
        parser.error("Install FFmpeg or set FFMPEG.")
    verify_file(args.music, SHA_MUSIC)
    verify_file(args.greeting, SHA_ARCHIVE)
    src = decode(ffmpeg, args.music, SOURCE_START, SOURCE_END - SOURCE_START)
    voice = decode(ffmpeg, args.greeting)
    if src.shape != (seconds(32), 2):
        raise RuntimeError("Unexpected duration of source recording")
    master = np.zeros((seconds(DURATION), 2), dtype=np.float32)
    cues = []
    music_gain = 1.55
    voice_gain = min(.48 / np.max(np.abs(voice)), .09 / np.sqrt(np.mean(voice*voice)))

    def music(label, at, lo, hi, fade_in, fade_out):
        block = src[seconds(lo-SOURCE_START):seconds(hi-SOURCE_START)]
        mix_in(master, at, block, music_gain, fade_in, fade_out)
        cues.append(dict(label=label, asset="group-recording", at=at,
                         until=round(at+hi-lo, 3), source=[lo, hi], source_rms_dbfs=measure(block)))

    def greeting(label, at, lo, hi):
        mix_in(master, at, voice[seconds(lo):seconds(hi)], voice_gain, .020, .045)
        cues.append(dict(label=label, asset="voyager-mandarin", at=at,
                         until=round(at+hi-lo, 3), source=[lo, hi]))

    greeting("greeting", .16, .28, 3.46)
    # Fade only at exposed edit boundaries, never at the original cut inside the long pass.
    music("twenty_seconds", 7, REENTRY, SOURCE_END, .004, .035)
    music("with_context", 33, SOURCE_START, SOURCE_END, .010, .035)
    music("dense_recap", 65.27, 390.10, 394.40, .025, .070)
    music("spaced_recap", 69.95, 407.70, 412.50, .018, .120)
    greeting("invitation", 76.75, 3.48, 5.26)
    # Small editorial gestures. The complete 20 s and 32 s listening windows
    # and both musical recap examples remain isolated performance audio.
    tactile(master, 3.67, .44, .014, [650, 2900], 7, -.13, .023)
    tactile(master, 4.10, 1.78, .010, [145, 680], 29, .08, .16)
    tactile(master, 27.86, .28, .036, [640, 2950], 13, -.12, .009)
    tactile(master, 28.15, 2.6, .043, [195, 1570], 48, .09, .22)
    tactile(master, 30.51, 1.73, .018, [290, 2050], 164, -.05, .10)
    tactile(master, 32.47, .13, .036, [490, 2400], 55, .05, .005)
    # Mechanical and archival gestures need no additional music or water bed.
    first, repeated = master[seconds(7.01):seconds(26.95)], master[seconds(45.01):seconds(64.95)]
    if not np.array_equal(first, repeated):
        raise RuntimeError("The common musical passage drifted")
    peak = float(np.abs(master).max())
    if not .3 < peak < .9:
        raise RuntimeError(f"Unexpected programme peak: {peak}")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    wavfile.write(args.output, RATE, np.int16(np.rint(master * 32767)))
    metadata = dict(duration_s=DURATION, sr=RATE, channels=2, cut=REENTRY,
                    original_duration_s=506.91, pcm_peak_dbfs=round(20*np.log10(peak),2),
                    music_gain_db=round(20*np.log10(music_gain),2),
                    lead_in_rms_dbfs=measure(src[:seconds(12)]), common_rms_dbfs=measure(src[seconds(12):]),
                    equal_samples_between_first_and_repeat=len(first), cues=sorted(cues,key=lambda cue:cue["at"]))
    args.output.with_name("sound-cues.json").write_text(
        json.dumps(metadata,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(metadata, ensure_ascii=True))


if __name__ == "__main__":
    main()
