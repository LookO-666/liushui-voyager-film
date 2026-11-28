"""Conform the clean 60 fps picture with the final Chinese captions and stereo audio."""
import argparse,json,os,shutil,subprocess,tempfile,unicodedata
from pathlib import Path

def stamp(t):
    n=round(100*t)
    return f'{n//360000}:{n//6000%60:02d}:{n//100%60:02d}.{n%100:02d}'

def wrap(s):
    def width(x): return sum(1 if unicodedata.east_asian_width(c) in 'WF' else .58 for c in x)
    s=s.replace('\\','').replace('{','').replace('}','')
    if width(s)<=33:return s
    cuts=range(1,len(s))
    def cost(i):
        a,b=width(s[:i]),width(s[i:])
        return max(0,max(a,b)-33)*100+abs(a-b)+(-7 if s[i-1] in '，。？；：、' else 0)+(15 if s[i] in '，。？；：、！' else 0)
    i=min(cuts,key=cost)
    return s[:i]+r'\N'+s[i:]

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--picture',type=Path,required=True);p.add_argument('--audio',type=Path,required=True)
    p.add_argument('--cues',type=Path,default=Path(__file__).with_name('cues.json'))
    p.add_argument('--out',type=Path,required=True);p.add_argument('--font',default='Microsoft YaHei')
    o=p.parse_args(); o.out=o.out.resolve();o.out.parent.mkdir(parents=True,exist_ok=True)
    ff=os.getenv('FFMPEG') or shutil.which('ffmpeg') or r'C:\Program Files (x86)\RainClassroomX\resources\app.asar.unpacked\dist\electron\ffmpeg.exe'
    caps=json.loads(o.cues.read_text(encoding='utf-8'))['captions']
    header=f'''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Narration,{o.font},49,&H00E3EEF3,&H00FFFFFF,&H7020150A,&H94100804,0,0,0,0,100,100,1,0,1,1.45,1.3,2,118,118,78,1
Style: Credit,{o.font},26,&H00BAD0D0,&H00FFFFFF,&H8020150A,&H94100804,0,0,0,0,100,100,0.3,0,1,1,0,1,150,118,195,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
'''
    with tempfile.TemporaryDirectory(prefix='waters-finish-') as t:
        directory=Path(t)
        lines=[f'Dialogue: 2,{stamp(c["start"])},{stamp(c["end"])},Narration,,0,0,0,,'+r'{\fad(90,100)}'+wrap(c['text']) for c in caps]
        lines.append(r'Dialogue: 1,0:00:21.05,0:00:28.00,Credit,,0,0,0,,{\fad(300,400)}自然声选录 · NASA  /  Wind, Rain, Surf  /  CC BY-NC')
        (directory/'captions.ass').write_text(header+'\n'.join(lines)+'\n',encoding='utf-8-sig')
        (directory/'chapters.txt').write_text(';FFMETADATA1\ntitle=金唱片上的两种水 · 第一、二节\ncomment=UCUG 2500. Surf excerpt — NASA, Wind, Rain, Surf, CC BY-NC. Sound source: https://soundcloud.com/nasa/wind-rain-surf . Guqin audio supplied by the project team.\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=55000\ntitle=金唱片上的两种水\n[CHAPTER]\nTIMEBASE=1/1000\nSTART=55000\nEND=215000\ntitle=一颗音，什么时候变成一股水？\n',encoding='utf-8')
        result=subprocess.run([ff,'-y','-hide_banner','-loglevel','error','-i',str(o.picture.resolve()),'-i',str(o.audio.resolve()),'-f','ffmetadata','-i','chapters.txt','-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-vf','ass=captions.ass','-c:v','libx264','-threads','9','-preset','fast','-crf','16','-profile:v','high','-level:v','4.2','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-ar','48000','-ac','2','-t','215','-movflags','+faststart',str(o.out)],cwd=directory)
        result.check_returncode()
if __name__=='__main__':main()
