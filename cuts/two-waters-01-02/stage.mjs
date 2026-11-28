import * as disc from './opening.mjs';
import * as strings from './qin.mjs';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', {alpha:false});
const params = new URLSearchParams(location.search);
const FPS = 60, W=1920, H=1080;
const read = url=>fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.json()});
const post = async (url,body)=>{const r=await fetch(url,{method:'POST',body});if(!r.ok)throw Error(url+' '+r.status)};
const wait = ms=>new Promise(r=>setTimeout(r,ms));
const png = (kind,quality)=>new Promise((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(Error('canvas export failed')),kind,quality));
const sat = x=>Math.max(0,Math.min(1,x));
const ease = x=>{let y=sat(x);return y*y*(3-2*y)};
let shared, captions;

function lineBreak(text,limit) {
  if(ctx.measureText(text).width<=limit)return [text];
  const g=Array.from(text); let mid=Math.floor(g.length/2), best=mid, score=Infinity;
  for(let n=1;n<g.length;n++){
    const a=g.slice(0,n).join(''),b=g.slice(n).join('');
    const w=Math.max(ctx.measureText(a).width,ctx.measureText(b).width);
    const d=Math.abs(n-mid)+( /[，。、？！；：,.?!]/.test(g[n-1]) ? -4 : 0 )+( /[，。、？！；：,.?!]/.test(g[n]) ? 7 : 0 );
    if(w<limit && d<score){best=n;score=d;}
  }
  return [g.slice(0,best).join(''),g.slice(best).join('')];
}

function subtitle(t) {
  const c=captions.find(s=>s.start<=t&&t<s.end);
  if(!c)return;
  ctx.save();
  const alpha=ease((t-c.start)/.12)*ease((c.end-t)/.12);
  const shade=ctx.createLinearGradient(0,866,0,1080);
  shade.addColorStop(0,'rgba(4,10,17,0)');shade.addColorStop(.42,'rgba(4,10,17,.77)');shade.addColorStop(1,'rgba(4,10,17,.92)');
  ctx.globalAlpha=alpha;ctx.fillStyle=shade;ctx.fillRect(0,866,W,214);
  ctx.font='500 43px "Microsoft YaHei","Noto Sans CJK SC","PingFang SC",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f3eee3';
  const lines=lineBreak(c.text,1550);
  lines.forEach((s,i)=>ctx.fillText(s,W/2,lines.length===1?970:(942+54*i)));
  ctx.restore();
}
function draw(n){
  let t=n/FPS;
  ctx.save();ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.fillStyle='#081119';ctx.fillRect(0,0,W,H);
  ctx.save();(t<55?disc.opening:strings.qin)(ctx,t,shared);ctx.restore();
  if(params.get('clean')!=='1')subtitle(t);
  ctx.restore();
}
async function main(){
  const [peaks,cues]=await Promise.all([read('/peaks.json'),read('/cues.json')]);
  shared={peaks,cues,amp:t=>peaks.level[Math.min(peaks.level.length-1,Math.max(0,Math.floor(t*peaks.levelHz)))]||0};
  captions=cues.captions||[];
  const first=Number(params.get('first')),last=Number(params.get('last'));
  await document.fonts.ready; await Promise.all([first<3300&&disc.prepareOpening?.(shared),last>3300&&strings.prepareQin?.(shared)]);
  let shots=params.get('shots');if(shots){
    for(const frame of shots.split(',').map(Number)){draw(frame);await post('/shot/'+frame,await png('image/png'))}
    await post('/done','shots');return;
  }
  let config={codec:'avc1.64002A',width:W,height:H,framerate:FPS,bitrate:12000000,latencyMode:'realtime',avc:{format:'annexb'}};
  let nativeMode=false;
  if(params.get('encoder')!=='jpeg'&&typeof VideoEncoder!=='undefined'){
    try{nativeMode=(await VideoEncoder.isConfigSupported(config)).supported}catch{}
  }
  if(nativeMode){
    let parts=[], err=null;const enc=new VideoEncoder({output(chunk){const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes);parts.push(bytes)},error(e){err=e}});
    enc.configure(config);await post('/mode','avc');
    for(let n=first;n<last;n++){
      draw(n);const f=new VideoFrame(canvas,{timestamp:Math.round((n-first)*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:(n-first)%120===0});f.close();
      if(enc.encodeQueueSize>7){await enc.flush()}
      if((n-first+1)%60===0||n+1===last){await enc.flush();if(err)throw err;await post('/video',new Blob(parts));parts=[];}
    }
    enc.close();
  }else{
    await post('/mode','jpeg');let frames=[];
    for(let n=first;n<last;n++){draw(n);frames.push((await png('image/jpeg',.984)));if(frames.length>=12||n+1===last){await post('/video',new Blob(frames));frames=[]}}
  }
  await post('/done','ok');
}
main().catch(async e=>{await post('/failed',String(e.stack||e))});
