"""Render the four new chapters on the same 1920x1080, 60 fps canvas as the approved opening."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import importlib.util
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
DEFAULT_BASE = HERE.parents[1]/'two-waters-01-02'
FPS = 60
SPLITS = (215,241,265,291,309,331,355,375,390,416,440,461,480,495,515,530,550,573,600,623,646,670,690,705,720)


def ffquote(file):
    return file.resolve().as_posix().replace("'", "'\\''")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',type=Path,default=DEFAULT_BASE)
    p.add_argument('--engine',type=Path,help='Optional path to the shared render_film.py')
    p.add_argument('--data',type=Path,default=HERE/'music_evidence.json')
    p.add_argument('--cues',type=Path,default=HERE/'narration_cues.json')
    p.add_argument('--work',type=Path,required=True)
    p.add_argument('--output',type=Path)
    p.add_argument('--jobs',type=int,default=3)
    p.add_argument('--start',type=int,default=215)
    p.add_argument('--end',type=int,default=720)
    p.add_argument('--shots',help='Comma-separated absolute times in seconds')
    p.add_argument('--resume',action='store_true',help='Reuse completed chunks from an identical source build')
    args=p.parse_args()
    if not 215<=args.start<args.end<=720: p.error('Expect a film interval inside chapters 3–6')
    spec=importlib.util.spec_from_file_location('two_waters_engine',args.engine or args.base/'render_film.py')
    engine=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(engine)
    args.work=args.work.resolve();args.work.mkdir(parents=True,exist_ok=True)
    disc=args.work/'disc_helpers.mjs'
    disc.write_text((args.base/'en/opening_en.mjs').read_text(encoding='utf-8')
                    + '\nexport {createMetal, createLabel};\n',encoding='utf-8')
    args.scene_files={'/'+n:HERE/n for n in ('history.mjs','boya-story.mjs','score-story.mjs','record-story.mjs','performance-hands.mjs',
                                             'listening.mjs','boat-story.mjs','closing.mjs','ripple-story.mjs')}
    args.scene_files.update({'/stage.mjs':HERE/'stage_full.mjs','/opening_en.mjs':disc})
    for name in ('pitch-river.mjs', 'pitch-playback.mjs', 'pitch-tracks.json', 'three-stage.mjs', 'boya-qin-3d.mjs', 'boat-3d.mjs', 'archive-3d.mjs', 'river-3d.mjs'):
        args.scene_files['/'+name]=HERE/name
    args.scene_files['/vendor/three.module.js']=HERE/'vendor/three.module.js'
    args.ffmpeg=engine.existing_binary('FFMPEG',['ffmpeg'],[r'C:\Program Files (x86)\RainClassroomX\resources\app.asar.unpacked\dist\electron\ffmpeg.exe'])
    args.chrome=engine.existing_binary('CHROME',['google-chrome','chromium','msedge'],[
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'])
    args.peaks=args.data.resolve();args.cues=args.cues.resolve()
    args.clean=True;args.encoder='auto'
    if args.shots:
        samples=[round(float(t)*FPS) for t in args.shots.split(',')]
        if min(samples)<215*FPS or max(samples)>=720*FPS: p.error('Still is outside the film')
        args.shots_dir=args.work/'stills';args.shots_dir.mkdir(exist_ok=True)
        engine.run_piece(args,min(samples),max(samples)+1,args.work,samples);return
    if not args.output: p.error('--output is required for a video render')
    points=[args.start]+[t for t in SPLITS if args.start<t<args.end]+[args.end]
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        futures=[pool.submit(engine.run_piece,args,a*FPS,b*FPS,args.work) for a,b in zip(points,points[1:])]
        files=[f.result() for f in futures]
    listing=args.work/'sequence.ffconcat'
    listing.write_text('ffconcat version 1.0\n'+''.join(f"file '{ffquote(s)}'\nduration {b-a}\n" for s,a,b in zip(files,points,points[1:])),encoding='utf-8')
    args.output.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run([args.ffmpeg,'-y','-nostdin','-v','error','-f','concat','-safe','0','-i',str(listing),
                    '-an','-c:v','copy','-t',str(args.end-args.start),'-movflags','+faststart',str(args.output)],check=True)

if __name__=='__main__':
    main()
