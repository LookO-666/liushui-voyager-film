"""Create RMS envelopes for the Canvas scenes from both source recordings."""
import argparse,json,os,shutil,subprocess
from pathlib import Path
import numpy as np

def read_track(ffmpeg,path):
    cmd=[ffmpeg,'-nostdin','-loglevel','error','-i',str(path),'-vn','-ac','1','-ar','12000','-f','f32le','-']
    return np.frombuffer(subprocess.check_output(cmd),dtype='<f4')

def rms_blocks(x,n):
    pos=np.linspace(0,len(x),n+1).astype(int)
    cs=np.r_[0,np.cumsum(x.astype('float64')**2)]
    return np.sqrt(np.maximum(0,np.diff(cs[pos]))/np.maximum(1,np.diff(pos)))

def scaled(a):
    return np.round(np.clip(a/max(1e-7,np.percentile(a,99)),0,1),4).tolist()

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--guqin',type=Path,required=True);p.add_argument('--surf',type=Path,required=True)
    p.add_argument('--cues',type=Path,default=Path(__file__).with_name('cues.json'));p.add_argument('--out',type=Path,required=True)
    o=p.parse_args()
    ff=os.getenv('FFMPEG') or shutil.which('ffmpeg') or r'C:\Program Files (x86)\RainClassroomX\resources\app.asar.unpacked\dist\electron\ffmpeg.exe'
    cues=json.loads(o.cues.read_text(encoding='utf-8'))
    src={'guqin':read_track(ff,o.guqin),'surf':read_track(ff,o.surf)}
    level=np.zeros(round(cues['duration']*30));parts={}
    for c in cues['music']:
        name=c['source']
        a,b=round(c['source_start']*12000),round(c['source_end']*12000)
        clip=src[name][a:b]
        if len(clip)<(b-a)-240:raise ValueError(f'{name} source is too short for {c}')
        parts[c['id']]=scaled(rms_blocks(clip,900))
        l,r=round(c['start']*30),round(c['end']*30)
        level[l:r]=rms_blocks(clip,r-l)
    data={'surf':parts['surf'],'qin':parts['qin_intro'],'full':scaled(rms_blocks(src['guqin'],1800)),
          'sections':{'harm':parts['harmonics'],'rush':parts['rolls'],'replay':parts['returns']},'levelHz':30,'level':scaled(level)}
    o.out.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
if __name__=='__main__':main()
