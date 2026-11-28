"""Build the 80-second V3 listening study. Run from any directory."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def find_fonts():
    windows = Path(os.getenv("WINDIR", "C:/Windows")) / "Fonts"
    noto = Path("/usr/share/fonts/opentype/noto")
    mac = Path("/System/Library/Fonts")
    choices = {
        "SERIF": (windows / "STZHONGS.TTF", noto / "NotoSerifCJK-Regular.ttc",
                  mac / "Supplemental/Songti.ttc"),
        "SANS": (windows / "msyh.ttc", noto / "NotoSansCJK-Regular.ttc",
                 mac / "PingFang.ttc", mac / "Supplemental/Songti.ttc"),
        "MONO": (windows / "consola.ttf", Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"),
                 mac / "Menlo.ttc"),
    }
    fonts = {}
    for key, candidates in choices.items():
        override = os.getenv("LIUSHUI_FONT_" + key)
        if override:
            candidates = (Path(override).expanduser(),)
        match = next((p for p in candidates if p.is_file()), None)
        if match is None and key == "MONO":
            match = fonts["SANS"]
        if match is None:
            raise ValueError(f"Set LIUSHUI_FONT_{key} to a CJK font file.")
        fonts[key] = str(match)
    return fonts


def envelope(ffmpeg, music):
    """40 Hz normalized amplitude used by the water treatment and the rewind graphic."""
    import numpy as np
    out = subprocess.run([ffmpeg, "-nostdin", "-v", "error", "-i", str(music),
                          "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True, check=True)
    signal = np.frombuffer(out.stdout, dtype="<f4")
    region = signal[round(388.90*16000):round(420.90*16000)]
    blocks = np.sqrt(np.mean(region.reshape(1280, 400)**2, axis=1))
    return np.round(np.clip(blocks / max(.00001,np.quantile(blocks,.98)),0,1),4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inputs", type=Path, default=ROOT/"local/media")
    parser.add_argument("--output", type=Path, default=ROOT/"local/renders/context-v3.mp4")
    parser.add_argument("--check", action="store_true", help="Check media hashes, fonts and a rendered frame.")
    args = parser.parse_args()
    ffmpeg = shutil.which(os.getenv("FFMPEG") or "ffmpeg")
    if not ffmpeg:
        parser.exit(1, "Set FFMPEG to an ffmpeg executable or install it in PATH.\n")
    try:
        import cv2
        from PIL import ImageFont
        import edit
        import mix_sound
        inputs = args.inputs.expanduser().resolve()
        music = inputs/"liushui.m4a"
        greeting = inputs/"voyager-mandarin.m4a"
        mix_sound.verify_file(music, mix_sound.SHA_MUSIC)
        mix_sound.verify_file(greeting, mix_sound.SHA_ARCHIVE)
        fonts = find_fonts()
        for font in fonts.values():
            ImageFont.truetype(font, 24)
        energy = envelope(ffmpeg,music)
        edit.configure(ffmpeg, fonts, energy)
        if edit.frame(45).shape != (720,1280,3):
            raise ValueError("Unexpected water plate or picture dimensions.")
        if args.check:
            print("V3 inputs, fonts, audio envelope and replay frame verified.")
            return
        output = args.output.expanduser().resolve()
        output.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="v3-",dir=output.parent) as tmp:
            work = Path(tmp)
            wav, picture, finished = (work/n for n in ("sound.wav", "picture.mp4", "mix.mp4"))
            subprocess.run([sys.executable, str(HERE/"mix_sound.py"),"--music",str(music),
                            "--greeting",str(greeting),"--output",str(wav),"--ffmpeg",ffmpeg],
                           check=True)
            edit.render(picture)
            subprocess.run([ffmpeg,"-nostdin","-v","error","-y","-i",str(picture),"-i",str(wav),
                            "-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac",
                            "-b:a","224k","-ar","48000","-movflags","+faststart","-t","80",str(finished)],
                           check=True)
            cap = cv2.VideoCapture(str(finished))
            good = (round(cap.get(cv2.CAP_PROP_FRAME_COUNT)) == 1920 and cap.get(cv2.CAP_PROP_FPS) == 24)
            cap.release()
            if not good:
                raise ValueError("Output did not meet the 1,920-frame / 24 fps target.")
            subprocess.run([ffmpeg, "-v", "error", "-xerror", "-i", str(finished),
                            "-map", "0:v:0","-map", "0:a:0","-f","null","-"], check=True)
            finished.replace(output)
        print(f"V3 ready: {output}")
    except (ImportError, OSError, ValueError, subprocess.CalledProcessError) as ex:
        parser.exit(1, f"{ex}\n")


if __name__ == "__main__":
    main()
