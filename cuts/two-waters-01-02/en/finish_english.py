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

# For long English cues, keep titles, names and spoken phrases together.
FILM_SECOND_LINES = (
    'with a few soft, widely spaced notes.', 'leaves a clear tone hanging in the air.',
    'The sound itself is gone.', 'puts those sweeping strokes on paper.',
    'playing Flowing Streams.', 'about a musician and the person who understood him.',
    '“Vast and surging, like flowing water.”', 'The player knows he has been understood.',
    'sweeping strokes that Boya played?', 'we need a different kind of evidence: a score.',
    'in a collection called the Shenqi Mipu.', 'a much longer sixth section emerged in Sichuan.',
    'in a collection called the Tianwenge Qinpu.', 'and read across the row.',
    'there is the player’s name:', 'puts the listener in a precarious little boat.',
    'grow dense and then thin out.', "what's the first sound you can pick out again?",
    'before the next begins.', 'into the Chinese idea of yijing.', 'gives the water its shape.',
    'belongs to someone riding those waters.', 'the same stretch of water, where do you find yourself?',
    'but you still carry them into the next sound.', 'a familiar sound brings that memory back.',
    'the sweeping strokes return: gun and fu.', 'the long sweeps drove the music to its crest.',
    'brings that whole current back to mind.', 'of surf breaking on the shore.',
    'made seven strings rise and fall,', "For someone who's never seen this instrument,",
    'might first bring water to mind?',
)

def ass_time(seconds):
    n=round(100*seconds)
    return f'{n//360000}:{n//6000%60:02}:{n//100%60:02}.{n%100:02}'

def safe_text(s):
    return s.replace('\\','').replace('{','').replace('}','').strip()

def typeface(path,size):
    # The measurement is only used to choose a line break. libass renders the real typeface.
    return ImageFont.truetype(str(path),size)

def lines(text, font, width, language, preferred_breaks=()):
    text=safe_text(text)
    if font.getlength(text)<=width:return [text]
    for second in preferred_breaks:
        if text.endswith(' ' + second):
            first = text[:-len(second)].rstrip()
            if max(font.getlength(first), font.getlength(second)) <= width:
                return [first, second]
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
    film = getattr(opt, 'caption_layout', 'archive') == 'film'
    en_size, zh_size = (58, 38) if film else (52, 40)
    ens=typeface(opt.en_font_file,en_size)
    zhs=typeface(opt.zh_font_file,zh_size)
    # ASS colours are AABBGGRR. Both lines have a restrained outline for moving backgrounds.
    en_color, zh_color = ('&H00E5EFF7', '&H00B8C8D5') if film else ('&H00ECF1F5', '&H00CBD8DE')
    rule_style = (
        'Style: CaptionRule,Arial,1,&H005481AE,&H005481AE,&HFF000000,&HFF000000,'
        '0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1\n'
    ) if film else ''
    header=f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: English,{opt.en_font},{en_size},{en_color},&H00FFFFFF,&H4520120A,&H90150D08,0,0,0,0,100,100,0,0,1,1.9,1,5,100,100,0,1
Style: Chinese,{opt.zh_font},{zh_size},{zh_color},&H00FFFFFF,&H4520120A,&H90150D08,0,0,0,0,100,100,0.5,0,1,1.5,1,5,100,100,0,1
Style: Credit,{opt.en_font},27,&H00CCDEDE,&H00FFFFFF,&H8020150A,&H94100804,0,0,0,0,100,100,0,0,1,1,0,1,150,118,204,1
{rule_style}[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
    result=[header.rstrip()]
    prev=0
    for cue in cues:
        t0,t1=cue['start'],cue['end']
        if not prev<=t0<t1<=duration:raise ValueError(f'Caption overlaps or falls outside cut: {cue}')
        prev=t1
        en=lines(cue['en'],ens,1490 if film else 1630,'en',FILM_SECOND_LINES if film else ())
        zh=lines(cue['zh'],zhs,1470 if film else 1640,'zh')
        if len(en)+len(zh)>3:raise ValueError('Split bilingual unit for projection: '+cue['en'])
        if film:
            anchor, x = r'\an4', 128
            zh_top = 998 - (len(zh)-1)*42
            en_top = zh_top - 54 - (len(en)-1)*56
            placed = ([('English', en_top+56*i, s) for i,s in enumerate(en)] +
                      [('Chinese', zh_top+42*i, s) for i,s in enumerate(zh)])
            # Span the bilingual block, extending upwards when either language wraps.
            rule_top = en_top - 27
            rule_height = 1022 - rule_top
            result.append(f'Dialogue: 1,{ass_time(t0)},{ass_time(t1)},CaptionRule,,0,0,0,,'
                          + rf'{{\an7\pos(104,{rule_top})\fad(55,70)\p1}}'
                          + f'm 0 0 l 3 0 3 {rule_height} 0 {rule_height}')
        else:
            anchor, x = '', 960
            placed=([('English',945,en[0]),('Chinese',1006,zh[0])] if len(en)==len(zh)==1 else
                [('English',911+46*i,v) for i,v in enumerate(en)]+[('Chinese',1014-(len(zh)-1-i)*38,v) for i,v in enumerate(zh)])
        for style,y,content in placed:
            result.append(f'Dialogue: 2,{ass_time(t0)},{ass_time(t1)},{style},,0,0,0,,'+
                          f'{{{anchor}\\pos({x},{y})\\fad(55,70)}}'+content)
    if opening_credit:
        result.append(r'Dialogue: 1,0:00:21.05,0:00:28.00,Credit,,0,0,0,,{\fad(300,400)}'
                      + r'{\fn' + opt.zh_font + '}海浪录音' + r'{\rCredit}  /  Surf recording   ·   NASA   ·   Wind, Rain, Surf   ·   CC BY-NC')
    return '\n'.join(result)+'\n'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--picture',type=Path,required=True)
    parser.add_argument('--audio',type=Path,required=True)
    parser.add_argument('--cues',type=Path,default=HERE/'cues_en.json')
    parser.add_argument('--caption-layout',choices=('archive','film'),default='archive',
                        help='Use film for the six-chapter edition, archive for the original two-chapter cut')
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
