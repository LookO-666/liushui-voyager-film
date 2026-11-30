import {rippleStory} from './ripple-story.mjs';
// The closing disc uses the very same two material layers as the approved opening.
// The assembly script exposes them on its temporary copy of the original module.
import { createMetal, createLabel } from './opening_en.mjs';

const W = 1920, H = 1080, TAU = Math.PI * 2;
const ivory='#f4efdf', gold='#e8c88b', teal='#a3d6cc', smoke='#c1cec9';
const serif='Georgia, "Times New Roman", serif', song='"SimSun", "Noto Serif CJK SC", serif';
const sans='"Segoe UI", "Microsoft YaHei", sans-serif', digits='"Bahnschrift", "Segoe UI", sans-serif';
const clip01=v=>Math.max(0,Math.min(1,v));
const lerp=(a,b,u)=>a+(b-a)*u;
const reveal=(t,a,b)=>{const u=clip01((t-a)/(b-a));return u*u*u*(10+u*(6*u-15));};
const gate=(t,a,b,c,d)=>reveal(t,a,b)*(1-reveal(t,c,d));
let metal, label, background;
const shapes=new Map();
function newSurface(w,h){
  const surface=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
  surface.width=w;surface.height=h;return surface;
}
function glow(c,x,y,rx,ry,inner,outer){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,inner);g.addColorStop(1,outer);
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function makeBackdrop(){
  const s=newSurface(W,H), c=s.getContext('2d');
  const g=c.createLinearGradient(0,0,1500,950);
  g.addColorStop(0,'#111c23');g.addColorStop(.52,'#0c1d23');g.addColorStop(1,'#101b20');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  glow(c,230,728,1120,670,'rgba(18,69,65,.37)','rgba(18,69,65,0)');
  glow(c,1570,390,1120,750,'rgba(75,58,38,.35)','rgba(75,58,38,0)');
  const grain=newSurface(151,151),n=grain.getContext('2d'),p=n.createImageData(151,151);
  let seed=19770820;
  for(let i=0;i<p.data.length;i+=4){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const shade=(seed>>>25)&1?230:16;
    p.data[i]=p.data[i+1]=p.data[i+2]=shade;p.data[i+3]=2+(seed>>>30);
  }
  n.putImageData(p,0,0);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,W,H);
  return s;
}
export function prepareClosing(){
  if(!background)background=makeBackdrop();
  if(!metal)metal=createMetal();
  if(!label)label=createLabel();
}
function alpha(c,a,fn){
  if(a<=.002)return;
  c.save();c.globalAlpha*=a;fn();c.restore();
}
function type(c,txt,x,y,px,color=ivory,family=sans,weight='',align='left'){
  c.font=(weight?weight+' ':'')+px+'px '+family;c.textAlign=align;c.textBaseline='alphabetic';
  c.fillStyle=color;c.fillText(txt,x,y);return c.measureText(txt).width;
}
function rule(c,x,y,xx,yy,col,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=width;c.strokeStyle=col;c.stroke();
}
function dot(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();}
function bilingual(c,en,zh,x,y,size=30,color=smoke,tr=25){
  const w=type(c,en,x,y,size,color,digits);
  const bx=x+w+20;
  rule(c,bx,y-size*.7,bx,y+1,'rgba(201,201,171,.66)',1.1);
  type(c,zh,bx+19,y,tr,color,sans);
}
function numberTime(sec){
  const s=Math.max(0,Math.floor(sec+.0001));
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function waveform(clip,w,h){
  const id=clip.filmStart+':'+w+':'+h;
  if(shapes.has(id))return shapes.get(id);
  const a=clip.rms,b=clip.peak;
  if(!a?.length||!b?.length)throw new Error('Closing requires measured RMS and peak data.');
  const count=Math.min(a.length,Math.ceil(w/1.7));
  const fill=new Path2D(),edge=new Path2D(),middle=new Path2D(),under=[];
  for(let i=0;i<count;i++){
    const begin=Math.floor(i*a.length/count),end=Math.min(a.length,Math.max(begin+1,Math.ceil((i+1)*a.length/count)));
    let energy=0,crest=0;
    for(let j=begin;j<end;j++){energy+=a[j]*a[j];crest=Math.max(crest,b[j]);}
    const rms=Math.sqrt(energy/(end-begin)),px=i*w/(count-1);
    // One display transfer for every waveform. Peaks retain attack detail while
    // the inner trace follows windowed energy, which remains audible after it.
    const high=1.2+h*(.72*Math.pow(crest,.67)+.28*Math.pow(rms,.65));
    const low=1.2+h*.52*Math.pow(rms,.63);
    if(i===0){fill.moveTo(px,-high);edge.moveTo(px,-high);middle.moveTo(px,-low);}
    else{fill.lineTo(px,-high);edge.lineTo(px,-high);middle.lineTo(px,-low);}
    under.push(low);
  }
  for(let i=count-1;i>=0;i--)fill.lineTo(w*i/(count-1),under[i]);
  fill.closePath();const shape={fill,edge,middle};shapes.set(id,shape);return shape;
}
function trace(c,clip,x,y,w,h,progress,col='gold',showFuture=true){
  const shape=waveform(clip,w,h),f=clip01(progress);
  const palette=col==='teal'?['#a7dbce','#669d98','#457f7b']:['#e7c88e','#ac8d59','#897248'];
  c.save();c.translate(x,y);
  rule(c,0,0,w,0,'rgba(205,221,207,.29)',1);
  if(showFuture){
    c.fillStyle='rgba(142,166,158,.14)';c.fill(shape.fill);
    c.strokeStyle='rgba(177,186,169,.37)';c.lineWidth=1;c.stroke(shape.edge);
  }
  if(f>.001){
    c.save();c.beginPath();c.rect(-1,-h-6,w*f+1,h*2+15);c.clip();
    const gr=c.createLinearGradient(0,-h,0,h*.6);
    gr.addColorStop(0,palette[0]);gr.addColorStop(.65,palette[1]);gr.addColorStop(1,palette[2]);
    c.fillStyle=gr;c.fill(shape.fill);
    c.strokeStyle=palette[0];c.lineWidth=1.65;c.stroke(shape.edge);
    c.strokeStyle='rgba(251,240,209,.26)';c.lineWidth=1.0;c.stroke(shape.middle);c.restore();
  }
  c.restore();
}
function guide(c,x,y,w,clip){
  const dur=clip.sourceEnd-clip.sourceStart;
  for(let i=0;i<=Math.floor(dur);i++){
    const xx=x+w*i/dur,major=i%5===0;
    rule(c,xx,y,xx,y+(major?12:5),major?'#9daa9c':'#55645e',major?1.3:1);
  }
  type(c,numberTime(clip.sourceStart),x,y+47,27,smoke,digits);
  type(c,numberTime(clip.sourceEnd),x+w,y+47,27,smoke,digits,'','right');
}
function sweepListen(c,t,clip) {
  const x=154,y=563,w=1604;
  const inward=reveal(t,600,601),leave=1-reveal(t,645.0,647.4);
  alpha(c,leave,()=>rule(c,x,113,x+48,113,gold,2.1));
  alpha(c,inward*leave,()=>{
    bilingual(c,'Flowing Streams','流水',x+67,121,29,gold,26);
    const title=1-reveal(t,613.4,615.25), reframe=reveal(t,615.25,617.1);
    alpha(c,title,()=>{
      type(c,'How long does the rush last this time?',x,245,74,ivory,serif);
      type(c,'急流这一次，回来多久？',x+2,307,46,ivory,song);
    });
    alpha(c,reframe,()=>{
      const pulse=.9+.1*Math.sin((t-612)*.22);
      type(c,'Listening for the return',x,240,53,ivory,serif);
      type(c,'听急流再现',x+2,291,34,'#d4cfab',song);
      rule(c,x,325,x+117*pulse,325,'rgba(220,189,131,.53)',1.6);
    });
    bilingual(c,'Sections VIII–IX','第八至第九段',x,433,31,smoke,26);
    const progress=clip01((t-clip.filmStart)/(clip.filmEnd-clip.filmStart));
    trace(c,clip,x,y,w,124,progress,'gold',true);
    guide(c,x,654,w,clip);
    if(t>=clip.filmStart&&t<=clip.filmEnd){
      const px=x+w*progress,source=lerp(clip.sourceStart,clip.sourceEnd,progress);
      rule(c,px,463,px,645,'rgba(244,220,173,.83)',1.7);dot(c,px,458,4.4,gold);
      const labelX=Math.max(x+38,Math.min(x+w-38,px));
      type(c,numberTime(source),labelX,749,27,gold,digits,'','center');
    }
  });
}
function echoes(c,t,clips){
  const a=gate(t,645.3,647.3,663.5,666.4);
  alpha(c,a,()=>{
    const left=151,rx=774,ww=989,after=reveal(t,653.7,656.1);
    bilingual(c,'Guan Pinghu','管平湖',left,126,29,smoke,24);
    type(c,'余',left,475,233,gold,song);
    alpha(c,after,()=>type(c,'波',left+233,475,200,ivory,song));
    type(c,'In its wake',left+2,555,65,ivory,serif,'italic');
    // Both strips use the same number of pixels per source second.
    const length=clip=>ww*(clip.sourceEnd-clip.sourceStart)/(clips.return.sourceEnd-clips.return.sourceStart);
    const engrave=(clip,cy,en,zh,progress,col)=>{
      bilingual(c,en,zh,rx,cy-82,34,ivory,29);
      trace(c,clip,rx,cy,length(clip),85,progress,col);
      rule(c,rx,cy+32,rx+length(clip),cy+32,'rgba(197,193,166,.44)',1.1);
      type(c,numberTime(clip.sourceStart)+' – '+numberTime(clip.sourceEnd),rx,cy+73,27,smoke,digits);
    };
    engrave(clips.rolls,350,'Section VI','第六段',reveal(t,646.3,650.6),'gold');
    alpha(c,.35+.65*after,()=>engrave(clips.return,626,'Sections VIII–IX','第八至第九段',reveal(t,653.7,658.0),'teal'));
    alpha(c,reveal(t,655.3,658.6),()=>{
      // Approximate envelope of the dense sweep, located by review of this recording.
      const late=clips.return,k=ww/(late.sourceEnd-late.sourceStart);
      const p=rx+(378.6-late.sourceStart)*k,q=rx+(390.6-late.sourceStart)*k;
      rule(c,p,670,q,670,teal,2);rule(c,p,661,p,671,teal,2);rule(c,q,661,q,671,teal,2);
      bilingual(c,'About 12 s','约 12 秒',p,724,26,teal,24);
    });
    rule(c,695,199,695,730,'rgba(173,189,176,.35)',1.3);
  });
}
function disc(c,t){
  const arrive=reveal(t,664.0,670.5),credits=reveal(t,702.9,707.9);
  const cx=lerp(1840,1455,arrive)+credits*245,cy=lerp(502,450,arrive)-credits*45;
  const r=lerp(845,447,arrive)-credits*12,ratio=lerp(.59,.82,arrive);
  const theta=-.32+Math.sin(t*.035)*.022;
  alpha(c,arrive*(1-.43*credits),()=>{
    c.translate(cx,cy);c.rotate(theta);
    c.fillStyle='#684f37';c.beginPath();c.ellipse(0,4.3,r,r*ratio,0,0,TAU);c.fill();
    c.scale(1,ratio);c.drawImage(metal,-r,-r,2*r,2*r);
    c.rotate(-.18+.059*(t-665));c.drawImage(label,-r,-r,2*r,2*r);
  });
}
function turnGroove(c,t){
  const a=gate(t,663.1,664.8,669.4,671.0);
  alpha(c,a,()=>{
    const q=reveal(t,664.0,670.0);
    c.beginPath();
    for(let i=0;i<=140;i++){
      const f=i/140,z=Math.PI*(.92+f*1.15);
      const x=lerp(150+1604*f,1457+451*Math.cos(z),q);
      const y=lerp(618,450+336*Math.sin(z)-40*Math.cos(z),q);
      if(!i)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.strokeStyle='#c6a673';c.lineWidth=1.9;c.stroke();
  });
}
function onRecord(c,t,clips){
  const a=gate(t,666.6,669.3,693.05,694.25);
  alpha(c,a,()=>{
    const x=154;
    bilingual(c,'Voyager · 1977','旅行者号',x,142,31,gold,25);
    type(c,'Two sounds from Earth',x,252,66,ivory,serif);
    type(c,'从地球带走的两种声音',x+1,308,38,smoke,song);
    const surf=clips.surf,qin=clips.qinAnswer;
    const progress=clip=>clip01((t-clip.filmStart)/(clip.filmEnd-clip.filmStart));
    const cursor=(clip,y)=>{
      if(t<clip.filmStart||t>=clip.filmEnd)return;
      const xx=x+53+608*progress(clip);
      rule(c,xx,y-57,xx,y+28,clip===surf?'#c2e1d8':'#f2d7a6',1.4);
    };
    const after=reveal(t,qin.filmStart-1.0,qin.filmStart);
    alpha(c,1-.53*after,()=>{
      type(c,'A',x,411,27,teal,digits,'600');
      bilingual(c,'Surf','海浪',x+53,412,41,ivory,32);
      type(c,numberTime(surf.filmEnd-surf.filmStart),x+660,411,29,teal,digits,'','right');
      trace(c,surf,x+53,493,608,68,progress(surf),'teal');
      cursor(surf,493);
    });
    alpha(c,after,()=>{
      type(c,'B',x,606,27,gold,digits,'600');
      type(c,'流水',x+51,607,50,ivory,song);
      type(c,'Flowing Streams',x+181,606,43,ivory,serif,'italic');
      type(c,numberTime(qin.filmEnd-qin.filmStart),x+660,606,29,gold,digits,'','right');
      trace(c,qin,x+53,684,608,68,progress(qin),'gold');
      cursor(qin,684);
    });
  });
}
function lastQuestion(c,t){
  const a=gate(t,694.25,695.45,703.3,704.85);
  alpha(c,a,()=>{
    const x=151;
    bilingual(c,'Flowing Streams','流水',x,195,32,gold,28);
    type(c,'Where do you first',x,338,78,ivory,serif);
    type(c,'hear water?',x,428,87,ivory,serif);
    type(c,'哪一声，最先让你想到水？',x+1,510,44,smoke,song);
    rule(c,x,586,x+574,586,'rgba(230,195,135,.46)',1.6);
    type(c,'7:37',x,676,62,gold,digits);
  });
}
function credits(c,t,coda){
  const a=reveal(t,704.6,706.1);
  alpha(c,a,()=>{
    c.save();
    const shadow=c.createLinearGradient(0,0,W,0);
    shadow.addColorStop(0,'rgba(8,20,24,.65)');shadow.addColorStop(.63,'rgba(8,20,24,.86)');
    shadow.addColorStop(.82,'rgba(8,20,24,.73)');shadow.addColorStop(1,'rgba(8,20,24,.12)');
    c.fillStyle=shadow;c.fillRect(0,0,W,H);c.restore();
    const lx=146,rx=921;
    bilingual(c,'Sources & credits','资料与片尾署名',lx,119,43,ivory,32);
    rule(c,lx,151,1767,151,'rgba(201,176,126,.69)',1.7);
    const head=(x,en,zh)=>bilingual(c,en,zh,x,218,33,gold,27);
    const row=(x,y,en,zh)=>{
      type(c,en,x,y,34,ivory,serif);type(c,zh,x,y+43,28,smoke,sans);
    };
    head(lx,'Recordings','录音');head(rx,'Scores & reading','琴谱与文献');
    row(lx,293,'Guan Pinghu · Flowing Streams','管平湖演奏 · 古琴曲《流水》');
    row(lx,398,'NASA · Wind, Rain, Surf','海浪节选 · NASA / CC BY-NC');
    row(lx,503,'Classroom comparison recording','课堂比较录音 · 演奏者未详');
    row(rx,293,'Master Lü’s Spring and Autumn Annals','《吕氏春秋·本味》');
    row(rx,398,'Shenqi Mipu (1425) · Tianwenge Qinpu (1876)','《神奇秘谱》 · 《天闻阁琴谱》');
    row(rx,503,'Soundscapes in Chinese Music, pp. 33–34','黄泉锋编《听赏中国音乐》 · 香港大学出版社');
    rule(c,lx,598,1767,598,'rgba(169,185,173,.37)',1.25);
    bilingual(c,'Music of China · UCUG 2500','中国音乐 · 第 2、5 讲',lx,655,31,smoke,26);
    type(c,'NASA / JPL  ·  Voyager Golden Record',rx,654,29,smoke,digits);
    type(c,'旅行者号金唱片 · 声音与音乐目录',rx,692,25,smoke,sans);
    const f=clip01((t-coda.filmStart)/(coda.filmEnd-coda.filmStart));
    trace(c,coda,lx,786,1618,44,f,'gold',false);
    const xx=lx+1618*f;
    alpha(c,1-reveal(t,717.9,719.8),()=>dot(c,xx,786,3.2,gold));
  });
}
export function closing(c,t,shared){
  prepareClosing();
  const clips=shared?.peaks?.clips;
  if(!clips?.return||!clips?.rolls||!clips?.surf||!clips?.qinAnswer||!clips?.coda)
    throw new Error('Missing closing audio evidence');
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(background,0,0);
  if(t<648)sweepListen(c,t,clips.return);
  if(t>645&&t<667)echoes(c,t,clips);
  if(t >= 654 && t < 662.3) rippleStory(c,t);
  if(t>=663){disc(c,t);turnGroove(c,t);onRecord(c,t,clips);lastQuestion(c,t);}
  if(t>704.6)credits(c,t,clips.coda);
  alpha(c,reveal(t,719.12,719.97),()=>{c.fillStyle='#071015';c.fillRect(0,0,W,H);});
  c.restore();
}
