import {drawBoyaInstrument} from './boya-qin-3d.mjs';
import {drawRiverModel} from './river-3d.mjs';
// A drawn interpretation of Lüshi Chunqiu, Benwei. Coordinates are film pixels;
// character poses, river motion and the written quotation are keyed to film time.
const W = 1920, H = 1080, PI = Math.PI;
const ink = '#142a30', gold = '#e6c28c', pale = '#ead7af';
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
// Transparent pigment and a broad light plane do most of the modelling. Fine
// lines are reserved for changes in an actual surface: knuckle, seam or ridge.
function wash(c,x0,y0,x1,y1,colors){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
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
let scenery,softScenery,shore,paperGrain;
function assets(){
  if(scenery)return;scenery=mountains();shore=bank();
  // A lower-contrast background plate gives the portrait focus. Filter once,
  // on the plate itself, so moving fingers and the drawn contour stay sharp.
  softScenery=surface(scenery.width,scenery.height,c=>{
    c.filter='blur(3.5px)';c.drawImage(scenery,-4,-4,scenery.width+8,scenery.height+8);
  });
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
  // Broken reflection of the painted sun: narrow strokes in the distance
  // spread laterally toward the eye. The nearer bank and players occlude it.
  for(let i=0;i<56;i++){
    const depth=i/56,phase=i*2.399+t*(.31+.23*depth);
    const x=1266-pan+Math.sin(i*17.32+Math.sin(phase)*.28)*(18+99*depth);
    const y=665+depth*102+Math.sin(phase)*1.2;
    const alpha=(.05+.17*Math.max(0,Math.sin(phase)))*(1-depth*.34);
    curve(c,[x-4-17*depth,y,x-2,y-.45,x+5+5*depth,y+.5,x+10+18*depth,y-.2],
      'rgba(244,213,150,'+alpha+')',.64+depth*1.3);
  }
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
function beard(c){
  shape(c,'M-2 7 Q12 20 26 15 L38 10 L49 1 Q46 19 34 26 L20 30 L11 38 L5 27 L-1 37 L-8 19Z','#343a32');
  curve(c,[3,15,16,24,22,22,33,19],'#776a4b',1.6);
}
// Profile faces share the line weight of the cut paper, while the headdress,
// jaw, eyebrows and hair are individually drawn for the two characters.
function face(c,listener,blink,smile,gaze=0){
  const complexion=wash(c,39,-31,-20,33,listener?
    ['#dcb482','#c58f65','#a77958']:['#efd0a0','#dca87e','#a47d64']);
  shape(c,'M-38 -35 Q-15 -65 15 -55 Q42 -47 42 -25 L45 -11 L54 1 L50 5 L44 5 L43 12 Q40 24 24 27 L10 23 L-1 44 L-31 27 L-26 3 L-44 -8Z',complexion,ink,2.6);
  shape(c,'M-34 -26 Q-11 -52 20 -43 Q28 -41 38 -30 L38 -19 Q31 -29 22 -25 Q13 -20 14 -15 L17 -4 L10 4 L10 15 L5 26 L-7 30 L-22 16Z',listener?'#a77553':'#b98e66');
  // Rim of the cheek turns into warm bounced light, separate from the ear.
  shape(c,'M13 -9 Q19 -15 28 -12 Q35 -8 41 -11 Q39 -4 32 -.5 Q25 1 18 4 Q19 -3 13 -9Z',
    wash(c,36,-12,17,4,['rgba(253,213,163,.62)','rgba(206,143,107,.10)']));
  curve(c,[37,-27,42,-26,39,-18,42,-13],'#eeca98',1.05);
  shape(c,'M-42 -6 Q-65 -37 -41 -60 Q-31 -80 3 -72 Q30 -73 44 -48 L46 -33 Q31 -44 16 -47 Q0 -46 -13 -30 L-9 -17 L-20 -14 L-23 3 L-34 5Z','#233531',ink,2.6);
  shape(c,'M-47 -54 Q-36 -73 -9 -69 Q10 -73 33 -56 Q7 -65 -19 -58 Q-38 -51 -47 -37Z','#4d5745');
  if(listener){
    shape(c,'M-40 -64 L-57 -80 Q-66 -96 -48 -111 Q-23 -120 -16 -100 L-19 -75Z','#33423a',ink,2.2);
    shape(c,'M-19 -74 Q-1 -83 9 -75 L40 -52 L38 -43 Q16 -59 -1 -64 L-21 -62Z','#a7a185');
    curve(c,[-42,-100,-57,-85,-47,-77,-35,-79],'#70806b',2.3);
    beard(c);
  }else{
    shape(c,'M-25 -68 L-26 -84 Q-40 -100 -25 -111 Q-8 -125 9 -111 Q27 -91 11 -77 L6 -68Z','#293b35',ink,2.4);
    shape(c,'M-34 -80 Q-7 -89 14 -80 L17 -72 L-30 -70Z','#bca277');
    line(c,[-50,-74,32,-86],'#e1bc75',4);oval(c,33,-86,5.7,4,'#e1bc75');
    curve(c,[-23,-107,-6,-116,12,-98,2,-89],'#60694f',2.4);
    shape(c,'M14 14 Q26 20 40 14 Q34 25 22 25 L16 30 L13 25 L9 25Z','#4d4437');
  }
  for(let i=0;i<6;i++){
    const y=i*2.5;
    curve(c,[-43,-48+y,-30,-69+y,-9,-69+y,9+i*2,-64+y*.75],
      i%2?'#48574a':'#60705b',.6);
  }
  shape(c,'M-24 -14 Q-34 -21 -36 -9 Q-37 5 -24 10 L-18 5 L-18 -9Z','#c4966b',ink,1.8);
  curve(c,[-30,-8,-25,-13,-21,-8,-25,-2],'#85664d',1.4);
  c.save();c.translate(0,-1.55*gaze);
  shape(c,'M17 -26 Q29 -32 39 -26 L38 -23 Q28 -26 17 -22Z','#394037');
  c.restore();
  if(blink<.75){
    shape(c,'M20 -16 Q29 -20 37 -17 Q30 -11 22 -13Z','#e1be93');
    curve(c,[19,-16,24,-19,32,-19,37,-17],'#343b33',2);
    oval(c,30.4+2.5*gaze,-16.1+1.1*gaze,2.25,2.35,'#28332d');
    oval(c,30.3+2.5*gaze,-16.9+1.1*gaze,.64,.60,'#f1dfba');
  }else curve(c,[20,-15,24,-12,32,-13,37,-16],'#424638',2);
  curve(c,[41,-17,39,-9,47,-3,49,1],'#a87550',1.35);
  curve(c,[32,10+smile,36,12,40,10,44,9-smile],'#7c4e3e',1.7);
  line(c,[7,25,1,35,-4,37],'#8c7357',1.4);
}
function sleeve(c,listener) {
  const body=wash(c,35,35,-105,262,listener?
    ['#a2ad93','#718977','#526c61','#324c49']:['#d59b72','#b76f52','#995541','#69423a']),mid=listener?'#405e58':'#82463a',light=listener?'#89a08b':'#c68a61';
  shape(c,'M-35 18 Q-63 20 -79 45 Q-100 72 -103 123 L-128 190 Q-151 211 -162 246 Q-142 255 -125 255 L-155 274 Q-105 306 -12 291 L113 284 Q129 265 108 251 L72 220 L56 142 L40 82 Q29 45 8 33Z',body,ink,3);
  shape(c,'M-75 54 Q-102 85 -97 133 L-128 194 L-162 245 Q-129 257 -111 247 L-152 274 Q-81 284 -35 275 L-63 253 L-29 229 Q-60 189 -51 158 L-59 111Z',mid);
  // Narrow ridgelines face the sky; the broad return on each hanging fold
  // falls into shade rather than decorating the robe with parallel outlines.
  shape(c,'M-69 48 Q-79 96 -88 145 Q-93 167 -110 193 Q-84 163 -79 139 Q-73 93 -59 53Z',
    listener?'#6f8878':'#b77253');
  shape(c,'M-48 88 Q-52 125 -40 157 L-50 176 Q-47 140 -60 117Z',mid);
  shape(c,'M-92 238 Q-48 207 2 206 Q-29 218 -49 225 Q-63 226 -92 238Z',
    listener?'#8a9c84':'#c28a66');
  shape(c,'M-39 25 L-26 17 L13 32 L22 41 L-13 92 L-36 131 L-46 129 L-20 70Z',pale,ink,1.7);
  shape(c,'M-30 24 L-18 23 L5 35 L-24 69 L-20 47Z','#4a594e');
  shape(c,'M-73 179 Q-6 194 54 172 L60 189 Q0 211 -76 193Z','#374c45',ink,1.4);
  curve(c,[-109,218,-91,213,-62,208,-40,210],light,2.4);
  curve(c,[-127,239,-79,222,-42,224,-17,219],mid,2.3);
  curve(c,[-88,262,-57,246,-4,245,24,235],light,2.4);
  curve(c,[18,205,41,219,68,234,83,250],mid,3);
  curve(c,[-63,64,-74,93,-70,108,-78,135],light,2);
  curve(c,[-73,73,-79,95,-77,114,-85,127],mid,1.3);
}
function movingArm(c,x,y,ax,ay,body,shade,trim){
  c.save();c.translate(x,y);const len=Math.hypot(ax,ay);c.rotate(Math.atan2(ay,ax));
  c.beginPath();c.moveTo(0,-17);c.bezierCurveTo(30,-27,len*.62,-20,len-14,-19);c.lineTo(len+1,-20);
  c.lineTo(len+6,2);c.lineTo(len-12,28);c.quadraticCurveTo(len-40,37,len*.45,35);c.bezierCurveTo(6,27,-12,9,0,-17);c.closePath();c.fillStyle=wash(c,0,-23,11,34,[trim,body,body,shade]);c.fill();c.lineWidth=2;c.strokeStyle=ink;c.stroke();
  c.beginPath();c.moveTo(3,13);c.quadraticCurveTo(len*.5,27,len-2,2);c.lineTo(len-12,28);c.quadraticCurveTo(len*.45,49,5,21);c.closePath();c.fillStyle=shade;c.fill();
  curve(c,[9,-10,len*.24,-21,len*.55,-12,len-24,-14],'rgba(244,215,166,.43)',1.3);
  curve(c,[len*.42,29,len*.71,26,len-32,19,len-16,10],'rgba(39,43,38,.35)',1.35);
  line(c,[len-14,-19,len-7,4,len-20,24],trim,4);
  line(c,[len-10,-18,len-3,3,len-16,22],'rgba(239,215,170,.72)',.85);
  c.restore();
}
const flesh='#d7ac83', lightSkin='#e2bb91', skinInk='#4b4438';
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
function finger(c,points,widths,fill,nail=false){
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
  // Model the dorsal side and compress the underside across the long axis.
  const sx=points[2][0]-points[0][0],sy=points[2][1]-points[0][1];
  const inv=1/(Math.hypot(sx,sy)||1),nx=-sy*inv,ny=sx*inv;
  const cx=points[2][0],cy=points[2][1],r=widths[2];
  c.fillStyle=fill;c.fill();c.save();c.clip();
  c.fillStyle=wash(c,cx+nx*r,cy+ny*r,cx-nx*r,cy-ny*r,
    ['rgba(245,217,172,.53)','rgba(237,186,141,.05)','rgba(119,71,54,.37)']);
  c.fillRect(-59,-23,119,106);c.restore();
  c.lineWidth=.78;c.strokeStyle=skinInk;c.stroke();
  // A short crease wraps across the middle joint, interrupted at its lit edge.
  const ex=(points[1][0]+cx)*.5,ey=(points[1][1]+cy)*.5;
  curve(c,[ex+nx*r*.66,ey+ny*r*.66,ex+.1,ey-.25,
    ex-nx*r*.37,ey-ny*r*.37,ex-nx*r*.53,ey-ny*r*.53],'rgba(125,82,63,.51)',.39);
  if(nail){
    const [dx,dy]=[tip[0]-points[2][0],tip[1]-points[2][1]];
    c.save();c.translate(tip[0]-.31*dx,tip[1]-.31*dy);c.rotate(Math.atan2(dy,dx));
    // The nail follows the distal phalanx as it folds; the free edge
    // stays slightly paler than the translucent plate.
    shape(c,'M-3.4 -1.35 Q-1.9 -2.38 1.34 -1.66 Q3.01 -1.30 3.04 -.26 Q3.0 .91 1.53 1.33 Q-.94 1.67 -2.74 .92 Q-3.68 .32 -3.4 -1.35Z',
      wash(c,-2.9,-1.4,2.7,1.2,['#c79474','#e5b897','#efcca6']),'rgba(146,100,76,.68)',.36);
    curve(c,[1.7,-1.30,2.6,-1.19,3.03,-.79,2.82,.18],'#f3d7b1',.50);
    c.restore();
  }
}
function pluckHand(c,wx,wy,scale,target,stroke){
  c.save();c.translate(wx,wy);c.scale(scale,scale);
  const {lean,pull,curl}=stroke;
  const targetY=(target-wy)/scale,knuckle=1.45*lean-.72*curl;
  // Distal joints trail the attack by a few frames; the unused fingers
  // stay loosely folded and only follow the release after the index has left.
  const lag=smooth(.075,.27,stroke.age)*(1-smooth(.34,.91,stroke.age));
  // The folded fingers sit behind the index. Each has its own flexion and reach.
  finger(c,[[23,1],[33,-1.3],[39.6-.8*lag,3.4+1.0*lag],[40.8-2.1*lag,8.5+1.0*lag]],[4,3.25,2.65,2.0],'#c59a76');
  finger(c,[[20,1],[31,1.5],[36.4-1.2*lag,10.4+knuckle],[34.0-2.8*lag,15.5+knuckle+lag]],[4.4,3.8,3.1,2.45],'#cfa17b');
  finger(c,[[16,1.4],[27.9,5.1],[31.2-1.4*lag,15.5+knuckle],[27.4-3.3*lag,21.2+knuckle-1.3*lag]],[4.9,4.1,3.5,2.65],flesh,true);
  const contactX=20.2-5.7*curl;
  const tipY=targetY-1.05-6.5*(1-lean)+pull*1.7-curl*12.1;
  finger(c,[[11,5.2],[21.3+1.8*lean,9.5+knuckle],[25.2-curl*1.2,22.3+knuckle-curl*2.5],[contactX,tipY]],
    [5.2,4.35,3.6,2.75],lightSkin,true);
  // Dorsal plane widens from the cuff into the knuckle arc. The web of the
  // thumb turns back into the index; the thumb itself stays clear of the attack.
  shape(c,'M-10 -7 C-5 -9 0 -9 5 -8 C12 -5.5 18 -7 24 -4.5 Q29 -3 31 1.4 C26.4 1.2 23.3 3.4 20 6.3 C17.8 8.2 17.2 10.4 18.5 15.8 C15.4 12.5 11 9.7 7.5 10.5 C4 11 .8 14 .4 17.9 Q.3 21.4 -3.4 24.7 Q-6.8 28 -8.6 26 Q-10.1 24.3 -7.2 20.1 Q-5.3 16.1 -6.7 12 Q-6.5 8 -9.2 6 Q-12 4 -13.4 2.1Z',wash(c,-1,-7,9,22,['#e9c69b','#d9a981','#bb8665']));
  curve(c,[-10,-8,-4,-6,-.5,-9,4,-8,10,-7,19,-8,25,-4,27,-3,27.9,-1,28,1],skinInk,1.1);
  curve(c,[-13.4,2.1,-12,4,-6.5,7.5,-6.7,12,-6.3,16.7,-5.7,17.2,-7.2,20.1,-11,25.7,-9,28.9,-5.8,27.1,-2.9,25.3,.9,20.5,.4,17.9,1,14.5,4.4,11,7.5,10.5],skinInk,.95);
  shape(c,'M-7.8 24 Q-7 21.9 -5.1 21 Q-3.8 20.9 -4.2 22.4 Q-4.9 24.4 -6.5 25.4 Q-8.7 26.2 -7.8 24Z','#e6c3a1');
  shape(c,'M-5 -5 Q2 -7 7 -5.2 Q14 -5 20 -4 Q13 -2 10 -.2 Q5 1 -1 -.8Z',
    'rgba(248,216,174,.43)');
  curve(c,[4,-2,9,-2,14,-2,17.5,-3.4],'rgba(249,216,172,.79)',.65);
  curve(c,[7,4.6,10.7,3.0,14.7,1.7,19.0,2.2],'rgba(155,109,78,.43)',.53);
  curve(c,[-3,2,2,.7,6,.9,9,2.3],'#cc9c74',.65);
  curve(c,[22.2,13.2+knuckle,23.0,12.8+knuckle,24.1,12.8+knuckle,24.8,13.0+knuckle],'#bb916c',.53);
  c.restore();
}
function stoppedHand(c,wx,wy,scale,target,t){
  c.save();c.translate(wx,wy);c.scale(scale,scale);
  const targetY=(target-wy)/scale,relax=Math.sin(t*1.15)*.65;
  finger(c,[[-16,9],[-24.0,12],[-30.5,16.1],[-32.2,18.1]],[3.75,3,2.5,1.95],'#bd906f');
  finger(c,[[-14,13],[-23.4,15.6],[-32.7,22.1],[-35.1,25.0]],[4.35,3.6,3.05,2.30],'#cfa17c');
  finger(c,[[-12,15],[-22.7,20.3],[-31.2,28.2],[-32.6,32.3+relax]],[4.80,3.95,3.1,2.55],flesh,true);
  finger(c,[[-7,16],[-17.6,23.6],[-23.1,31.8],[-22.2,36.1+relax]],[4.75,4,3.25,2.45],lightSkin,true);
  shape(c,'M-8 -10 Q-1 -11 5 -7 Q11 -3 10 6 Q10 12 8 16 C5.4 21.6 2.6 22.1 -1.3 23 C-4.4 23.7 -7.3 23.2 -10.5 21 C-14 20.4 -17.3 18 -18.4 17.5 Q-21.3 16.4 -23.5 13.4 Q-24.1 10 -19 6 Q-12.4 2 -10 -3Z',wash(c,7,-6,-11,24,['#ecc99d','#dbaf83','#b88968']));
  curve(c,[-8,-10,-12,0,-15,2,-19,6,-22,8,-23.4,10,-23.3,13],skinInk,1.04);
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
  c.fillStyle=wash(c,10,0,-9,targetY,['#e8c196','#d5a37c','#ba8664']);c.fill();c.strokeStyle=skinInk;c.lineWidth=1.05;c.stroke();
  c.save();c.translate(tx-.4,targetY-3.0);c.rotate(.58);
  shape(c,'M-3 -3.5 Q-.6 -4.2 1.9 -3.0 Q2.7 -1.0 1.65 1.1 Q-.3 1.9 -2.6 1.0 Q-3.3 -.7 -3 -3.5Z','#e7c4a0');c.restore();
  curve(c,[.4,11,-1.2,13,-3,13.9,-4.3,15],'#b58c69',.64);
  curve(c,[-14.6,23.0,-15.5,22.0,-16.2,21.6,-17.2,21.5],'#bd9472',.55);
  curve(c,[-4.0,targetY-10.4,-3.7,targetY-10.8,-2.8,targetY-11,-2.2,targetY-10.8],'#bd9472',.49);
  curve(c,[-3,2,-6,5,-10,8,-13,9],'#e7be92',.82);
  c.restore();
}
function restingHand(c,x,y,angle,turned=false){
  c.save();c.translate(x,y);c.rotate(angle);
  if(turned){
    // His nearer palm turns in against the fold at the knee, fingers partly foreshortened.
    shape(c,'M-11 -5 Q-4 -7 4 -7 Q12 -7 17 -4 Q22 -3 26 1 Q28 4 26.5 5 Q25 6 22.4 4.7 L18.2 2.1 Q22.6 5.5 24.7 8.5 Q26 11 24 12 Q22.7 12.6 20.1 10.1 L15.5 6.5 Q19 11.1 20.6 14 Q21.8 16.3 20.0 17.0 Q18.2 17.7 16.2 15.5 L11.8 10.9 Q13.5 13.7 13.3 16.2 Q13.1 18.2 11.4 18.5 Q9.3 18.6 8.3 16.1 Q6.6 13.5 3.9 11.3 Q.3 9 -2 8.9 Q-7 9 -11 6.5Z','#d8ad83',skinInk,1.05);
    curve(c,[-4.4,4.8,-1.2,3.8,3.1,5.2,6.2,7.9,9,10.2,12,10.3,14.4,8.5],'#9f795d',.67);
  }else{
    shape(c,'M-9 -6 Q-3 -8 5 -6 Q14 -4 20 -3 Q26 -2 29 2 Q30 5 28 6 Q26 7 23 5 L16 3 Q23 9 26 9 Q29 10 28 12 Q26 14 23 13 L13 9 Q16 12 21 14 Q24 16 21 18 Q18 19 13 16 L7 13 Q9 16 13 18 Q14 20 11 21 Q8 21 4 18 L-2 13 Q-6 12 -8 9 L-13 5Z','#caa07a',skinInk,1.1);
    curve(c,[-4,8,.6,11,7,15,12,12],'#9d775d',.62);
  }
  c.restore();
}
// Soft cast shadows sit on the face of the instrument. Flatten the ellipse
// along the plane of the soundboard and let its core tighten on contact.
function contactShadow(c,x,y,rx,ry,opacity){
  c.save();c.translate(x,y);c.rotate(-.052);c.scale(rx,ry);
  const pen=c.createRadialGradient(0,0,.03,0,0,1);
  pen.addColorStop(0,'rgba(53,36,32,'+opacity+')');
  pen.addColorStop(.49,'rgba(61,43,34,'+opacity*.59+')');
  pen.addColorStop(1,'rgba(61,43,34,0)');
  oval(c,0,0,1,1,pen);c.restore();
}
function qin(c,t,strength,pluckX=238,stopX=null){
  // Seven separate strings, thirteen hui and a raised bridge on the right.
  shape(c,'M-205 209 Q-183 195 -164 193 L-58 190 L-43 185 L59 184 L75 180 L284 174 Q301 174 308 179 L311 193 Q306 206 295 209 L83 221 L67 218 L-45 225 L-62 221 L-189 227 L-202 225Z',wash(c,0,185,6,225,['#9b6b4a','#614737','#3b3733']),'#172a2b',3);
  shape(c,'M-204 209 Q-186 193 -162 189 L-62 186 L-44 182 L59 178 L79 174 L288 167 Q303 169 308 179 Q303 189 296 192 L80 204 L67 200 L-46 208 L-61 204 L-196 217Z',wash(c,30,183,33,209,['#b28b61','#96704c','#735237']),ink,2);
  shape(c,'M-181 199 L-61 189 L-43 185 L80 178 L285 170 L294 174 L74 187 L60 189 L-121 203Z','#aa8060');
  const stroke=strokeAt(t);
  // A narrow reflection travels along the lacquer, retaining the dark edge.
  curve(c,[-155,208,-60,201,149,190,275,181],'rgba(246,214,148,.66)',.72);
  curve(c,[-142,211,-34,204,135,196,260,186],'rgba(96,64,43,.51)',.47);
  if(stopX!==null){
    contactShadow(c,stopX+1.3,stringY(stopX,3)+.9,14,3.2,.48);
    contactShadow(c,pluckX+1.5,stringY(pluckX,3)+1.2,12.5,2.7+.7*stroke.curl,.32+.26*stroke.lean);
  }
  for(let k=0;k<7;k++){
    const contact=stringY(pluckX,k),d=k===3?1.7*stroke.pull:0;
    const a=k===3?stroke.ring*strength*1.8:0;
    curve(c,[-157,stringY(-157,k),-59,stringY(-59,k)+a,pluckX-65,stringY(pluckX-65,k)-a,pluckX,contact+d,
      pluckX+13,stringY(pluckX+13,k)+a*.45,270,stringY(270,k),285,stringY(285,k)],k<3?'#e0ba7f':'#d5b998',k<3?1.3:.9);
  }
  line(c,[285,168,291,189],'#3d3c32',3.3);
  for(let i=0;i<13;i++){const x=-136+i*31.4;oval(c,x,190.2-(x+136)*.064,1.7,1.25,'#f3d6a5');}
}
function boya(c,t,pluck=1,smile=0){
  const breath=Math.sin(t*1.32)*1.6,stroke=strokeAt(t);
  shape(c,'M-168 268 Q-95 255 -53 241 L92 247 Q158 261 168 277 Q142 296 51 304 L-124 309 L-175 289Z','#343f39',ink,2.5);
  sleeve(c,false);
  c.save();c.translate(-24,3+breath);c.rotate(.04+Math.sin(t*.9)*.015-smooth(24,34,t)*.05);face(c,false,Math.max(0,Math.sin(t*1.2))**39,smile);c.restore();
  // Dark low table beneath the instrument.
  shape(c,'M-204 225 L297 199 L299 211 L-199 240Z','#39403a',ink,2);
  shape(c,'M-180 238 L-170 237 L-177 294 L-188 294Z M255 214 L267 212 L281 271 L271 273Z','#35423d');
  const rightX=149,rightY=164+stroke.lean*.7-stroke.curl,pluckingX=rightX+20.2*.64;
  const leftX=64+2.2*Math.sin(t*.7),leftY=165+breath*.40;
  qin(c,t,pluck,pluckingX,leftX-7.3*.67);
  movingArm(c,13,70,rightX-13,rightY-70,'#a45a43','#7e493b','#ceaa75');
  pluckHand(c,rightX,rightY,.64,stringY(pluckingX,3),stroke);
  movingArm(c,-59,77,leftX+59,leftY-77,'#ae674d','#89503f','#cba277');
  stoppedHand(c,leftX,leftY,.67,stringY(leftX-7.3*.67,3),t);
}
function ziqi(c,t,mood=0){
  const breath=Math.sin(t*1.12+.5)*1.6;
  const attends=smooth(3.70,4.20,t)*(1-smooth(5.65,6.45,t));
  const nod=smooth(4.25,4.96,t)*(1-smooth(5.16,6.51,t));
  shape(c,'M-145 257 Q-140 223 -81 211 L61 222 Q112 227 151 273 Q119 303 15 303 L-127 296Z','#394e47',ink,3);
  sleeve(c,true);
  c.save();c.translate(-17+3.5*attends,3+breath+1.3*nod);c.rotate(-.04+.14*mood+.066*nod+Math.sin(t*.63)*.015);
  face(c,true,Math.max(0,Math.sin(t*1.35+2))**43,mood,.28+attends*.71);c.restore();
  movingArm(c,-59,77,96+8*mood,115-7*mood+breath,'#617c6c','#405f55','#a9ad86');
  restingHand(c,37+8*mood,192-7*mood+breath,.33);
  movingArm(c,20,80,55,109+breath,'#6e8979','#4f6c61','#aaa981');
  restingHand(c,75,189+breath,1.33,true);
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
  pose(c,702,395,1.17,1,()=>boya(c,t,shared?.25:1,shared?1.4:0));
  pose(c,1323,407,1.12,-1,()=>ziqi(c,t,shared?.84:.18+.22*smooth(2,6,t)));
  c.restore();
  if(!shared){const a=smooth(.25,.53,t)*(1-smooth(1.32,1.58,t));
    label(c,470,527,'伯牙','Boya','right',a);label(c,1531,528,'钟子期','Zhong Ziqi','left',a);}
}
function closeBackdrop(c,t,warm=false){
  c.drawImage(softScenery,145+Math.sin(t*.13)*12,155,1550,725,0,0,W,H);
  c.fillStyle=vertical(c,0,960,[[0,'rgba(18,42,43,.32)'],[.5,'rgba(20,40,38,.08)'],[1,'rgba(15,40,42,.81)']]);
  c.fillRect(0,0,W,H);
  if(warm) {
    const g=c.createRadialGradient(745,365,20,745,365,1000);
    g.addColorStop(0,'rgba(233,195,130,.17)');g.addColorStop(1,'rgba(233,195,130,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  }
}
// The reverse angle keeps a softly focused piece of the actual player's red
// sleeve and the near end of his qin between the viewer and the listener.
// The foreground travels faster than the face during the small camera move.
let reversePlate;
function reverseForeground(c,t,move){
  if(!reversePlate){
    const painted=surface(750,650,m=>{
      m.translate(-351,-89);m.scale(3.15,3.15);boya(m,2.43,.1);
    });
    reversePlate=surface(750,650,m=>{m.filter='blur(5px)';m.drawImage(painted,0,0);});
  }
  c.save();c.translate(-22-52*move,198+9*move+Math.sin(t*.47)*1.8);
  c.drawImage(reversePlate,0,0);c.restore();
}
function closeFace(c,t,person){
  closeBackdrop(c,t,person==='boya');
  const player=person==='boya',u=player?smooth(8.6,12.4,t):smooth(3.86,5.70,t);
  const x=player?635+u*36:1262-u*24;
  pose(c,x,player?359:343,player?2.45:2.5,player?1:-1,()=>player?boya(c,t,1):ziqi(c,t,.18+u*.98));
  if(!player){
    reverseForeground(c,t,u);
  }
}
function stringMacro(c,t,strong,shot='river'){
  closeBackdrop(c,t,true);
  drawBoyaInstrument(c,t,shot);
}
function river(c,t){
  const shift=(t-18)*2.2;
  c.save();c.translate(960,490);const zoom=1.015+.035*smooth(19,27,t);
  c.scale(zoom,zoom);c.translate(-960+shift*.26,-490);
  c.drawImage(scenery,110+shift*.22,32,1735,681,0,0,1920,795);
  drawRiverModel(c,t);
  // Move the near escarpment against the distant ridge as the camera tracks.
  c.translate(-shift*.95,2.8*smooth(20,26,t));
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
  river(c,t);gust(c,t,u);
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
