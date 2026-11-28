"""Synthesize and align the bilingual narrator, or rebuild it from cached voice takes.

Use edge-tts 7.3+, numpy, scipy, and FFmpeg. All public cue times refer to the
full 12-minute film. The dialogue WAV starts at film time 3:35.
"""
from __future__ import annotations
import argparse
import asyncio
import difflib
import hashlib
import html
import importlib.util
import json
import shutil
import sys
import tempfile
import unicodedata
from pathlib import Path
import numpy as np
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
START, END, RATE = 215, 720, 48000
LISTEN = [(265,271),(309,325),(390,440),(495,515),(530,562),(611,646),(670,677),(705,720)]

def groups(cue, voices):
    runs=[]
    for group,part in enumerate(cue['parts']):
        for chunk in part['read']:
            lang=chunk['lang']
            if not runs or runs[-1]['lang']!=lang:
                runs.append(dict(lang=lang,voice=voices[lang],chunks=[]))
            runs[-1]['chunks'].append((group,chunk.get('spoken',chunk['text'])))
    for i,run in enumerate(runs):
        separator=' ' if run['lang']=='en-US' else ''
        run['input']=separator.join(t for _,t in run['chunks'])
        run['key']=cue['id']+'-'+str(i+1)+'-'+run['lang']
        run['rate']='-1%' if run['lang']=='zh-CN' else '+0%'
    return runs

def identity(run):
    return hashlib.sha256((run['input']+'|'+run['voice']+'|'+run['rate']).encode()).hexdigest()

def ready(out,run):
    base=out/run['key']
    marks=base.with_suffix('.json')
    return ((base.with_suffix('.mp3').is_file() or base.with_suffix('.flac').is_file()) and marks.is_file()
            and json.loads(marks.read_text(encoding='utf8')).get('fingerprint')==identity(run))

async def synthesize(plan,out):
    import edge_tts
    out.mkdir(parents=True,exist_ok=True)
    throttle=asyncio.Semaphore(3)
    async def one(run):
        if ready(out,run):
            return
        path=out/run['key']
        async with throttle:
            for k in range(7):
                try:
                    talk=edge_tts.Communicate(run['input'],run['voice'],rate=run['rate'],
                        pitch='+0Hz',boundary='WordBoundary',connect_timeout=15,receive_timeout=40)
                    data=bytearray(); marks=[]
                    async for m in talk.stream():
                        if m['type']=='audio':data.extend(m['data'])
                        elif m['type']=='WordBoundary':marks.append(dict(word=html.unescape(m['text']),t=m['offset']/1e7,d=m['duration']/1e7))
                    if len(data)<450 or not marks:raise ValueError('No voice or word timing supplied')
                    tmp=path.with_suffix('.partial');tmp.write_bytes(data);tmp.replace(path.with_suffix('.mp3'))
                    path.with_suffix('.json').write_text(json.dumps(dict(fingerprint=identity(run),voice=run['voice'],input=run['input'],words=marks),ensure_ascii=False),encoding='utf8')
                    print('Voice',run['key'],len(data),flush=True)
                    return
                except Exception as exc:
                    if k==6:raise
                    print('retry',run['key'],type(exc).__name__,str(exc)[:100],flush=True)
                    await asyncio.sleep(1+k)
    results=await asyncio.gather(*(one(run) for cue in plan['speech'] for run in groups(cue,plan['voices'])),return_exceptions=True)
    for result in results:
        if isinstance(result,Exception):
            raise result

def normalize(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s.casefold()) if c.isalnum())

def timing_inside_run(run, words):
    # Match boundaries in the actual engine output; dates can be spoken as words.
    heard=''.join(normalize(m['word']) for m in words)
    spans=[]
    for m in words:
        spans.extend([m['t']]*len(normalize(m['word'])))
    texts=[(g,normalize(text)) for g,text in run['chunks']]
    intended=''.join(text for _,text in texts)
    matches=difflib.SequenceMatcher(None,intended,heard,autojunk=False).get_matching_blocks()
    ans=[];pos=0
    for j,(g,text) in enumerate(texts):
        if j==0: ans.append((g,0.0))
        else:
            block=next((b for b in matches if b.a+b.size>pos),None)
            if block is None or not spans:raise ValueError('Cannot time a clause in '+run['key'])
            idx=block.b+max(0,pos-block.a)
            ans.append((g,spans[min(idx,len(spans)-1)]))
        pos+=len(text)
    return ans

def mkparent(path):path.parent.mkdir(parents=True,exist_ok=True);return path

