"""Measure predominant guqin pitch on the two original recordings, in source seconds.

Install numpy, scipy and praat-parselmouth==0.4.7. Each stored sample describes
the centre of a 100 ms observation, at 50 ms intervals. A zero frequency means
that the recording does not support a clear single pitch there.
"""
import argparse
import json
import os
from pathlib import Path
import re
import shutil

import numpy as np
import parselmouth
from scipy.signal import butter, find_peaks, resample_poly, sosfiltfilt

from mix_tail import RATE, decode


HERE = Path(__file__).resolve().parent
STEP = 0.05
ANALYSIS_RATE = 12000
HOP = round(STEP * ANALYSIS_RATE)
WINDOW = 2 * HOP
FFT_SIZE = 4096


def classify_spectrum(frame, pitch):
    """Ask whether the measured periodicity explains the strongest local partials."""
    spectrum = abs(np.fft.rfft(frame * np.hanning(WINDOW), FFT_SIZE))
    peaks, _ = find_peaks(spectrum, height=spectrum.max() * .07)
    peaks = peaks[(peaks >= 12) & (peaks <= round(4200 * FFT_SIZE / ANALYSIS_RATE))]
    if not peaks.size:
        return 0.
    # Locate partials between FFT bins by local parabolic interpolation in log magnitude.
    log_bins = np.log(np.maximum(spectrum, 1e-20))
    lo, mid, hi = log_bins[peaks - 1], log_bins[peaks], log_bins[peaks + 1]
    offset = .5 * (lo - hi) / np.minimum(lo - 2 * mid + hi, -1e-9)
    frequencies = (peaks + np.clip(offset, -.5, .5)) * ANALYSIS_RATE / FFT_SIZE
    amplitudes = spectrum[peaks]
    multiples = np.rint(frequencies / pitch).astype(int)
    # Allow slight string inharmonicity. Cap the band for high partials so very
    # low candidate fundamentals cannot claim every peak in a mixed chord.
    tolerance = np.minimum(.21 * pitch, np.maximum(6., frequencies * .025))
    matched = (multiples >= 1) & (abs(frequencies - multiples * pitch) <= tolerance)
    weights = amplitudes ** 2
    share = weights[matched].sum() / weights.sum()
    if share < .78 or np.any(amplitudes[~matched] > .44 * amplitudes.max()):
        return 0.
    strong = matched & (amplitudes > amplitudes.max() * .13)
    harmonics = np.unique(multiples[strong])
    if not harmonics.size:
        return 0.
    # A low common divisor of notes in a sweep is not a new bass note. Accept
    # a missing first partial only when enough neighbouring harmonics support it.
    if 1 not in harmonics and (len(harmonics) < 3 or harmonics[0] != 2 or np.gcd.reduce(harmonics) != 1):
        return 0.
    return float(share)


def measure_bands(frames, reference_db):
    """Measure frequency-band RMS on the same centre times and level scale."""
    window = np.hanning(WINDOW)
    frequencies = np.fft.rfftfreq(WINDOW, d=1/ANALYSIS_RATE)
    limits = {'low': (38, 180), 'mid': (180, 700), 'high': (700, 5500)}
    bands = {key: [] for key in limits}
    # Parseval scaling for a one-sided, windowed spectrum, excluding DC/Nyquist.
    scale = 2 / (WINDOW * np.dot(window, window))
    for i in range(0, len(frames), 256):
        power = abs(np.fft.rfft(frames[i:i+256] * window, axis=1)) ** 2
        for key, (low, high) in limits.items():
            bins = (frequencies >= low) & (frequencies < high)
            rms_squared = power[:, bins].sum(axis=1) * scale
            db = 10 * np.log10(np.maximum(rms_squared, 1e-18))
            level = np.clip((db - reference_db + 45.) / 45., 0, 1)
            bands[key].extend(np.round(level, 2).tolist())
    return bands


