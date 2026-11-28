"""Burn simultaneously visible, voice-timed English and Chinese subtitles and add English sound."""
import argparse
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import ImageFont

HERE=Path(__file__).resolve().parent

def ass_time(seconds):
    n=round(100*seconds)
    return f'{n//360000}:{n//6000%60:02}:{n//100%60:02}.{n%100:02}'

def safe_text(s):
    return s.replace('\\','').replace('{','').replace('}','').strip()

def typeface(path,size):
    # The measurement is only used to choose a line break. libass renders the real typeface.
    return ImageFont.truetype(str(path),size)

def lines(text, font, width, language):
    text=safe_text(text)
    if font.getlength(text)<=width:return [text]
    if language=='en':
        cuts=[i for i,c in enumerate(text) if c==' ']
    else:
        cuts=[i for i in range(1,len(text)) if text[i] not in '，。？！、；：」”']
    if not cuts:raise ValueError('Subtitle cannot be wrapped: '+text)
    def cost(i):
        a,b=text[:i].strip(),text[i:].strip()
        la,lb=font.getlength(a),font.getlength(b)
        return max(0,max(la,lb)-width)*20+abs(la-lb)-(70 if a[-1] in ',，.。;；:：' else 0)
    at=min(cuts,key=cost)
    result=[text[:at].strip(),text[at:].strip()]
    if max(font.getlength(s) for s in result)>width:
        raise ValueError('Split long caption at a narration pause: '+text)
    return result

def make_ass(cues,opt,duration=215,opening_credit=True):
    ens=typeface(opt.en_font_file,52)
    zhs=typeface(opt.zh_font_file,40)
    header=f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: English,{opt.en_font},52,&H00ECF1F5,&H00FFFFFF,&H4520120A,&H90150D08,0,0,0,0,100,100,0,0,1,1.9,1,5,100,100,0,1
Style: Chinese,{opt.zh_font},40,&H00CBD8DE,&H00FFFFFF,&H4520120A,&H90150D08,0,0,0,0,100,100,0.5,0,1,1.5,1,5,100,100,0,1
Style: Credit,{opt.en_font},27,&H00CCDEDE,&H00FFFFFF,&H8020150A,&H94100804,0,0,0,0,100,100,0,0,1,1,0,1,150,118,204,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
    result=[header.rstrip()]
    prev=0
    for cue in cues:
        t0,t1=cue['start'],cue['end']
        if not prev<=t0<t1<=duration:raise ValueError(f'Caption overlaps or falls outside cut: {cue}')
        prev=t1
        en=lines(cue['en'],ens,1630,'en')
        zh=lines(cue['zh'],zhs,1640,'zh')
        if len(en)+len(zh)>3:raise ValueError('Split bilingual unit for projection: '+cue['en'])
        placed=([('English',945,en[0]),('Chinese',1006,zh[0])] if len(en)==len(zh)==1 else
                [('English',911+46*i,v) for i,v in enumerate(en)]+[('Chinese',1014-(len(zh)-1-i)*38,v) for i,v in enumerate(zh)])
        for style,y,content in placed:
            result.append(f'Dialogue: 2,{ass_time(t0)},{ass_time(t1)},{style},,0,0,0,,'+
                          f'{{\\pos(960,{y})\\fad(55,70)}}'+content)
    if opening_credit:
        result.append(r'Dialogue: 1,0:00:21.05,0:00:28.00,Credit,,0,0,0,,{\fad(300,400)}'
                      + r'{\fn' + opt.zh_font + '}海浪录音' + r'{\rCredit}  /  Surf recording   ·   NASA   ·   Wind, Rain, Surf   ·   CC BY-NC')
    return '\n'.join(result)+'\n'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--picture',type=Path,required=True)
    parser.add_argument('--audio',type=Path,required=True)
    parser.add_argument('--cues',type=Path,default=HERE/'cues_en.json')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--en-font',default='Segoe UI Semibold');parser.add_argument('--zh-font',default='Microsoft YaHei')
    parser.add_argument('--en-font-file',default='C:/Windows/Fonts/seguisb.ttf')
    parser.add_argument('--zh-font-file',default='C:/Windows/Fonts/msyh.ttc')
    o=parser.parse_args()
    o.out=o.out.resolve();o.out.parent.mkdir(parents=True,exist_ok=True)
    ff=os.getenv('FFMPEG') or shutil.which('ffmpeg') or r'C:\Program Files (x86)\RainClassroomX\resources\app.asar.unpacked\dist\electron\ffmpeg.exe'
    cues=json.loads(o.cues.read_text(encoding='utf-8'))
    ass=make_ass(cues['captions'],o)
    with tempfile.TemporaryDirectory(prefix='en-bilingual-cut-') as tmp:
        d=Path(tmp)
        (d/'captions.ass').write_text(ass,encoding='utf-8-sig')
        (d/'meta.txt').write_text(
            ';FFMETADATA1\ntitle=Two Waters on the Golden Record | 金唱片上的两种水\n'
            'comment=English narration with bilingual graphics and captions. NASA, Wind, Rain, Surf, '
            'CC BY-NC (https://soundcloud.com/nasa/wind-rain-surf). Guqin recording supplied by the project team.\n'
            '[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=55000\ntitle=Two Waters on the Golden Record / 金唱片上的两种水\n'
            '[CHAPTER]\nTIMEBASE=1/1000\nSTART=55000\nEND=215000\ntitle=When Do Individual Notes Become a Current? / 从一颗音，到一股水\n',
            encoding='utf-8')
        subprocess.run([ff,'-y','-nostdin','-hide_banner','-loglevel','error','-i',str(o.picture.resolve()),
                        '-i',str(o.audio.resolve()),'-f','ffmetadata','-i','meta.txt','-map','0:v:0','-map','1:a:0',
                        '-map_metadata','2','-map_chapters','2','-metadata:s:a:0','language=eng','-metadata:s:a:0','title=English narration',
                        '-vf','ass=captions.ass','-c:v','libx264','-threads','9','-preset','fast','-crf','16','-profile:v','high',
                        '-level:v','4.2','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-ar','48000','-ac','2',
                        '-t','215','-movflags','+faststart',str(o.out)],cwd=d,check=True)

if __name__=='__main__':main()
