import { silhouette } from './silhouette.mjs';

// A drawn interpretation of Lüshi Chunqiu, Benwei. Coordinates are film pixels;
// character poses, river motion and the written quotation are keyed to film time.
const W = 1920, H = 1080, PI = Math.PI;
const ink = '#142a30';
const clip = v => Math.max(0, Math.min(1, v));
const mix = (a,b,u) => a+(b-a)*u;
const smooth = (a,b,v) => { const u = clip((v-a)/(b-a)); return u*u*(3-2*u); };
const cache = new Map();
function path(s) {
  if (!cache.has(s)) cache.set(s,new Path2D(s));
  return cache.get(s);
}
function shape(c,s,fill,stroke,width=2) {
  const p=path(s);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.strokeStyle=stroke;c.stroke(p);}
}
function oval(c,x,y,rx,ry,color) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*PI);c.fillStyle=color;c.fill();
}
function line(c,coords,color,width=2) {
  c.beginPath();c.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
  c.lineCap='round';c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function curve(c,points,color,width=2) {
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=6)c.bezierCurveTo(...points.slice(i,i+6));
  c.lineCap='round';c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function vertical(c,y0,y1,stops) {
  const g=c.createLinearGradient(0,y0,0,y1);
  for(const [n,s] of stops)g.addColorStop(n,s);
  return g;
}
function rng(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296;};
}
function surface(w,h,draw) {
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  draw(cv.getContext('2d'));return cv;
}
function ridge(c,points,base,fill,brighter,seed) {
  const r=rng(seed),mount=new Path2D();mount.moveTo(points[0][0],base);
  for(const [x,y] of points)mount.lineTo(x,y);
  mount.lineTo(points.at(-1)[0],base);mount.closePath();c.fillStyle=fill;c.fill(mount);
  c.save();c.clip(mount);
  for(let i=1;i<points.length-1;i++) {
    const [x,y]=points[i],next=points[i+1];
    if(y<next[1]) {
      const p=new Path2D();p.moveTo(x,y);p.lineTo(next[0],next[1]);
      p.bezierCurveTo(x+32,y+113,x-96,y+154,x-83,y+270);
      p.quadraticCurveTo(x-118,y+160,x,y);c.fillStyle=brighter;c.fill(p);
      for(let j=0;j<6;j++){
        const dx=r()*34,dy=r()*22;
        curve(c,[x+dx,y+dy+12,x+dx+3,y+43,x-35+dx,y+93,x-39+dx,y+122+r()*45],'rgba(37,64,62,.20)',r()*2+1);
      }
    }
  }
  c.restore();
}
function mountains() {
  return surface(2300,900,c=>{
    const r=rng(733);
    c.fillStyle=vertical(c,0,880,[[0,'#314446'],[.32,'#84958a'],[.68,'#cec6a8'],[1,'#627f75']]);c.fillRect(0,0,2300,900);
    const sun=c.createRadialGradient(1440,285,45,1440,285,540);
    sun.addColorStop(0,'rgba(255,214,144,.25)');sun.addColorStop(1,'rgba(255,214,144,0)');
    c.fillStyle=sun;c.fillRect(800,0,1350,865);oval(c,1440,265,79,79,'#ecd3a0');
    ridge(c,[[-40,551],[96,491],[170,512],[327,399],[412,420],[571,314],[613,351],[702,283],[786,357],[857,334],[1000,402],[1080,363],[1190,419],[1370,329],[1460,359],[1580,292],[1641,333],[1731,275],[1920,387],[2130,285],[2320,404]],734,'#80958a','#97a395',3);
    ridge(c,[[-35,431],[104,335],[156,349],[296,217],[350,271],[413,198],[456,248],[509,240],[615,412],[695,391],[798,504],[886,459],[1049,552],[1157,508],[1235,480],[1320,504],[1464,416],[1555,461],[1645,391],[1716,427],[1832,315],[1870,336],[1945,249],[2010,292],[2160,171],[2310,255]],788,'#496a66','#789084',7);
    const haze=vertical(c,400,760,[[0,'rgba(203,201,165,0)'],[.53,'rgba(193,205,178,.48)'],[1,'rgba(158,183,161,.53)']]);c.fillStyle=haze;c.fillRect(0,400,2300,360);
    ridge(c,[[-10,608],[115,556],[202,579],[335,489],[422,508],[486,475],[597,536],[661,521],[797,603],[948,571],[1113,622],[1280,594],[1372,557],[1485,576],[1576,515],[1732,546],[1865,478],[1981,513],[2060,479],[2150,493],[2322,429]],775,'#426761','#527970',11);
    for(let i=0;i<100;i++) {
      const x=r()*2300,y=522+r()*205;
      curve(c,[x,y,x+18,y-2,x+55,y+1,x+65+r()*76,y-3],'rgba(193,208,181,.25)',r()*2+.6);
    }
    c.fillStyle=vertical(c,660,880,[[0,'rgba(105,145,133,0)'],[.4,'#799f90'],[1,'#3e726e']]);c.fillRect(0,660,2300,240);
    for(let i=0;i<1350;i++){
      const x=r()*2300,y=667+r()*233,len=(9+r()*63)*(0.2+(y-667)/130);
      c.fillStyle=r()>.43?'rgba(202,215,183,.32)':'rgba(43,84,79,.24)';c.fillRect(x,y,len,.65+r()*1.9);
    }
  });
}
function pineTwig(c,x,y,sz,a) {
  c.save();c.translate(x,y);c.rotate(a);c.scale(sz,sz);
  const r=rng(182);
  for(let i=0;i<28;i++) {
    const px=i*3.3,py=-Math.sin(i*.13)*5;
    const dx=-8-r()*17,dy=-8-r()*18;line(c,[px,py,px+dx,py+dy],'#163a38',1.8);
    line(c,[px-3,py+2,px-17-r()*14,py+5+r()*7],'#244941',1.6);
  }
  curve(c,[0,5,21,-3,65,-7,101,0],'#203931',2.6);c.restore();
}
function bank() {
  return surface(2310,945,c=>{
    shape(c,'M 0 808 Q 145 734 250 743 L 336 715 L 488 731 L 591 705 L 781 739 Q 883 735 970 765 L 1121 761 L 1208 738 L 1391 738 L 1466 710 L 1634 742 L 1750 710 L 1870 724 L 2085 678 L 2310 692 L2310 945 L0 945Z','#283f3c');
    shape(c,'M 0 842 Q 330 754 529 755 Q 795 800 1025 787 Q 1290 757 1510 756 Q 1790 770 2010 730 L2310 718 L2310 945 L0 945Z','#182e31');
    const r=rng(501);
    for(let i=0;i<480;i++){
      const x=r()*2300,y=780+r()*140;
      line(c,[x,y,x+r()*27-16,y-r()*10],i%4?'rgba(139,168,137,.17)':'rgba(203,194,146,.23)',.8+r()*1.5);
    }
    // Overhanging pine frames the two human figures like the edge of a handscroll.
    shape(c,'M 0 -20 L263 -20 C246 47 212 72 185 112 C166 150 93 205 40 213 L0 222Z','#192e2e');
    shape(c,'M 77 120 Q 125 135 189 138 Q 273 137 354 173 L441 173 L514 157 L579 156 Q508 172 450 193 Q362 199 320 181 Q235 168 180 169 L82 164Z','#20362f');
    curve(c,[166,153,274,140,311,182,363,180],'#657260',3.5);
    for(const [x,y,s,a] of [[310,164,1.22,-.40],[361,177,1.32,.08],[414,177,1.08,-.29],[490,169,.94,-.12],[204,139,1.45,-.77],[153,148,1.55,-1.04],[54,205,1.78,-.56]]) {
      pineTwig(c,x,y,s,a);pineTwig(c,x+13,y-1,s*.8,a-.69);
    }
  });
}
let scenery,shore,paperGrain;
function assets(){
  if(scenery)return;scenery=mountains();shore=bank();
  paperGrain=surface(256,256,c=>{
    const r=rng(2444),im=c.createImageData(256,256);
    for(let i=0;i<im.data.length;i+=4){
      const n=Math.floor(r()*255);im.data[i]=n;im.data[i+1]=n;im.data[i+2]=n;im.data[i+3]=18;
    }
    c.putImageData(im,0,0);
  });
}
function horizon(c,t,offset=0){
  const pan=Math.sin(t*.053)*16+offset;
  c.fillStyle='#213b3e';c.fillRect(0,0,W,H);
  c.drawImage(scenery,-174-pan,0);
  for(let i=0;i<4;i++){
    const x=375+i*51+(t*12)%530,y=244+i%3*9-Math.sin(t*.25+i)*7;
    const q=Math.sin(t*2.1+i)*3;
    curve(c,[x-10,y+q,x-6,y-1,x-3,y-1,x,y+2,x+3,y-2,x+7,y-2,x+13,y-2+q],'#455b53',1.8);
  }
}
function stone(c,x,y,s,flip=1){
  c.save();c.translate(x,y);c.scale(s*flip,s);
  shape(c,'M-105 22 L-74 -12 L-43 -20 L-20 -61 L17 -66 L53 -41 L68 -43 L100 -11 L131 18 L86 29 L6 37Z','#293f40');
  shape(c,'M-74 -12 L-42 -18 L-19 -60 L14 -64 L-9 -20 L-50 6 L-82 13Z','#54756b');
  shape(c,'M-20 -60 L16 -65 L52 -41 L66 -42 L31 -31 L17 -41 L-5 -44Z','#839788');
  shape(c,'M18 -40 L32 -29 L10 3 L52 22 L-38 26Z','#364e4b');
  line(c,[-61,-10,-46,-16,-35,-13,-24,-25],'#8d9b82',1.4);c.restore();
}
// A low knot and hairpin distinguish Boya from the listener's high knot and beard.
function profile(c,listener){
  if(listener){
    shape(c,'M-36 29 Q-27 9 -36 -7 C-55 -22 -57 -44 -45 -58 Q-39 -67 -30 -70 Q-52 -69 -59 -84 Q-65 -99 -51 -106 Q-36 -114 -25 -106 Q-13 -97 -19 -81 L-22 -74 C9 -79 33 -65 39 -43 Q44 -30 41 -22 L42 -16 Q44 -8 50 -3 Q54 0 50 3 L44 5 L44 12 Q43 23 40 29 Q33 44 19 52 Q13 55 8 58 Q15 49 15 43 Q6 48 1 48 L4 37 Q-4 35 -10 30 L-15 44Z',ink);
  }else{
    shape(c,'M-37 30 Q-24 10 -35 -7 C-55 -23 -56 -48 -41 -63 Q-31 -72 -17 -75 Q-29 -79 -30 -93 Q-30 -107 -17 -112 Q-2 -119 9 -108 Q20 -96 11 -81 L6 -75 C25 -72 42 -58 43 -38 L41 -24 Q39 -20 41 -16 Q43 -10 47 -4 L51 1 Q52 4 47 5 L42 6 L41 11 Q42 18 36 21 Q30 25 21 24 L14 23 Q5 25 -1 42Z',ink);
    line(c,[-43,-76,24,-83],ink,3.2);
  }
}
function robe(c){
  shape(c,'M-35 18 Q-63 20 -79 45 Q-100 72 -103 123 L-128 190 Q-151 211 -162 246 Q-142 255 -125 255 L-155 274 Q-105 306 -12 291 L113 284 Q129 265 108 251 L72 220 L56 142 L40 82 Q29 45 8 33Z',ink);
}
function movingArm(c,x,y,ax,ay){
  c.save();c.translate(x,y);const len=Math.hypot(ax,ay);c.rotate(Math.atan2(ay,ax));
  c.beginPath();c.moveTo(0,-17);c.bezierCurveTo(30,-27,len*.62,-20,len-14,-19);c.lineTo(len+1,-20);
  c.lineTo(len+6,2);c.lineTo(len-12,28);c.quadraticCurveTo(len-40,37,len*.45,35);c.bezierCurveTo(6,27,-12,9,0,-17);c.closePath();c.fillStyle=ink;c.fill();
  c.restore();
}
// A held wrist and an independently moving end joint give the plucking finger
// a short preparation, a catch and a recoil. The first release is the sound cut.
function strokeAt(t){
  const beats=[2.68,6.58,13.78,16.37,29.17,34.45];
  let age=2;
  for(const at of beats){if(t>=at-.72&&t<at+1.45){age=t-at;break}}
  const lean=smooth(-.70,-.12,age)*(1-smooth(.09,.78,age));
  const pull=smooth(-.16,0,age)*(1-smooth(0,.075,age));
  const curl=smooth(0,.145,age)*(1-smooth(.22,.86,age));
  const ring=age>=0?Math.sin(age*53)*Math.exp(-age*4.8):0;
  return {lean,pull,curl,ring,age};
}
const stringY=(x,j)=>192-(x+157)*22.5/442+j*(2.45+.35*(x+157)/442);
// Draw from the metacarpal toward the tip. The changing widths give the
// knuckle volume while the last joint flattens into the pad at a contact.
function finger(c,points,widths){
  const lp=[],rp=[];
  for(let i=0;i<4;i++){
    const a=points[Math.max(0,i-1)],b=points[Math.min(3,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],den=Math.hypot(dx,dy)||1;
    const nx=-dy*widths[i]/den,ny=dx*widths[i]/den;
    lp.push([points[i][0]+nx,points[i][1]+ny]);rp.push([points[i][0]-nx,points[i][1]-ny]);
  }
  const [p0,p1,p2,p3]=lp,[q0,q1,q2,q3]=rp,tip=points[3];
  const mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
  const vx=tip[0]-points[2][0],vy=tip[1]-points[2][1],reach=widths[3]*.85/(Math.hypot(vx,vy)||1);
  c.beginPath();c.moveTo(...p0);c.quadraticCurveTo(...p1,...mid(p1,p2));
  c.quadraticCurveTo(...p2,...p3);
  c.bezierCurveTo(p3[0]+vx*reach,p3[1]+vy*reach,q3[0]+vx*reach,q3[1]+vy*reach,...q3);
  c.quadraticCurveTo(...q2,...mid(q2,q1));c.quadraticCurveTo(...q1,...q0);
  c.fillStyle=ink;c.fill();
}
function pluckHand(c,wx,wy,scale,target,stroke){
  c.save();c.translate(wx,wy);c.scale(scale,scale);
  const {lean,pull,curl}=stroke;
  const targetY=(target-wy)/scale,knuckle=1.45*lean-.72*curl;
  // The folded fingers sit behind the index. Each has its own flexion and reach.
  finger(c,[[23,1],[33,-1.3],[39.6,3.4],[40.8,8.5]],[4,3.25,2.65,2.0]);
  finger(c,[[20,1],[31,1.5],[36.4,10.4+knuckle],[34.0,15.5+knuckle]],[4.4,3.8,3.1,2.45]);
  finger(c,[[16,1.4],[27.9,5.1],[31.2,15.5+knuckle],[27.4,21.2+knuckle]],[4.9,4.1,3.5,2.65]);
  const contactX=20.2-3.1*curl;
  const tipY=targetY-1.05-4.4*(1-lean)+pull*1.7-curl*9.1;
  finger(c,[[11,5.2],[21.3+1.8*lean,9.5+knuckle],[25.2-curl*1.2,22.3+knuckle-curl*2.5],[contactX,tipY]],
    [5.2,4.35,3.6,2.75]);
  // Dorsal plane widens from the cuff into the knuckle arc. The web of the
  // thumb turns back into the index; the thumb itself stays clear of the attack.
  shape(c,'M-10 -7 C-5 -9 0 -9 5 -8 C12 -5.5 18 -7 24 -4.5 Q29 -3 31 1.4 C26.4 1.2 23.3 3.4 20 6.3 C17.8 8.2 17.2 10.4 18.5 15.8 C15.4 12.5 11 9.7 7.5 10.5 C4 11 .8 14 .4 17.9 Q.3 21.4 -3.4 24.7 Q-6.8 28 -8.6 26 Q-10.1 24.3 -7.2 20.1 Q-5.3 16.1 -6.7 12 Q-6.5 8 -9.2 6 Q-12 4 -13.4 2.1Z',ink);
  c.restore();
}
function stoppedHand(c,wx,wy,scale,target,t){
  c.save();c.translate(wx,wy);c.scale(scale,scale);
  const targetY=(target-wy)/scale,relax=Math.sin(t*1.15)*.65;
  finger(c,[[-16,9],[-24.0,12],[-30.5,16.1],[-32.2,18.1]],[3.75,3,2.5,1.95]);
  finger(c,[[-14,13],[-23.4,15.6],[-32.7,22.1],[-35.1,25.0]],[4.35,3.6,3.05,2.30]);
  finger(c,[[-12,15],[-22.7,20.3],[-31.2,28.2],[-32.6,32.3+relax]],[4.80,3.95,3.1,2.55]);
  finger(c,[[-7,16],[-17.6,23.6],[-23.1,31.8],[-22.2,36.1+relax]],[4.75,4,3.25,2.45]);
  shape(c,'M-8 -10 Q-1 -11 5 -7 Q11 -3 10 6 Q10 12 8 16 C5.4 21.6 2.6 22.1 -1.3 23 C-4.4 23.7 -7.3 23.2 -10.5 21 C-14 20.4 -17.3 18 -18.4 17.5 Q-21.3 16.4 -23.5 13.4 Q-24.1 10 -19 6 Q-12.4 2 -10 -3Z',ink);
  // One broad thumb pad bears the pressure; the other fingertips keep their
  // curved shape above the strings instead of flattening into a fan.
  const tx=-7.3;
  c.beginPath();c.moveTo(4.2,-7.2);c.bezierCurveTo(10,-3.9,11.5,.6,10.7,6.3);
  c.bezierCurveTo(10,13.3,8.8,19.4,5.9,24.5);
  c.bezierCurveTo(3.6,28.4,.5,targetY-8.9,tx+4.8,targetY-3.8);
  c.bezierCurveTo(tx+3,targetY-.9,tx+1.6,targetY+.22,tx-.8,targetY);
  c.bezierCurveTo(tx-4.4,targetY-.25,tx-4.7,targetY-2.0,tx-3.1,targetY-5.5);
  c.bezierCurveTo(tx-.7,targetY-11.4,-1.0,27.2,-.9,23.6);
  c.bezierCurveTo(-1.1,20.8,-2.2,20.0,-4.7,20.4);
  c.fillStyle=ink;c.fill();
  c.restore();
}
function restingHand(c,x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  shape(c,'M-9 -6 Q-3 -8 5 -6 Q14 -4 20 -3 Q26 -2 29 2 Q30 5 28 6 Q26 7 23 5 L16 3 Q23 9 26 9 Q29 10 28 12 Q26 14 23 13 L13 9 Q16 12 21 14 Q24 16 21 18 Q18 19 13 16 L7 13 Q9 16 13 18 Q14 20 11 21 Q8 21 4 18 L-2 13 Q-6 12 -8 9 L-13 5Z',ink);
  c.restore();
}
const qinTop='M-204 209 Q-186 193 -162 189 L-62 186 L-44 182 L59 178 L79 174 L288 167 Q303 169 308 179 Q303 189 296 192 L80 204 L67 200 L-46 208 L-61 204 L-196 217Z';
const qinSide='M-205 209 Q-183 195 -164 193 L-58 190 L-43 185 L59 184 L75 180 L284 174 Q301 174 308 179 L311 193 Q306 206 295 209 L83 221 L67 218 L-45 225 L-62 221 L-189 227 L-202 225Z';
// The bridge markers and the soundboard's ink stroke project above its filled face.
const contactArea='M-211 203 L-169 183 L-69 180 L-44 176 L54 172 L76 168 L286 160 L309 166 L317 199 L289 217 L-203 233Z';
function qin(c,t,strength,pluckX=238){
  // Seven separate strings, thirteen hui and a raised bridge on the right.
  shape(c,qinSide,'#674a3a','#172a2b',3);
  shape(c,qinTop,'#8c6549',ink,2);
  shape(c,'M-181 199 L-61 189 L-43 185 L80 178 L285 170 L294 174 L74 187 L60 189 L-121 203Z','#aa8060');
  const stroke=strokeAt(t);
  for(let k=0;k<7;k++){
    const contact=stringY(pluckX,k),d=k===3?1.7*stroke.pull:0;
    const a=k===3?stroke.ring*strength*1.8:0;
    curve(c,[-157,stringY(-157,k),-59,stringY(-59,k)+a,pluckX-65,stringY(pluckX-65,k)-a,pluckX,contact+d,
      pluckX+13,stringY(pluckX+13,k)+a*.45,270,stringY(270,k),285,stringY(285,k)],k<3?'#e0ba7f':'#d5b998',k<3?1.3:.9);
  }
  line(c,[285,168,291,189],'#3d3c32',3.3);
  for(let i=0;i<13;i++){const x=-136+i*31.4;oval(c,x,190.2-(x+136)*.064,1.7,1.25,'#f3d6a5');}
}
function boya(c,t,pluck=1){
  const breath=Math.sin(t*1.32)*1.6,stroke=strokeAt(t);
  const rightX=149,rightY=164+stroke.lean*.7-stroke.curl,pluckingX=rightX+20.2*.64;
  const leftX=64+2.2*Math.sin(t*.7),leftY=165+breath*.40;
  function arms(m){
    movingArm(m,13,70,rightX-13,rightY-70);
    pluckHand(m,rightX,rightY,.64,stringY(pluckingX,3),stroke);
    movingArm(m,-59,77,leftX+59,leftY-77);
    stoppedHand(m,leftX,leftY,.67,stringY(leftX-7.3*.67,3),t);
  }
  silhouette(c,m=>{
    shape(m,'M-168 268 Q-95 255 -53 241 L92 247 Q158 261 168 277 Q142 296 51 304 L-124 309 L-175 289Z',ink);
    robe(m);
    m.save();m.translate(-24,3+breath);m.rotate(.04+Math.sin(t*.9)*.015-smooth(24,34,t)*.05);
    profile(m,false);m.restore();arms(m);
  });
  shape(c,'M-204 225 L297 199 L299 211 L-199 240Z','#39403a',ink,2);
  shape(c,'M-180 238 L-170 237 L-177 294 L-188 294Z M255 214 L267 212 L281 271 L271 273Z','#35423d');
  qin(c,t,pluck,pluckingX);
  // Only the wrists and fingertips in front of the soundboard cross its seven strings.
  c.save();c.clip(path(contactArea));silhouette(c,arms);c.restore();
}
function ziqi(c,t,mood=0){
  const breath=Math.sin(t*1.12+.5)*1.6;
  silhouette(c,m=>{
    shape(m,'M-145 257 Q-140 223 -81 211 L61 222 Q112 227 151 273 Q119 303 15 303 L-127 296Z',ink);
    robe(m);
    m.save();m.translate(-17,3+breath);m.rotate(-.04+.14*mood+Math.sin(t*.63)*.015);
    profile(m,true);m.restore();
    // His near forearm rests across one raised knee. A sliver of sky separates the cuff from his lap.
    shape(m,'M14 208 Q58 192 102 188 Q121 185 130 196 Q145 211 143 235 L150 272 Q86 290 29 263Z',ink);
    m.save();m.translate(0,breath*.35);m.rotate(-.035*mood);
    shape(m,'M-18 57 Q5 44 25 57 Q42 71 51 96 L74 143 Q91 147 109 153 L113 171 Q92 180 71 177 Q57 176 44 162 Q18 138 -5 110 Q-27 83 -18 57Z',ink);
    restingHand(m,114,164,.45);
    m.restore();
  });
}
function pose(c,x,y,scale,flip,draw){c.save();c.translate(x,y);c.scale(scale*flip,scale);draw();c.restore();}
function label(c,x,y,cn,en,align,opacity){
  if(opacity<=0)return;c.save();c.globalAlpha*=opacity;c.textAlign=align;c.textBaseline='alphabetic';
  c.font='500 27px "SimSun","Songti SC",serif';c.fillStyle='#f4dfad';c.fillText(cn,x,y);
  c.font='italic 22px Georgia,serif';c.fillStyle='#f1dfbb';c.fillText(en,x,y+29);c.restore();
}
function wide(c,t,shared=false){
  horizon(c,t,shared?84:0);
  const drift=shared?Math.sin(t*.17)*8:mix(-25,21,smooth(0,8,t));
  c.save();c.translate(960+drift,614);c.scale(shared?1.12:1.03,shared?1.12:1.03);c.translate(-960,-614);
  c.drawImage(shore,-175-drift*.45,0);
  stone(c,458,706,1.45);stone(c,1548,704,1.40,-1);stone(c,425,733,.62,-1);
  pose(c,702,395,1.17,1,()=>boya(c,t,shared?.25:1));
  pose(c,1323,407,1.12,-1,()=>ziqi(c,t,shared?.84:.18+.22*smooth(2,6,t)));
  c.restore();
  if(!shared){const a=smooth(.25,.53,t)*(1-smooth(1.32,1.58,t));
    label(c,470,527,'伯牙','Boya','right',a);label(c,1531,528,'钟子期','Zhong Ziqi','left',a);}
}
function closeBackdrop(c,t,warm=false){
  c.drawImage(scenery,145+Math.sin(t*.13)*12,155,1550,725,0,0,W,H);
  c.fillStyle=vertical(c,0,960,[[0,'rgba(18,42,43,.32)'],[.5,'rgba(20,40,38,.08)'],[1,'rgba(15,40,42,.81)']]);
  c.fillRect(0,0,W,H);
  if(warm) {
    const g=c.createRadialGradient(745,365,20,745,365,1000);
    g.addColorStop(0,'rgba(233,195,130,.17)');g.addColorStop(1,'rgba(233,195,130,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  }
}
function closeFace(c,t,person){
  closeBackdrop(c,t,person==='boya');
  const player=person==='boya',u=player?smooth(8.6,12.4,t):smooth(3.86,5.70,t);
  const x=player?635+u*36:1262-u*24;
  pose(c,x,player?359:343,player?2.45:2.5,player?1:-1,()=>player?boya(c,t,1):ziqi(c,t,.18+u*.98));
  if(!player){
    c.save();c.globalAlpha=.65;pose(c,175,770,1.05,1,()=>qin(c,t,.72));c.restore();
  }
}
function stringMacro(c,t,strong,shot='river'){
  closeBackdrop(c,t,true);
  const reverse=shot==='return', opening=shot==='first';
  const u=reverse?smooth(32,38,t):smooth(13.2,18.4,t);
  c.save();c.translate(950+(reverse?-85:55)*u,534-u*22);c.rotate(reverse?-.058:-.085);
  // In the first cut the two fingertips and the struck fourth string fill the frame.
  const zoom=opening?5.15:3.65;
  c.scale(zoom,zoom);c.translate(opening?-174:-82,opening?-171:-180);
  shape(c,'M-350 123 Q-48 88 60 121 L255 135 Q376 153 405 206 L405 310 L-350 310Z','#314440');
  const stroke=strokeAt(t);
  const rightX=218+stroke.lean*.95,rightY=147+stroke.lean*.8-stroke.curl*1.5;
  const pluckingX=rightX+20.2,contactY=stringY(pluckingX,3);
  const slide=smooth(13.85,15.3,t)-smooth(16.50,17.6,t)
              +smooth(33.70,35.20,t)-smooth(35.85,37.05,t);
  const leftX=74+6.5*slide,leftY=145+slide*1.2+Math.sin(t*1.2)*.5;
  function hands(m){
    pluckHand(m,rightX,rightY,1,contactY,stroke);
    shape(m,'M200 128 L222 130 L225 136 Q212 140 211 151 L207 158 L199 157 L210 144Z',ink);
    m.beginPath();m.moveTo(61,120);m.lineTo(75,120);
    m.bezierCurveTo(78,125,leftX+6,leftY-8,leftX+7,leftY-2);
    m.lineTo(leftX-10,leftY+5);m.quadraticCurveTo(58,144,56,136);
    m.fillStyle=ink;m.fill();
    shape(m,'M60 108 L84 114 L82 128 Q72 133 67 146 L62 153 L50 153 L65 128Z',ink);
    stoppedHand(m,leftX,leftY,1,stringY(leftX-7.3,3),t);
  }
  silhouette(c,m=>{
    shape(m,'M-266 -96 L66 -96 Q81 -48 71 -16 Q88 5 78 35 L53 80 Q0 105 -38 158 L-134 193 L-271 191Z',ink);
    shape(m,'M33 -40 Q76 -42 96 -7 Q120 34 149 57 Q178 80 207 113 L226 137 L206 161 Q176 154 143 133 Q107 107 72 65 L28 32Z',ink);
    shape(m,'M-155 -30 Q-86 -18 -56 29 Q-34 71 28 91 L82 111 L75 133 L54 155 Q21 147 -26 125 Q-75 104 -110 67 L-162 28Z',ink);
    hands(m);
  });
  qin(c,t,strong,pluckingX);
  // Sound crosses into the landscape from the struck string. The first length
  // runs along the soundboard before a few loose ink strokes lift past the bridge.
  const mag=reverse?1-smooth(33,37.7,t):smooth(13.78,17.4,t);
  c.save();
  for(let k=0;k<3;k++){
    const pts=[];
    for(let i=0;i<=40;i++){
      const u=i/40,x=pluckingX+156*u,loose=smooth(.19,.66,u);
      const y=contactY-156*u*.053-loose*(8+13*k+9*Math.sin(u*6+t*1.55+k*.78));
      pts.push(x,y);
    }
    line(c,pts,k===0?'rgba(224,215,153,'+(mag*.55)+')':'rgba(147,196,175,'+(mag*.5)+')',.45+k*.16);
  }
  c.restore();
  c.save();c.clip(path(contactArea));silhouette(c,hands);c.restore();
  c.restore();
}
// A mountain current seen from above. Every drawn streamline is tied to the
// same S-shaped channel, so that the water follows the rocks in perspective.
function channel(u) {
  const w=2+846*u**1.44,mid=1010+Math.sin(4.9*u+1.08)*310*u+210*Math.sin(8*u+1.2)*u**1.2;
  return [mid,w,435+u*485];
}
function river(c,t,impact){
  const shift=(t-18)*2.2;
  c.save();c.translate(960,490);const zoom=1.015+.035*smooth(19,27,t);c.scale(zoom,zoom);c.translate(-960+shift*.26,-490);
  c.drawImage(scenery,110,32,1735,681,0,0,1920,795);
  // In a river canyon the wet rock walls stay still and water bends past them.
  const edges=[];
  for(let i=0;i<=40;i++){
    const u=i/40,[x,w,y]=channel(u),j=Math.sin(i*2.36)*3*(.2+u);
    edges.push([x-w+j,y,x+w+j,y]);
  }
  const trace=new Path2D();trace.moveTo(edges[0][0],edges[0][1]);
  for(const e of edges)trace.lineTo(e[0],e[1]);
  for(const e of edges.slice().reverse())trace.lineTo(e[2],e[3]);trace.closePath();
  c.fillStyle=vertical(c,295,917,[[0,'#9eb0a0'],[.32,'#85b4a2'],[.69,'#478c82'],[1,'#33756f']]);c.fill(trace);
  c.save();c.clip(trace);
  for(let k=0;k<144;k++){
    const lane=(k*.6180339887%1)*1.94-.97;
    const travel=(k*.317215+t*(.052+.004*(k%8)))%1;
    const len=.017+.048*(.5+.5*Math.sin(k*3.7))+.017*travel;
    const a=[];
    for(let j=0;j<=8;j++){
      const u=Math.min(1,travel+j*len/8),[x,w,y]=channel(u);
      const wig=Math.sin(u*31+lane*4+t*.55+k*.013)*w*.052;
      a.push(x+lane*w+wig,y+Math.sin(u*74+lane*6)*u*3.5);
    }
    line(c,a,k%5===0?'rgba(243,221,168,.85)':k%3===0?'rgba(224,233,202,.72)':'rgba(165,209,186,.67)',
      .8+travel*(k%3===0?3.4:1.8));
  }
  c.restore();
  for(const [x,y,s,fl] of [[1042,480,.44,1],[912,440,.26,1],[1135,571,.66,-1],[735,645,1.16,1],[1285,714,1.15,-1],[325,817,1.56,-1]]){
    stone(c,x,y,s,fl);
    for(let n=0;n<4;n++){
      const phase=(t*.62+n*.25+x*.001)%1,al=(1-phase)*(.42+impact*.21);
      curve(c,[x-55*s-phase*25*s,y+14*s,x-32*s,y+34*s+phase*19*s,x+50*s,y+32*s+phase*9*s,x+110*s+phase*30*s,y+11*s+phase*20*s],'rgba(225,229,195,'+al+')',1+2.2*s);
    }
  }
  // Foreground escarpment lends depth to the plunge from the strings.
  shape(c,'M0 466 L135 498 L184 484 L317 540 L361 536 L517 589 L546 610 L478 614 L377 599 L310 613 L249 605 L168 661 L0 685Z','#344e49');
  shape(c,'M0 466 L135 498 L184 484 L317 540 L361 536 L517 589 L546 610 L453 583 L372 564 L302 560 L175 507 L111 526 L0 505Z','#78917b');
  c.restore();
}
function gust(c,t,impact){
  const time=t-18;
  // A few pale strokes blowing out of frame retain the hand-drawn texture.
  for(let i=0;i<18;i++) {
    const u=(i*.0773+time*.16)%1,x=175+1550*u,y=438+i%5*33-Math.sin(u*PI)*55;
    const a=Math.sin(u*PI)*impact;
    if(a<.04)continue;
    curve(c,[x,y,x+18,y-6,x+31,y-2,x+46,y-8],'rgba(227,232,198,'+(a*.43)+')',1.4);
  }
}
function quoteScene(c,t){
  // Fan of water enters from the instrument and opens onto a real spatial
  // relation between speaker and listener, instead of a quotation card.
  const u=smooth(16.8,20.2,t);
  river(c,t,u);gust(c,t,u);
  const alpha=1-smooth(20.2,22.4,t);
  if(alpha>.001){c.save();c.globalAlpha=alpha;
    pose(c,1589-(t-17)*15,526,2.04,-1,()=>ziqi(c,t,.87));c.restore();}
}
function recognition(c,t){
  wide(c,t,true);
  const a=.5*(1-smooth(28.2,31.3,t));
  if(a>0){
    for(let k=0;k<4;k++){
      const pts=[];for(let i=0;i<=42;i++){
        const x=780+i*15,u=i/42;pts.push(x,589-u*125+Math.sin(u*8+t*1.4+k*.5)*Math.sin(u*PI)*14+k*5);
      }
      line(c,pts,'rgba(214,223,167,'+a+')',1.6);
    }
  }
}
function paperEnd(c,t){
  const u=smooth(37,41,t), v=smooth(39.8,44.5,t), center=960;
  c.fillStyle=vertical(c,0,H,[[0,'#1b3034'],[.72,'#253e40'],[1,'#12252d']]);c.fillRect(0,0,W,H);
  c.save();c.translate(center,442+10*(1-v));c.rotate(-.102+.077*v);c.scale(.94+.22*v,.94+.22*v);
  const reveal=smooth(37,40,t),wid=28+624*reveal;
  c.save();c.beginPath();c.rect(-wid,-290,wid*2,583);c.clip();
  c.fillStyle=vertical(c,-289,293,[[0,'#b4aa8d'],[.075,'#dfcc9d'],[.46,'#e7d5ac'],[.93,'#cfbf99'],[1,'#b7aa85']]);c.fillRect(-656,-290,1312,584);
  const grain=c.createPattern(paperGrain,'repeat');c.fillStyle=grain;c.fillRect(-656,-290,1312,584);
  for(let i=0;i<13;i++){
    const x=-595+i*98;line(c,[x,-245,x,251],'rgba(137,115,78,.17)',1.15);
  }
  const script='"KaiTi","STKaiti","SimSun",serif';
  c.textAlign='center';c.textBaseline='middle';c.font='38px '+script;c.fillStyle='#64634f';
  ['伯牙鼓琴','鍾子期聽之'].forEach((column,j)=>Array.from(column).forEach((ch,i)=>c.fillText(ch,380+j*76,-157+i*54)));
  // Write from top to bottom under a traveling brush tip. The source title
  // is small, like a handscroll colophon; the main field stays pictorial.
  c.save();c.beginPath();c.rect(-193,-208,310,Math.max(0,430*smooth(38.8,42.1,t)));c.clip();
  c.font='235px '+script;c.fillStyle='#33463d';c.fillText('水',-21,-7);c.restore();
  c.save();c.globalAlpha=.82*u;c.fillStyle='#984e3a';c.fillRect(246,133,42,48);c.strokeStyle='#c28a65';c.strokeRect(250,137,34,40);
  c.fillStyle='#dfbf8b';c.font='21px '+script;c.fillText('本',267,148);c.fillText('味',267,168);c.restore();
  c.restore();c.restore();
  const lift=smooth(41.35,43.0,t),w=smooth(37.9,38.7,t)*(1-smooth(41.6,43.0,t));
  if(w>0){c.save();c.globalAlpha=w;c.translate(932+Math.sin((t-39)*3.3)*54+lift*155,321+182*smooth(38.8,41.65,t)-140*lift);c.rotate(.53);
    shape(c,'M-7 -235 Q-4 -243 3 -242 L8 -239 L7 -21 L1 -17 L-7 -22Z','#7b5a40','#34433c',2);
    shape(c,'M-7 -27 L7 -27 L8 -14 Q16 -2 1 23 Q2 8 -7 2 Q-12 -8 -7 -27Z','#323e35');
    line(c,[-3,-225,-3,-39],'#cfb07c',2.6);c.restore();}
  if(t<43.65){c.save();c.globalAlpha=u*(1-smooth(42.8,43.65,t));
    c.textAlign='left';c.fillStyle='#dbc79f';c.font='24px Georgia,"SimSun",serif';
    c.fillText('《吕氏春秋·本味》  /  Annals of Lü Buwei',212,798);c.restore();}
}
const scenes=[
  [0,    (c,t)=>wide(c,t)],
  // Cut into the first attack at 217.680, then reverse on “Across from him” at 218.675.
  [1.59, (c,t)=>stringMacro(c,t,1,'first'),0],
  [3.675,(c,t)=>closeFace(c,t,'ziqi'),0],
  [8.6,  (c,t)=>closeFace(c,t,'boya')],
  [12.4, (c,t)=>stringMacro(c,t,.90)],
  [17.9, (c,t)=>quoteScene(c,t)],
  [26.9, (c,t)=>recognition(c,t)],
  [32.8, (c,t)=>stringMacro(c,t,.32,'return')],
  [37.7, (c,t)=>paperEnd(c,t)]
];
export function boyaStory(c,filmTime){
  assets();
  const t=filmTime-215;
  let i=scenes.length-1;while(i>0 && t<scenes[i][0])i--;
  c.save();
  const rem=t-scenes[i][0],dissolve=scenes[i][2]??.19;
  if(i>0&&rem<dissolve){
    scenes[i-1][1](c,t);c.save();c.globalAlpha*=smooth(0,dissolve,rem);scenes[i][1](c,t);c.restore();
  }else scenes[i][1](c,t);
  // Keeping the lower frame dark ensures the real bilingual subtitles remain
  // clear even when the river fills the screen.
  c.fillStyle=vertical(c,680,1040,[[0,'rgba(13,29,34,0)'],[.47,'rgba(13,29,34,.83)'],[.78,'#0d1d23'],[1,'#0c1a22']]);c.fillRect(0,680,W,400);
  const shade=c.createLinearGradient(0,0,0,198);shade.addColorStop(0,'rgba(11,27,31,.37)');shade.addColorStop(1,'rgba(11,27,31,0)');c.fillStyle=shade;c.fillRect(0,0,W,198);
  c.globalAlpha*=.74;c.fillStyle=c.createPattern(paperGrain,'repeat');c.fillRect(0,0,W,H);c.restore();
  if(t<.38){c.save();c.globalAlpha=1-smooth(0,.38,t);c.fillStyle='#0c1a22';c.fillRect(0,0,W,H);c.restore();}
  // The waveform axis settles on Boya's fourth string as the landscape appears.
  if(t<.8){
    c.save();c.globalAlpha*=1-smooth(0,.8,t);
    line(c,[480,629,1013,603],'rgba(146,192,181,.82)',2);c.restore();
  }
}
