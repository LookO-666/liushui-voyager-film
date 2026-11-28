"""Render the English edition using the shared picture engine and its alternate qin scene."""
import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', type=Path, default=HERE.parent,
                        help='Original two-waters-01-02 project containing render_film.py and opening.mjs')
    parser.add_argument('--peaks', type=Path)
    parser.add_argument('--cues', type=Path, default=HERE/'cues_en.json')
    parser.add_argument('--scratch', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=Path('picture_en.mp4'))
    parser.add_argument('--workers', type=int, default=3)
    parser.add_argument('--shots', help='Optional comma-separated times for visual proofing')
    parser.add_argument('--shots-dir', type=Path)
    opts=parser.parse_args()
    opts.scratch.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='en-engine-',dir=opts.scratch) as tmp:
        engine=Path(tmp)
        for name in ('render_film.py','stage.mjs'):
            shutil.copyfile(opts.base/name,engine/name)
        shutil.copyfile(HERE/'opening_en.mjs',engine/'opening.mjs')
        shutil.copyfile(HERE/'qin_en.mjs',engine/'qin.mjs')
        cmd=[sys.executable,'-u',str(engine/'render_film.py'),'--clean',
             '--cues',str(opts.cues.resolve()),'--peaks',str((opts.peaks or HERE/'peaks_en.json').resolve()),
             '--scratch',str((opts.scratch/'parts').resolve()),'--output',str(opts.output.resolve()),
             '--workers',str(opts.workers)]
        if opts.shots:
            cmd.extend(['--shots',opts.shots])
            if opts.shots_dir:cmd.extend(['--shots-dir',str(opts.shots_dir.resolve())])
        subprocess.run(cmd,check=True)

if __name__=='__main__':main()
