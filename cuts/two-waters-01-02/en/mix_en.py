"""Mix English narration with the two-section musical cut and time its paired subtitles.

The recording hash and loudness targets come from the parent cut. The A/B example
uses two adjacent slices at the original speed, and a single continuous slice
for the joined demonstration. Narration stems and word timings live together.
"""
from __future__ import annotations
import argparse, importlib.util, json, math, re, shutil
from pathlib import Path
import numpy as np
from scipy.io import wavfile

HERE=Path(__file__).resolve().parent
FIGURES=[
    ('figure_a',177.600,179.320,261.620,263.340),
    ('figure_b',181.100,183.990,263.340,266.230),
    ('figures_joined',186.400,191.010,261.620,266.230),
    ('coda',209.,215.,261.,267.),
]

def add_bilingual(groups,raw_voice,markers,cue,pcm,lib):
    start=cue['start'];end=start+len(pcm)/lib.FS
    if len(groups)==1:
        return [dict(start=round(start,3),end=round(end,3),en=groups[0]['en'],zh=groups[0]['zh'])]
    def words(s):
        return re.findall(r"[a-z]+|\d+|[^\W\d_]",s.casefold().replace('’',"'"))
    # TTS timestamps are relative to the decoded source. The mix trims quiet beginning
    # and end of each stem, then fits its timing to the allocated slot with atempo.
    levels=lib.envelope(raw_voice,240)
    active=np.flatnonzero(levels>max(.0006,levels.max()*.009))
    raw_start=max(0,active[0]*.005-.045)
    raw_len=len(lib.trim_stem(raw_voice))/lib.FS
    ratio=(end-start)/raw_len
    marks=[(re.sub(r'[^a-z0-9]','',m['word'].lower()),m['t']) for m in markers]
    boundaries=[start];previous_index=0; weights=[max(1,len(words(a['en']))) for a in groups]
    for i,g in enumerate(groups[1:],start=1):
        toks=words(g['en']); target=start+(end-start)*sum(weights[:i])/sum(weights)
        # Pick the best matching beginning of a subsequent spoken phrase.
        candidates=[]
        for k in range(previous_index+1,len(marks)):
            if marks[k][0]!=toks[0]:continue
            position=start+max(0.,marks[k][1]-raw_start)*ratio
            score=-abs(position-target)
            if len(toks)>1 and k+1<len(marks) and marks[k+1][0]==toks[1]:score+=9.
            if len(toks)>2 and k+2<len(marks) and marks[k+2][0]==toks[2]:score+=4.
            candidates.append((score,k,position))
        if candidates:
            _,previous_index,position=max(candidates)
        else:
            level=lib.envelope(pcm,480)
            center=(target-start)*100
            scan=np.arange(max(0,int(center-45)),min(len(level),int(center+46)))
            pos=scan[np.argmin(level[scan]/max(.001,np.max(level))+.08*((scan-center)/45)**2)]
            position=start+pos*.01
        boundaries.append(float(np.clip(position,boundaries[-1]+.55,end-.55*(len(groups)-i))))
    boundaries.append(end)
    return [dict(start=round(boundaries[i],3),end=round(boundaries[i+1],3),en=q['en'],zh=q['zh']) for i,q in enumerate(groups)]

def music_track(src,surf,old,plan,lib):
    if len(surf)<7*lib.FS-24:raise ValueError('The selected surf excerpt is shorter than 7s')
    if len(surf)<7*lib.FS:surf=np.pad(surf,((0,7*lib.FS-len(surf)),(0,0)))
    music=[dict(c) for c in old['music'] if c['id'] not in ['returns','coda']]
    for name,start,end,source_start,source_end in FIGURES:
        music.append(dict(id=name,start=start,end=end,source_start=source_start,source_end=source_end,source='guqin'))
    # Compute from the identical original reference windows, ensuring the same
    # gain even if the new cut introduces a different source peak.
    music_peak=max(float(np.max(np.abs(src[round(c['source_start']*lib.FS):round(c['source_end']*lib.FS)]))) for c in old['music'] if c['source']=='guqin')
    rolling=src[247*lib.FS:277*lib.FS]
    music_gain=min(.84/music_peak,10**(-20./20)/float(np.sqrt(np.mean(rolling**2))))
    surf_gain=min(.80/max(.0001,float(np.max(np.abs(surf)))),10**(-23./20)/max(.0001,float(np.sqrt(np.mean(surf**2)))))
    master=np.zeros((215*lib.FS,2),np.float32)
    for cue in music:
        audio,gain=(surf,surf_gain) if cue['source']=='surf' else (src,music_gain)
        lo=round(cue['source_start']*lib.FS);hi=round(cue['source_end']*lib.FS)
        fades=(.075,.105) if cue['id'] in ('surf','qin_intro','harmonics','rolls') else (.010,.012)
        if cue['id']=='qin_intro' and 'intro_fade_out_seconds' in plan:
            cue['fade_out_seconds']=plan['intro_fade_out_seconds']
            fades=(fades[0],cue['fade_out_seconds'])
        if cue['id']=='coda':fades=(.035,.22)
        lib.write_clip(master,cue['start'],audio[lo:hi]*gain,*fades)
    return master,music,music_gain

