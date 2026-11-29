"""Revoice the opening's mixed-language sentences and rebuild its soundtrack."""
from __future__ import annotations
import argparse
import asyncio
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent

async def record(takes,voice,lines):
    import aiohttp
    import edge_tts
    limit=asyncio.Semaphore(2)
    async def one(line):
        async with limit:
            clip=takes/(line['id']+'.mp3')
            markers=clip.with_suffix('.words.json')
            if clip.is_file() and markers.is_file():
                return
            for attempt in range(5):
                try:
                    speech=edge_tts.Communicate(line['tts'],voice,rate='+0%',pitch='+0Hz',
                            boundary='WordBoundary',connect_timeout=12,receive_timeout=25,
                            connector=aiohttp.TCPConnector(resolver=aiohttp.ThreadedResolver()))
                    buf=bytearray();words=[]
                    async for packet in speech.stream():
                        if packet['type']=='audio':
                            buf.extend(packet['data'])
                        elif packet['type']=='WordBoundary':
                            words.append(dict(word=packet['text'],t=packet['offset']/1e7,d=packet['duration']/1e7))
                    cjk=lambda s: ''.join(re.findall(r'[\u3400-\u9fff]',s))
                    if len(buf)<500 or not words or cjk(line['tts'])!=cjk(''.join(x['word'] for x in words)):
                        raise RuntimeError('TTS response omitted speech or Chinese text')
                    clip.write_bytes(buf)
                    markers.write_text(json.dumps(words,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
                    print('Recorded',line['id'],words[-1]['t']+words[-1]['d'],flush=True)
                    return
                except Exception as e:
                    print('Retry',line['id'],type(e).__name__,flush=True)
                    if attempt==4: raise
                    await asyncio.sleep(attempt+1)
    await asyncio.gather(*(one(line) for line in lines))

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',type=Path,required=True,help='Existing cuts/two-waters-01-02 directory.')
    parser.add_argument('--changes',type=Path,default=HERE/'prefix_changes.json')
    parser.add_argument('--takes',type=Path,required=True,help='Whole-sentence recordings for this voice, each with word times.')
    parser.add_argument('--music',type=Path,required=True)
    parser.add_argument('--surf',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--cues',type=Path,required=True)
    parser.add_argument('--ffmpeg',default=shutil.which('ffmpeg'))
    parser.add_argument('--synthesize',action='store_true',help='Synthesize any missing revised takes using edge-tts.')
    args=parser.parse_args()
    if not args.ffmpeg: parser.error('Supply --ffmpeg or install it on the PATH.')
    base=args.base.resolve()
    changes=json.loads(args.changes.read_text(encoding='utf-8'))
    script=json.loads((base/'en/script_en.json').read_text(encoding='utf-8'))
    if 'intro_fade_out_seconds' in changes:
        script['intro_fade_out_seconds']=changes['intro_fade_out_seconds']
    altered={cue['id']:cue for cue in changes['speech']}
    assert set(altered).issubset({cue['id'] for cue in script['speech']})
    for line in script['speech']:
        revised=altered.get(line['id'])
        if revised:
            line.update(revised)
            line['en']=' '.join(p['en'] for p in line['parts'])
            line['zh']=''.join(p['zh'] for p in line['parts'])
    if args.synthesize:
        args.takes.mkdir(parents=True,exist_ok=True)
        if sys.platform=='win32':
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        asyncio.run(record(args.takes,changes['voice'],script['speech']))
    with tempfile.TemporaryDirectory(prefix='voyager-prefix-') as tmp:
        tmp=Path(tmp)
        plan=tmp/'plan.json';plan.write_text(json.dumps(script,ensure_ascii=False),encoding='utf-8')
        subprocess.run([sys.executable,str(base/'en/mix_en.py'),'--base',str(base),'--plan',str(plan),
                        '--voice-dir',str(args.takes.resolve()),'--music',str(args.music.resolve()),'--surf',str(args.surf.resolve()),
                        '--out',str(args.out.resolve()),'--cues',str(args.cues.resolve()),'--ffmpeg',args.ffmpeg],check=True)
        timeline=json.loads(args.cues.read_text(encoding='utf-8'))
        timeline['narrator']=changes['voice']
        timeline['delivery']='One continuous bilingual take per utterance, same narrator for every cue.'
        args.cues.write_text(json.dumps(timeline,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':
    main()
