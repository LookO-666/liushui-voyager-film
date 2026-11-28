"""Rebuild the 70-second UCUG 2500 listening experiment from its two source recordings."""

import argparse
import hashlib
import importlib.util
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


PILOT = Path(__file__).resolve().parent
ROOT = PILOT.parent
RATE = 48_000
CUT = 400.90
ORIGINALS = {
    "liushui.m4a": "3b8d7fd7c1c88d37e846d408077ec743d73bb9f6ec7c68ef3334e590006d2ae4",
    "voyager-mandarin.m4a": "359d0daee9b84dd96d86c8971c20fadb6b536e0e9ba7499d3f29eea6ab57dc56",
}


def font_candidates():
    windows = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    mac = Path("/System/Library/Fonts")
    noto = Path("/usr/share/fonts/opentype/noto")
    return {
        "title": [windows/"STZHONGS.TTF", windows/"simsun.ttc",
                  noto/"NotoSerifCJK-Regular.ttc", mac/"Supplemental/Songti.ttc"],
        "label": [windows/"Deng.ttf", windows/"msyh.ttc", noto/"NotoSansCJK-Regular.ttc",
                  mac/"PingFang.ttc", mac/"Supplemental/Songti.ttc"],
        "caption": [windows/"msyh.ttc", noto/"NotoSansCJK-Regular.ttc",
                    mac/"PingFang.ttc", mac/"Supplemental/Songti.ttc"],
    }


def preflight(media):
    errors = []
    for package in ("numpy", "scipy", "cv2", "PIL"):
        if not importlib.util.find_spec(package):
            errors.append(f"Missing {package}. Install pilot/requirements.txt.")
    ffmpeg = shutil.which(os.environ.get("FFMPEG") or "ffmpeg")
    if not ffmpeg:
        errors.append("Install FFmpeg with libx264 and libass or set FFMPEG to its executable.")
    else:
        for flags, feature in [("-filters", " ass "), ("-encoders", " libx264 "), ("-encoders", " aac ")]:
            info = subprocess.run([ffmpeg, "-hide_banner", flags], capture_output=True)
            if feature.encode() not in info.stdout:
                errors.append(f"FFmpeg lacks the {feature.strip()} feature.")
    fonts = {}
    for name, candidates in font_candidates().items():
        key = "PILOT_FONT_" + name.upper()
        if os.environ.get(key):
            candidates = [Path(os.environ[key]).expanduser()]
        item = next((p for p in candidates if p.is_file()), None)
        if item is None:
            errors.append(f"Set {key} to the path of a CJK font file.")
        else:
            fonts[name] = item
    for filename, expected in ORIGINALS.items():
        path = media / filename
        if not path.is_file():
            errors.append(f"Missing {path}")
        elif hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            errors.append(f"Different recording: {path}. This reference cut uses SHA-256 {expected}.")
    if errors:
        raise ValueError("\n".join(errors))
    return ffmpeg, fonts


def decode(ffmpeg, path, rate, channels):
    import numpy as np
    result = subprocess.run([ffmpeg, "-v", "error", "-i", str(path), "-vn",
                             "-ar", str(rate), "-ac", str(channels), "-f", "f32le", "-"],
                            check=True, stdout=subprocess.PIPE)
    return np.frombuffer(result.stdout, dtype="<f4").reshape(-1, channels)


def analyse(ffmpeg, path):
    """40 Hz envelope and spectral-flux peaks; all offsets relative to the 32s source window."""
    import numpy as np
    from scipy.signal import find_peaks
    rate = 16_000
    mono = decode(ffmpeg, path, rate, 1)[:, 0]
    frames = np.lib.stride_tricks.sliding_window_view(mono, 640)[::160]
    window = np.hanning(640)
    flux = np.empty(len(frames))
    previous = np.zeros(321)
    for start in range(0, len(frames), 512):
        block = frames[start:start + 512]
        spectrum = np.log1p(4 * np.abs(np.fft.rfft(block * window, axis=1)))
        change = np.diff(spectrum, axis=0, prepend=previous[None, :])
        flux[start:start + len(block)] = np.maximum(0, change).sum(axis=1)
        previous = spectrum[-1]
    peaks, _ = find_peaks(flux, distance=8, prominence=np.quantile(flux, .82)*.65)
    times = peaks / 100
    onset_times = [round(t - CUT + 12, 3) for t in times if CUT-12 <= t < CUT+20]
    snippet = mono[round((CUT-12)*rate):round((CUT+20)*rate)]
    envelope = np.sqrt((snippet.reshape(-1, 400)**2).mean(axis=1))
    energy = np.clip(envelope / max(.00001, np.quantile(envelope, .98)), 0, 1)
    return {"energy": np.round(energy, 4).tolist(), "onsets": onset_times}


