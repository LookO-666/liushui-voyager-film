// Section 2: the qin, a real listening window, and the gesture that joins successive notes.
// Canvas space is 1920 x 1080; all times are measured from the beginning of the film.
const W = 1920, H = 1080, TAU = Math.PI * 2;
const paper = '#EDE7DA', amber = '#DDB777', aqua = '#8BCABF', stone = '#A5B4B6';
const serif = '"STKaiti", "KaiTi", "SimSun", serif';
const song = '"SimSun", "Songti SC", serif';
const sans = '"Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const mono = '"Consolas", "SFMono-Regular", monospace';
const sat = x => Math.max(0, Math.min(1, x));
const smooth = x => { const u = sat(x); return u*u*(3-2*u); };
const ease = (t,a,b) => smooth((t-a)/(b-a));
const lerp = (a,b,x) => a+(b-a)*x;
const gaussian = x => Math.exp(-x*x);
const layers = {};
function rand(seed) {
  let n = seed >>> 0;
  return () => { n = (Math.imul(n,1664525)+1013904223) >>> 0; return n/4294967296; };
}
function canvas(w,h) {
  const el = document.createElement('canvas'); el.width=w; el.height=h;
  return el;
}

// Water is an interpretive engraving. Measured sound is shown in a separate time strip.
const mid = u => 470+60*Math.sin(TAU*(.89*u+.04))-43*Math.sin(TAU*(1.76*u-.11));
const breadth = u => 145+24*Math.cos(TAU*(.82*u-.18))+9*Math.sin(TAU*(2.5*u));
const stones = [{u:.493,v:-.13,size:1.0},{u:.711,v:.45,size:.47},{u:.835,v:-.27,size:.63}];
function pointInFlow(u,v) {
  let deflect=0;
  for(const r of stones){
    const dx=(u-r.u)/(.045*r.size+.008);
    if(Math.abs(dx)<4)deflect+=Math.tanh((v-r.v)*10/r.size)*gaussian(dx)*gaussian((v-r.v)/(r.size*.4+.17))*42*r.size;
  }
  return [u*W,mid(u)+v*breadth(u)+deflect];
}
function bedRock(c,rock) {
  const cx=rock.u*W, cy=mid(rock.u)+breadth(rock.u)*rock.v, s=rock.size;
  c.save();c.translate(cx,cy);c.scale(s,s);c.rotate(-.052);
  const path=new Path2D('M -56 5 Q -46 -8 -20 -18 Q -4 -28 12 -23 Q 39 -16 55 -4 Q 67 4 54 12 Q 22 10 4 21 Q -18 25 -45 18 Q -57 15 -56 5 Z');
  c.fillStyle=grad(c,-20,-22,21,26,[[0,'#4E635E'],[.24,'#42544F'],[.38,'#303F3C'],[.68,'#242E31'],[1,'#121E26']]);c.fill(path);
  c.save();c.clip(path);const rnd=rand(Math.round(rock.u*2000));
  for(let i=0;i<90;i++){const x=rnd()*140-70,y=rnd()*75-38;poly(c,[[x,y],[x+5,y-2],[x+12+rnd()*17,y-1.2-rnd()*5]],i%4?'rgba(175,171,139,.20)':'rgba(4,13,17,.42)',.25+rnd()*.85);}c.restore();
  c.lineWidth=1;c.strokeStyle='rgba(188,186,154,.50)';c.stroke(path);c.restore();
}
function riverPlate() {
  const el=canvas(W,800),c=el.getContext('2d');const rnd=rand(472);
  const river=new Path2D();for(let j=0;j<=165;j++){const u=j/165; const pt=pointInFlow(u,-1);j?river.lineTo(...pt):river.moveTo(...pt);}
  for(let j=165;j>=0;j--)river.lineTo(...pointInFlow(j/165,1));river.closePath();
  c.fillStyle=grad(c,0,230,0,715,[[0,'#20373E'],[.3,'#285151'],[.51,'#375E60'],[.73,'#254951'],[1,'#182F3B']]);c.fill(river);
  c.save();c.clip(river);
  for(let j=0;j<3600;j++){
    const v=(rnd()*2-1),start=-.13+rnd()*1.15,length=.008+Math.pow(rnd(),2)*.155,pts=[];
    const band=Math.exp(-Math.pow((v+.16)/.62,2));const gleam=rnd(),speed=rnd()*3,phase=rnd()*TAU;
    const steps=5+Math.ceil(length*240);
    for(let n=0;n<=steps;n++){const u=start+length*n/steps,p=pointInFlow(u,v);p[1]+=Math.sin(50*u+phase)*(.3+1.0*speed)+Math.sin(135*u+phase)*.75;pts.push(p);}
    const alpha=(.050+.24*rnd())*(.45+.55*band);
    poly(c,pts,gleam<.44?'rgba(7,28,37,'+alpha*1.8+')':'rgba(160,212,199,'+alpha+')',.4+rnd()*.9);
  }
  // Small rapids: coherent vees, recirculating wakes, and short foam traces at rock edges.
  for(const r of stones) {
    const cx=r.u*W, cy=mid(r.u)+r.v*breadth(r.u), sc=r.size;
    c.save();c.translate(cx,cy);c.scale(sc,sc);
    const glow=c.createRadialGradient(-29,1,5,-29,1,145);
    glow.addColorStop(0,'rgba(164,210,191,.17)');glow.addColorStop(.55,'rgba(144,195,180,.07)');glow.addColorStop(1,'rgba(144,195,180,0)');
    c.fillStyle=glow;c.fillRect(-181,-151,304,304);
    for(const side of [-1,1]){
      for(let j=0;j<31;j++){
        const gap=rnd()*27,dist=64+145*rnd(), near=17+gap, extent=20+rnd()*44;
        c.beginPath();c.moveTo(-23-rnd()*18,side*(near+5));c.bezierCurveTo(8,side*(near+8),dist*.51,side*(near+extent*.35),dist,side*(near+extent));
        c.strokeStyle='rgba(182,223,207,'+(.04+.25*Math.pow(rnd(),2))+')';c.lineWidth=.45+rnd()*1.05;c.stroke();
      }
      for(let j=0;j<13;j++){
        const shift=rnd()*22,points=[];
        for(let k=0;k<27;k++){const h=-1.17+k/26*2.05;points.push([-30+shift-42*Math.cos(h),side*(9+shift*.23+27*Math.sin(h))]);}
        poly(c,points,'rgba(203,233,215,'+(.11+.26*rnd())+')',.6+rnd());
      }
      for(let j=0;j<155;j++){
        const px=-66+rnd()*175,span=14+(1-Math.exp(-Math.abs(px)*.022))*10;
        const py=side*(span+Math.pow(rnd(),2)*18), rr=.23+rnd()*1.2;
        c.fillStyle='rgba(207,234,214,'+(.08+.32*rnd())+')';c.fillRect(px,py,rr*(1+rnd()),rr);
      }
    }
    c.restore();
  }
  c.restore();
  // Contour lines form quiet stationary banks; moving highlights belong only to water.
  for(const side of [-1,1])for(let k=0;k<13;k++){
    const v=side*(1.03+k*.054),pts=[];for(let j=0;j<=220;j++){const u=j/220,p=pointInFlow(u,v);p[1]+=k*.85*Math.sin(15*u+k*.24);pts.push(p);}
    poly(c,pts,'rgba(123,150,137,'+((1-k/15)*.19)+')',k===0?1.15:.65);}
  for(const r of stones)bedRock(c,r);
  c.globalCompositeOperation='destination-in';c.fillStyle=grad(c,0,0,W,0,[[0,'rgba(0,0,0,0)'],[.085,'#000'],[.89,'#000'],[1,'rgba(0,0,0,0)']]);c.fillRect(0,0,W,800);c.globalCompositeOperation='source-over';
  return el;
}
function flowSeeds() {
  const rnd=rand(397), result=[];for(let i=0;i<225;i++)result.push({
    x:rnd(),v:-.96+rnd()*1.92,len:.003+rnd()*.015,rate:.018+rnd()*.019,opacity:.15+rnd()*.49,width:.48+rnd()*.80});
  return result;
}
function ripple(c,t,power=1) {
  c.drawImage(layers.river,0,0);
  for(const f of layers.flow){const u=(f.x+t*f.rate)%1,p=pointInFlow(u,f.v),edge=Math.min(ease(u,.045,.13),1-ease(u,.85,.96));
    if(edge===0)continue;
    const p1=pointInFlow(u-f.len*.48,f.v),p2=pointInFlow(u+f.len*.48,f.v);
    c.beginPath();c.moveTo(...p1);c.quadraticCurveTo(...p,...p2);c.lineWidth=f.width;
    c.strokeStyle='rgba(174,224,206,'+(edge*f.opacity*power)+')';c.stroke();}
}
function peaks(c,a,x,y,w,h,progress,color=aqua,background=true) {
  if(!a||a.length<2)return;
  const n=Math.min(730,a.length),step=w/(n-1),pa=new Path2D();
  const level=i=>Math.max(.025,Math.min(1,Number(a[Math.round(i*(a.length-1)/(n-1))])||0))*h;
  pa.moveTo(x,y);for(let i=0;i<n;i++)pa.lineTo(x+step*i,y-level(i));
  for(let i=n-1;i>=0;i--)pa.lineTo(x+step*i,y+level(i)*.52);pa.closePath();
  if(background){c.fillStyle='rgba(166,182,181,.15)';c.fill(pa);}
  c.save();c.beginPath();c.rect(x-1,y-h-3,w*sat(progress)+1,h*1.55+6);c.clip();c.fillStyle=color;c.fill(pa);c.restore();
}
function tc(s) {s=Math.max(0,s);return Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0');}
function strip(c,shared,t,config){
  const {title,source,duration,key,absolute=0,start=0,end=0,initial=0}=config;
  const x=150,w=1620,y=764;const p=start===end?initial:sat((t-start)/(end-start));
  type(c,title,x,700,20,'#B9C3BE',sans);
  type(c,tc(source)+'  —  '+tc(source+duration),x+w,700,20,stone,mono,'right');
  line(c,x,y,x+w,y,'rgba(181,200,191,.22)',.85);
  peaks(c,shared?.peaks?.sections?.[key],x,y,w,41,p,key==='harm'?'#ADC7BD':'#C1C3A9');
  for(let sec=0;sec<=duration;sec++){const pos=x+w*sec/duration;
    line(c,pos,800,pos,sec%5?804:810,'rgba(165,184,181,'+(sec%5?.24:.50)+')',.8);
    if(!(sec%5)&&sec<duration)type(c,String(sec)+'s',pos,831,16,'#889E9E',mono);}
  const xp=x+w*p;line(c,xp,y-49,xp,y+29,amber,1.5);circ(c,xp,y-50,2.8,amber);
  if(absolute&&t>=start&&t<end)type(c,tc(source+duration*p),Math.max(x+32,Math.min(x+w-35,xp)),728,16,amber,mono,'center');
}
function textHeader(c,eyebrow,title,alpha=1) {
  withAlpha(c,alpha,()=>{
    line(c,151,119,187,119,amber,2);type(c,eyebrow,204,126,23,'#B3BDB7',sans);
    type(c,title,145,220,77,paper,song);
  });
}
function tintEdge(c,x,y,w,h) {
  c.fillStyle=grad(c,x,0,x+w,0,[[0,'rgba(11,17,26,.91)'],[.20,'rgba(11,17,26,.12)'],[.6,'rgba(11,17,26,0)'],[1,'rgba(11,17,26,0)']]);c.fillRect(x,y,w,h);
}
function qinBody(c,x,y,z,tilt=0) {
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(z,z);
  c.drawImage(layers.qin,0,0,1608,278);c.restore();
}
function mainQin(c,t) {
  const p=ease(t,56,72),lift=ease(t,69,89);
  const scale=lerp(.88,1.075,p)+lift*.035;
  const bx=lerp(169,65,p)-lift*18,by=lerp(392,365,p);
  const tilt=-.073+lift*.006;
  qinBody(c,bx,by,scale,tilt);
  // The 7th hui is a node. This callout indicates a sample harmonic contact point.
  const show=ease(t,89,91)*(1-ease(t,99,102));
  withAlpha(c,show,()=>{
    const hx=(tail+bridge)/2,hy=sy(2,hx),tx=bx+scale*(hx*Math.cos(tilt)-hy*Math.sin(tilt)),ty=by+scale*(hx*Math.sin(tilt)+hy*Math.cos(tilt));
    c.beginPath();c.arc(tx,ty,10,0,TAU);c.strokeStyle=aqua;c.lineWidth=1.3;c.stroke();circ(c,tx,ty,2.6,aqua);
    poly(c,[[tx-8,ty-9],[tx-64,ty-79],[tx-162,ty-79]],'rgba(164,202,188,.75)',1.1);
    type(c,'轻触',tx-169,ty-73,24,aqua,sans,'right');
    type(c,'位置示意',tx-169,ty-45,17,stone,sans,'right');
  });
}
function line(c,x1,y1,x2,y2,color,width=1) {
  c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function type(c,txt,x,y,size,color=paper,font=sans,align='left',weight='400') {
  c.fillStyle=color; c.textAlign=align; c.textBaseline='alphabetic'; c.font=weight+' '+size+'px '+font; c.fillText(txt,x,y);
}
function circ(c,x,y,r,fill) {
  c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=fill; c.fill();
}
function grad(c,x0,y0,x1,y1,stops) {
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(const [position,color] of stops) g.addColorStop(position,color);
  return g;
}
function withAlpha(c,alpha,draw) {
  if(alpha<=0.001) return;
  c.save(); c.globalAlpha *= Math.min(1,alpha); draw(); c.restore();
}
function poly(c,pts,color,width=1) {
  if(pts.length<2) return;
  c.beginPath(); c.moveTo(pts[0][0],pts[0][1]); for(let n=1;n<pts.length;n++)c.lineTo(pts[n][0],pts[n][1]);
  c.strokeStyle=color; c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
}
function ground() {
  const el=canvas(W,H); const c=el.getContext('2d'); c.fillStyle='#0B111A'; c.fillRect(0,0,W,H);
  const glare=c.createRadialGradient(1140,477,30,1140,477,1150);
  glare.addColorStop(0,'#1A282E'); glare.addColorStop(.51,'#101A23'); glare.addColorStop(1,'#090F18');
  c.fillStyle=glare; c.fillRect(0,0,W,H);
  const noise=canvas(240,240),n=noise.getContext('2d'),img=n.createImageData(240,240),rnd=rand(41);
  for(let i=0;i<img.data.length;i+=4){const val=rnd()>.51?206:39;img.data[i]=val;img.data[i+1]=val;img.data[i+2]=val;img.data[i+3]=Math.round(rnd()*7);}
  n.putImageData(img,0,0); c.fillStyle=c.createPattern(noise,'repeat'); c.fillRect(0,0,W,H);return el;
}
// Top view from the player's side. Head and yueshan bridge lie at the right.
// Both sides of this stylized Zhongni outline are mirrored about the long axis.
const XY=134;
function outline() {
  const p=new Path2D();
  p.moveTo(19,107); p.quadraticCurveTo(20,85,37,81);p.lineTo(72,75);
  p.quadraticCurveTo(79,62,96,61);p.bezierCurveTo(185,60,230,61,337,60);
  p.bezierCurveTo(355,60,359,77,375,77);p.lineTo(444,77);p.bezierCurveTo(457,77,462,55,482,54);
  p.bezierCurveTo(730,50,1050,43,1208,39);p.bezierCurveTo(1223,39,1228,60,1243,60);
  p.lineTo(1310,59);p.bezierCurveTo(1328,59,1335,31,1354,30);
  p.bezierCurveTo(1419,28,1480,28,1524,30);p.bezierCurveTo(1551,34,1569,44,1576,63);
  p.bezierCurveTo(1588,96,1592,171,1576,205);
  p.bezierCurveTo(1569,224,1551,234,1524,238);p.bezierCurveTo(1480,240,1419,240,1354,238);
  p.bezierCurveTo(1335,237,1328,209,1310,209);p.lineTo(1243,208);p.bezierCurveTo(1228,208,1223,229,1208,229);
  p.bezierCurveTo(1050,225,730,218,482,214);p.bezierCurveTo(462,213,457,191,444,191);p.lineTo(375,191);
  p.bezierCurveTo(359,191,355,208,337,208);p.bezierCurveTo(230,207,185,208,96,207);
  p.quadraticCurveTo(79,206,72,193);p.lineTo(37,187);p.quadraticCurveTo(20,183,19,161);
  p.bezierCurveTo(13,145,13,123,19,107);p.closePath();return p;
}
const tail=68,bridge=1494;
function sy(j,x) {return XY+(j-3)*lerp(12.7,22.9,sat((x-tail)/(bridge-tail)));}
function makeQin() {
  const scale=2,el=canvas(1608*scale,278*scale); const c=el.getContext('2d'); c.scale(scale,scale);
  const body=outline(),rnd=rand(1967);
  c.save();c.translate(0,7);c.fillStyle='#05080D';c.fill(body);c.restore();
  c.fillStyle=grad(c,0,22,0,250,[[0,'#786152'],[.09,'#3A3431'],[.25,'#4B3832'],[.43,'#352623'],[.70,'#282020'],[.88,'#302521'],[.98,'#705447'],[1,'#18181C']]); c.fill(body);
  c.save();c.clip(body);
  const warm=c.createRadialGradient(857,74,10,857,74,700);warm.addColorStop(0,'rgba(164,104,70,.23)');warm.addColorStop(1,'rgba(43,35,30,0)');c.fillStyle=warm;c.fillRect(0,0,1608,278);
  // Fixed oblique patina and fine longitudinal polish, baked once at twice design resolution.
  for(let n=0;n<1650;n++){const x=rnd()*1600,y=rnd()*278,w=8+rnd()*160;
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+w*.3,y+rnd()*1.3,x+w*.72,y-1.2*rnd(),x+w,y+.7*rnd());
    c.strokeStyle=rnd()<.58?'rgba(227,186,138,'+(.018+rnd()*.05)+')':'rgba(11,13,14,'+(.02+rnd()*.085)+')';
    c.lineWidth=.24+rnd()*.5;c.stroke();}
  for(let i=0;i<6100;i++){const x=rnd()*1608,y=rnd()*278;const tone=rnd();
    c.fillStyle=tone>.58?'rgba(216,154,105,.12)':'rgba(22,14,17,.16)';c.fillRect(x,y,.45+rnd()*.8,.35+rnd()*.45);}
  // Aged lacquer grain: fine, mostly transverse disconnected fissures.
  for(let i=0;i<155;i++){const x=50+rnd()*1500,y=35+rnd()*178,h=4+rnd()*19;
    const path=[];for(let j=0;j<=6;j++)path.push([x+Math.sin(j*1.5+i)*.8+j*.25,y+j*h/6]);
    poly(c,path,'rgba(15,13,13,.16)',.75);}
  c.strokeStyle='rgba(214,179,139,.42)';c.lineWidth=2.8;c.stroke(body);
  c.strokeStyle='rgba(246,219,180,.17)';c.lineWidth=.65;c.stroke(body);c.restore();
  // Shallow rounded nut and bridge; knots at the head, aligned with seven string ends.
  for(const [x,w,h] of [[bridge,13,161],[tail,7,92]]){
    c.fillStyle=grad(c,x-w,0,x+w,0,[[0,'#221D1C'],[.18,'#695A48'],[.46,'#B7A084'],[.62,'#655647'],[1,'#241F20']]);
    c.beginPath();c.roundRect(x-w/2,XY-h/2,w,h,Math.min(4,w/2));c.fill();}
  const hui=[1/8,1/6,1/5,1/4,1/3,2/5,1/2,3/5,2/3,3/4,4/5,5/6,7/8];
  for(let j=0;j<hui.length;j++){const x=lerp(bridge,tail,hui[j]),y=sy(0,x)-11.7,r=j===6?3.45:2.55;
    circ(c,x,y+.45,r+1.2,'#362B26');const g=c.createLinearGradient(x-r,y-r,x+r,y+r);
    g.addColorStop(0,'#C6CFB4');g.addColorStop(.4,'#FAE2AA');g.addColorStop(.69,'#CBC3AF');g.addColorStop(1,'#827B6B');circ(c,x,y,r,g);}
  for(let j=0;j<7;j++){const a=sy(j,tail),b=sy(j,bridge),w=1.65-j*.119;
    line(c,tail,a+1.55,bridge,b+1.9,'rgba(0,0,0,.69)',w+1.2);
    line(c,tail,a,bridge,b,grad(c,tail,0,bridge,0,[[0,'#A89A7C'],[.25,'#C0B398'],[.54,'#E2D3BA'],[.79,'#AD9D87'],[1,'#EADAC2']]),w);
    line(c,tail,a-.22,bridge,b-.42,'rgba(255,241,211,.59)',.38);
    line(c,bridge,b,1531,XY+(j-3)*21.5,'#B9A991',.91);
    c.beginPath();c.ellipse(1531,XY+(j-3)*21.5,2.8,1.55,0,0,TAU);c.fillStyle='#392E29';c.fill();
  }
  return el;
}

// In the stroke close-up the strings themselves stay perfectly still. Only the contact advances.
function arrow(c,x1,y1,x2,y2,color,width=3) {
  const angle=Math.atan2(y2-y1,x2-x1),size=11;
  line(c,x1,y1,x2,y2,color,width);
  c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-size*Math.cos(angle-.48),y2-size*Math.sin(angle-.48));c.lineTo(x2-size*Math.cos(angle+.48),y2-size*Math.sin(angle+.48));c.closePath();c.fillStyle=color;c.fill();
}
function currentCue(shared,fragment,fallback) {
  const items=shared?.cues?.captions||[];
  for(const cue of items)if(cue.start>=133&&cue.start<174&&String(cue.text).includes(fragment))return Number(cue.start);
  return fallback;
}
function diagram(c,t,shared) {
  const gunStart=currentCue(shared,'无名指',137),fuStart=currentCue(shared,'食指',148);
  const leftStart=currentCue(shared,'左手',159);
  const fuAlpha=ease(t,fuStart-.3,fuStart+.45),slideAlpha=ease(t,leftStart-.3,leftStart+.45);
  const target=slideAlpha>.5?'left':fuAlpha>.45?'fu':'gun';
  const word={gun:'滚',fu:'拂',left:'滑音'}[target];
  const phrase={gun:'无名指 · 由内向外',fu:'食指 · 由外向内',left:'左手沿弦移动'}[target];
  const bottom=653,top=337,x=1196;
  // An enlarged patch of the same lacquer instrument, with its physical courses preserved.
  c.save();c.beginPath();c.rect(414,207,1506,536);c.clip();
  const z=2.59,ix=1460,center=XY,sx=x-z*ix,sy0=(bottom+top)/2-z*center;
  qinBody(c,sx,sy0,z);
  c.restore();
  c.fillStyle=grad(c,411,0,770,0,[[0,'#111B23'],[.52,'rgba(16,26,34,.76)'],[1,'rgba(16,26,34,0)']]);c.fillRect(411,180,360,574);
  type(c,word,143,497,target==='left'?108:147,paper,serif);
  line(c,150,538,233,538,amber,1.8);
  type(c,phrase,151,592,33,'#DCC5A2',sans);
  type(c,'指法方向示意',152,645,20,stone,sans);
  const qtop=sy0+z*sy(0,ix),qbottom=sy0+z*sy(6,ix); // Same y positions as the enlarged raster.
  type(c,'外侧',1630,qtop-10,23,stone,sans);
  type(c,'内侧',1630,qbottom+24,23,stone,sans);
  line(c,1577,qtop-17,1611,qtop-17,'rgba(174,196,186,.5)',1);
  line(c,1577,qbottom+16,1611,qbottom+16,'rgba(174,196,186,.5)',1);
  if(target==='left'){
    const movingX=1124+266*ease(t,leftStart+.7,leftStart+5);
    const yn=sy0+z*sy(3,ix);
    line(c,1064,yn+19,1440,yn+19,'rgba(139,202,191,.5)',1.5);
    arrow(c,1100,yn+38,1397,yn+38,aqua,2);
    for(const dx of [-60,60])line(c,movingX+dx,yn-9,movingX+dx,yn+9,'rgba(151,205,188,.4)',1.2);
    circ(c,movingX,yn,7,'#F1D293');c.beginPath();c.arc(movingX,yn,16,0,TAU);c.lineWidth=1.3;c.strokeStyle=aqua;c.stroke();
    return;
  }
  const start=target==='fu'?fuStart:gunStart,dir=target==='fu'?1:-1;
  const cyc=((Math.max(t-start,0)+.30)%4.15);
  const p=ease(cyc,.23,2.77);
  const col=target==='fu'?aqua:amber;
  // Consecutive courses illustrate a sweep. Fingerings on the recording are not inferred.
  const j0=target==='fu'?1:5,j1=target==='fu'?5:1;
  const ya=sy0+z*sy(j0,ix),yb=sy0+z*sy(j1,ix),xx=target==='fu'?1244:1212;
  const py=lerp(ya,yb,p);
  const alpha=.95*(1-ease(cyc,3.32,4.08));
  withAlpha(c,alpha,()=>{
    arrow(c,xx-64,ya-dir*19,xx-64,py+dir*18,col,3.6);
    for(let k=0;k<5;k++){
      const yy=sy0+z*sy(j0+dir*k,ix),on=sat((p-k/4+.09)/.12);
      line(c,xx-12,yy,xx+14,yy,'rgba(240,222,178,.72)',2);
      if(!on)continue;const recent=1-sat((p-k/4)/.25);
      c.save();c.globalAlpha*=on*(.45+.55*recent);
      line(c,xx-71,yy,xx+52,yy,col,2.5);circ(c,xx,yy,4+recent*2,col);c.restore();
    }
    c.beginPath();c.arc(xx,py,11,0,TAU);c.lineWidth=1.25;c.strokeStyle=col;c.stroke();
  });
}
function startRuler(c,shared,t){
  const p=1-ease(t,55,59.6);
  withAlpha(c,p,()=>{const x=150,y=660,w=1620;
    line(c,x,y,x+w,y,amber,1.8);
    for(let j=0;j<=19;j++)line(c,x+j*w/19,y-(j%4?5:11),x+j*w/19,y+(j%4?5:11),amber,1);
    type(c,'0:00',x,y+48,22,paper,mono);type(c,'7:37',x+w,y+48,22,paper,mono,'right');
  });
}
function sceneHarm(c,t,shared) {
  const intro=ease(t,55,59.5);
  withAlpha(c,intro,()=>{
    textHeader(c,'《流水》 · 古琴独奏','一声能走多远？');
    mainQin(c,t);
    strip(c,shared,t,{title:'泛音  /  选段',source:36.5,duration:20,key:'harm',start:70,end:90,absolute:1});
  });
  startRuler(c,shared,t);
}
function sceneRush(c,t,shared) {
  textHeader(c,'《流水》 · 第六段后半','从一颗音，到一股水');
  const phase=t-104,power=t>=104&&t<=134?.67+.3*(shared?.amp?.(t)||0):.65;
  ripple(c,phase,power);
  strip(c,shared,t,{title:'连续拨弦  /  选段',source:247,duration:30,key:'rush',start:104,end:134,absolute:1});
}
function sceneTechnique(c,t,shared) {
  diagram(c,t,shared);
  textHeader(c,'《流水》 · 演奏技法','一去，一回');
  const u=ease(t,135,140);withAlpha(c,u,()=>{
    line(c,150,769,1770,769,'rgba(161,185,171,.21)',1);
    type(c,'滚拂',150,811,23,amber,sans);
    type(c,'右手扫过数弦',245,811,23,'#B5BBB3',sans);
    type(c,'左手滑音',1660,811,23,t>158?aqua:'#889698',sans,'right');
  });
}
function sceneReplay(c,t,shared) {
  textHeader(c,'《流水》 · 原速重听','听两串拨弦怎样接在一起');
  ripple(c,t-104,.55+.3*(shared?.amp?.(t)||0));
  strip(c,shared,t,{title:'同句重听',source:258,duration:15,key:'replay',start:177,end:192,absolute:1});
}
function sceneCompare(c,t,shared) {
  const p=ease(t,194,199);textHeader(c,'《流水》 · 听辨','前一串未尽，后一串已至');
  const y1=404,y2=613,x=431,w=1305;
  for(const [name,key,y,dur,sr] of [['泛音','harm',y1,20,36.5],['滚拂','rush',y2,30,247]]){
    type(c,name,152,y+6,56,key==='harm'?aqua:amber,serif);
    type(c,tc(sr)+'  起',153,y+57,21,stone,mono);
    const a=shared?.peaks?.sections?.[key];const short=a?.slice(0,Math.max(3,Math.round(a.length*12/dur)));
    line(c,x,y,x+w,y,'rgba(176,193,186,.23)',1);
    const played=key==='harm'?sat((t-193)/6):sat((t-198)/6);
    peaks(c,short,x,y,w,63,played,key==='harm'?'#81ADA7':'#D2B687');
    for(let k=0;k<=6;k++){const xp=x+k*w/6;line(c,xp,y+35,xp,y+44,'rgba(152,169,169,.48)',1);
    if(k%2===0)type(c,k*2+'s',xp,y+70,18,stone,mono,k===6?'right':'left');}
  }
  withAlpha(c,p,()=>{line(c,150,778,1770,778,'rgba(159,183,170,.22)',1);
    type(c,'两段选录的前十二秒',150,817,22,stone,sans);
  });
}
export async function prepareQin() {
  if(layers.qin)return;
  layers.bg=ground();layers.qin=makeQin();layers.river=riverPlate();layers.flow=flowSeeds();
}
export function qin(c,t,shared) {
  if(!layers.qin)prepareQin();
  c.drawImage(layers.bg,0,0);
  const segments=[
    {a:55,b:101.6,fn:sceneHarm},
    {a:100.0,b:135.6,fn:sceneRush},
    {a:134.0,b:175.5,fn:sceneTechnique},
    {a:173.9,b:194.5,fn:sceneReplay},
    {a:192.9,b:215.15,fn:sceneCompare}];
  for(let i=0;i<segments.length;i++){
    const s=segments[i];if(t<s.a||t>=s.b)continue;
    const fadeIn=i?ease(t,s.a,s.a+1.6):1;
    const fadeOut=i<segments.length-1?1-ease(t,s.b-1.6,s.b):1;
    withAlpha(c,Math.min(fadeIn,fadeOut),()=>s.fn(c,t,shared));
  }
}
