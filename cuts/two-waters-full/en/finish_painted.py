"""Render the painted-character inserts into the verified PR #14 classroom master."""
import argparse
import os
from pathlib import Path
import shutil

from finish_silhouettes import finish, render
from replace_performance import digest


BASE_SHA256 = "743a5deef8ce735807bcec358dcc9f9ee85d934728ef009c0dfdbe95505a8c52"
# IDR boundaries on the published PR #14 film, including the river's closing reprise.
WINDOWS = ((162, 176), (214, 260), (268, 304), (324, 344),
           (354, 378), (456, 470), (654, 664))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("master", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--work", required=True, type=Path)
    parser.add_argument("--use-rendered", action="store_true", help="Reuse clean inserts from this revision")
    parser.add_argument("--ffmpeg", default=os.environ.get("FFMPEG") or shutil.which("ffmpeg"))
    args = parser.parse_args()
    source, output, work = (p.resolve() for p in (args.master, args.output, args.work))
    if not args.ffmpeg or source == output or digest(source) != BASE_SHA256:
        parser.error("Supply FFmpeg, the published PR #14 master, and a separate output path")
    work.mkdir(parents=True, exist_ok=True)
    if not args.use_rendered:
        render(work, args.ffmpeg, WINDOWS)
    finish(args.ffmpeg, source, work, output, WINDOWS)


if __name__ == "__main__":
    main()