def teaching_bed(master,src,cues,lib):
    # Restore the same teaching bed as the Chinese master, ducking to the English voice.
    lo,hi,base=134.8,173.3,239.2;frames=round((hi-lo)*lib.FS)
    bed=src[round(base*lib.FS):round(base*lib.FS)+frames]
    t=lo+np.arange(frames)/lib.FS;duck=np.ones(frames,dtype=np.float32)
    for c in cues:
        if c['end']<lo or c['start']>hi:continue
        attack=np.clip((t-c['start']+.24)/.24,0,1);release=np.clip((c['end']+.42-t)/.42,0,1)
        duck=np.minimum(duck,1.-.7*np.minimum(attack,release))
    bed_gain=10**(-26./20)/max(.0001,float(np.sqrt(np.mean(bed**2))))
    lib.write_clip(master,lo,bed*duck[:,None]*bed_gain,.4,.48)
    return dict(start=lo,end=hi,source_start=base,gain_between_utterances_db=round(20*math.log10(bed_gain),2))

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',type=Path,default=HERE.parent,help='Directory of the Chinese cut audio_build.py and audio_plan.json.')
    p.add_argument('--plan',type=Path,default=HERE/'script_en.json')
    p.add_argument('--voice-dir',type=Path,required=True)
    p.add_argument('--music',type=Path,required=True);p.add_argument('--surf',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True);p.add_argument('--cues',type=Path,default=HERE/'cues_en.json')
    p.add_argument('--ffmpeg',default=shutil.which('ffmpeg'));a=p.parse_args()
    if not a.ffmpeg:p.error('Supply --ffmpeg or install FFmpeg on PATH.')
    spec=importlib.util.spec_from_file_location('audio_base',a.base/'audio_build.py')
    lib=importlib.util.module_from_spec(spec);spec.loader.exec_module(lib)
    import hashlib
    if hashlib.sha256(a.music.read_bytes()).hexdigest()!=lib.MUSIC_SHA256:p.error('Unmatched guqin file hash.')
    old=json.loads((a.base/'audio_plan.json').read_text(encoding='utf-8'))
    plan=json.loads(a.plan.read_text(encoding='utf-8'))
    script=plan['speech']
    src=lib.get_pcm(a.ffmpeg,a.music);surf=lib.get_pcm(a.ffmpeg,a.surf)
    master,music,music_gain=music_track(src,surf,old,plan,lib)
    cues=[];caps=[]
    for v in script:
        stem=a.voice_dir/(v['id']+'.mp3')
        marks=json.loads(stem.with_suffix('.words.json').read_text(encoding='utf-8'))
        raw=lib.get_pcm(a.ffmpeg,stem)
        fitted,ratio=lib.prepare_voice(a.ffmpeg,stem,v['end']-v['start'])
        if ratio>1.23:raise ValueError('Line needs an editorial cut: '+stem.name+' speed '+str(ratio))
        lib.write_clip(master,v['start'],fitted,.006,.022)
        end=round(v['start']+len(fitted)/lib.FS,3)
        cues.append(dict(id=v['id'],start=v['start'],end=end,en=v['en'],zh=v['zh'],duration_fit_ratio=round(ratio,3)))
        caps.extend(add_bilingual(v['parts'],raw,marks,v,fitted,lib))
    underscore=teaching_bed(master,src,cues,lib)
    peak=float(np.max(np.abs(master)))
    if peak>.995:raise ValueError('Peak exceeds headroom')
    a.out.parent.mkdir(parents=True,exist_ok=True);wavfile.write(a.out,lib.FS,np.round(master*32767).astype('<i2'))
    doc=dict(version=1,duration=215,sample_rate=lib.FS,narrator='en-US-AndrewMultilingualNeural',music_source_duration=len(src)/lib.FS,
             source_sha256=lib.MUSIC_SHA256,music=music,speech=cues,captions=caps,pcm_peak_dbfs=round(20*math.log10(peak),2),
             comparison={'source_join':263.340,'joined_film_seam':188.120,'speed':1.0,'gain_db':round(20*math.log10(music_gain),3)},
             narration_underscore=underscore)
    a.cues.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'{len(master)/lib.FS:.3f}s; {len(caps)} bilingual cue pairs; peak {doc["pcm_peak_dbfs"]} dBFS')
if __name__=='__main__':main()
