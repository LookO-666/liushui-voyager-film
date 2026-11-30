import {boatStory} from './boat-story.mjs';
// Chapters 4 and 5. Coordinates and times refer to the 1080p full-film master.
// All signal traces are built once from the decoded recordings. Both comparison
// passes read one envelope on a fixed source clock at exactly 45 screen pixels/s.
const W=1920, H=1080, TAU=2*Math.PI;
const paper='#eee8da', soft='#c5d2ca', dim='#a3b5b1', gold='#e0bd82', jade='#93cfc1';
const roman='Georgia, "Times New Roman", serif', song='"SimSun", "Songti SC", serif';
const latin='"Segoe UI", Arial, sans-serif', cn='"Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const mono='"Consolas", "Courier New", monospace';
const clamp=x=>Math.min(1,Math.max(0,x));
const lerp=(a,b,v)=>a+(b-a)*v;
const smooth=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const visible=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
const scene={};

function layer(w,h){const x=document.createElement('canvas');x.width=w;x.height=h;return x}
function grad(c,x,y,u,v,pairs){const g=c.createLinearGradient(x,y,u,v);for(const [n,color] of pairs)g.addColorStop(n,color);return g}
function random(seed){let s=seed;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function atAlpha(c,a,fn){if(a<.002)return;c.save();c.globalAlpha*=Math.min(1,a);fn();c.restore()}
function line(c,x1,y1,x2,y2,color,width=1){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function dot(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
function text(c,s,x,y,size,face,color=paper,align='left',weight=400){c.font=weight+' '+size+'px '+face;c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(s,x,y);return c.measureText(s).width}
function pair(c,en,zh,x,y,s=26,z=23,fg=soft){
  const w=text(c,en,x,y,s,latin,fg);const bar=x+w+15;
  line(c,bar,y-s*.69,bar,y-1,'rgba(200,190,155,.5)',1.2);
  text(c,zh,bar+15,y,z,cn,dim);
}
function eyebrow(c,en,zh){line(c,150,99,184,99,gold,2);pair(c,en,zh,201,108,24,22)}
function headline(c,en,zh){text(c,en,146,202,66,roman);text(c,zh,150,257,38,song,soft)}
function clock(sec,decimals=false){
  const rounded=Math.round(sec*(decimals?10:1)), base=decimals?Math.floor(rounded/10):rounded;
  return String(Math.floor(base/60)).padStart(2,'0')+':'+String(base%60).padStart(2,'0')+(decimals?'.'+rounded%10:'');
}
function background(){
  const out=layer(W,H),c=out.getContext('2d');c.fillStyle='#0b151d';c.fillRect(0,0,W,H);
  let g=c.createRadialGradient(1340,424,10,1250,402,1100);
  g.addColorStop(0,'#1b343a');g.addColorStop(.52,'#142830');g.addColorStop(1,'#0a141d');c.fillStyle=g;c.fillRect(0,0,W,H);
  const noise=random(873);for(let i=0;i<17800;i++){const x=noise()*W,y=noise()*H;c.fillStyle=noise()<.55?'rgba(197,203,174,.031)':'rgba(1,8,12,.069)';c.fillRect(x,y,.35+noise()*1.05,.45+noise()*1.3)}
  c.fillStyle=grad(c,0,525,0,H,[[0,'rgba(5,13,19,0)'],[1,'rgba(4,12,19,.84)']]);c.fillRect(0,460,W,H-460);return out;
}
function makeHull(){
  const out=layer(720,282),c=out.getContext('2d');c.translate(40,26);
  const hull=new Path2D('M16 130 C47 135 69 130 105 120 C181 136 230 146 313 144 C426 142 523 109 607 55 Q623 47 644 22 C637 57 628 81 609 101 C538 174 418 200 312 201 C202 202 111 185 59 161 Q32 151 16 130 Z');
  c.save();c.fillStyle=grad(c,0,80,0,205,[[0,'#8c7453'],[.22,'#746345'],[.61,'#4c5146'],[1,'#253334']]);c.fill(hull);c.clip(hull);
  const rnd=random(376);for(let i=0;i<1300;i++){
    const x=rnd()*650,y=88+rnd()*126,l=3+rnd()*32;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+l*.5,y+(.55-x/660)*2.5,x+l,y+(.48-x/650)*4);
    c.strokeStyle=i%3?'rgba(218,197,150,.15)':'rgba(16,25,25,.32)';c.lineWidth=.5+rnd()*.8;c.stroke();
  }
  for(let i=0;i<7;i++){const dy=i*8;c.beginPath();c.moveTo(12,112+dy);c.bezierCurveTo(160,168+dy,405,215+dy,647,35+dy);
    c.strokeStyle=i%2?'#46524a':'#ad9671';c.lineWidth=i%2?1.8:1;c.stroke()}
  c.restore();c.strokeStyle='#bb9f72';c.lineWidth=2.5;c.stroke(hull);
  const inside=new Path2D('M17 129 C100 108 192 99 303 95 C447 86 553 69 642 23 C585 91 488 146 337 158 C208 170 85 153 17 129 Z');
  c.fillStyle=grad(c,0,82,0,162,[[0,'#5c614f'],[.55,'#383f38'],[1,'#2a3431']]);c.fill(inside);
  c.save();c.clip(inside);
  for(let i=0;i<11;i++){const x=55+i*50;c.beginPath();c.moveTo(x,78);c.quadraticCurveTo(x-15,127,x+7,176);c.strokeStyle='#816e4e';c.lineWidth=5;c.stroke();c.strokeStyle='#b29a6d';c.lineWidth=1;c.stroke()}
  for(let i=0;i<7;i++){c.beginPath();c.moveTo(0,121+i*4);c.bezierCurveTo(205,96+i*8,423,121+i*6,660,22+i*4);c.strokeStyle='rgba(169,148,108,.38)';c.lineWidth=.9;c.stroke()}
  for(const [x,y,dx] of [[156,108,-23],[334,94,-18],[459,80,-12]]){
    const b=new Path2D();b.moveTo(x,y);b.lineTo(x+17,y-2);b.lineTo(x+dx+20,174);b.lineTo(x+dx,174);b.closePath();
    c.fillStyle='#928164';c.fill(b);c.strokeStyle='#c3ad86';c.lineWidth=1;c.stroke(b);
  }c.restore();
  c.strokeStyle='#d2b785';c.lineWidth=3.4;c.stroke(inside);c.strokeStyle='rgba(238,220,165,.48)';c.lineWidth=1;c.stroke(inside);
  for(const [x,y] of [[48,132],[100,146],[163,156],[215,162],[304,165],[397,154],[509,123],[602,80]]){dot(c,x,y,2.4,'#50483d');dot(c,x-.6,y-.8,.9,'#c9b489')}
  return out;
}
function waveTile(){
  const out=layer(1536,354),c=out.getContext('2d'),rnd=random(134);
  for(let i=0;i<430;i++){
    const y=8+rnd()*330, start=rnd()*1536, len=10+rnd()**2*195, h=2+rnd()*6, phase=rnd()*TAU;
    const color=rnd()<.5?'rgba(120,174,163,'+(.04+rnd()*.22)+')':'rgba(147,177,160,'+(.025+rnd()*.13)+')';
    function draw(x){c.beginPath();for(let j=0;j<=8;j++){const u=j/8,xx=x+len*u,yy=y+h*Math.sin(phase+u*2.7)+u*4;j?c.lineTo(xx,yy):c.moveTo(xx,yy)}
      c.strokeStyle=color;c.lineWidth=.6+rnd()*.45;c.stroke()}
    draw(start);if(start+len>1536)draw(start-1536);
  }
  return out;
}
function featheredWater(){
  const mask=layer(1220,535),m=mask.getContext('2d');
  m.fillStyle=grad(m,0,0,mask.width,0,[[0,'transparent'],[.18,'#000'],[.86,'#000'],[1,'transparent']]);m.fillRect(0,0,mask.width,mask.height);
  m.globalCompositeOperation='destination-in';
  m.fillStyle=grad(m,0,0,0,mask.height,[[0,'transparent'],[.17,'#000'],[.65,'#000'],[1,'transparent']]);m.fillRect(0,0,mask.width,mask.height);
  return mask;
}
function boat(screen,t){
  const field=scene.boatField,c=field.getContext('2d');
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,field.width,field.height);c.translate(-605,-270);
  const phase=t-355, drift=phase*18%1536, tilt=.017*Math.sin(phase*.87)+.012*Math.sin(phase*1.63);
  c.save();c.beginPath();c.rect(616,277,1194,510);c.clip();
  for(let pass=0;pass<2;pass++){
    c.save();c.globalAlpha*=pass?.66:.76;c.translate(0,pass?70:0);
    c.drawImage(scene.wave,571-drift,420);c.drawImage(scene.wave,571-drift+1536,420);c.restore();
  }
  for(let j=0;j<16;j++){
    c.beginPath();for(let k=0;k<=53;k++){
      const u=k/53,x=770+u*1018;
      const yy=547+j*6+Math.sin(u*12.8+phase*.86+j*.15)*(4.3+j*.20)+Math.sin(u*5.2-phase*.38+j*.21)*5;
      k?c.lineTo(x,yy):c.moveTo(x,yy);
    }
    c.strokeStyle='rgba(143,192,178,'+(.15*(1-j/19))+')';c.lineWidth=j%4?1:1.6;c.stroke();
  }
  c.save();const x=1314+6*Math.sin(phase*.36), y=518+7*Math.sin(phase*.87);
  c.translate(x,y);c.rotate(tilt-.046);let z=1.06-.035*smooth(t,355,369);c.scale(z,z);
  c.drawImage(scene.hull,-349,-146);
  // The reflection breaks at the waterline; a few horizontal fragments carry the outline.
  for(let i=0;i<11;i++){c.save();c.globalAlpha*=.12*(1-i/12);const sy=203-i*4;
    c.drawImage(scene.hull,41,sy,653,3,-307+4*Math.sin(phase*1.04+i*.53),62+i*4,653,1.2);c.restore()}
  c.restore();
  c.restore();
  c.setTransform(1,0,0,1,0,0);c.save();c.globalCompositeOperation='destination-in';c.drawImage(scene.waterMask,0,0);c.restore();
  screen.drawImage(field,605,270);
}
function splitQuote(c,t){
  const a=smooth(t,356,362);
  atAlpha(c,a,()=>{text(c,'宛然坐',150,479,107,song,paper);const offset=c.measureText('宛然坐').width;
    text(c,'危舟',150+offset,479,107,song,lerpColor(paper,gold,smooth(t,364,367)));
    line(c,154+offset,503,154+offset+205*smooth(t,364.2,367.6),503,'rgba(222,189,134,.6)',1.8);
    text(c,'“As if seated in a boat in peril.”',153,568,44,roman,soft);
    pair(c,'Collected Writings on the Qin','《琴学丛书》',155,644,25,23);
  });
}
function lerpColor(a,b,s){return 'rgb('+[1,3,5].map(k=>Math.round(lerp(parseInt(a.slice(k,k+2),16),parseInt(b.slice(k,k+2),16),s))).join(',')+')'}
function signalPath(samples,from,to,w,height,peak){
  const shape=new Path2D(),n=Math.min(Math.min(1960,Math.ceil(w*1.45)),Math.max(2,to-from));
  const levels=new Float32Array(n+1);for(let i=0;i<=n;i++){const j=Math.min(samples.length-1,Math.max(0,Math.round(from+(to-from)*i/n)));
    levels[i]=height*(.69*Math.sqrt(Math.min(1,Math.max(0,samples[j]||0)))+.31*Math.min(1,peak?.[j]??samples[j]??0));}
  shape.moveTo(0,0);for(let i=0;i<=n;i++)shape.lineTo(i*w/n,-levels[i]);for(let i=n;i>=0;i--)shape.lineTo(i*w/n,levels[i]*.63);
  shape.closePath();return shape;
}
function paintPath(c,shape,x,y,color,lo=0,hi=2000){
  if(hi<=lo)return;c.save();c.translate(x,y);c.beginPath();c.rect(lo,-245,hi-lo,520);c.clip();c.fillStyle=color;c.fill(shape);c.restore();
}
function spectrumSheet(spec){
  if(!spec?.columns?.length)return null;
  const width=spec.columns.length,bands=spec.bands, out=layer(width,bands);
  const c=out.getContext('2d'),data=c.createImageData(width,bands);
  for(let i=0;i<width;i++)for(let k=0;k<bands;k++){
    const v=spec.columns[i][k]/255,index=((bands-k-1)*width+i)*4;
    data.data[index]=Math.floor(80+143*v);data.data[index+1]=Math.floor(140+73*v);
    data.data[index+2]=Math.floor(141+46*v);data.data[index+3]=Math.floor(210*(v**2.15));
  }c.putImageData(data,0,0);return out;
}
const SX=152,SW=1616, BOOKY=528;
function rail(c,x,y,w,n){line(c,x,y,x+w,y,'rgba(183,201,183,.32)',1);for(let i=0;i<=n;i++){const xx=x+w*i/n;
  line(c,xx,y,xx,y+(i%5?6:15),i%5?'rgba(177,194,187,.28)':'rgba(196,202,177,.62)',i%5?1:1.3);}}
function cursor(c,x,y1,y2,color){line(c,x,y1,x,y2,color,1.7);dot(c,x,y1,4,color)}
function soundBook(c,t,clip){
  const elapsed=Math.max(0,Math.min(50,t-390)),u=elapsed/50;
  const w=SW*u,xp=SX+w;
  const evidence=smooth(t,439.8,442);
  const listenOpacity=lerp(1,.60,smooth(t,396.5,401))+.27*evidence;
  const y=BOOKY+56*smooth(t,441,452);
  atAlpha(c,listenOpacity,()=>{
    if(scene.spectrum&&w>.2){c.save();c.beginPath();c.rect(SX,y-176,w,154);c.clip();c.imageSmoothingEnabled=true;
      c.drawImage(scene.spectrum,SX,y-176,SW,154);c.restore()}
    line(c,SX,y,SX+SW,y,'rgba(174,196,174,.22)',1);
    paintPath(c,scene.longWave,SX,y,jade,0,w);
    if(w>1){paintPath(c,scene.longWave,SX,y,'#e8ddba',Math.max(0,w-13),w)}
    const axis=y+62;rail(c,SX,axis,SW,50);
    text(c,clock(clip.sourceStart,true),SX,axis+52,22,mono,dim);
    text(c,clock(clip.sourceEnd,true),SX+SW,axis+52,22,mono,dim,'right');
    if(elapsed>.025&&elapsed<49.999){
      cursor(c,xp,y-196,y+40,gold);
      text(c,clock(clip.sourceStart+elapsed,true),Math.max(SX+58,Math.min(SX+SW-58,xp)),y-215,26,mono,gold,'center');
    }
    if(t<441){atAlpha(c,1-smooth(t,395,400),()=>{pair(c,'Time in the recording','原录时码',SX,axis+104,23,21)})}
  });
}
function fourth(c,t,clip){
  const plate=1-smooth(t,375,388.8);
  atAlpha(c,plate,()=>boat(c,t));
  atAlpha(c,1-smooth(t,373.8,377.5),()=>{
    eyebrow(c,'A listener in the current','听者与水势');
    headline(c,'Where does listening place you?','听着琴声，人会觉得自己在哪里？');splitQuote(c,t);
  });
  const before=visible(t,374.0,378.2,393.4,399);
  atAlpha(c,before,()=>{
    eyebrow(c,'Flowing Streams · Guan Pinghu','《流水》· 管平湖');
    headline(c,'Listen past the rush.','急流过去，最先听清的是什么？');
  });
  atAlpha(c,smooth(t,380,390),()=>soundBook(c,t,clip));
  atAlpha(c,visible(t,398,401,435,439),()=>{
    pair(c,'Flowing Streams','流水',SX,176,29,26);
  });
  atAlpha(c,visible(t,440,441.7,448,449),()=>{
    eyebrow(c,'Hearing the change','重听这一处变化');
    headline(c,'Space opens between the notes.','拨弦疏开，泛音重新浮现。');
  });
  atAlpha(c,smooth(t,449,450.5),()=>{
    eyebrow(c,'Listening and imagining','聆听与想象');
    const gap=smooth(t,456.0,459.7),r=lerp(812,1115,gap);
    text(c,'意境',146,223,96,song,paper);text(c,'Yijing',363,218,47,roman,gold);
    atAlpha(c,1-smooth(t,455.8,459.2),()=>{pair(c,'Scene and feeling','景与情',155,303,33,30)});
    atAlpha(c,gap,()=>{
      text(c,'景',155,352,83,song,jade);text(c,'What the sound shapes',254,316,36,roman,paper);
      text(c,'琴声里的疏密',256,359,26,cn,dim);
      line(c,735,322,r-47,322,'rgba(209,191,150,.55)',1.15);
      text(c,'情',r,352,81,song,gold);text(c,'Where it puts the listener',r+102,316,35,roman,paper);
      text(c,'听者身在危舟',r+104,359,26,cn,dim);
    });
  });
  const annotated=smooth(t,440.25,442.7);
  atAlpha(c,annotated,()=>{
    // Each bracket spans a real 6.8-second replay taken from the long excerpt.
    // The change between them is gradual, so neither edge is used as a section boundary.
    const marker=(sourceTime,filmTime,en,zh,col)=>{
      const sec=sourceTime-clip.sourceStart, x=SX+SW*sec/50, width=SW*6.8/50;
      const y=BOOKY+56*smooth(t,441,452),a=clamp((t-filmTime)/6.8);
      line(c,x,y+87,x+width,y+87,col,1.3);line(c,x,y+78,x,y+87,col,1.3);
      line(c,x+width,y+78,x+width,y+87,col,1.3);
      pair(c,en,zh,x,y+133,25,23,col);
      if(t>=filmTime&&t<filmTime+6.8){const pos=x+width*a;
        cursor(c,pos,y-159,y+48,col);paintPath(c,scene.longWave,SX,y,col,x-SX,pos-SX);}
    };
    marker(267,448.70,'Sweeping strokes','连续扫弦',gold);
    marker(295,456.75,'Harmonics','泛音',jade);
  });
}
// The original cut and end remain fixed throughout. The second pass reveals a
// twelve-second lead-in to the left without moving either initial boundary.
const trackX=317, trackWidth=1440, cutX=trackX+540, tailWidth=900, endX=trackX+trackWidth;
function cutMark(c,x,top,bottom,color){line(c,x,top,x,bottom,color,1.9);c.beginPath();c.moveTo(x-6,top-4);c.lineTo(x+6,top-4);c.lineTo(x,top+6);c.closePath();c.fillStyle=color;c.fill()}
function bracket(c,x,y,w,label,zh,color){
  line(c,x,y,x+w,y,color,1.5);line(c,x,y-9,x,y+2,color,1.5);line(c,x+w,y-9,x+w,y+2,color,1.5);
  text(c,label,x+w/2-16,y+44,26,latin,soft,'right');text(c,zh,x+w/2+14,y+44,24,cn,dim);
  line(c,x+w/2-1,y+25,x+w/2-1,y+45,color,1);
}
function rulerTime(c,x,secs,y,align='left'){text(c,clock(secs,true),x,y,24,mono,dim,align)}
function compareTracks(c,t,clip){
  const two=smooth(t,515.5,520.5),rewind=smooth(t,516.7,525.2),done=smooth(t,561.8,565);
  const yA=lerp(479,408,two),yB=604,cutY=773;
  const inA=clamp((t-495)/20),inB=clamp((t-530)/32);
  const pxA=cutX+tailWidth*inA,pxB=trackX+trackWidth*inB;
  text(c,'A',147,yA+13,62,roman,gold);
  atAlpha(c,1-two,()=>{pair(c,'One phrase','一句',237,yA+8,30,26)});
  line(c,cutX,yA,endX,yA,'rgba(193,202,178,.39)',1);
  // Both tails reuse the exact same cached path and the exact same screen scale.
  paintPath(c,scene.tail,cutX,yA,'rgba(157,178,162,.27)',0,tailWidth);
  paintPath(c,scene.tail,cutX,yA,t>=530&&t<542?'#a9ad97':gold,0,Math.max(0,pxA-cutX));
  if(t>=495&&t<515)cursor(c,pxA,yA-77,yA+42,gold);
  const activeSplit=smooth(t,489,494.9)*(1-smooth(t,560,563.5));
  atAlpha(c,activeSplit,()=>cutMark(c,cutX,yA-91,lerp(yA+59,yB+67,two),'rgba(227,194,133,.72)'));
  atAlpha(c,1-two,()=>{rulerTime(c,cutX,clip.sourceStart+12,yA+121);rulerTime(c,endX,clip.sourceEnd,yA+121,'right')});
  atAlpha(c,two,()=>{
    text(c,'B',147,yB+13,62,roman,jade);
    const leadX=cutX-rewind*540;
    line(c,leadX,yB,endX,yB,'rgba(179,203,192,.38)',1);
    paintPath(c,scene.lead,trackX,yB,'rgba(137,170,161,.40)',leadX-trackX,540);
    paintPath(c,scene.tail,cutX,yB,'rgba(166,180,167,.30)',0,tailWidth);
    if(t>=530){
      paintPath(c,scene.lead,trackX,yB,jade,0,Math.min(540,pxB-trackX));
      paintPath(c,scene.tail,cutX,yB,gold,0,Math.max(0,pxB-cutX));
    }
    if(t>=530&&t<562){
      const synced=smooth(t,541.85,542.18);
      if(synced>.005)paintPath(c,scene.tail,cutX,yA,'#f5dab0',0,Math.max(0,pxB-cutX));
      cursor(c,pxB,lerp(yB-78,yA-79,synced),yB+43,synced>.5?gold:jade);
    }
    atAlpha(c,smooth(t,519,523),()=>{
      bracket(c,trackX,yB+76,540,'12 s earlier','提前 12 秒','rgba(141,197,181,.67)');
      if(t>=542){atAlpha(c,smooth(t,542,544),()=>bracket(c,cutX,yB+76,tailWidth,'Same 20 seconds','同一段 20 秒','rgba(215,187,134,.69)'))}
      rulerTime(c,trackX,clip.sourceStart,cutY);rulerTime(c,cutX,clip.sourceStart+12,cutY);rulerTime(c,endX,clip.sourceEnd,cutY,'right');
    });
    atAlpha(c,done,()=>{
      c.strokeStyle='rgba(220,191,140,.54)';c.lineWidth=1.5;c.beginPath();c.roundRect(cutX-12,yA-75,tailWidth+24,yB-yA+132,8);c.stroke();
    });
  });
  atAlpha(c,smooth(t,482.5,487),()=>pair(c,'Classroom comparison recording','课堂比较录音',151,840,26,24));
}
function fifth(c,t,clip){
  pair(c,'Listening experiment','剪点实验',201,108,24,22);
  atAlpha(c,1-smooth(t,568.7,570),()=>{
    atAlpha(c,1-smooth(t,515,516),()=>headline(c,'How would you describe this phrase?','给这句琴声，留一个形容词。'));
    atAlpha(c,visible(t,516,517.3,562,562.65),()=>headline(c,'Start twelve seconds earlier.','让剪点提前十二秒。'));
    atAlpha(c,smooth(t,562.65,563.75),()=>headline(c,'One take, at the same level.','同一段原录，同样的响度。'));
  });
  compareTracks(c,t,clip);
  atAlpha(c,smooth(t,570,571.3),()=>{
    text(c,'静',147,219,91,song,paper);text(c,'Quiet',260,212,47,roman,soft);
    line(c,432,181,576,181,'rgba(224,193,135,.68)',1.5);
    text(c,'静',625,219,91,song,paper);const w=c.measureText('静').width;
    text(c,'下来',625+w,219,91,song,gold);text(c,'Growing quiet',922,212,47,roman,soft);
    atAlpha(c,smooth(t,578.5,581),()=>{line(c,625+w,244,625+w+178,244,'rgba(223,191,126,.73)',1.5)});
  });
  atAlpha(c,smooth(t,589.7,593),()=>{pair(c,'Back to Guan Pinghu','回到管平湖的演奏',1215,237,28,24)});
}
function initialize(shared){
  if(scene.bg)return;
  const clips=shared?.peaks?.clips;if(!clips?.transition?.rms||!clips?.comparison?.rms)throw Error('Missing transition or comparison envelopes for listening chapters');
  scene.bg=background();scene.hull=makeHull();scene.wave=waveTile();
  scene.waterMask=featheredWater();scene.boatField=layer(scene.waterMask.width,scene.waterMask.height);
  const tr=clips.transition, cmp=clips.comparison;
  scene.spectrum=spectrumSheet(tr.spectrum);
  scene.longWave=signalPath(tr.rms,0,tr.rms.length-1,SW,70,tr.peak);
  const cut=Math.round(12*cmp.hz);
  scene.lead=signalPath(cmp.rms,0,cut,540,83,cmp.peak);
  scene.tail=signalPath(cmp.rms,cut,cmp.rms.length-1,tailWidth,83,cmp.peak);
}
export function prepareListening(shared){initialize(shared)}
export function listening(c,t,shared){
  initialize(shared);c.save();c.drawImage(scene.bg,0,0);const clip=shared.peaks.clips;
  if(t<480){atAlpha(c,smooth(t,355,356.1)*(1-smooth(t,478.8,480)),()=>fourth(c,t,clip.transition))}
  else{
    const enter=smooth(t,480,481.1),handoff=smooth(t,599.2,600);
    atAlpha(c,enter*(1-handoff),()=>fifth(c,t,clip.comparison));
    // Move the chapter-five gold rule onto the opening rule of the final chapter.
    atAlpha(c,enter,()=>{
      const y=lerp(99,113,handoff);
      line(c,lerp(150,154,handoff),y,lerp(184,202,handoff),y,
        lerpColor(gold,'#e8c88b',handoff),lerp(2,2.1,handoff));
    });
  }
  if((t >= 355 && t < 378) || (t >= 456 && t < 470)) boatStory(c,t);
  c.restore();
}
