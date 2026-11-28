"""Synthesize single-narrator English stems and record word-level timings (edge-tts 7.3+)."""
import argparse
import asyncio
import json
import os
from pathlib import Path
import edge_tts

async def synth(script, out, voice, selected, alternate):
    out.mkdir(parents=True, exist_ok=True)
    lines=json.loads(script.read_text(encoding='utf-8'))['speech']
    limit=asyncio.Semaphore(3)
    async def line(cue):
        if selected and cue['id'] not in selected:return
        mp3=out/(cue['id']+'.mp3'); words=out/(cue['id']+'.words.json')
        if mp3.exists() and words.exists() and not alternate:return
        text=cue.get('tts') or cue['en']
        async with limit:
            for attempt in range(4):
                data=bytearray();marks=[]
                try:
                    talk=edge_tts.Communicate(text,voice,rate=cue.get('rate','+0%'),pitch='+0Hz',boundary='WordBoundary',connect_timeout=20,receive_timeout=50)
                    async for msg in talk.stream():
                        if msg['type']=='audio':data.extend(msg['data'])
                        elif msg['type'] in ('WordBoundary','SentenceBoundary'):
                            marks.append({'word':msg['text'],'t':msg['offset']/1e7,'d':msg['duration']/1e7})
                    if len(data)<500 or not marks:raise ValueError('No speech or timings returned')
                    tmp=mp3.with_suffix('.partial');tmp.write_bytes(data);os.replace(tmp,mp3)
                    words.write_text(json.dumps(marks,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
                    print(cue['id'],len(data),marks[-1]['t']+marks[-1]['d'],flush=True)
                    return
                except Exception as ex:
                    if attempt==3:raise
                    print('Retry',cue['id'],type(ex).__name__,flush=True)
                    await asyncio.sleep(attempt+1)
    await asyncio.gather(*(line(cue) for cue in lines))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--plan',type=Path,default=Path(__file__).with_name('script_en.json'));p.add_argument('--output',type=Path,required=True);p.add_argument('--voice',default='en-US-AndrewMultilingualNeural');p.add_argument('--ids',nargs='*');p.add_argument('--force',action='store_true');opt=p.parse_args();asyncio.run(synth(opt.plan,opt.output,opt.voice,set(opt.ids or []),opt.force))
