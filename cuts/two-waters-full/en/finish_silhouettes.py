"""Insert the silhouette or three-scene revision into its verified continuous master."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import NamedTemporaryFile, TemporaryDirectory

from replace_performance import digest, ledger, metadata, run


HERE = Path(__file__).resolve().parent
BASE_SHA256 = "9a05c8cbfc06db68d53e7bb36b27d6b761d168505a6293d0160e1d89dd7f8adf"
PR13_SHA256 = "e645e543b4456d4262924bfd01c39d7a7a9cdde1717484000dbae9116915aacc"
FPS = 60
# Each interval starts and ends on an independent picture in its source master.
WINDOWS = ((162, 176), (214, 254), (268, 298), (324, 336), (354, 378), (456, 470))
FOCUS_WINDOWS = ((162, 176), (214, 228), (324, 336))


def sections(start, end):
    if start < 215 < end:
        return [(start, 215), (215, end)]
    return [(start, end)]


def render(work, ffmpeg, windows=WINDOWS):
    for start, end in windows:
        for a, b in sections(start, end):
            output = work / f"clean-{a}-{b}.mp4"
            scratch = work / f"render-{a}"
            if b <= 215:
                command = [HERE.parents[1] / "two-waters-01-02/en/render_english.py",
                           "--full-cut", "--scratch", scratch, "--start", a*FPS, "--end", b*FPS]
            else:
                command = [HERE / "render_tail.py", "--work", scratch, "--start", a, "--end", b]
            subprocess.run([sys.executable, "-u", *map(str, command), "--output", str(output)],
                           env={**os.environ, "FFMPEG": ffmpeg}, check=True)


def playlist(path, items):
    lines = ["ffconcat version 1.0"]
    for file, seconds in items:
        escaped = file.resolve().as_posix().replace("'", "'\\''")
        lines.extend([f"file '{escaped}'", f"duration {seconds}"])
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def verify(ffmpeg, work, source, output, windows=WINDOWS):
    if ledger(ffmpeg, work, source, "0:a:0") != ledger(ffmpeg, work, output, "0:a:0"):
        raise ValueError("Audio packets or timestamps changed")
    if metadata(ffmpeg, work, source) != metadata(ffmpeg, work, output):
        raise ValueError("Chapters or metadata changed")
    old, new = (ledger(ffmpeg, work, file, "0:v:0") for file in (source, output))
    first = next(i for i, line in enumerate(old) if line.startswith(b"0,"))
    if len(old) != len(new) or len(new) - first != 720*FPS or old[:first] != new[:first]:
        raise ValueError("Video configuration or frame count changed")
    old, new = old[first:], new[first:]
    previous = 0
    for start, end in windows:
        if old[previous:start*FPS] != new[previous:start*FPS]:
            raise ValueError(f"Original pictures changed before {start} seconds")
        previous = end*FPS
    if old[previous:] != new[previous:]:
        raise ValueError("Original pictures changed after the last insert")
    def timestamps(rows):
        return sorted(int(row.split(b",")[2]) for row in rows)
    if timestamps(old) != timestamps(new):
        raise ValueError("Video presentation times changed")


def finish(ffmpeg, source, clean, output, windows=WINDOWS):
    with TemporaryDirectory(prefix="silhouette-finish-", dir=clean) as tmp:
        work = Path(tmp)
        shutil.copyfile(HERE / "captions-gold.ass", work / "gold.ass")
        boundaries = [time for pair in windows for time in pair]
        run(ffmpeg, work, "-i", source, "-map", "0:v:0", "-c", "copy", "-map_chapters", "-1",
            "-f", "segment", "-segment_times", ",".join(map(str, boundaries)), "-reset_timestamps", "1",
            "-segment_format", "mp4", "-segment_format_options",
            "video_track_timescale=60000:avoid_negative_ts=disabled", "piece-%02d.mp4")
        timeline = []
        previous = 0
        for i, (start, end) in enumerate(windows):
            timeline.append((work / f"piece-{2*i:02}.mp4", start-previous))
            playlist(work / "clean.ffconcat", [(clean / f"clean-{a}-{b}.mp4", b-a)
                                               for a, b in sections(start, end)])
            replacement = work / f"insert-{start}.mp4"
            # The stored subtitles use the film clock. Restore local time after burning them in.
            filters = f"settb=1/60000,setpts=(N+{start*FPS})*1000,ass=gold.ass,setpts=N*1000,setsar=1"
            run(ffmpeg, work, "-f", "concat", "-safe", "0", "-i", "clean.ffconcat",
                "-map", "0:v:0", "-vf", filters, "-fps_mode", "passthrough", "-c:v", "h264_nvenc",
                "-preset", "p5", "-tune", "hq", "-rc", "vbr", "-cq", "17", "-b:v", "0",
                "-maxrate", "18M", "-bufsize", "36M", "-g", "120", "-profile:v", "high",
                "-level:v", "4.2", "-pix_fmt", "yuv420p", "-video_track_timescale", "60000",
                "-map_chapters", "-1", replacement)
            timeline.append((replacement, end-start))
            previous = end
        if previous < 720:
            timeline.append((work / f"piece-{len(boundaries):02}.mp4", 720-previous))
        playlist(work / "timeline.ffconcat", timeline)
        output.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(dir=output.parent, prefix=".silhouettes-", suffix=".mp4", delete=False) as f:
            candidate = Path(f.name)
        try:
            run(ffmpeg, work, "-copyts", "-f", "concat", "-safe", "0", "-auto_convert", "0",
                "-i", "timeline.ffconcat", "-i", source, "-map", "0:v:0", "-map", "1:a:0",
                "-map_chapters", "1", "-map_metadata", "1", "-map_metadata:s:a:0", "1:s:a:0",
                "-c", "copy", "-video_track_timescale", "60000", "-avoid_negative_ts", "disabled",
                "-movflags", "+faststart", candidate)
            verify(ffmpeg, work, source, candidate, windows)
            os.replace(candidate, output)
        finally:
            candidate.unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("master", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--work", required=True, type=Path)
    parser.add_argument("--use-rendered", action="store_true", help="Use this revision's clean window renders in --work")
    parser.add_argument("--ffmpeg", default=os.environ.get("FFMPEG") or shutil.which("ffmpeg"))
    args = parser.parse_args()
    source, output, work = (p.resolve() for p in (args.master, args.output, args.work))
    windows = {BASE_SHA256: WINDOWS, PR13_SHA256: FOCUS_WINDOWS}.get(digest(source))
    if not args.ffmpeg or source == output or windows is None:
        parser.error("Supply FFmpeg, the natural-performance or PR #13 master, and a separate output file")
    work.mkdir(parents=True, exist_ok=True)
    if not args.use_rendered:
        render(work, args.ffmpeg, windows)
    finish(args.ffmpeg, source, work, output, windows)
