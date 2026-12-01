import {history, prepareHistory} from './history.mjs';
import {listening, prepareListening} from './listening.mjs';
import {closing, prepareClosing} from './closing.mjs';

import {preparePitch} from './pitch-playback.mjs';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', {alpha:false});
const fps = 60;
const search = new URLSearchParams(location.search);
const read = async path => {
  const res = await fetch(path);
  if (!res.ok) throw Error(path);
  return res.json();
};
const send = async (path, bytes) => {
  if (!(await fetch(path, {method:'POST', body:bytes})).ok) throw Error(path);
};
const picture = (type,quality) => new Promise((done,fail) =>
  canvas.toBlob(blob => blob ? done(blob) : fail(Error('Canvas frame failed')),type,quality));

async function run() {
  const first=Number(search.get('first')), last=Number(search.get('last'));
  const [peaks,cues]=await Promise.all([read('/peaks.json'),read('/cues.json'),preparePitch()]);
  const shared={peaks,cues};
  await document.fonts.ready;
  if(first<355*fps) await prepareHistory(shared);
  if(first<600*fps && last>355*fps) await prepareListening(shared);
  if(last>600*fps) await prepareClosing(shared);
  const draw = n => {
    const t=n/fps;
    ctx.save();
    ctx.fillStyle='#081119';ctx.fillRect(0,0,1920,1080);
    (t<355?history:t<600?listening:closing)(ctx,t,shared);
    ctx.restore();
  };
  if(search.has('shots')) {
    for (const n of search.get('shots').split(',').map(Number)) {
      draw(n);await send('/shot/'+n,await picture('image/png'));
    }
    await send('/done','shots');return;
  }
  // Keep the finely shaded, rapidly dissolving story shots intact in the picture master.
  const config={codec:'avc1.64002A',width:1920,height:1080,framerate:fps,bitrate:42000000,
                latencyMode:'realtime',avc:{format:'annexb'}};
  const native=search.get('encoder')!=='jpeg' && typeof VideoEncoder!=='undefined' &&
               (await VideoEncoder.isConfigSupported(config)).supported;
  if(native) {
    let chunks=[], error;
    const encoder=new VideoEncoder({
      output(packet){const data=new Uint8Array(packet.byteLength);packet.copyTo(data);chunks.push(data);},
      error(e){error=e;}
    });
    encoder.configure(config);await send('/mode','avc');
    for(let n=first;n<last;n++){
      draw(n);
      const frame=new VideoFrame(canvas,{timestamp:Math.round((n-first)*1e6/fps),duration:Math.round(1e6/fps)});
      encoder.encode(frame,{keyFrame:(n-first)%30===0});frame.close();
      if(encoder.encodeQueueSize>7)await encoder.flush();
      if((n-first+1)%60===0||n+1===last){
        await encoder.flush();if(error)throw error;await send('/video',new Blob(chunks));chunks=[];
      }
    }
    encoder.close();
  } else {
    await send('/mode','jpeg');let frames=[];
    for(let n=first;n<last;n++){
      draw(n);frames.push(await picture('image/jpeg',.984));
      if(frames.length===12||n+1===last){await send('/video',new Blob(frames));frames=[];}
    }
  }
  await send('/done','ok');
}
run().catch(error=>send('/failed',String(error.stack||error)));
