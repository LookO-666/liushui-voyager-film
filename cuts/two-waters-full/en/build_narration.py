"""Render each entire mixed-language utterance in a single pass using one neural actor."""
import argparse
import asyncio
import difflib
import hashlib
import html
import importlib.util
import json
from pathlib import Path
import re
import shutil
import sys
import unicodedata

HERE=Path(__file__).resolve().parent
RATE=48000
WINDOWS=((265,271),(309,325),(390,440),(495,515),(530,562),(611,646),(670,677),(681.1,688.1),(705,720))

def text_for(cue):
    return ' '.join(p['spoken'] for p in cue['parts'])

def fingerprint(text,voice):
    return hashlib.sha256((voice+'\0'+text).encode('utf8')).hexdigest()

def normalized(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s.casefold()) if c.isalnum())

def complete(cue,voice,cache):
    p=cache/cue['id']
    if not (p.with_suffix('.json').is_file() and p.with_suffix('.mp3').is_file()):
        return False
    m=json.loads(p.with_suffix('.json').read_text('utf8'))
    return m['fingerprint']==fingerprint(text_for(cue),voice)

async def synthesize(plan,cache,limit,selection):
    import aiohttp
    import edge_tts
    sem=asyncio.Semaphore(limit)
    voice=plan['voice'];cache.mkdir(parents=True,exist_ok=True)
    async def record(cue):
        if complete(cue,voice,cache):return
        text=text_for(cue);mp3=cache/(cue['id']+'.mp3')
        for n in range(4):
            try:
                async with sem:
                    stream=edge_tts.Communicate(text,voice,rate='+0%',pitch='+0Hz',boundary='WordBoundary',
                        connect_timeout=10,receive_timeout=22,connector=aiohttp.TCPConnector(resolver=aiohttp.ThreadedResolver()))
                    audio=bytearray();words=[]
                    async for piece in stream.stream():
                        if piece['type']=='audio':audio.extend(piece['data'])
                        if piece['type']=='WordBoundary':
                            words.append(dict(word=html.unescape(piece['text']),t=piece['offset']/1e7,d=piece['duration']/1e7))
                if len(audio)<1500 or not words:raise ValueError('Empty utterance')
                expected=''.join(re.findall(r'[\u3400-\u9fff]',text))
                spoken=''.join(re.findall(r'[\u3400-\u9fff]',''.join(w['word'] for w in words)))
                if expected!=spoken:raise ValueError(f'Chinese word timing mismatch {expected!r} {spoken!r}')
                mp3.with_suffix('.tmp').write_bytes(audio);mp3.with_suffix('.tmp').replace(mp3)
                mp3.with_suffix('.json').write_text(json.dumps(dict(voice=voice,input=text,
                    fingerprint=fingerprint(text,voice),words=words),ensure_ascii=False),encoding='utf8')
                print('take',cue['id'],len(audio),flush=True);return
            except Exception as exc:
                print('retry',cue['id'],n,type(exc).__name__,str(exc)[:120],flush=True)
                if n==3:raise
                await asyncio.sleep(1+n)
    out=await asyncio.gather(*(record(c) for c in plan['speech'] if not selection or c['id'] in selection),return_exceptions=True)
    errors=[str(e) for e in out if isinstance(e,BaseException)]
    if errors:raise RuntimeError(errors)