def mix_audio(ffmpeg, media, destination):
    import numpy as np
    from scipy import signal
    from scipy.io import wavfile
    mix = np.zeros((RATE*70, 2), dtype=np.float32)

    def lay(t, samples, gain, fade=.008):
        data = samples.copy() * gain
        n = round(fade*RATE)
        data[:n] *= np.linspace(0, 1, n)[:, None]
        data[-n:] *= np.linspace(1, 0, n)[:, None]
        start = round(t*RATE)
        mix[start:start+len(data)] += data

    source = decode(ffmpeg, media/"liushui.m4a", RATE, 2)
    excerpt = source[round((CUT-12)*RATE):round((CUT+20)*RATE)]
    lay(5, excerpt[12*RATE:], 1.48)
    lay(29, excerpt, 1.48)
    greeting = decode(ffmpeg, media/"voyager-mandarin.m4a", RATE, 2)
    gain = min(.475/max(abs(greeting).max(), .01), .089/max(np.sqrt(np.mean(greeting**2)), .001))
    lay(.15, greeting[round(.28*RATE):round(3.46*RATE)], gain, .025)
    lay(67.35, greeting[round(3.48*RATE):round(5.26*RATE)], gain, .027)
    gestures = [
        (25.52, 1.56, .032, 220, 1750, -.2, 19), (26.62, 1.30, .026, 300, 2500, .14, 192),
        (28.30, .12, .038, 500, 2400, 0, 45), (61.68, .28, .040, 430, 2410, -.13, 321),
        (62.16, .23, .041, 350, 2250, .16, 53), (63.0, .75, .022, 260, 1450, .10, 602),
    ]
    for start, length, gain, low, high, balance, seed in gestures:
        t = np.arange(round(RATE*length)) / RATE
        noise = np.random.default_rng(seed).normal(0, 1, len(t))
        filt = signal.butter(2, [low, high], fs=RATE, btype="bandpass", output="sos")
        band = signal.sosfilt(filt, noise)
        mono = band * np.sin(np.pi*t/length)**2.5 * (.78+.22*np.cos(2*np.pi*(15*t+12*t*t)))
        mono = mono.astype("float32") / (max(np.abs(mono))+1e-9)
        lay(start, np.column_stack((mono*(1-balance), mono*(1+balance))), gain)
    if not np.array_equal(mix[5*RATE+480:25*RATE-480], mix[41*RATE+480:61*RATE-480]):
        raise ValueError("The two 20-second listening excerpts diverge.")
    if np.abs(mix).max() >= .99:
        raise ValueError("Review the soundtrack peak before export.")
    wavfile.write(destination, RATE, (mix*32767).round().astype("int16"))


def render(ffmpeg, media, output, fonts):
    from PIL import ImageFont
    import motion
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="pilot-", dir=output.parent) as tmp:
        folder = Path(tmp)
        features = analyse(ffmpeg, media/"liushui.m4a")
        mix_audio(ffmpeg, media, folder/"mix.wav")
        motion.render(folder/"picture.mp4", ffmpeg, features, fonts)
        caption_font = fonts["caption"]
        font_dir = folder/"fonts"
        font_dir.mkdir()
        shutil.copyfile(caption_font, font_dir/caption_font.name)
        family, _ = ImageFont.truetype(str(caption_font), 32).getname()
        ass = (PILOT/"captions.ass").read_text(encoding="utf-8-sig")
        (folder/"captions.ass").write_text(ass.replace("Microsoft YaHei", family), encoding="utf-8-sig")
        dest = folder/"final.mp4"
        subprocess.run([ffmpeg, "-hide_banner", "-v", "error", "-y", "-i", "picture.mp4",
                        "-i", "mix.wav", "-map", "0:v:0", "-map", "1:a:0",
                        "-vf", "ass=captions.ass:fontsdir=fonts", "-c:v", "libx264",
                        "-preset", "fast", "-threads", "6", "-crf", "18.5", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "224k", "-ar", str(RATE), "-movflags", "+faststart",
                        "-t", "70", str(dest)], cwd=folder, check=True)
        dest.replace(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inputs", type=Path, default=ROOT/"local/media")
    parser.add_argument("--output", type=Path, default=ROOT/"local/renders/pilot-v2.mp4")
    parser.add_argument("--check", action="store_true", help="Check input hashes, fonts, tools and dependencies.")
    args = parser.parse_args()
    media = args.inputs.expanduser().resolve()
    output = args.output.expanduser().resolve()
    if output in (media/name for name in ORIGINALS):
        parser.error("Choose an output different from both input recordings.")
    try:
        ffmpeg, fonts = preflight(media)
        if args.check:
            print("Pilot inputs, fonts and toolchain are available.")
        else:
            render(ffmpeg, media, output, fonts)
            print(f"Rendered {output}")
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