def mix(plan,cache,lib,ff,out_file,cues_file):
    master=np.zeros((RATE*(END-START),2),dtype=np.float32)
    captions=[]; speech=[]; language_cues=[]
    with tempfile.TemporaryDirectory(prefix='flowing-narration-') as tmp:
        for cue in plan['speech']:
            segments=[]; total=0; boundaries={}; langs=[]
            for run in groups(cue,plan['voices']):
                if not ready(cache,run):raise ValueError('Missing voice take '+run['key'])
                path=cache/run['key']
                meta=json.loads(path.with_suffix('.json').read_text(encoding='utf8'))
                source=path.with_suffix('.mp3') if path.with_suffix('.mp3').is_file() else path.with_suffix('.flac')
                raw=lib.get_pcm(ff,source)
                levels=lib.envelope(raw,240)
                audible=np.flatnonzero(levels>max(.0006,float(levels.max())*.009))
                base=max(0,int(audible[0])*240-round(.045*RATE))/RATE
                seg=lib.trim_stem(raw)
                # Match adjacent voices in active RMS at the small handoffs, including
                # short Chinese names, before the cue-level loudness normalization.
                loud=lib.envelope(seg,480)
                voiced=loud[loud>max(loud.max()*.08,.0002)]
                gain=min(.78/max(float(np.max(np.abs(seg))),.001),.11/float(np.sqrt(np.mean(voiced**2))))
                seg*=gain
                for group,when in timing_inside_run(run,meta['words']):
                    boundaries.setdefault(group,total/RATE+max(0.,when-base))
                langs.append((run,total/RATE,(total+len(seg))/RATE))
                segments.append(seg);total+=len(seg)
            joined=np.concatenate(segments)
            p=Path(tmp)/'cue.wav'
            wavfile.write(p,RATE,np.round(joined*32767).astype('<i2'))
            fitted,ratio=lib.prepare_voice(ff,p,cue['end']-cue['start'])
            if ratio>1.13:
                raise ValueError(f"{cue['id']} too fast for its slot ({ratio:.3f}x)")
            # Raw joins already have the standard retained 45 ms lead and 85 ms tail.
            actual_scale=len(fitted)/len(joined)
            end=cue['start']+len(fitted)/RATE
            def film(t):return round(min(end,cue['start']+actual_scale*t),3)
            lib.write_clip(master,cue['start']-START,fitted,.005,.018)
            cut=[cue['start']]+[film(boundaries[i]) for i in range(1,len(cue['parts']))]+[round(end,3)]
            for i,part in enumerate(cue['parts']):
                captions.append(dict(start=cut[i],end=cut[i+1],en=part['en'],zh=part['zh']))
            speech.append(dict(id=cue['id'],start=cue['start'],end=round(end,3),en=cue['en'],zh=cue['zh'],duration_fit_ratio=round(float(ratio),4)))
            language_cues.extend(dict(cue=cue['id'],start=film(a),end=film(b),language=run['lang'],voice=run['voice'],text=run['input']) for run,a,b in langs)
            print(cue['id'],round(end-cue['start'],3),round(float(ratio),3),flush=True)
    for a,b in LISTEN:
        assert not np.any(master[(a-START)*RATE:(b-START)*RATE])
        assert not any(c['start']<b and c['end']>a for c in captions)
    assert all(215<=r['start']<r['end']<=720 for r in captions)
    assert all(a['end']<=b['start'] for a,b in zip(captions,captions[1:]))
    wavfile.write(mkparent(out_file),RATE,np.round(master*32767).astype('<i2'))
    result=dict(voices=plan['voices'],time_origin='absolute film seconds',speech=speech,captions=captions,language_runs=language_cues)
    mkparent(cues_file).write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf8')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--plan',type=Path,default=HERE/'narration_plan.json')
    p.add_argument('--cache',type=Path,required=True)
    p.add_argument('--base',type=Path,required=True,help='Original cut directory containing audio_build.py')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--cues',type=Path,default=HERE/'narration_cues.json')
    p.add_argument('--ffmpeg',default=shutil.which('ffmpeg'))
    p.add_argument('--cached',action='store_true')
    p.add_argument('--only-synthesize',action='store_true')
    a=p.parse_args()
    plan=json.loads(a.plan.read_text(encoding='utf8'))
    if not a.cached:
        if sys.platform=='win32':
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        asyncio.run(synthesize(plan,a.cache))
    if a.only_synthesize:return
    spec=importlib.util.spec_from_file_location('film_audio',a.base/'audio_build.py')
    lib=importlib.util.module_from_spec(spec);spec.loader.exec_module(lib)
    mix(plan,a.cache,lib,a.ffmpeg,a.out,a.cues)

if __name__=='__main__':main()