def make_mix(plan,cache,base,ff,output,cues_path):
    import numpy as np
    from scipy.io import wavfile
    spec=importlib.util.spec_from_file_location('audio_build',base/'audio_build.py')
    lib=importlib.util.module_from_spec(spec);spec.loader.exec_module(lib)
    capt=[];spoken=[]; utterances=[]
    track=np.zeros((505*RATE,2),np.float32)
    for cue in plan['speech']:
        if not complete(cue,plan['voice'],cache):raise RuntimeError('No matching take for '+cue['id'])
        f=cache/(cue['id']+'.mp3')
        marks=json.loads(f.with_suffix('.json').read_text('utf8'))['words']
        raw=lib.get_pcm(ff,f)
        env=lib.envelope(raw,240)
        ids=np.flatnonzero(env>max(.0006,float(env.max())*.009))
        lead=max(0,ids[0]*240-round(.045*RATE))/RATE
        original=lib.trim_stem(raw)
        prepared,speed=lib.prepare_voice(ff,f,cue['end']-cue['start'])
        if speed>1.15: raise ValueError(f"Rewrite tight line {cue['id']} (speed {speed:.3f})")
        lib.write_clip(track,cue['start']-215,prepared,.005,.018)
        duration=len(prepared)/RATE
        finish=round(cue['start']+duration,3)
        scale=len(prepared)/len(original)
        def time_at(raw_seconds):return round(min(finish,cue['start']+max(0,raw_seconds-lead)*scale),3)
        expected=[normalized(x['spoken']) for x in cue['parts']]
        known=''.join(normalized(w['word']) for w in marks)
        schedule=[w['t'] for w in marks for _ in normalized(w['word'])]
        aim=''.join(expected)
        matches=difflib.SequenceMatcher(None,aim,known,autojunk=False).get_matching_blocks()
        bounds=[cue['start']];cursor=0
        for part in expected[:-1]:
            cursor+=len(part)
            match=next((b for b in matches if b.size and b.a+b.size>cursor),None)
            if not match:raise ValueError('Unaligned subtitle '+cue['id'])
            pos=match.b+max(0,cursor-match.a)
            bounds.append(time_at(schedule[pos]))
        bounds.append(finish)
        for a,b,p in zip(bounds,bounds[1:],cue['parts']):
            if a>=b:raise ValueError('Subtitle duration '+cue['id'])
            capt.append(dict(start=a,end=b,en=p['en'],zh=p['zh']))
        spoken.append(dict(id=cue['id'],start=cue['start'],end=finish,en=cue['en'],zh=cue['zh'],duration_fit_ratio=round(float(speed),4)))
        utterances.append(dict(cue=cue['id'],start=cue['start'],end=finish,voice=plan['voice'],single_take=f.name,
            words=[dict(word=w['word'],start=time_at(w['t']),end=time_at(w['t']+w['d'])) for w in marks]))
    for a,b in WINDOWS:assert not np.any(track[round((a-215)*RATE):round((b-215)*RATE)])
    output.parent.mkdir(parents=True,exist_ok=True);cues_path.parent.mkdir(parents=True,exist_ok=True)
    wavfile.write(output,RATE,np.round(track*32767).astype('<i2'))
    result=dict(voice=plan['voice'],voices={'en-US':plan['voice'],'zh-CN':plan['voice']},
                time_origin='absolute film seconds',speech=spoken,captions=capt,utterances=utterances)
    cues_path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--plan',type=Path,default=HERE/'narration_plan.json')
    p.add_argument('--cache',type=Path,required=True);p.add_argument('--voice',help='Audition override')
    p.add_argument('--base',type=Path);p.add_argument('--ffmpeg',default=shutil.which('ffmpeg'))
    p.add_argument('--out',type=Path);p.add_argument('--cues',type=Path,default=HERE/'narration_cues.json')
    p.add_argument('--only-synthesize',action='store_true');p.add_argument('--cached',action='store_true')
    p.add_argument('--jobs',type=int,default=3);p.add_argument('--ids',nargs='*')
    o=p.parse_args();plan=json.loads(o.plan.read_text('utf8'))
    if o.voice:plan['voice']=o.voice
    if not o.cached:
        if sys.platform=='win32':asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        asyncio.run(synthesize(plan,o.cache,o.jobs,o.ids))
    if not o.only_synthesize:
        make_mix(plan,o.cache,o.base,o.ffmpeg,o.out,o.cues)
if __name__=='__main__':main()
