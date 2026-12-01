"""Finish the pitch-driven water and hand inserts over the verified PR #15 master."""
import argparse
import os
from pathlib import Path
import shutil

from finish_silhouettes import finish, render
from replace_performance import digest


BASE_SHA256 = "a3e3b9ba7c26698a8ca7eeac30c8341011a05901d9920343fa1eb2805ad89307"
WINDOWS = ((54, 136), (308, 326), (362, 378), (380, 648), (680, 696), (704, 720))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("master", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--work", type=Path, required=True)
    parser.add_argument("--use-rendered", action="store_true", help="Reuse picture inserts from this revision")
    parser.add_argument("--ffmpeg", default=os.environ.get("FFMPEG") or shutil.which("ffmpeg"))
    args = parser.parse_args()
    source, output, work = (p.resolve() for p in (args.master, args.output, args.work))
    if source == output or not args.ffmpeg or digest(source) != BASE_SHA256:
        parser.error("Supply FFmpeg, the verified PR #15 master and a separate output file")
    work.mkdir(parents=True, exist_ok=True)
    if not args.use_rendered:
        render(work, args.ffmpeg, WINDOWS)
    finish(args.ffmpeg, source, work, output, WINDOWS)


if __name__ == "__main__":
    main()
