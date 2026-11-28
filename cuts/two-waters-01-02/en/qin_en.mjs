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
function qinBody(c,x,y,z,tilt=0,events=[]) {
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(z,z);
  c.drawImage(layers.qin,0,0,1608,278);
  renderStrings(c,events);
  c.restore();
}
// Strong attack transients in source 00:36.5–00:56.5, relative to the excerpt.
// The same illustrative course is used for each articulation, without inferring fingerings from the audio.
const harmonicAttacks=[.875,1.355,1.82,2.295,2.755,3.24,4.2,4.845,5.04,5.465,5.865,6.325,6.755,7.19,8.04,8.285,8.475,9.39,9.78,10.225,10.635,11.065,11.94,12.63,12.81,13.235,13.7,14.31,14.49,14.905,15.295,15.69,15.9,16.135,16.535,16.955,17.735,18.14,18.575,18.98,19.75];
function mainQin(c,t) {
  const p=ease(t,56,72),lift=ease(t,69,89);
  const scale=lerp(.88,1.075,p)+lift*.035;
  const bx=lerp(169,65,p)-lift*18,by=lerp(392,365,p);
  const tilt=-.073+lift*.006;
  const ages=harmonicAttacks.map(a=>t-70-a);
  const voices=ages.filter(age=>age>=-.045&&age<=.38)
    .map(age=>({j:2,age,x:1294,strength:3.5,direction:-1,harmonic:true}));
  qinBody(c,bx,by,scale,tilt,voices);
  // The 7th hui is a node. This callout indicates a sample harmonic contact point.
  const show=ease(t,89,91)*(1-ease(t,99,102));
  withAlpha(c,show,()=>{
    const hx=(tail+bridge)/2,hy=sy(2,hx),tx=bx+scale*(hx*Math.cos(tilt)-hy*Math.sin(tilt)),ty=by+scale*(hx*Math.sin(tilt)+hy*Math.cos(tilt));
    c.beginPath();c.arc(tx,ty,10,0,TAU);c.strokeStyle=aqua;c.lineWidth=1.3;c.stroke();circ(c,tx,ty,2.6,aqua);
    poly(c,[[tx-8,ty-9],[tx-64,ty-79],[tx-162,ty-79]],'rgba(164,202,188,.75)',1.1);
    type(c,'Touch · 轻触',tx-169,ty-73,24,aqua,sans,'right');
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
  for(let j=0;j<7;j++){const b=sy(j,bridge);
    line(c,bridge,b,1531,XY+(j-3)*21.5,'#B9A991',.91);
    c.beginPath();c.ellipse(1531,XY+(j-3)*21.5,2.8,1.55,0,0,TAU);c.fillStyle='#392E29';c.fill();
  }
  return el;
}

// A fixed-end string is pulled into one shallow tent and released. Natural-scale high
// frequency is shown in slow motion, with a short damped ring instead of a travelling sine.
// Each shape has zero displacement at its bridge and nut. All strings are painted once.
function pluckEnvelope(age,j) {
  if(age<-.047||age>.43)return 0;
  if(age<0)return smooth((age+.047)/.047);
  return Math.exp(-age*10.0)*Math.cos(TAU*(8.0+(6-j)*.28)*age);
}
function renderStrings(c,events) {
  const metal=grad(c,tail,0,bridge,0,[[0,'#A89A7C'],[.25,'#C0B398'],[.54,'#E2D3BA'],[.79,'#AD9D87'],[1,'#EADAC2']]);
  c.lineCap='round';c.lineJoin='round';
  for(let j=0;j<7;j++) {
    const width=1.65-j*.119;
    const active=events.filter(e=>e.j===j&&e.age>=-.047&&e.age<.43);
    const displace=x=>active.reduce((sum,p)=>{
      const lo=p.harmonic?(bridge+tail)*.5:tail, widthLeft=p.harmonic?180:124;
      if(x<=lo||x>=bridge)return sum;
      // Keep the largest visible excursion local to the player's point of contact.
      const taper=x<p.x?Math.max(0,(x-lo)/(p.x-lo)):Math.max(0,(bridge-x)/(bridge-p.x));
      const focus=.20+.80*gaussian((x-p.x)/(x<p.x?widthLeft:85));
      return sum+p.strength*p.direction*pluckEnvelope(p.age,j)*taper*focus;
    },0);
    const path=new Path2D();path.moveTo(tail,sy(j,tail));
    if(!active.length)path.lineTo(bridge,sy(j,bridge));
    else {
      const points=[tail,bridge,(tail+bridge)/2];
      for(let x=tail+13;x<bridge;x+=13)points.push(x);
      for(const p of active)points.push(p.x);
      points.sort((a,b)=>a-b);
      for(const x of points)path.lineTo(x,sy(j,x)+Math.max(-4.5,Math.min(4.5,displace(x))));
    }
    c.save();c.translate(0,1.65);c.strokeStyle='rgba(0,0,0,.69)';c.lineWidth=width+1.2;c.stroke(path);c.restore();
    c.strokeStyle=metal;c.lineWidth=width;c.stroke(path);
    c.save();c.translate(0,-.31);c.strokeStyle='rgba(255,241,211,.59)';c.lineWidth=.38;c.stroke(path);c.restore();
    for(const p of active) {
      const bright=p.age<0?smooth((p.age+.047)/.047):Math.exp(-p.age*13);
      const x=p.x, y=sy(j,x)+Math.max(-4.5,Math.min(4.5,displace(x)));
      const light=c.createRadialGradient(x,y,0,x,y,18);
      light.addColorStop(0,'rgba(246,221,168,'+.38*bright+')');light.addColorStop(1,'rgba(246,221,168,0)');
      c.fillStyle=light;c.fillRect(x-18,y-18,36,36);
      circ(c,x,y,1.3+bright*.9,'rgba(255,238,193,'+(.66*bright)+')');
    }
  }
}
function arrow(c,x1,y1,x2,y2,color,width=3) {
  const angle=Math.atan2(y2-y1,x2-x1),size=11;
  line(c,x1,y1,x2,y2,color,width);
  c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-size*Math.cos(angle-.48),y2-size*Math.sin(angle-.48));c.lineTo(x2-size*Math.cos(angle+.48),y2-size*Math.sin(angle+.48));c.closePath();c.fillStyle=color;c.fill();
}
function speechTime(shared,id,fallback) {
  const cue=shared?.cues?.speech?.find(item=>item.id===id);
  return Number.isFinite(cue?.start)?cue.start:fallback;
}
function diagram(c,t,shared) {
  const gunStart=speechTime(shared,'gun',140.05),fuStart=speechTime(shared,'fu',148.1);
  const joinStart=speechTime(shared,'overlap',155.05), leftStart=speechTime(shared,'slide',163.75);
  const joining=t>=joinStart&&t<leftStart;
  const cycle=joining?1.52:2.65;
  const since=t-(joining?joinStart:t>=fuStart?fuStart:gunStart);
  const phase=since<0?-1:since%cycle;
  const target=t>=leftStart?'left':joining?(Math.floor(since/cycle)%2?'fu':'gun'):(t>=fuStart?'fu':'gun');
  const outward=target==='gun', step=joining?.21:.32, dir=outward?-1:1;
  const ix=1375,z=2.59,screenX=1196,screenY=495;
  const ox=screenX-z*ix,oy=screenY-z*XY;
  const hit=outward?5:1,strokeStart=.19;
  const contactX=ix+(outward?0:8);
  const events=[];
  if(target!=='left'){
    for(let n=0;n<5;n++)events.push({j:hit+dir*n,age:phase-strokeStart-step*n,x:contactX,
      strength:4.15,direction:dir,harmonic:false});
  }else{
    const age=t-(leftStart+.42);
    events.push({j:3,age,x:contactX,strength:3.2,direction:1,harmonic:false});
  }
  // The animated span is painted on a string-free body at the same scale as the lit contact.
  c.save();c.beginPath();c.rect(414,207,1506,536);c.clip();
  qinBody(c,ox,oy,z,0,events);
  c.restore();
  c.fillStyle=grad(c,411,0,770,0,[[0,'#111B23'],[.52,'rgba(16,26,34,.76)'],[1,'rgba(16,26,34,0)']]);c.fillRect(411,180,360,574);
  type(c,({gun:'滚',fu:'拂',left:'滑音'})[target],143,492,target==='left'?105:135,paper,serif);
  line(c,150,531,234,531,amber,1.8);
  type(c,({gun:'Gǔn  /  outward sweep',fu:'Fú  /  inward sweep',left:'Slide  /  left hand'})[target],
    150,583,29,'#E5CEAC',sans);
  type(c,({gun:'无名指 · 由内向外',fu:'食指 · 由外向内',left:'左手沿弦移动'})[target],151,631,27,stone,sans);
  const qtop=oy+z*sy(0,ix), qbottom=oy+z*sy(6,ix);
  type(c,'外侧',1662,qtop-5,22,stone,sans);type(c,'OUTER',1662,qtop+19,16,stone,mono);
  type(c,'内侧',1662,qbottom+8,22,stone,sans);type(c,'INNER',1662,qbottom+31,16,stone,mono);
  if(target==='left'){
    const motion=ease(t,leftStart+.7,leftStart+4.5);
    const movingX=775+308*motion, yn=oy+z*sy(3,ix);
    line(c,748,yn+20,1140,yn+20,'rgba(139,202,191,.4)',1.25);
    arrow(c,768,yn+39,1118,yn+39,aqua,2);
    circ(c,movingX,yn,5.6,'#F1D293');c.beginPath();c.arc(movingX,yn,15.5,0,TAU);
    c.lineWidth=1.4;c.strokeStyle=aqua;c.stroke();return;
  }
  const col=outward?amber:aqua,xx=ox+z*contactX;
  const y=j=>oy+z*sy(j,contactX);
  const position=lerp(hit,hit+dir*4,sat((phase-strokeStart)/(4*step)));
  const py=y(position);
  const alpha=phase<0?.28:1-ease(phase,cycle-.36,cycle-.04);
  withAlpha(c,alpha,()=>{
    arrow(c,xx+58,y(hit)-dir*19,xx+58,py+dir*17,col,2.8);
    for(const event of events){
      const age=event.age;if(age<0||age>.34)continue;
      // A brief rim just beside the string reads as an impact, not a duplicate string.
      const a=Math.exp(-age*11);c.save();c.globalAlpha*=a;
      c.beginPath();c.arc(xx,y(event.j),8+age*40,0,TAU);c.strokeStyle=col;c.lineWidth=1.55;c.stroke();c.restore();
    }
    c.beginPath();c.arc(xx,py,11,0,TAU);c.strokeStyle=col;c.lineWidth=1.25;c.stroke();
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
// Each envelope comes from the same continuous source at the same scale. The three
// replays change the excerpt boundaries only. No waveform is reverse engineered into a fingering.
function figureEvidence(shared) {
  const music=shared?.cues?.music||[];
  const get=(id,start,end,a,b)=>music.find(m=>m.id===id)||{start,end,source_start:a,source_end:b};
  const a=get('figure_a',177.6,179.32,261.62,263.34);
  const b=get('figure_b',181.1,183.99,263.34,266.23);
  const both=get('figures_joined',186.4,191.01,a.source_start,b.source_end);
  const coda=get('coda',209,215,261,267);
  let payload=shared?.peaks?.figureDetail;
  const samples=payload?.mono_rms_shared_scale??shared?.peaks?.sections?.rush??[];
  const sampleStart=payload?.source_from_s??247;
  const sampleEnd=payload?.source_to_s??277;
  function at(sec){
    const index=sat((sec-sampleStart)/(sampleEnd-sampleStart))*(samples.length-1);
    const lo=Math.max(0,Math.floor(index)),hi=Math.min(samples.length-1,lo+1);
    return lerp(samples[lo]||0,samples[hi]||0,index-lo);
  }
  return {a,b,both,coda,at};
}
function drawEnvelopeInterval(c,at,a,b,x,y,w,col,elapsed,opacity=1) {
  if(w<1||b<=a||opacity<.005)return;
  const n=Math.ceil(w/2.5), path=new Path2D();
  function sampleHeight(i) {return Math.max(.02,at(lerp(a,b,i/n)))*105;}
  path.moveTo(x,y);
  for(let i=0;i<=n;i++)path.lineTo(x+w*i/n,y-sampleHeight(i));
  for(let i=n;i>=0;i--)path.lineTo(x+w*i/n,y+sampleHeight(i)*.55);
  path.closePath();
  withAlpha(c,opacity,()=>{
    c.fillStyle='rgba(145,169,165,.28)';c.fill(path);
    const visible=sat((elapsed-a)/(b-a))*w;
    if(visible>0){
      c.save();c.beginPath();c.rect(x-1,y-110,visible+1,174);c.clip();
      c.fillStyle=col;c.fill(path);c.restore();
    }
  });
}
function sceneFigures(c,t,shared) {
  const {a,b,both,coda,at}=figureEvidence(shared);
  const active=m=>t>=m.start&&t<m.end;
  const sourcePos=m=>m.source_start+Math.min(m.end-m.start,Math.max(0,t-m.start));
  const isCoda=t>=coda.start-.4, afterBoth=t>=both.end;
  const join=ease(t,b.end+.22,both.start-.12);
  const codaIn=ease(t,coda.start-.6,coda.start+.34);
  const axisStart=coda.source_start,axisEnd=coda.source_end;
  const x=150,width=1620,y=542;
  const sourceX=sec=>x+(sec-axisStart)/(axisEnd-axisStart)*width;
  const shiftA=-43*(1-join),shiftB=71*(1-join);
  const drawStartA=sourceX(a.source_start)+shiftA, drawStartB=sourceX(b.source_start)+shiftB;
  const showB=ease(t,b.start-.36,b.start+.08);
  const inA=active(a),inB=active(b),inJoined=active(both),inCoda=active(coda);
  const playing=inCoda?sourcePos(coda):inJoined?sourcePos(both):inB?sourcePos(b):inA?sourcePos(a):null;
  const follow=isCoda?sourcePos(coda):t>=both.start?sourcePos(both):null;
  // Fade the coloured clips back to neutral once just before the next full pass.
  const reset=1-ease(t,b.end+.26,both.start-.19);
  const heardA=follow!==null?follow:a.source_start+(sourcePos(a)-a.source_start)*reset;
  const heardB=follow!==null?follow:b.source_start+(sourcePos(b)-b.source_start)*reset;
  textHeader(c,'《流水》  /  LISTENING LAB',afterBoth?'前一串未尽，后一串已至':'两串拨弦，怎样相接？');
  type(c,afterBoth?'One figure rings into the next':'Two figures from the same performance',
    151,268,30,'#AEBEB8',sans);
  let label=(t>=both.start-.5)?'A + B':t>=b.start-.4?'B':'A';
  let caption={A:'前一串  /  FIRST FIGURE',B:'后一串  /  NEXT FIGURE','A + B':'连续原录  /  ORIGINAL AT FULL SPEED'}[label];
  if(isCoda)caption='回到乐句  /  IN CONTEXT';
  type(c,label,149,405,62,label==='B'?aqua:amber,mono);
  type(c,caption,label==='A + B'?379:228,401,26,'#D7DAD1',sans);
  const aw=sourceX(a.source_end)-sourceX(a.source_start),bw=sourceX(b.source_end)-sourceX(b.source_start);
  const dim='rgba(168,190,178,.39)';
  line(c,drawStartA,y,drawStartA+aw,y,dim,1);
  drawEnvelopeInterval(c,at,a.source_start,a.source_end,drawStartA,y,aw,amber,heardA);
  withAlpha(c,showB,()=>{
    line(c,drawStartB,y,drawStartB+bw,y,dim,1);
    drawEnvelopeInterval(c,at,b.source_start,b.source_end,drawStartB,y,bw,aqua,heardB);
  });
  withAlpha(c,codaIn,()=>{
    line(c,x,y,drawStartA,y,dim,1);line(c,drawStartB+bw,y,x+width,y,dim,1);
    drawEnvelopeInterval(c,at,axisStart,a.source_start,x,y,drawStartA-x,'#AAB5AB',sourcePos(coda),.66);
    drawEnvelopeInterval(c,at,b.source_end,axisEnd,drawStartB+bw,y,x+width-drawStartB-bw,'#AAB5AB',sourcePos(coda),.66);
  });
  // Two brackets reunite at the exact source seam as the gap closes.
  for(const [lo,span,col,txt,opacity] of [[drawStartA,aw,amber,'A',1],[drawStartB,bw,aqua,'B',showB]]){
    withAlpha(c,opacity,()=>{
      line(c,lo,y+84,lo+span,y+84,col,1.2);line(c,lo,y+73,lo,y+85,col,1.2);
      line(c,lo+span,y+73,lo+span,y+85,col,1.2);
      type(c,txt,lo+span/2,y+123,24,col,mono,'center');
    });
  }
  if(playing!==null) {
    const adjust=inA?shiftA:inB?shiftB:0,px=sourceX(playing)+adjust;
    line(c,px,y-124,px,y+58,'#F9EBD7',2.0);circ(c,px,y-123,4.1,'#FFDF9F');
  }
  withAlpha(c,join,()=>{
    const jx=sourceX(b.source_start), hi=ease(t,both.start+(a.source_end-a.source_start)-.13,both.start+(a.source_end-a.source_start)+.17);
    c.save();c.setLineDash([3,6]);line(c,jx,y-91,jx,y+70,'rgba(242,222,167,.70)',1.2);c.restore();
    type(c,'原录接点  /  JOIN',jx,y+169,18,hi?stone:'#9EADA8',sans,'center');
  });
  line(c,150,763,1770,763,'rgba(161,185,171,.25)',1);
  type(c,'来源  /  SOURCE',150,808,20,stone,sans);
  type(c,isCoda?'04:21.00   —   04:27.00':'04:21.62   —   04:26.23',360,808,22,'#CFD4CA',mono);
  type(c,joinedLegend(t,both,coda),1770,807,22,'#B3BFB7',sans,'right');
}
function joinedLegend(t,joined,coda) {
  if(t>=coda.start-.4)return '上下文  /  FULL PHRASE';
  if(t>=joined.start-.5)return '一个连续片段  /  CONTINUOUS TAKE';
  return '分开听  /  IN ISOLATION';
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
    {a:173.9,b:215.15,fn:sceneFigures}];
  for(let i=0;i<segments.length;i++){
    const s=segments[i];if(t<s.a||t>=s.b)continue;
    const fadeIn=i?ease(t,s.a,s.a+1.6):1;
    const fadeOut=i<segments.length-1?1-ease(t,s.b-1.6,s.b):1;
    withAlpha(c,Math.min(fadeIn,fadeOut),()=>s.fn(c,t,shared));
  }
}
