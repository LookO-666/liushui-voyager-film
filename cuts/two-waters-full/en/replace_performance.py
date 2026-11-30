"""Insert the revised 1956 performance on the PR #12 guqin-fade master.

Render 325–336 with render_tail.py first. The chapter scene is visible from
325.55 to 335.70. The following 18 frames bridge to the original IDR at 336.
This export uses the same NVENC profile and timing as the source master.
"""
import argparse
from fractions import Fraction
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import NamedTemporaryFile, TemporaryDirectory

HERE = Path(__file__).resolve().parent
MASTER = "e3ebf6645906ee00dfd34b8f1e6ac4d4550efbc89a4a0771ef2dbb1bd0eb2d34"
FIRST, LAST, NEXT_IDR = 19533, 20142, 20160


def digest(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def run(ffmpeg, directory, *args):
    return subprocess.run([ffmpeg, "-hide_banner", "-nostdin", "-v", "error", "-y", *map(str, args)],
                          cwd=directory, stdout=subprocess.PIPE, check=True).stdout


def ledger(ffmpeg, directory, path, stream):
    return run(ffmpeg, directory, "-copyts", "-i", path, "-map", stream, "-c", "copy",
               "-avoid_negative_ts", "disabled", "-f", "framehash", "-hash", "sha256", "-").splitlines()


def metadata(ffmpeg, directory, path):
    header, *chapters = run(ffmpeg, directory, "-i", path, "-f", "ffmetadata", "-").decode("utf-8").split("[CHAPTER]")
    result = []
    for part in chapters:
        values = dict(line.split("=", 1) for line in part.strip().splitlines())
        unit = Fraction(values.pop("TIMEBASE"))
        result.append((int(values.pop("START")) * unit, int(values.pop("END")) * unit, values))
    return header, result


def verify(ffmpeg, directory, source, output):
    if ledger(ffmpeg, directory, source, "0:a:0") != ledger(ffmpeg, directory, output, "0:a:0"):
        raise ValueError("AAC packets or timestamps changed")
    if metadata(ffmpeg, directory, source) != metadata(ffmpeg, directory, output):
        raise ValueError("Chapters or file metadata changed")
    old, new = (ledger(ffmpeg, directory, p, "0:v:0") for p in (source, output))
    head = next(i for i, line in enumerate(old) if line.startswith(b"0,"))
    if (len(old) != len(new) or len(old) - head != 43200 or
            old[:head + FIRST] != new[:head + FIRST] or old[head + NEXT_IDR:] != new[head + NEXT_IDR:]):
        raise ValueError("AVC configuration or an original packet outside the repair changed")
    # Decode order inside a rewritten GOP can change. Every original presentation slot must remain.
    stamps = lambda seq: sorted(int(row.split(b",")[2]) for row in seq[head:])
    if stamps(old) != stamps(new):
        raise ValueError("The 60 fps presentation timeline changed")


def export(ffmpeg, source, picture, output):
    source, picture, output = (p.resolve() for p in (source, picture, output))
    if output in (source, picture) or digest(source) != MASTER:
        raise ValueError("Use the PR #12 guqin-fade input and a separate output file")
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix="guqin-picture-") as folder:
        work = Path(folder)
        shutil.copyfile(HERE / "captions-gold.ass", work / "gold.ass")
        encode = ["-c:v", "h264_nvenc", "-preset", "p5", "-tune", "hq", "-rc", "vbr",
                  "-b:v", "0", "-maxrate", "18M", "-bufsize", "36M", "-g", "120",
                  "-profile:v", "high", "-level:v", "4.2", "-pix_fmt", "yuv420p",
                  "-video_track_timescale", "60000", "-map_chapters", "-1"]
        run(ffmpeg, work, "-i", source, "-map", "0:v:0", "-c", "copy", "-map_chapters", "-1",
            "-f", "segment", "-segment_times", "324,336", "-reset_timestamps", "1", "-segment_format", "mp4",
            "-segment_format_options", "video_track_timescale=60000:avoid_negative_ts=disabled", "part%d.mp4")
        # The 93 original packets before the first replacement end on a complete prediction group.
        run(ffmpeg, work, "-i", "part1.mp4", "-map", "0:v:0", "-frames:v", "93", "-c", "copy",
            "-map_chapters", "-1", "-video_track_timescale", "60000", "lead.mp4")
        # ASS timings are on the full film clock. Apply them before returning the shot to local time.
        vf = ("trim=start_frame=33:end_frame=642,settb=1/60000,setpts=(N+19533)*1000,"
              "ass=gold.ass,setpts=N*1000,setsar=1")
        run(ffmpeg, work, "-i", picture, "-map", "0:v:0", "-vf", vf, "-fps_mode", "passthrough",
            "-cq", "17", *encode, "player.mp4")
        run(ffmpeg, work, "-i", "part1.mp4", "-map", "0:v:0",
            "-vf", "trim=start_frame=702:end_frame=720,setpts=PTS-STARTPTS,setsar=1",
            "-cq", "1", "-qmin", "1", "-qmax", "1", "-init_qpI", "1", "-init_qpP", "1",
            "-init_qpB", "1", *encode, "bridge.mp4")
        timeline = [("part0", "324"), ("lead", "1.55"), ("player", "10.15"),
                    ("bridge", "0.30"), ("part2", "384")]
        (work / "picture.ffconcat").write_text("ffconcat version 1.0\n" + "".join(
            f"file {name}.mp4\nduration {duration}\n" for name, duration in timeline), encoding="ascii")
        with NamedTemporaryFile(dir=output.parent, prefix=".performance-", suffix=".mp4", delete=False) as file:
            candidate = Path(file.name)
        try:
            run(ffmpeg, work, "-copyts", "-f", "concat", "-auto_convert", "0", "-i", "picture.ffconcat",
                "-i", source, "-map", "0:v:0", "-map", "1:a:0", "-map_chapters", "1", "-map_metadata", "1",
                "-map_metadata:s:a:0", "1:s:a:0", "-c", "copy", "-video_track_timescale", "60000",
                "-avoid_negative_ts", "disabled", "-movflags", "+faststart", candidate)
            verify(ffmpeg, work, source, candidate)
            os.replace(candidate, output)
        finally:
            candidate.unlink(missing_ok=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("master", type=Path)
    p.add_argument("picture", type=Path, help="Clean 1080p60 render of full-film seconds 325 through 336")
    p.add_argument("output", type=Path)
    p.add_argument("--ffmpeg", default=os.getenv("FFMPEG") or shutil.which("ffmpeg"))
    args = p.parse_args()
    if not args.ffmpeg:
        p.error("Supply FFmpeg with h264_nvenc and libass")
    export(args.ffmpeg, args.master, args.picture, args.output)
