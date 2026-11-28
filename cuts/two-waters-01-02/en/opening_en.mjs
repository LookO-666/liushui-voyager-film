/*
 * Section 1 · 00:00–00:55. Canvas coordinates are in a 1920 × 1080 design space.
 * The photograph-like metal face is generated once at 2000 px. Its fixed studio
 * reflections and its moving etched details are distinct layers.
 */
const W = 1920, H = 1080, TAU = Math.PI * 2;
const ink = '#f0e9d9', gold = '#e6bd78', sea = '#8acfc7', muted = '#b4b4a9';
const ui = '"Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const song = '"STSong", "SimSun", "Noto Serif CJK SC", serif';
const roman = '"Baskerville", "Georgia", serif';
const digits = '"Bahnschrift", "Arial", sans-serif';
let plate, labelArt, backdrop;
const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b,v));
const mix = (a,b,t) => a+(b-a)*t;
const ease = x => (x=clamp(x), x*x*x*(x*(x*6-15)+10));
const ramp = (t,a,b) => ease((t-a)/(b-a));
const windowAt = (t,a,b,c,d) => ramp(t,a,b)*(1-ramp(t,c,d));

function makeSurface(w,h) {
  const surface = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(w,h) : document.createElement('canvas');
  surface.width=w; surface.height=h;
  return surface;
}
function addGlow(ctx,x,y,rx,ry,stops) {
  ctx.save(); ctx.translate(x,y); ctx.scale(rx,ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  stops.forEach(([t,c])=>g.addColorStop(t,c));
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function line(ctx,x,y,xx,yy,color,width=1) {
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function lettering(ctx,word,x,y,font,color,spacing=0,align='left') {
  ctx.font=font; ctx.fillStyle=color;ctx.textBaseline='alphabetic';ctx.textAlign=align;
  if ('letterSpacing' in ctx) ctx.letterSpacing=spacing+'px';
  ctx.fillText(word,x,y);
  if ('letterSpacing' in ctx) ctx.letterSpacing='0px';
  ctx.textAlign='left';
}
function circleText(ctx,text,r,startAngle,dir,size) {
  ctx.font='600 '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  const widths=Array.from(text,ch=>ctx.measureText(ch).width+size*.095);
  let a=startAngle-dir*widths.reduce((a,b)=>a+b,0)/(2*r);
  Array.from(text).forEach((ch,i)=>{
    const step=widths[i]/r;
    a+=dir*step*.5;ctx.save();ctx.translate(r*Math.cos(a),r*Math.sin(a));
    ctx.rotate(a+(dir>0?Math.PI*.5:-Math.PI*.5));ctx.fillText(ch,0,0);ctx.restore();
    a+=dir*step*.5;
  });
}
function createBackdrop() {
  const c=makeSurface(W,H),g=c.getContext('2d');
  g.fillStyle='#071015';g.fillRect(0,0,W,H);
  addGlow(g,1290,345,1080,800,[[0,'#302921'],[.47,'rgba(48,36,31,.49)'],[1,'rgba(11,17,22,0)']]);
  addGlow(g,95,610,1060,790,[[0,'rgba(12,46,49,.61)'],[1,'rgba(8,20,25,0)']]);
  // A fixed grain field introduces smooth tonal steps in display and print-safe gradients.
  const grain=makeSurface(192,192),n=grain.getContext('2d'),p=n.createImageData(192,192);
  let seed=81371;
  for(let i=0;i<p.data.length;i+=4){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const v=(seed>>>24);
    p.data[i]=p.data[i+1]=p.data[i+2]=v<128?0:220;
    p.data[i+3]=Math.abs(v-128)>>5;
  }
  n.putImageData(p,0,0);g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,W,H);
  return c;
}
function createMetal() {
  const N=2000,O=N/2,R=O-8;
  const c=makeSurface(N,N),g=c.getContext('2d'),im=g.createImageData(N,N),p=im.data;
  let seed=421001;
  const lines=TAU*224; // Band-limited groove pitch; fine fields have no frame-to-frame crawl.
  for(let y=0;y<N;y++){
    const v=(y+.5-O)/R,v2=v*v;
    for(let x=0;x<N;x++){
      const u=(x+.5-O)/R,r=Math.sqrt(u*u+v2),i=(x+y*N)*4;
      if(r>1.001 || r<.021)continue;
      const a=Math.atan2(v,u),shine=Math.cos(2*(a+.38)),cross=Math.cos(2*(a-1.22));
      const beam=Math.pow(Math.max(0,(1+shine)*.5),4.7);
      const side=Math.pow(Math.max(0,(1+cross)*.5),10);
      const band=.5+.5*Math.sin(lines*r+.38*Math.sin(21*r)+.17*Math.sin(a*2));
      const grooves=.08*Math.sin(177*r)+.07*Math.sin(312*r+.75)+.11*Math.sin(83*r+1);
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const grain=(seed>>>24)/255-.5;
      let rr,gg,bb;
      if(r>.334) {
        const outer=r>.984, darkLand=(r>.365&&r<.395);
        const spin=outer?.77:(darkLand?.50:1);
        let level=.25+.24*(.5+.5*shine)+.49*beam+.12*side;
        level+=spin*(.20+grooves)*(.65-band)+.012*grain;
        if(r<.358)level+=.07;
        const lip=28*Math.exp(-Math.pow((r-.996)/.0026,2));
        rr=35+190*level+31*beam+lip;
        gg=24+145*level+34*beam+16*side+lip*.9;
        bb=17+69*level+37*beam+28*side+lip*.78;
      } else {
        // The centre label is a different material and catches much gentler light.
        let level=.65+.16*(-v+u)+.028*shine+.025*grain;
        const rim=32*Math.exp(-Math.pow((r-.328)/.0023,2));
        rr=61+185*level-rim;gg=47+141*level-rim;bb=25+65*level-rim;
      }
      p[i]=rr;p[i+1]=gg;p[i+2]=bb;p[i+3]=Math.round(255*clamp((1.0005-r)*R)*clamp((r-.021)*R));
    }
  }
  g.putImageData(im,0,0);
  return c;
}
function createLabel() {
  const N=1152,O=N/2,c=makeSurface(N,N),g=c.getContext('2d');
  g.translate(O,O);
  const outer=.33*O;
  g.strokeStyle='rgba(61,44,27,.75)';
  for(const rad of [.309,.303,.297,.101,.090]) {
    g.lineWidth=rad>.23?1.2:1.7;g.beginPath();g.arc(0,0,rad*O,0,TAU);g.stroke();
  }
  g.fillStyle='rgba(45,38,27,.95)';
  circleText(g,'THE SOUNDS OF EARTH',outer*.77,-Math.PI/2,1,20);
  circleText(g,'UNITED STATES OF AMERICA',outer*.78,Math.PI*.50,-1,12);
  g.font='bold 10px Arial';g.textBaseline='middle';g.textAlign='center';
  g.fillText('PLANET EARTH',0,78);
  // Imperfect, very fine dead-wax tools marks remain physically attached to the vinyl.
  g.strokeStyle='rgba(255,230,174,.34)';g.lineWidth=.75;
  for (const [r,a,b] of [[.364,-1.51,-.91],[.409,1.25,1.52],[.736,-1.88,-1.80],[.953,1.63,1.68]]) {
    g.beginPath();g.arc(0,0,O*r,a,b);g.stroke();
  }
  return c;
}
export async function prepareOpening() {
  if(!backdrop)backdrop=createBackdrop();
  if(!plate)plate=createMetal();
  if(!labelArt)labelArt=createLabel();
}
function prepareIfNeeded(){
  if(!backdrop)backdrop=createBackdrop();
  if(!plate)plate=createMetal();
  if(!labelArt)labelArt=createLabel();
}
// The entire composition is reconstructed from absolute time for seeking and parallel dispatch.
function disc(ctx,t,alpha) {
  const reveal=ramp(t,19.5,33.6), dr=ramp(t,0,18), retreat=ramp(t,44.5,51.7);
  const cx=mix(1794,1445,reveal)+15*dr+retreat*38;
  const cy=mix(495,450,reveal)+21*dr-retreat*33;
  const rad=mix(878,440,reveal)+10*Math.sin(t*.09)*(1-reveal);
  const ratio=mix(.567,.83,reveal);
  const angle=mix(-.30,-.33,reveal)+.016*Math.sin(t*.1);
  ctx.save();ctx.globalAlpha*=alpha;
  ctx.translate(cx,cy);ctx.rotate(angle);
  // A thin sidewall only. A large stacked pedestal reads as a coin.
  ctx.beginPath();ctx.ellipse(0,4.8,rad,rad*ratio,0,0,TAU);
  ctx.fillStyle='#614735';ctx.fill();
  ctx.save();ctx.scale(1,ratio);
  ctx.drawImage(plate,-rad,-rad,2*rad,2*rad);
  ctx.rotate(-.17+t*.060);
  ctx.drawImage(labelArt,-rad,-rad,2*rad,2*rad);
  ctx.restore();
  ctx.restore();
}
function sourceTag(ctx,letter,first,second,x,y,reveal,accent,chineseFirst) {
  ctx.save();
  lettering(ctx,letter,x,y-1,'600 26px '+digits,accent,1);
  if(reveal>.001){
    ctx.globalAlpha*=reveal;
    const left=x+53;
    const primary=chineseFirst?'400 39px '+song:'400 42px '+roman;
    lettering(ctx,first,left,y,primary,ink);
    const end=left+ctx.measureText(first).width;
    line(ctx,end+19,y-22,end+19,y+1,accent,1.4);
    lettering(ctx,second,end+39,y-2,'400 29px '+(chineseFirst?digits:ui),muted);
  }
  ctx.restore();
}
function realEnvelope(peaks,pos) {
  if (!peaks?.length)return 0;
  const f=clamp(pos)*(peaks.length-1),a=Math.floor(f);
  return clamp(mix(peaks[a]||0,peaks[Math.min(peaks.length-1,a+1)]||0,f-a));
}
const stylesA=['#416767','#54827e','#60948d','#679a91','#79b6ae','#81beb7'];
const stylesB=['#685436','#856a48','#a38255','#ab8a58','#c39d60','#d9b474'];
// A recorded amplitude profile is spread over a curved, engraved family of lines.
// Depth & tint are pictorial; front edge follows the actual selected excerpt.
function field(ctx,peaks,progress,t,x,y,w,depth,tint) {
  const cols=tint==='a'?stylesA:stylesB;
  const n=143,rows=15,val=new Float32Array(n+1);
  for(let j=0;j<=n;j++) val[j]=realEnvelope(peaks,j/n);
  const active=progress<1;
  for(let k=0;k<rows;k++){
    const d=k/(rows-1);
    const dz=d*d;
    let count=Math.max(2,Math.ceil(n*clamp(progress)));
    if(!active)count=n;
    ctx.beginPath();
    for(let j=0;j<=count;j++){
      const u=Math.min(progress,j/n);
      const weight=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.45);
      const ridge=val[j]||0;
      let yy;
      if(tint==='a'){
        const swell=(.18*Math.sin(u*TAU*1.45-.74*t+d*1.5)+.11*Math.sin(u*TAU*3.4-.47*t-d*1.1))*weight;
        yy=y+dz*depth-((15+29*(1-d))*ridge+27*swell)*(1-.27*d)*weight;
      } else {
        yy=y+dz*depth-(34-13*d)*ridge*weight;
      }
      const xx=x+u*w+(1-u)*d*32;
      if(j===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
    }
    ctx.strokeStyle=cols[Math.round(d*(cols.length-1))];
    ctx.lineWidth=k===rows-1?2.25:(.73+d*.74);
    ctx.stroke();
  }
}
function inscriptions(ctx,t,shared) {
  const exit=1-ramp(t,26.7,29.7);
  if(exit<.001)return;
  const x=154,ww=mix(774,721,ramp(t,17,26)), ay=405,by=647;
  const init=ramp(t,2.65,3.62), bp=ramp(t,9.9,10.7);
  const ap=clamp((t-3)/7),qp=clamp((t-10.15)/10);
  ctx.save();ctx.globalAlpha*=exit;
  if(init>.001) {
    ctx.save();ctx.globalAlpha*=init;
    sourceTag(ctx,'A','Surf','海浪',x,ay-49,ramp(t,20.3,21.7),sea,false);
    field(ctx,shared?.peaks?.surf,ap,t,x,ay,ww,48,'a');
    ctx.restore();
  }
  if(bp>.001){
    ctx.save();ctx.globalAlpha*=bp;
    sourceTag(ctx,'B','古琴','Guqin',x,by-49,ramp(t,22.9,24.6),gold,true);
    field(ctx,shared?.peaks?.qin,qp,t,x,by,ww,47,'b');
    ctx.restore();
  }
  if(t<3){
    const a=windowAt(t,.08,.60,2.45,3.1);ctx.save();ctx.globalAlpha*=a;
    lettering(ctx,'Listen first.',x,444,'400 100px '+roman,ink);
    lettering(ctx,'先听。',x+3,512,'400 40px '+song,gold,2);
    ctx.restore();
  }
  ctx.restore();
}
function titlePanel(ctx,t){
  const a=windowAt(t,29.1,32.7,46.1,50.2);if(a<.001)return;
  ctx.save();ctx.globalAlpha*=a;
  const x=150,dx=22*(1-ramp(t,29.2,34.4));
  lettering(ctx,'VOYAGER',x,203,'600 26px '+digits,gold,2.1);
  lettering(ctx,'旅行者号',x+155,202,'400 25px '+ui,gold,1.2);
  line(ctx,x+283,182,x+283,207,'rgba(214,178,113,.72)',1.7);
  lettering(ctx,'1977',x+311,203,'500 28px '+digits,gold,1.6);
  lettering(ctx,'金唱片上的',x+dx,302,'400 58px '+song,ink,4);
  lettering(ctx,'两种水',x+dx,444,'400 130px '+song,ink,8);
  lettering(ctx,'Two Waters on the Golden Record',x+dx+2,530,'400 52px '+roman,ink);
  const archive=ramp(t,35.6,38.6);
  if(archive>.001){
    ctx.save();ctx.globalAlpha*=archive;
    line(ctx,x,589,x+712,589,'rgba(212,175,112,.56)',1.6);
    lettering(ctx,'流水',x,652,'400 47px '+song,ink,2);
    lettering(ctx,'Flowing Streams',x+134,652,'italic 39px '+roman,ink);
    lettering(ctx,'管平湖 · 古琴',x,710,'400 29px '+ui,muted);
    lettering(ctx,'Guan Pinghu · guqin',x,754,'400 30px '+digits,muted);
    const len=ramp(t,39.0,41);
    ctx.globalAlpha*=len;
    lettering(ctx,'7:37',x+712,652,'400 43px '+digits,gold,1,'right');
    ctx.restore();
  }
  ctx.restore();
}
function meltToRuler(ctx,t) {
  const introduce=ramp(t,46,49),m=ramp(t,47,54.35);
  if(introduce<.001)return;
  // Flatten an elliptical groove tangentially into the guqin time axis.
  ctx.save();ctx.globalAlpha*=introduce;
  const x0=150,x1=1770,y=660,N=156;ctx.beginPath();
  function at(u) {
    const a=mix(Math.PI*1.10,Math.PI*2.22,u);
    const x=1451+438*Math.cos(a), yy=450+324*Math.sin(a)-33*Math.cos(a);
    return [mix(x,x0+(x1-x0)*u,m),mix(yy,y,m)];
  }
  for(let i=0;i<=N;i++) {
    const [x,yy]=at(i/N);if(!i)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);
  }
  ctx.lineWidth=mix(1.1,2,m);ctx.strokeStyle='#c6a46b';ctx.stroke();
  const tick=ramp(t,50.5,54.3);ctx.globalAlpha*=tick;
  for(let i=0;i<=60;i++){
    const x=x0+(x1-x0)*i/60;
    const major=(i%10===0), mid=(i%5===0);
    line(ctx,x,y+2,x,y+(major?15:mid?10:6)*tick,'rgba(207,178,130,'+(major?.72:.40)+')',major?1.55:1.1);
  }
  lettering(ctx,'0:00',x0,yi(y,tick),'400 22px '+digits,muted,1);
  lettering(ctx,'7:37',x1,yi(y,tick),'400 22px '+digits,gold,1,'right');
  ctx.restore();
}
function yi(y,a){return y+47-7*(1-a);}
export function opening(ctx,t,shared={}) {
  prepareIfNeeded();ctx.save();
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(backdrop,0,0);
  const brightness=.53+.47*ramp(t,0,4.1);
  const diskVisible=brightness*(1-ramp(t,46.8,53.2));
  if(diskVisible>.002)disc(ctx,t,diskVisible);
  inscriptions(ctx,t,shared);titlePanel(ctx,t);meltToRuler(ctx,t);
  ctx.restore();
}
