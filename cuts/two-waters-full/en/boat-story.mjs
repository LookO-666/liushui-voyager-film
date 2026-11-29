// An imagined listener's boat, after the image in Qin Xue Cong Shu.
// Both onboard shots share the same hull, shore and hand. Times use the film clock.
const W = 1920, H = 1080;
const TAU = Math.PI * 2;
const ink = '#1d3239', skyGold = '#e7d4a6', blue = '#10222c';
const clamp = v => Math.min(1, Math.max(0, v));
const lerp = (a,b,u) => a+(b-a)*u;
function smooth(t,a,b){ const v=clamp((t-a)/(b-a)); return v*v*(3-2*v); }
function random(seed){ return () => ((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296; }
function canvas(w,h){ const v=document.createElement('canvas');v.width=w;v.height=h;return v; }
const art = {};
const paths = new Map();
function shape(c,d,fill,stroke,width=2){
  let path=paths.get(d);
  if(!path){path=new Path2D(d);paths.set(d,path);}
  if(fill){c.fillStyle=fill;c.fill(path);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke(path);}
}
function grad(c,x,y,u,v,stops){
  const g=c.createLinearGradient(x,y,u,v);
  for(const [p,s] of stops)g.addColorStop(p,s);
  return g;
}
function oval(c,x,y,rx,ry,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill();
}
function line(c,x1,y1,x2,y2,col,width){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.stroke();
}
function silhouette(c,points,floor,color){
  c.beginPath();c.moveTo(points[0][0],floor);
  for(const [x,y] of points)c.lineTo(x,y);
  c.lineTo(points.at(-1)[0],floor);c.closePath();c.fillStyle=color;c.fill();
}
function ridge(c,points,floor,color,light,seed){
  silhouette(c,points,floor,color);
  const r=random(seed);
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i],[nx,ny]=points[i+1];
    if(points[i-1][1]<y||ny<y)continue;
    const depth=Math.min(floor-y,75+r()*135), dx=(nx-x)*.52;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.28,y+depth*.22,x+dx,y+depth*.56);
    c.quadraticCurveTo(x+dx*.48,y+depth*.64,x+dx*.72,y+depth);
    c.lineTo(nx,ny);c.closePath();c.fillStyle=light;c.fill();
    for(let k=0;k<5;k++){
      const off=3+k*6+r()*4;
      c.beginPath();c.moveTo(x+off,y+off*1.2);
      c.bezierCurveTo(x-5+off,y+35,x-12+off,y+42,x-25+off,y+56+r()*40);
      c.strokeStyle='rgba(34,55,53,.13)';c.lineWidth=1+r()*2;c.stroke();
    }
  }
}
function pine(c,x,y,h){
  c.save();c.translate(x,y);c.scale(h/110,h/110);
  shape(c,'M-7 5 Q-1 -26 -5 -53 Q-7 -70 3 -92 Q-2 -65 3 -48 Q11 -23 1 4Z','#304138');
  const branches=[[-6,-74,-24,-81,24],[-4,-57,25,-75,28],[-5,-38,-34,-54,31],[1,-92,11,-97,18]];
  for(const [a,b,x2,y2,r] of branches){
    line(c,a,b,x2,y2,'#35493e',4.5);
    c.beginPath();c.moveTo(x2-r,y2+1);
    c.bezierCurveTo(x2-r*.7,y2-7,x2-r*.55,y2-12,x2-r*.35,y2-8);
    c.bezierCurveTo(x2-r*.1,y2-17,x2+r*.2,y2-17,x2+r*.29,y2-11);
    c.quadraticCurveTo(x2+r*.52,y2-14,x2+r*.65,y2-7);c.lineTo(x2+r,y2+2);
    c.quadraticCurveTo(x2+r*.2,y2+2,x2-r,y2+1);c.fillStyle='#36564c';c.fill();
    line(c,x2-r*.62,y2-4,x2+r*.57,y2-6,'#76917a',1.4);
  }
  c.restore();
}
function backdrop(){
  // The screen crops this wider painting while the hull rocks beneath the viewer.
  const bg=canvas(2420,1000),c=bg.getContext('2d');
  c.fillStyle=grad(c,0,0,0,725,[[0,'#729189'],[.48,'#c6c4a4'],[.91,'#e0cba2'],[1,'#9caa94']]);c.fillRect(0,0,bg.width,bg.height);
  const glow=c.createRadialGradient(896,267,20,896,267,382);
  glow.addColorStop(0,'rgba(255,223,163,.38)');glow.addColorStop(1,'rgba(255,223,163,0)');
  c.fillStyle=glow;c.fillRect(440,0,905,710);oval(c,896,262,55,55,'#ecdbad');
  ridge(c,[[-80,485],[112,340],[224,368],[365,248],[418,289],[490,244],[634,336],[743,299],[841,335],[925,296],[1015,317],[1100,240],[1218,308],[1270,285],[1354,322],[1466,258],[1553,307],[1633,264],[1767,317],[1881,232],[1990,314],[2057,286],[2180,345],[2390,211],[2500,250]],580,'#98a99a','#adba9f',11);
  ridge(c,[[-60,413],[72,281],[124,308],[249,146],[308,197],[360,180],[455,260],[501,240],[622,337],[683,323],[801,394],[902,375],[1040,405],[1170,344],[1236,355],[1331,291],[1422,361],[1535,299],[1617,311],[1731,232],[1794,246],[1940,137],[2019,196],[2125,146],[2207,190],[2374,111],[2490,147]],642,'#607f77','#849b86',9);
  c.fillStyle=grad(c,0,370,0,628,[[0,'rgba(195,202,174,0)'],[.62,'rgba(195,206,180,.67)'],[1,'#a2b5a0']]);c.fillRect(0,370,bg.width,258);
  ridge(c,[[-55,480],[46,448],[135,467],[230,417],[293,436],[357,406],[410,423],[502,399],[606,448],[692,431],[756,459],[853,451],[951,480],[1091,459],[1177,469],[1313,437],[1389,446],[1493,414],[1590,438],[1700,396],[1824,411],[1883,378],[2037,402],[2100,367],[2200,392],[2293,334],[2458,358]],609,'#628579','#759481',19);
  // Long low islands define one legible, oblique shoreline when the boat pitches.
  shape(c,'M-20 489 Q113 466 200 481 L272 469 L322 473 L363 465 Q393 463 449 481 Q558 480 637 504 Q728 504 807 522 L878 529 L798 536 L688 539 Q571 534 464 533 L251 534 L54 524 L-20 526Z','#41675e');
  shape(c,'M1246 503 Q1325 478 1372 485 L1417 473 L1478 480 L1541 468 L1636 479 Q1695 473 1743 479 L1871 459 L2010 438 L2282 430 L2470 405 L2460 518 Q2145 503 1870 518 Q1667 521 1490 532 L1208 532Z','#4c7265');
  for(const [x,h] of [[250,52],[272,78],[302,57],[330,38],[378,50],[508,29],[577,26],[1530,41],[1580,49],[1634,38],[2003,60],[2050,96],[2081,77],[2120,48],[2154,56]])pine(c,x,x<800?488:482,h);
  return bg;
}
function setup(){
  if(art.shore)return;
  art.shore=backdrop();
  const grain=canvas(170,170),g=grain.getContext('2d'),img=g.createImageData(170,170),r=random(2315);
  for(let i=0;i<img.data.length;i+=4){
    const v=r();img.data[i]=v>.47?237:33;img.data[i+1]=v>.47?220:49;img.data[i+2]=v>.47?173:47;img.data[i+3]=Math.floor(3+r()*17);
  }
  g.putImageData(img,0,0);art.paper=grain;
  art.fade=canvas(W,H);
}
function water(c,t,force){
  c.fillStyle=grad(c,0,529,0,1010,[[0,'#a4b7a1'],[.18,'#77a494'],[.53,'#427b77'],[.83,'#336561'],[1,'#254f50']]);c.fillRect(-340,529,2620,610);
  // The broad current travels diagonally under the boat. Breaking strokes
  // bunch in the first shot and spread out when the same shore is seen again.
  for(let k=0;k<8;k++){
    const y=548+k*43,amp=(4+k*1.65)*(.6+force),phase=t*(.46+.032*k)+k*1.51;
    c.beginPath();c.moveTo(-360,y+13);
    for(let x=-360;x<2330;x+=24){
      const swell=Math.sin(x*.0033+phase)+.53*Math.sin(x*.0076-phase*.68+k);
      c.lineTo(x,y+amp*swell);
    }
    for(let x=2328;x>=-360;x-=24){
      const swell=Math.sin(x*.0033+phase)+.53*Math.sin(x*.0076-phase*.68+k);
      c.lineTo(x,y+amp*swell+9+k*1.8+3*Math.cos(x*.007-phase));
    }
    c.closePath();c.fillStyle=k%3===0?'rgba(231,221,171,.28)':'rgba(28,84,79,.21)';c.fill();
  }
  const r=random(654);
  for(let j=0;j<100;j++){
    const sy=536+r()**1.55*367,px=r(),v=sy-528;
    const x=((px*2580+t*(7+.11*v)*(1+force*.5))%2580)-320;
    const phase=j*1.23+t*.53,y=sy+Math.sin(phase+px*4)*(1+v*.035)*(.5+force);
    const w=(10+r()*95)*(.45+v*.005);
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+w*.28,y-2-v*.009,x+w*.71,y+1+v*.012,x+w,y-.5);
    c.strokeStyle=j%4?'rgba(205,222,189,'+(.21+r()*.27)+')':'rgba(30,82,78,.4)';
    c.lineWidth=.7+v*.006;c.stroke();
  }
}
function breakingWave(c,x,y,k,opacity){
  if(opacity<.002)return;
  c.save();c.translate(x,y);c.scale(k,k);c.globalAlpha*=opacity;
  shape(c,'M-276 56 Q-181 43 -103 12 C-52 -7 -10 -72 33 -74 C55 -76 82 -67 91 -52 Q70 -59 65 -46 Q72 -16 133 8 Q199 26 273 28 Q190 54 119 44 C39 36 23 14 -13 31 Q-86 63 -167 70Z','#6a9d8b');
  shape(c,'M-138 40 C-57 7 -23 -55 20 -71 Q55 -91 91 -52 Q69 -65 57 -51 Q42 -33 84 -12 Q49 -20 35 -34 Q18 -50 -4 -39 Q-62 7 -138 40Z','#ccceaa');
  shape(c,'M-93 21 C-32 -18 -6 -74 35 -78 Q64 -83 83 -61 Q63 -72 43 -66 Q12 -58 -2 -41Z','#e4dcaf');
  shape(c,'M-50 32 C-11 1 3 -24 22 -23 C51 -20 53 8 101 16 C71 17 46 -4 27 -6 Q8 -9 -10 8Z','#487f75');
  for(let i=0;i<9;i++){const xx=34+i*9,yy=-73-Math.sin((i+.4)*.92)*15+i*.8;oval(c,xx,yy,1.6+(i%3),1.5+(i%2),'#d9d8b0');}
  c.restore();
}
function riverWorld(c,t,force,angle,heave,zoom){
  c.save();c.translate(960,473+heave);c.rotate(angle);c.scale(zoom,zoom);c.translate(-960,-473);
  c.drawImage(art.shore,-250,-32); // water begins at the visible shore line, with room to roll at frame edges
  c.save();c.translate(0,-32);water(c,t,force);c.restore();
  const push=(t*.055)%1;
  for(let j=0;j<3;j++){
    const travel=(push+j*.31)%1;
    const x=lerp(-310,2200,travel),y=575+j*52+15*Math.sin(t*.52+j);
    const reveal=smooth(travel,0,.12)*(1-smooth(travel,.85,1));
    breakingWave(c,x,y,(.46+j*.22)*(1+force*.18),force*reveal*(.47+j*.15));
  }
  c.restore();
}
function skiff(c){
  // A shallow open river skiff. The near planks overlap the thwarts and anonymous passenger.
  shape(c,'M-408 -52 Q-349 -34 -306 -28 Q-122 12 95 -5 Q252 -13 349 -76 L391 -107 Q404 -115 409 -108 L392 -72 Q357 -4 280 36 Q133 100 -70 91 Q-272 82 -353 34 Q-385 9 -408 -52Z','#5b4c3b','#263d3c',5);
  shape(c,'M-397 -44 Q-300 2 -75 15 Q208 25 384 -83 Q307 8 88 39 Q-213 54 -348 7Z','#293c39');
  shape(c,'M-277 -1 Q-131 31 8 26 L126 10 L151 17 Q-47 56 -324 15Z','#a58b62');
  for(let i=0;i<5;i++){
    const x=-266+i*110,y=13-((i-2)*9)**2*.020;
    c.save();c.translate(x,y);shape(c,'M-22 -49 Q-2 -4 26 8 L39 6 Q11 -8 -8 -46Z','#8d7655');c.restore();
    // Individual light edges on the actual thwarts.
    c.save();c.translate(x,y);shape(c,'M-31 -13 L7 -26 L63 -17 L20 -3Z','#ad9470','#4b5344',2);c.restore();
  }
  // A listener's sleeve and basket, seen only at this distance.
  c.save();c.translate(44,-47);
  shape(c,'M-38 57 Q-41 24 -31 3 L-18 -10 L6 -6 Q23 12 28 35 L45 48 L68 54 L72 62Z','#455e59','#2b4946',2.2);
  shape(c,'M-14 -7 L-10 -27 L8 -27 L6 -6Z','#b59974');
  shape(c,'M-22 -32 Q-20 -51 -4 -53 Q10 -54 16 -39 L21 -31 L15 -27 L17 -19 L12 -13 Q-5 -8 -14 -17Z','#ccb18a','#3b4c42',2);
  shape(c,'M-23 -32 Q-30 -49 -13 -57 Q-2 -67 8 -58 Q18 -57 20 -47 L15 -42 Q-4 -49 -14 -27Z','#354741');
  oval(c,-9,-59,8,7,'#354741');line(c,0,3,24,35,'#7f9180',4);
  c.restore();
  shape(c,'M-403 -43 Q-207 48 78 29 Q282 13 401 -94 L387 -63 Q278 62 43 70 Q-254 82 -370 13Z','#866747','#31443b',3);
  shape(c,'M-396 -41 Q-192 49 76 26 Q264 17 402 -98 L394 -84 Q251 43 49 43 Q-201 61 -389 -27Z','#c6aa79');
  shape(c,'M-345 16 Q-203 75 26 68 Q257 60 366 -35 Q294 40 162 70 Q-144 121 -326 41Z','#6c5840');
  shape(c,'M-307 45 Q-96 94 116 65 Q266 41 333 -6 Q234 72 83 83 Q-159 104 -307 45Z','#434e40');
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(-314+i*24,24+i*7);c.bezierCurveTo(-132,71+i*4,133,75+i*2,288-i*10,15+i*6);c.strokeStyle=i%2?'#9c8058':'#525642';c.lineWidth=1.6;c.stroke();
  }
  for(let i=0;i<12;i++){const x=-318+i*58,y=38-((x+9)/80)**2*2.8;oval(c,x,y,2.6,2,'#44483b');}
  shape(c,'M310 -45 Q374 -133 385 -156 L393 -156 Q390 -144 324 -45Z','#7c6848','#3c4c40',2);
}
function wide(c,t){
  const d=t-355,move=smooth(d,.5,9);
  riverWorld(c,t*.76,.30+.32*move,.006*Math.sin(d*.55),0,1);
  c.save();c.translate(915+63*move,573+Math.sin(d*1.27)*4);c.rotate(.022*Math.sin(d*1.13)-.034);
  const z=.74+.35*move;c.scale(z,z);
  c.save();c.translate(4,131);c.scale(.94,-.31);c.globalAlpha*=.22;skiff(c);c.restore();
  skiff(c);c.restore();
  // Glancing light and small wake along the near side of the boat.
  for(let j=0;j<10;j++){
    const u=(d*.11+j*.101)%1,x=631+u*621,y=660+5*Math.sin(u*13+d*1.3)+j%3*4;
    line(c,x,y,x+27+u*38,y-2,'rgba(215,210,165,'+(.55*Math.sin(u*Math.PI))+')',2);
  }
  const reeds=[[0,870,172,-.49],[18,844,216,-.26],[29,849,178,.04],[68,877,168,-.18],[88,856,115,.19],[1726,882,139,-.29],[1744,877,182,.18],[1780,933,270,.32],[1820,960,302,.36],[1908,905,267,.43]];
  for(const [x,y,h,a] of reeds){
    c.save();c.translate(x,y);c.rotate(a+.017*Math.sin(d*1.8+x));
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-15,-h*.58,2,-h);c.strokeStyle='#274d47';c.lineWidth=4;c.stroke();
    c.beginPath();c.moveTo(1,-h*.31);c.quadraticCurveTo(-51,-h*.63,-33,-h*.8);c.quadraticCurveTo(-34,-h*.56,1,-h*.32);c.fillStyle='#365f51';c.fill();
    oval(c,3,-h,4,h*.13,'#4b5c47',.12);c.restore();
  }
}
function plank(c){
  // The gunwale is the fixed reference in both first-person shots.
  c.fillStyle=grad(c,0,0,0,185,[[0,'#785b43'],[.46,'#846a4e'],[1,'#51473b']]);
  c.fillRect(-1560,-4,3200,217);
  shape(c,'M-1600 -48 L1600 -49 L1600 0 Q269 9 -137 4 L-1600 2Z','#c8a575','#344b43',3);
  shape(c,'M-1600 -39 Q-930 -48 -210 -38 T1600 -39 L1600 -32 Q530 -30 41 -32 T-1600 -28Z','#dcbd8e');
  line(c,-1590,6,1600,3,'#e0bb83',5);
  for(let j=0;j<13;j++){
    const y=14+j*12;
    c.beginPath();c.moveTo(-1200,y+4);c.bezierCurveTo(-801,y-11,-484,y-6,-181,y);c.bezierCurveTo(170,y+8,278,y-9,628,y-1);c.bezierCurveTo(1000,y+10,1200,y-7,1490,y+8);
    c.lineWidth=j%3?1.6:2.7;c.strokeStyle=j%3?'rgba(221,186,127,.42)':'rgba(46,56,44,.43)';c.stroke();
  }
  // Small filled pegs and tight annual rings allow the eye to identify the same rail.
  for(const x of [-720,-260,9,333,788]){
    oval(c,x,71,11,8.5,'#564c39');oval(c,x-1,69,6.5,4.6,'#a28a64');line(c,x-4,69,x+3,68,'#6a664d',1);
    if(x===9){c.beginPath();c.ellipse(x+1,71,18,11,-.08,0,TAU);c.strokeStyle='#ac8f66';c.lineWidth=2.2;c.stroke();}
  }
  for(let j=0;j<4;j++){
    c.beginPath();c.ellipse(-437,36,21+j*12,2.8+j*2.8,-.025,0,TAU);c.strokeStyle='rgba(69,66,46,.49)';c.lineWidth=1.5;c.stroke();
  }
  shape(c,'M-1600 191 Q-700 181 -413 187 T1600 186 L1600 205 L-1600 214Z','#4a4d3e');
}
function grip(c,closed){
  // The near hand is drawn from the back. Four fingers hinge over the lip;
  // the thumb stays along the top plank and remains visible as the fingers open.
  c.save();c.translate(0,-3*(1-closed));
  // Sleeve remains attached to a wrist which enters from the bottom-right edge.
  shape(c,'M163 -96 C211 -107 277 -81 340 -46 Q466 33 608 101 L1115 272 L1026 649 L537 355 Q345 237 255 134 Q191 53 145 -5Z','#476862','#203e3e',6);
  shape(c,'M177 -80 Q254 -72 338 -26 Q456 58 557 102 Q447 83 342 16 Q242 -44 177 -48Z','#769083');
  shape(c,'M248 54 Q361 153 519 228 L807 358 Q567 306 427 227 Q325 168 248 54Z','#345852');
  shape(c,'M153 -90 Q185 -113 217 -91 Q248 -80 269 -60 Q238 -20 226 31 Q195 39 169 18 L133 -6Z','#bea16e','#304c45',4);
  shape(c,'M166 -76 Q184 -92 207 -86 L243 -71 Q231 -58 224 -37 L203 -43 Q183 -55 163 -58Z','#cbb586');
  // Wrist and palm make one continuous silhouette. The little finger is furthest.
  shape(c,'M-114 -29 C-115 -49 -92 -67 -59 -72 Q-29 -84 5 -88 Q44 -99 78 -101 Q119 -107 153 -89 L222 -66 Q237 -55 229 -39 L213 -7 Q208 -1 196 -4 L139 -20 Q110 -20 87 -9 Q31 11 -33 7 Q-82 11 -114 -12Z','#d5ae7e','#4a493e',4.8);
  shape(c,'M-89 -52 Q-23 -88 65 -87 Q107 -91 152 -75 L189 -57 Q128 -69 77 -70 Q12 -67 -72 -37Z','#e4c49a');
  c.beginPath();c.moveTo(117,-33);c.quadraticCurveTo(145,-37,170,-52);c.strokeStyle='#a18060';c.lineWidth=2.8;c.stroke();
  // Each strip tapers at the distal joint. curl drops the fingertip down
  // the outside of the rail; on release it slides off the edge and lifts.
  const fingers=[[-98,17,52,1.29],[-52,21,74,1.20],[-2,22,85,1.07],[46,21,75,.91]];
  for(let j=0;j<fingers.length;j++){
    const [x,r,len,openAngle]=fingers[j];
    const k=clamp((closed*.94-.07*j)/(.94-.07*j)),open=1-k;
    const angle=(.02+openAngle*open)*(.91+.09*Math.sin(Math.PI*k));
    // Rotating each digit about its knuckle preserves its projected length.
    // The open fingers splay across the rail, rather than shrinking into the hand.
    c.save();c.translate(x,-34-j*.55);c.rotate(angle);
    const span=len+32, knuckle=lerp(span*.40,span*.49,k);
    c.beginPath();c.moveTo(-r,-4);
    c.bezierCurveTo(-r-2,8,-r-2,knuckle*.7,-r,knuckle);
    c.bezierCurveTo(-r+2,knuckle+12,-r+1,span-18,-r*.8,span-8);
    c.quadraticCurveTo(-r*.74,span+1,-2,span+3);
    c.quadraticCurveTo(r*.68,span+5,r*.84,span-7);
    c.bezierCurveTo(r+3,span-19,r+3,knuckle+11,r+2,knuckle-1);
    c.quadraticCurveTo(r+4,8,r,-2);
    c.fillStyle=j%2?'#d7b183':'#d3aa7b';c.fill();c.lineWidth=3.5;c.strokeStyle='#514e40';c.lineJoin='round';c.stroke();
    c.beginPath();c.moveTo(-r+1,-5);c.quadraticCurveTo(-2,-14,r-1,-3);c.lineTo(r,6);c.quadraticCurveTo(0,3,-r+1,6);c.closePath();
    c.fillStyle=j%2?'#d7b183':'#d3aa7b';c.fill();
    c.beginPath();c.moveTo(-r*.69,knuckle+1);c.quadraticCurveTo(-1,knuckle-3,r*.66,knuckle-1);c.strokeStyle='#ae8864';c.lineWidth=2.5;c.stroke();
    c.beginPath();c.moveTo(-r*.43,knuckle+5);c.quadraticCurveTo(1,knuckle+3,r*.41,knuckle+4);c.strokeStyle='#b59673';c.lineWidth=1.6;c.stroke();
    const ny=span-10;
    c.beginPath();c.moveTo(-r*.54,ny+2);c.quadraticCurveTo(-r*.56,ny-10,0,ny-12);c.quadraticCurveTo(r*.55,ny-11,r*.54,ny+2);c.quadraticCurveTo(0,ny+7,-r*.54,ny+2);
    c.fillStyle='#e6c499';c.fill();c.strokeStyle='#ae8b69';c.lineWidth=1.35;c.stroke();
    c.restore();
  }
  // Thumb arcs back along the rail independently of the four knuckles.
  shape(c,'M111 -51 Q93 -48 79 -39 L57 -25 Q45 -18 47 -8 Q48 2 63 3 Q74 4 84 -2 L118 -16 Q132 -22 142 -28Z','#d0a679');
  c.beginPath();c.moveTo(111,-51);c.quadraticCurveTo(94,-49,79,-39);c.lineTo(57,-25);c.quadraticCurveTo(39,-16,49,-5);c.quadraticCurveTo(58,8,80,0);c.lineTo(118,-16);c.strokeStyle='#655844';c.lineWidth=3.4;c.lineCap='round';c.stroke();
  c.beginPath();c.moveTo(54,-17);c.quadraticCurveTo(63,-24,75,-25);c.quadraticCurveTo(81,-19,73,-13);c.lineTo(61,-7);c.quadraticCurveTo(53,-7,54,-17);c.fillStyle='#dfbc91';c.fill();
  c.restore();
}
function onboard(c,t,returning){
  const u=t-(returning?456:364);
  const pull=returning ? 1-smooth(u,2.8,9.25) : smooth(u,.6,3.35);
  const force=returning ? lerp(.83,.095,smooth(u,.55,8.55)) : .4+.58*smooth(u,.4,2.9)-.23*smooth(u,9.0,13.7);
  const roll=returning ? (.065*Math.cos(u*.79)-.019*Math.sin(u*1.2))*(1-smooth(u,.8,9.5))+.002*Math.sin(u*.58) :
    .046*Math.sin(u*.83+.7)+.014*Math.sin(u*1.93)+.067*Math.exp(-((u-2.2)**2)/2)-.020;
  const heave=force*(8*Math.sin(u*1.5)-5*Math.cos(u*.72));
  riverWorld(c,t,force,roll,heave,1.16);
  // A crest passes just outside the port side. On the return it has already
  // passed: the eye can keep one far landing and the newly uncovered peg in view.
  if(!returning){
    const arrival=smooth(u,.55,4.7), passing=smooth(u,4.6,8.7);
    const alpha=smooth(u,.55,2.45)*(1-smooth(u,6.1,8.7));
    breakingWave(c,lerp(300,748,arrival)+440*passing,lerp(526,631,arrival)+63*passing,lerp(.65,1.86,arrival),alpha*.95);
  }
  // Side of the hull and one thwart help orient the viewer before the close grip.
  shape(c,'M-68 906 L1622 627 L1993 720 L1970 1100 L-80 1100Z','#3b4740');
  shape(c,'M-45 973 L1438 698 L1653 741 L-61 1114Z','#74634a','#3b4a40',4);
  c.save();c.translate(1045,596);c.rotate(-.117);
  const tighten=returning?0:smooth(u,.2,3.0);
  c.translate(0,3*Math.sin(u*.9)*force);
  plank(c);
  const open=1-pull;
  // First the grip unloads finger by finger. The whole arm then retreats,
  // exposing the same flush peg that lay beneath the middle finger.
  const retreat=returning ? smooth(u,6.05,10.7) : 1-smooth(u,.0,2.7);
  c.save();c.translate(1+178*retreat,-49*retreat-5*open);c.rotate(-.045*retreat);
  c.scale(1.37,1.37);grip(c,pull);c.restore();
  c.restore();
  // A few wet beads cling to the near edge; no bubbles follow the calm return.
  if(!returning&&tighten>0){
    for(let j=0;j<7;j++){
      // One brief gust passes the left edge of the boat.
      const v=clamp((u-1.38-j*.09)/1.25),fade=Math.sin(v*Math.PI);
      if(fade>.001)oval(c,503+j*22+v*81,574-110*Math.sin(Math.PI*v)+j*7,2+j%3,3+j%3,'rgba(216,226,199,'+fade*.67+')',-.35);
    }
  }
}
function paint(c,t,fourth){
  c.save();c.fillStyle=blue;c.fillRect(0,0,W,H);
  if(fourth){
    if(t<364.12)wide(c,t);else onboard(c,t,false);
    if(t>=363.95&&t<364.12){
      const fade=smooth(t,363.95,364.12);
      c.save();c.globalAlpha*=fade;onboard(c,t,false);c.restore();
    }
  }else onboard(c,t,true);
  // Keep the source attribution on screen while the quote is spoken.
  if(fourth&&t<371){
    const alpha=smooth(t,361.8,363.3)*(1-smooth(t,369.1,370.55));
    if(alpha>.001){
      c.save();c.globalAlpha*=alpha;c.fillStyle='rgba(21,42,45,.88)';c.fillRect(83,83,386,70);
      c.fillStyle='#a55843';c.fillRect(83,83,5,70);c.fillStyle='#ead7ae';c.textAlign='left';c.textBaseline='alphabetic';
      c.font='24px "KaiTi","SimSun",serif';c.fillText('《琴学丛书》',103,112);
      c.fillStyle='#dadac3';c.font='19px Georgia,serif';c.fillText('Collected Writings on the Qin',106,139);c.restore();
    }
  }
  c.fillStyle=c.createPattern(art.paper,'repeat');c.fillRect(0,0,W,880);
  c.fillStyle=grad(c,0,735,0,915,[[0,'rgba(13,30,34,0)'],[.35,'rgba(13,30,34,.38)'],[.64,'rgba(13,28,34,.89)'],[1,'#0c1a22']]);
  c.fillRect(0,735,W,180);c.fillStyle='#0c1a22';c.fillRect(0,915,W,H-915);
  c.restore();
}
export function boatStory(c,t){
  const fourth=t>=355&&t<378, echo=t>=456&&t<470;
  if(!fourth&&!echo)return;
  setup();
  const a=fourth?smooth(t,355,355.55)*(1-smooth(t,377.40,378)):smooth(t,456,456.50)*(1-smooth(t,469.35,470));
  if(a<=0)return;
  if(a>.9999){paint(c,t,fourth);return;}
  const buf=art.fade.getContext('2d');paint(buf,t,fourth);
  c.save();c.globalAlpha*=a;c.drawImage(art.fade,0,0);c.restore();
}
