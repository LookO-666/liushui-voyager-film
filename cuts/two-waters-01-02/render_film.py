"""Render consecutive Canvas scenes with local Chromium, mux the classroom sound master.

Python 3.10+, Chrome/Edge, FFmpeg. Files beside this script: opening.mjs, qin.mjs,
stage.mjs. No external requests. Each browser renders exact frame timestamps offline.
"""
from __future__ import annotations
import argparse
import concurrent.futures
import http.server
import json
import mimetypes
import os
import shutil
import subprocess
import tempfile
import threading
import time
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FPS = 60
FRAME_COUNT = 215 * FPS
NO_WINDOW = getattr(subprocess, 'CREATE_NO_WINDOW', 0)
PAGE = b'<!doctype html><html><meta charset=utf-8><style>*{margin:0}body{background:#081119}canvas{display:block}</style><canvas width=1920 height=1080></canvas><script type=module src="/stage.mjs"></script></html>'

def existing_binary(var, names, defaults):
    for value in [os.environ.get(var), *[shutil.which(name) for name in names], *defaults]:
        if value and Path(value).is_file():
            return str(Path(value).resolve())
    raise RuntimeError('Set ' + var + ' to the executable path.')

def run_piece(opt, first, last, scratch, samples=None):
    label = f'{first:05d}-{last:05d}'
    work = scratch / label
    work.mkdir(parents=True, exist_ok=True)
    target = work/'segment.mp4'
    marker = work/'complete'
    stamp = f'{label}\nframe-clock-{FPS}-v2'
    if not samples:
        if opt.resume and target.is_file() and marker.is_file() and marker.read_text() == stamp:
            return target
        marker.unlink(missing_ok=True)
    raw = work/'movie.h264'
    state = {'encoder':None, 'file':None, 'proc':None, 'error':None, 'bytes':0,'activity':time.monotonic(),'mode':None}
    done = threading.Event()
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *args): pass
        def answer(self, status, data=b'', mime='text/plain'):
            self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.end_headers()
            if data:self.wfile.write(data)
        def do_GET(self):
            path=urllib.parse.urlsplit(self.path).path
            assets={'/stage.mjs':ROOT/'stage.mjs','/opening.mjs':ROOT/'opening.mjs','/qin.mjs':ROOT/'qin.mjs','/peaks.json':opt.peaks,'/cues.json':opt.cues}
            if (ROOT/'qin-base.mjs').is_file():
                for name in ('qin-base.mjs', 'pitch-river.mjs', 'pitch-playback.mjs', 'pitch-tracks.json'):
                    assets['/'+name]=ROOT/name
            assets.update(getattr(opt,'scene_files',{}))
            if path=='/':
                self.answer(200,PAGE,'text/html; charset=utf-8');return
            if path in assets:
                self.answer(200,assets[path].read_bytes(),'application/javascript; charset=utf-8' if path.endswith(('.mjs','.js')) else 'application/json; charset=utf-8');return
            self.answer(404)
        def do_POST(self):
            data=self.rfile.read(int(self.headers.get('Content-Length','0')))
            state['activity']=time.monotonic()
            try:
                if self.path=='/mode':
                    mode=state['mode']=data.decode()
                    if mode=='avc':
                        state['file']=raw.open('wb')
                    elif mode=='jpeg':
                        args=[opt.ffmpeg,'-y','-hide_banner','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',str(FPS),'-i','-','-an','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',str(target)]
                        proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=fflog,creationflags=NO_WINDOW)
                        state['proc']=proc; state['file']=proc.stdin
                    else: raise RuntimeError(mode)
                    print(f'{label} encoder {mode}',flush=True)
                elif self.path=='/video':
                    state['file'].write(data);state['bytes']+=len(data)
                elif self.path.startswith('/shot/'):
                    num=int(self.path.rsplit('/',1)[1]);(opt.shots_dir/f'{num:06d}.png').write_bytes(data)
                elif self.path=='/failed':
                    raise RuntimeError(data.decode(errors='replace'))
                elif self.path=='/done':
                    self.answer(200);done.set();return
                else:self.answer(404);return
                self.answer(200)
            except Exception as e:
                state['error']=repr(e);self.answer(500);done.set()
    with (work/'ffmpeg.log').open('w') as fflog, (work/'browser.log').open('w') as chromelog:
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
        runner=threading.Thread(target=server.serve_forever,daemon=True);runner.start()
        query={'first':first,'last':last,'encoder':opt.encoder,'clean':int(opt.clean)}
        if samples:query['shots']=','.join(map(str,samples))
        url='http://127.0.0.1:'+str(server.server_port)+'/?'+urllib.parse.urlencode(query)
        profile=Path(tempfile.mkdtemp(prefix='chrome-',dir=work))
        args=[opt.chrome,'--headless=new','--no-first-run','--no-sandbox','--disable-background-networking','--disable-extensions','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-breakpad','--mute-audio','--no-default-browser-check','--user-data-dir='+str(profile),url]
        browser=subprocess.Popen(args,stdout=chromelog,stderr=chromelog,creationflags=NO_WINDOW)
        try:
            last_note=time.monotonic()
            while not done.wait(.5):
                if browser.poll() is not None:raise RuntimeError(f'Chromium ended before {label} completed.')
                if time.monotonic()-state['activity']>150:raise RuntimeError('No frames received from '+label)
                if time.monotonic()-last_note>40:
                    print(f'{label}: {state["bytes"]/1048576:.1f} MiB received',flush=True);last_note=time.monotonic()
            if state['error']:raise RuntimeError(state['error'])
        finally:
            if state['file']:state['file'].close()
            if state['proc'] and state['proc'].wait()!=0:state['error']='FFmpeg JPEG encoder failed'
            browser.terminate();server.shutdown();server.server_close()
            try:browser.wait(timeout=5)
            except subprocess.TimeoutExpired:browser.kill()
            shutil.rmtree(profile,ignore_errors=True)
    if state['error']:raise RuntimeError(state['error'])
    if samples:return None
    if state['mode']=='avc':
        # Annex B from the low-latency WebCodecs encoder has one access unit per
        # frame and no MP4 timestamps. Restore the canvas clock before joining shots.
        # Fix the output time base too. Some FFmpeg versions otherwise interpret
        # the raw H.264 demuxer's ticks as MP4 ticks and stretch the shot 20-fold.
        ticks = 60000 // FPS
        clock = f'setts=time_base=1/60000:pts=N*{ticks}:dts=N*{ticks}:duration={ticks}'
        subprocess.run([opt.ffmpeg,'-y','-loglevel','error','-framerate',str(FPS),'-i',str(raw),
                        '-c:v','copy','-bsf:v',clock,'-video_track_timescale','60000',str(target)],check=True)
    marker.write_text(stamp)
    print('Finished '+label,flush=True)
    return target

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cues',type=Path,default=ROOT/'cues.json')
    parser.add_argument('--peaks',type=Path,required=True)
    parser.add_argument('--audio',type=Path)
    parser.add_argument('--output',type=Path,default=Path('two-waters-01-02.mp4'))
    parser.add_argument('--scratch',type=Path,required=True)
    parser.add_argument('--workers',type=int,default=2)
    parser.add_argument('--start',type=int,default=0,help='First frame inclusive')
    parser.add_argument('--end',type=int,default=FRAME_COUNT,help='Last frame exclusive')
    parser.add_argument('--shots',help='Comma-separated seconds, renders only stills')
    parser.add_argument('--shots-dir',type=Path)
    parser.add_argument('--encoder',choices=['auto','jpeg'],default='auto')
    parser.add_argument('--resume',action='store_true')
    parser.add_argument('--clean',action='store_true',help='Render picture only with a clear subtitle lane for final voice-timed captions.')
    opt=parser.parse_args()
    opt.ffmpeg=existing_binary('FFMPEG',['ffmpeg'],[r'C:\Program Files (x86)\RainClassroomX\resources\app.asar.unpacked\dist\electron\ffmpeg.exe'])
    opt.chrome=existing_binary('CHROME',['google-chrome','chromium','msedge'],[r'C:\Program Files\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'])
    opt.scratch=opt.scratch.resolve();opt.scratch.mkdir(parents=True,exist_ok=True)
    if opt.shots:
        opt.shots_dir=(opt.shots_dir or opt.scratch/'stills').resolve();opt.shots_dir.mkdir(parents=True,exist_ok=True)
        samples=[round(float(t)*FPS) for t in opt.shots.split(',')]
        run_piece(opt,min(samples),max(samples)+1,opt.scratch,samples);return
    if not 0<=opt.start<opt.end<=FRAME_COUNT:parser.error('Frame interval is outside the cut.')
    points=[opt.start]+[v*FPS for v in (26,55,78,104,135,154,177,197) if opt.start<v*FPS<opt.end]+[opt.end]
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1,opt.workers)) as pool:
        segments=list(pool.map(lambda p:run_piece(opt,*p,opt.scratch),zip(points,points[1:])))
    listing=opt.scratch/'parts.ffconcat'
    listing.write_text('ffconcat version 1.0\n'+''.join("file '"+s.as_posix().replace("'","'\\''")+"'\n" for s in segments),encoding='utf-8')
    args=[opt.ffmpeg,'-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',str(listing)]
    if opt.audio:
        args+=['-ss',str(opt.start/FPS),'-i',str(opt.audio),'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','256k','-ar','48000','-ac','2']
    else:args+=['-an']
    args+=['-c:v','copy','-t',str((opt.end-opt.start)/FPS),'-movflags','+faststart',str(opt.output.resolve())]
    opt.output.parent.mkdir(parents=True,exist_ok=True);subprocess.run(args,check=True)
if __name__=='__main__':main()
