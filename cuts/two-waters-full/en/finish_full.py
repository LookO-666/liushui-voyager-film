"""Join the approved opening to four new chapters and mux a continuous 48 kHz soundtrack."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import shutil
import subprocess

HERE=Path(__file__).resolve().parent
BASE=HERE.parents[1]/'two-waters-01-02'
CHAPTERS=[
    (0,'Two Waters on the Golden Record / 金唱片上的两种水'),
    (55,'When notes become a current / 从一颗音，到一股水'),
    (215,'Tracing the rapids / 追溯这段急流'),
    (355,'Hearing from a boat / 宛然坐危舟'),
    (480,'Move the cut / 把剪点往前移'),
    (600,'What remains / 两种水，各自留下了什么'),
]

def srt_time(seconds):
    ms=round(seconds*1000)
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--prefix',type=Path,help='3:35 opening with the matching voice-timed captions')
    p.add_argument('--prefix-audio',type=Path,help='Exact 48 kHz PCM used for this opening')
    p.add_argument('--picture',type=Path,help='505-second new picture master')
    p.add_argument('--captioned-tail',type=Path,help='Reuse the 505-second picture already rendered with these captions')
    p.add_argument('--audio',type=Path,help='505-second new dialogue and music mix')
    p.add_argument('--cues',type=Path,default=HERE/'narration_cues.json')
    p.add_argument('--prefix-cues',type=Path,help='Caption timeline for the opening used in this edition')
    p.add_argument('--base',type=Path,default=BASE)
    p.add_argument('--caption-module',type=Path,help='Optional path to shared finish_english.py')
    p.add_argument('--en-font',default='Segoe UI Semibold')
    p.add_argument('--zh-font',default='Microsoft YaHei')
    p.add_argument('--en-font-file',default='C:/Windows/Fonts/seguisb.ttf')
    p.add_argument('--zh-font-file',default='C:/Windows/Fonts/msyh.ttc')
    p.add_argument('--work',type=Path,required=True)
    p.add_argument('--out',type=Path)
    p.add_argument('--srt',type=Path,help='Also save the complete bilingual captions as editable SRT')
    p.add_argument('--full-ass',type=Path,help='Also save styled captions for a clean, full-length picture')
    p.add_argument('--captions-only',action='store_true',help='Prepare the subtitle files without encoding')
    opts=p.parse_args()
    opts.caption_layout = 'film'
    if not opts.captions_only:
        required = ['prefix', 'prefix_audio', 'audio', 'out']
        if not opts.captioned_tail:
            required.append('picture')
        missing = ['--' + name.replace('_', '-') for name in required if getattr(opts, name) is None]
        if missing:
            p.error('video export requires ' + ', '.join(missing))
    ff=os.environ.get('FFMPEG') or shutil.which('ffmpeg') or r'C:\Program Files (x86)\RainClassroomX\resources\app.asar.unpacked\dist\electron\ffmpeg.exe'
    d=opts.work.resolve();d.mkdir(parents=True,exist_ok=True)
    spec=spec_from_file_location('previous_captions',opts.caption_module or opts.base/'en/finish_english.py')
    cap=module_from_spec(spec);spec.loader.exec_module(cap)
    cues=json.loads(opts.cues.read_text(encoding='utf-8'))['captions']
    relative=[{**c,'start':c['start']-215,'end':c['end']-215} for c in cues]
    (d/'captions.ass').write_text(cap.make_ass(relative,opts,505,False),encoding='utf-8-sig')
    if opts.srt or opts.full_ass:
        opening=json.loads((opts.prefix_cues or HERE/'opening/cues.json').read_text(encoding='utf-8'))['captions']
        all_cues=opening+cues
    if opts.full_ass:
        opts.full_ass.parent.mkdir(parents=True,exist_ok=True)
        opts.full_ass.write_text(cap.make_ass(all_cues,opts,720,True),encoding='utf-8-sig')
    if opts.srt:
        subtitle='\n\n'.join(f"{n}\n{srt_time(c['start'])} --> {srt_time(c['end'])}\n{c['en']}\n{c['zh']}"
                             for n,c in enumerate(all_cues,1))
        opts.srt.parent.mkdir(parents=True,exist_ok=True)
        opts.srt.write_text(subtitle+'\n',encoding='utf-8-sig')
    if opts.captions_only:
        return
    meta=[';FFMETADATA1','title=Two Waters on the Golden Record | 金唱片上的两种水',
          'comment=UCUG 2500 Music of China. Bilingual English and Chinese captions.']
    for (start,title),end in zip(CHAPTERS,[x[0] for x in CHAPTERS[1:]]+[720]):
        meta.extend(('[CHAPTER]','TIMEBASE=1/1000',f'START={start*1000}',f'END={end*1000}','title='+title))
    (d/'film.ffmeta').write_text('\n'.join(meta)+'\n',encoding='utf-8')
    def ffmpeg(*args):
        subprocess.run([ff,'-y','-nostdin','-hide_banner','-loglevel','error',*map(str,args)],cwd=d,check=True)
    # Elementary video is stream-copied for every frame in the approved first two chapters.
    ffmpeg('-i',opts.prefix.resolve(),'-map','0:v:0','-map_chapters','-1','-an','-c:v','copy','-video_track_timescale','15360','head-video.mp4')
    tail=d/'tail-video.mp4'
    if opts.captioned_tail:
        tail=opts.captioned_tail.resolve(strict=True)
    else:
        ffmpeg('-i',opts.picture.resolve(),'-map','0:v:0','-an','-vf','ass=captions.ass','-c:v','libx264',
               '-threads','9','-preset','fast','-crf','16','-profile:v','high','-level:v','4.2','-pix_fmt','yuv420p',
               '-video_track_timescale','15360','-t','505',tail)
    tail_path=tail.as_posix().replace("'","'\\''")
    (d/'visuals.ffconcat').write_text(f"ffconcat version 1.0\nfile head-video.mp4\nduration 215\nfile '{tail_path}'\nduration 505\n",encoding='utf-8')
    opts.out.parent.mkdir(parents=True,exist_ok=True)
    # Concatenate PCM before encoding. This prevents AAC packet padding at the join.
    ffmpeg('-f','concat','-safe','0','-i','visuals.ffconcat','-i',opts.prefix_audio.resolve(),'-i',opts.audio.resolve(),
           '-f','ffmetadata','-i','film.ffmeta','-filter_complex',
           '[1:a]atrim=end_sample=10320000,asetpts=PTS-STARTPTS[a];[2:a]atrim=end_sample=24240000,asetpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=0:a=1[mix]',
           '-map','0:v:0','-map','[mix]','-map_metadata','3','-map_chapters','3','-c:v','copy',
           '-c:a','aac','-b:a','256k','-ar','48000','-ac','2','-metadata:s:a','language=eng',
           '-metadata:s:a:0','title=English and Mandarin | Single narrator','-t','720','-movflags','+faststart',opts.out.resolve())

if __name__=='__main__':
    main()