def analyse(signal):
    centres = np.arange(0, len(signal), HOP)
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(signal, HOP), WINDOW)[::HOP][:len(centres)]
    rms = np.sqrt(np.einsum('ij,ij->i', frames, frames) / WINDOW)
    db = 20 * np.log10(np.maximum(rms, 1e-9))
    ref = max(-85., np.percentile(db, 96))
    level = np.clip((db - ref + 45.) / 45., 0, 1)
    # Praat searches several window-normalized autocorrelation candidates and
    # tracks a path. Read it on a finer clock before checking individual frames.
    margin = ANALYSIS_RATE // 5
    padded = parselmouth.Sound(np.pad(signal, margin), sampling_frequency=ANALYSIS_RATE)
    pitch = padded.to_pitch_ac(time_step=.01, pitch_floor=43., pitch_ceiling=1500.,
                               very_accurate=True, silence_threshold=.006,
                               octave_cost=.025, voicing_threshold=.58)
    fine_index = np.rint(((centres + margin) / ANALYSIS_RATE - pitch.x1) / pitch.dx).astype(int)
    selected = pitch.selected_array
    hz = selected['frequency'][fine_index].copy()
    periodicity = selected['strength'][fine_index]
    confidence = np.zeros_like(hz)
    gate = max(ref - 45., min(ref - 27., np.percentile(db, 8) + 3.))
    for i in np.flatnonzero((hz > 0) & (periodicity >= .72) & (db > gate)):
        support = classify_spectrum(frames[i], hz[i])
        confidence[i] = np.sqrt(support * min(1., periodicity[i]))
    hz[confidence == 0] = 0
    # Erase isolated one-frame spuriae between gaps / unrelated pitches.
    # Sustained slides keep their continuously changing values with no note snapping.
    adjacent = np.zeros(len(hz) - 1, dtype=bool)
    voiced = (hz[:-1] > 0) & (hz[1:] > 0)
    adjacent[voiced] = abs(np.log2(hz[1:][voiced] / hz[:-1][voiced])) <= .25
    supported = np.r_[False, adjacent] | np.r_[adjacent, False]
    hz[~supported] = 0
    confidence[~supported] = 0
    return {'hz': np.round(hz, 1).tolist(), 'level': np.round(level, 2).tolist(),
            'confidence': np.round(confidence, 2).tolist(), **measure_bands(frames, ref)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--principal', required=True, type=Path)
    parser.add_argument('--comparison', required=True, type=Path)
    parser.add_argument('--out', type=Path, default=HERE/'pitch-tracks.json')
    parser.add_argument('--ffmpeg', default=os.getenv('FFMPEG') or shutil.which('ffmpeg'))
    args = parser.parse_args()
    if not args.ffmpeg:
        parser.error('Supply --ffmpeg or set FFMPEG.')
    sources = json.loads((HERE/'music_plan.json').read_text(encoding='utf-8'))['sources']
    document = {'step': STEP, 'timebase': 'Original recording seconds; index 0 is time 0.',
                'pitchUnit': 'Hz; 0 = no clear predominant pitch.',
                'levelUnit': '0 to 1 over a 45 dB RMS range relative to the recording 96th percentile.',
                'bandUnit': 'Band RMS on the level scale. Lower-inclusive / upper-exclusive Hz: low 38–180, mid 180–700, high 700–5500.',
                'confidenceUnit': 'Periodicity and harmonic power support, 0 to 1; 0 = unvoiced.',
                'tracks': {}}
    for key in ('principal', 'comparison'):
        source = decode(args.ffmpeg, getattr(args, key), sources[key]['sha256'])
        mono = resample_poly(source.mean(axis=1), ANALYSIS_RATE, RATE)
        # Attenuate subsonic handling noise before measuring both pitch and level.
        mono = sosfiltfilt(butter(2, 38., fs=ANALYSIS_RATE, btype='highpass', output='sos'), mono)
        track = {'sourceSha256': sources[key]['sha256'], 'seconds': round(len(source)/RATE, 6)}
        track.update(analyse(mono))
        document['tracks'][key] = track
        print(key, len(track['hz']), 'frames;', np.count_nonzero(track['hz']), 'voiced', flush=True)
    # Wrap numerical tracks on five-second boundaries so diffs identify the
    # affected passage without expanding each sample onto a separate line.
    def wrap_samples(match):
        values = [v.strip() for v in match.group(1).split(',')]
        lines = [','.join(values[i:i+100]) for i in range(0, len(values), 100)]
        return '[\n        '+',\n        '.join(lines)+'\n      ]'

    serialized = re.sub(r'\[([\d.,\s]+)\]', wrap_samples,
                        json.dumps(document, indent=2, allow_nan=False))
    args.out.write_text(serialized+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
