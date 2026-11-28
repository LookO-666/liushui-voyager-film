"""Measure partials at the cut's selected guqin attacks and export a schematic route.

Run with Python, NumPy, SciPy and ffmpeg:
    python harmonic_pitch.py "D:/Downloads/videoplayback (1).m4a"

The acoustic data are frequencies and amplitudes from this recording. The proposed
string and node are editorial choices for a playable schematic. Changes in pitch
do not uniquely identify strings, nodes or hands in a historical recording.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

import numpy as np
from scipy.signal import find_peaks

HERE = Path(__file__).resolve().parent
SOURCE_HASH = "698348dc1c9e831b080db32596e4a4f4973edf932ab78b66e1bcc54f8fc8c5c4"
RATE = 22050
FFT_SIZE = 32768
FREQS = np.fft.rfftfreq(FFT_SIZE, 1 / RATE)
# Salient attacks in seconds from the start of the edited source window.
ATTACKS = [
    .875, 1.355, 1.820, 2.295, 2.755, 3.240, 4.200, 4.845, 5.040, 5.465,
    5.865, 6.325, 6.755, 7.190, 8.040, 8.285, 8.475, 9.390, 9.780, 10.225,
    10.635, 11.065, 11.940, 12.630, 12.810, 13.235, 13.700, 14.310, 14.490,
    14.905, 15.295, 15.690, 15.900, 16.135, 16.535, 16.955, 17.735, 18.140,
    18.575, 18.980, 19.750,
]
# Hand-checked against the partials. For example 269, 539 & 810 belong together,
# while 403, 808 & 1212 describe a different family with one overlapping partial.
ILLUSTRATIVE_STRING = [
    0,4,6,5,5,5,2,3,4,4,6,6,6,5,4,3,2,6,2,2,5,5,4,5,6,6,2,3,4,4,4,5,5,5,6,6,
    2,3,4,3,3,
]
HARMONIC_ORDER = [
    2,4,4,4,2,4,4,4,4,4,4,4,4,4,4,4,4,2,4,4,2,2,2,2,2,2,4,4,4,4,2,2,2,2,2,2,
    4,4,4,4,4,
]
AMBIGUOUS = {5.465, 10.225, 12.810, 15.900, 16.955, 17.735, 19.750}
OPEN_HZ_MODEL = [67.25, 75.625, 89.5, 100.9, 113.75, 134.5, 151.25]


def peaks(samples, begin, end):
    clip = samples[round(begin * RATE):round(end * RATE)]
    windowed = (clip - clip.mean()) * np.hanning(len(clip))
    mag = np.abs(np.fft.rfft(windowed, FFT_SIZE)) / len(clip)
    found, _ = find_peaks(mag, distance=12, prominence=np.max(mag) * .007)
    audible = [i for i in found if 75 <= FREQS[i] <= 3000]
    return [(FREQS[i], mag[i]) for i in sorted(audible, key=lambda i: -mag[i])[:12]]


def ranked_partials(samples, when):
    before = peaks(samples, when - .130, when - .014)
    early = peaks(samples, when + .013, when + .105)
    later = peaks(samples, when + .045, when + .155)
    attack = peaks(samples, when + .018, when + .147)
    ranked = []
    for hz, mag in attack[:7]:
        pre = max((v for f, v in before if abs(f - hz) <= max(12, hz * .023)), default=0)
        support = sum(any(abs(f - hz) <= max(14, hz * .025) for f, _ in group[:5])
                      for group in [early, later])
        weight = (max(mag - .80 * pre, 0) + mag * .08) * (1 + .10 * support)
        ratio = (mag + .000025) / (pre + .000025)
        midi = round(69 + 12 * np.log2(hz / 440))
        ranked.append((float(weight), round(float(hz), 1), midi,
                       round(float(mag), 5), round(float(ratio), 2)))
    return sorted(ranked, reverse=True)[:4]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("--ffmpeg", default=shutil.which("ffmpeg") or
                        r"C:\Program Files (x86)\RainClassroomX\resources\app.asar.unpacked\dist\electron\ffmpeg.exe")
    parser.add_argument("--out", type=Path, default=HERE)
    opts = parser.parse_args()
    if hashlib.sha256(opts.input.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError("This study uses the exact edited source recording.")
    data = subprocess.check_output([opts.ffmpeg, "-nostdin", "-v", "error", "-i",
                                    str(opts.input), "-map", "0:a:0", "-ac", "1",
                                    "-ar", str(RATE), "-f", "f32le", "-"])
    samples = np.frombuffer(data, dtype="<f4")
    measured, editorial = [], []
    assert len(ATTACKS) == len(ILLUSTRATIVE_STRING) == len(HARMONIC_ORDER)
    for t, string, order in zip(ATTACKS, ILLUSTRATIVE_STRING, HARMONIC_ORDER):
        source = round(36.5 + t, 3)
        film = round(70 + t, 3)
        components = ranked_partials(samples, source)
        measured.append(dict(relative_s=t, source_s=source, film_s=film,
                             ranked_new_partials=components))
        editorial.append(dict(relative_s=t, source_s=source, film_s=film,
                              strongest_new_partial_hz=components[0][1],
                              illustrative_string_zero_based=string,
                              illustrative_node_fraction_from_bridge=1 / order,
                              illustrative_register_hz=round(OPEN_HZ_MODEL[string] * order, 1),
                              ambiguous=t in AMBIGUOUS))
    opts.out.mkdir(parents=True, exist_ok=True)
    for name, obj in [
        ("harmonic_partials.json", measured),
        ("harmonic_route.json", dict(source_sha256=SOURCE_HASH,
          excerpt=dict(source_start=36.5, source_end=56.5, film_start=70, film_end=90),
          caveat="Schematic route only. Mixed-recording spectral peaks and plausible node/string choices are separate fields.",
          peak_fields=["weight", "frequency_hz", "nearest_equal_tempered_midi",
                       "post_amplitude", "post_pre_ratio"], events=editorial)),
    ]:
        (opts.out / name).write_text(json.dumps(obj, indent=2) + "\n", encoding="utf8")
    print(f"{len(measured)} audible attacks, {len(set(ILLUSTRATIVE_STRING))} illustrative strings.")


if __name__ == "__main__":
    main()
