import {drawSkiff,drawRail} from './boat-3d.mjs';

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
  const bg=canvas(2420,1000),banks=canvas(2420,640),islands=canvas(2420,580);
  let c=bg.getContext('2d');
  c.fillStyle=grad(c,0,0,0,725,[[0,'#729189'],[.48,'#c6c4a4'],[.91,'#e0cba2'],[1,'#9caa94']]);c.fillRect(0,0,bg.width,bg.height);
  const glow=c.createRadialGradient(896,267,20,896,267,382);
  glow.addColorStop(0,'rgba(255,223,163,.38)');glow.addColorStop(1,'rgba(255,223,163,0)');
  c.fillStyle=glow;c.fillRect(440,0,905,710);oval(c,896,262,55,55,'#ecdbad');
  ridge(c,[[-80,485],[112,340],[224,368],[365,248],[418,289],[490,244],[634,336],[743,299],[841,335],[925,296],[1015,317],[1100,240],[1218,308],[1270,285],[1354,322],[1466,258],[1553,307],[1633,264],[1767,317],[1881,232],[1990,314],[2057,286],[2180,345],[2390,211],[2500,250]],580,'#98a99a','#adba9f',11);
  ridge(c,[[-60,413],[72,281],[124,308],[249,146],[308,197],[360,180],[455,260],[501,240],[622,337],[683,323],[801,394],[902,375],[1040,405],[1170,344],[1236,355],[1331,291],[1422,361],[1535,299],[1617,311],[1731,232],[1794,246],[1940,137],[2019,196],[2125,146],[2207,190],[2374,111],[2490,147]],642,'#607f77','#849b86',9);
  c.fillStyle=grad(c,0,370,0,628,[[0,'rgba(195,202,174,0)'],[.62,'rgba(195,206,180,.67)'],[1,'#a2b5a0']]);c.fillRect(0,370,bg.width,258);
  c=banks.getContext('2d');
  ridge(c,[[-55,480],[46,448],[135,467],[230,417],[293,436],[357,406],[410,423],[502,399],[606,448],[692,431],[756,459],[853,451],[951,480],[1091,459],[1177,469],[1313,437],[1389,446],[1493,414],[1590,438],[1700,396],[1824,411],[1883,378],[2037,402],[2100,367],[2200,392],[2293,334],[2458,358]],609,'#628579','#759481',19);
  c=islands.getContext('2d');
  // Long low islands define one legible, oblique shoreline when the boat pitches.
  shape(c,'M-20 489 Q113 466 200 481 L272 469 L322 473 L363 465 Q393 463 449 481 Q558 480 637 504 Q728 504 807 522 L878 529 L798 536 L688 539 Q571 534 464 533 L251 534 L54 524 L-20 526Z','#41675e');
  shape(c,'M1246 503 Q1325 478 1372 485 L1417 473 L1478 480 L1541 468 L1636 479 Q1695 473 1743 479 L1871 459 L2010 438 L2282 430 L2470 405 L2460 518 Q2145 503 1870 518 Q1667 521 1490 532 L1208 532Z','#4c7265');
  for(const [x,h] of [[250,52],[272,78],[302,57],[330,38],[378,50],[508,29],[577,26],[1530,41],[1580,49],[1634,38],[2003,60],[2050,96],[2081,77],[2120,48],[2154,56]])pine(c,x,x<800?488:482,h);
  return {mountains:bg,banks,islands};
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
  // Sunlight breaks into smaller slivers at the distant shore. Their envelope
  // widens towards the lens and bends as each wave face turns to the low light.
  const glints=random(8284);
  for(let row=0;row<54;row++){
    const depth=glints()**1.5,width=12+117*depth;
    const x=893+Math.sin(t*.43+depth*8)*depth*23+(glints()+glints()-1)*width*2.8;
    const y=535+depth*252+depth*4*Math.sin(t*.93+row*2);
    const light=(.3+.7*(.5+.5*Math.sin(t*1.4+row)))*(.32-.12*depth);
    c.fillStyle='rgba(251,218,153,'+light+')';
    c.beginPath();c.ellipse(x-250,y,(2+12*glints())*(.55+2.8*depth),.65+1.2*depth,-.03,0,TAU);c.fill();
  }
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
  // The visible banks slide past one another as the camera aboard the boat
  // moves sideways. Roll belongs to the viewer and therefore remains shared.
  const drift=26*Math.sin(t*.37)+140*angle;
  c.drawImage(art.shore.mountains,-250-drift*.15,-32-heave*.35);
  c.drawImage(art.shore.banks,-250-drift*.58,-32-heave*.18);
  c.drawImage(art.shore.islands,-250-drift,-32);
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
function paintPassenger(c){
  shape(c,'M-38 57 Q-41 24 -31 3 L-18 -10 L6 -6 Q23 12 28 35 L45 48 L68 54 L72 62Z',
    grad(c,-34,7,22,37,[[0,'#91a393'],[.32,'#66847a'],[.62,'#45645c'],[1,'#314c48']]),'#2b4946',2.2);
  shape(c,'M-27 6 Q-15 10 -7 26 L14 43 Q-12 39 -20 29Z','#55786c');
  shape(c,'M-13 -6 L-10 -28 L8 -28 L7 -5 L1 1Z','#af8664');
  shape(c,'M-22 -32 Q-20 -51 -4 -53 Q10 -54 16 -39 L21 -31 L15 -27 L17 -19 L12 -13 Q-5 -8 -14 -17Z',
    grad(c,-17,-38,15,-22,[[0,'#b28b66'],[.5,'#e4c298'],[.83,'#d9b48a'],[1,'#b69877']]),'#3b4c42',1.7);
  shape(c,'M-23 -32 Q-30 -49 -13 -57 Q-2 -67 8 -58 Q18 -57 20 -47 L15 -42 Q-4 -49 -14 -27Z','#354741');
  oval(c,-9,-59,8,7,'#354741');shape(c,'M-17 -55 Q-4 -64 10 -54 M-19 -46 Q-13 -53 -4 -54',null,'#718275',1.5);
  shape(c,'M2 -37 Q8 -40 13 -37 M7 -33 Q11 -35 14 -33 M12 -24 Q15 -23 16 -24',null,'#594d3e',1.45);
  shape(c,'M-14 -22 Q-19 -34 -12 -37 Q-8 -37 -8 -31 L-10 -26Z','#be9672');
  shape(c,'M-14 -6 L-3 5 L8 -5 L5 -9 L-3 -1 L-10 -10Z','#b9ab85');
  // Stable bracing hand, with the sleeve between the face and the gunwale.
  shape(c,'M-18 0 Q-4 -1 3 9 L17 24 Q26 28 43 31 L41 40 Q21 44 7 37 L-16 20Z',
    grad(c,-12,8,28,37,[[0,'#a1ad98'],[.48,'#708d7f'],[1,'#42665e']]),'#3c5750',1.9);
  shape(c,'M37 30 L44 31 L42 41 L36 40Z','#d6bc8e');
  shape(c,'M43 31 Q48 31 54 34 L61 37 Q64 39 61 40 L57 39 L61 42 L59 43 L50 39 L43 40Z','#d4b188','#665b49',1.2);
}
function wide(c,t){
  const d=t-355,move=smooth(d,.5,9);
  riverWorld(c,t*.76,.30+.32*move,.006*Math.sin(d*.55),0,1);
  c.save();c.translate(915+63*move,574+Math.sin(d*1.27)*4);
  const zoom=.97+.37*move;c.scale(zoom,zoom);
  drawSkiff(c,d,move,paintPassenger);c.restore();
  const reeds=[[0,870,172,-.49],[18,844,216,-.26],[29,849,178,.04],[68,877,168,-.18],[88,856,115,.19],[1726,882,139,-.29],[1744,877,182,.18],[1780,933,270,.32],[1820,960,302,.36],[1908,905,267,.43]];
  for(const [x,y,h,a] of reeds){
    c.save();c.translate(x-55*move+(x<900?-10:10)*Math.sin(d*.4),y+12*move);c.rotate(a+.024*Math.sin(d*1.8+x));
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-15,-h*.58,2,-h);c.strokeStyle='#274d47';c.lineWidth=4;c.stroke();
    c.beginPath();c.moveTo(1,-h*.31);c.quadraticCurveTo(-51,-h*.63,-33,-h*.8);c.quadraticCurveTo(-34,-h*.56,1,-h*.32);c.fillStyle='#365f51';c.fill();
    oval(c,3,-h,4,h*.13,'#4b5c47',.12);c.restore();
  }
}
// Open and curled poses, from the knuckle to the pad. The proximal joint
// takes weight on the edge before the last two joints close against the wood.
const graspDigits=[
  {open:[[-56,-55],[-105,-64],[-137,-63],[-153,-55]],held:[[-56,-55],[-88,-30],[-99,0],[-93,23]],r:[19,16.5,13.1,10.3]},
  {open:[[-23,-61],[-76,-61],[-115,-53],[-141,-38]],held:[[-23,-61],[-57,-28],[-70,9],[-60,39]],r:[20,18,15,11.8]},
  {open:[[8,-54],[-38,-42],[-78,-30],[-103,-15]],held:[[8,-54],[-20,-24],[-30,16],[-20,44]],r:[20,17.7,14.4,11.6]},
  {open:[[36,-43],[2,-32],[-29,-13],[-44,1]],held:[[36,-43],[12,-15],[7,15],[17,34]],r:[16.5,14.5,12.1,9.4]}
];
const nailTone='#dbb590';
function curledDigit(c,points,widths,skin,pressure){
  // A single tapered contour over all three phalanges. Round caps keep the
  // foreshortened fingertip readable as its direction turns towards us.
  const spine=[];
  for(let j=0;j<3;j++){
    const a=points[Math.max(0,j-1)],b=points[j],d=points[j+1],e=points[Math.min(3,j+2)];
    for(let k=0;k<8;k++){
      const f=k/8,g=1-f;
      const xy=b.map((n,i)=>g*g*g*n+3*g*g*f*(n+(d[i]-a[i])/6)
        +3*g*f*f*(d[i]-(e[i]-n)/6)+f*f*f*d[i]);
      spine.push([...xy,lerp(widths[j],widths[j+1],smooth(f,0,1))]);
    }
  }
  spine.push([...points[3],widths[3]]);
  const edge=[],end=spine.length-1;
  for(let i=0;i<=end;i++){
    const prev=spine[Math.max(0,i-1)],next=spine[Math.min(end,i+1)];
    const dx=next[0]-prev[0],dy=next[1]-prev[1],len=Math.hypot(dx,dy)||1;
    const [x,y,r]=spine[i];edge.push({x,y,r,nx:-dy/len,ny:dx/len,dx:dx/len,dy:dy/len});
  }
  c.beginPath();
  for(let i=0;i<=end;i++){
    const {x,y,r,nx,ny}=edge[i];
    if(i===0)c.moveTo(x+r*nx,y+r*ny);else c.lineTo(x+r*nx,y+r*ny);
  }
  const tip=edge[end],{x,y,r,nx,ny,dx,dy}=tip;
  c.bezierCurveTo(x+r*nx+r*dx,y+r*ny+r*dy,x-r*nx+r*dx,y-r*ny+r*dy,x-r*nx,y-r*ny);
  for(let i=end-1;i>=0;i--){const p=edge[i];c.lineTo(p.x-p.r*p.nx,p.y-p.r*p.ny);}
  const knuckle=edge[10],ribbon=c.createLinearGradient(
    knuckle.x-knuckle.nx*knuckle.r,knuckle.y-knuckle.ny*knuckle.r,
    knuckle.x+knuckle.nx*knuckle.r,knuckle.y+knuckle.ny*knuckle.r);
  for(const [where,tone] of [[0,'#9b7659'],[.22,skin],[.51,'#e7c49d'],[.81,skin],[1,'#b18968']])ribbon.addColorStop(where,tone);
  c.fillStyle=ribbon;c.fill();c.strokeStyle='#795d46';c.lineWidth=2.6;c.lineJoin='round';c.stroke();
  for(const idx of [8,16]){
    const p=edge[idx],w=p.r*(idx===16?.41:.63);
    c.beginPath();c.moveTo(p.x+p.nx*w,p.y+p.ny*w);
    c.quadraticCurveTo(p.x+p.dx*2.7,p.y+p.dy*2.7,p.x-p.nx*w*.85,p.y-p.ny*w*.85);
    c.strokeStyle='rgba(128,91,64,'+(.36+.30*pressure)+')';c.lineWidth=idx===16?1.05:1.45;c.stroke();
  }
  const n=edge[end-2];c.save();c.translate(n.x,n.y);c.transform(n.nx,n.ny,n.dx,n.dy,0,0);
  c.scale(1-.09*pressure,1.10-.32*pressure);
  c.beginPath();c.moveTo(-r*.54,2);c.quadraticCurveTo(-r*.6,-r*.62,-r*.11,-r*.73);
  c.quadraticCurveTo(r*.61,-r*.68,r*.57,r*.04);c.quadraticCurveTo(r*.42,r*.58,0,r*.64);
  c.quadraticCurveTo(-r*.39,r*.62,-r*.54,2);c.fillStyle=nailTone;c.fill();c.lineWidth=1.05;c.strokeStyle='#b28e70';c.stroke();c.restore();
}
// Two fingertips keep their purchase while the other pair finds a new spot
// further along the gunwale. All displacements here are relative to the timber.
function handAction(u,returning){
  const phase=(a,b)=>smooth(u,a,b);
  if(returning){
    // The weight starts on the near side. The thumb opens, then the fingers
    // peel off, with the middle finger carrying the load until the end.
    const release=[[3.15,4.95],[5.25,7.45],[4.15,6.20],[2.35,4.30]];
    const curl=release.map(([a,b],i)=>1-phase(a,b)-
      [0.12,0.06,0.10,0.23][i]*(1-phase(.05,1.40)));
    const lift=phase(7.30,10.20),exit=phase(8.55,13.47);
    const seat=[-49,-47,-42,-38];
    const carry=phase(7.50,12.00);
    const shape=curl.map((amount,i)=>amount+carry*(1-exit*.44)*[.23,.35,.41,.49][i]);
    return {curl:shape,seat,pressure:curl,thumb:.94-.86*phase(1.58,4.68)+.21*carry,
      roll:-.45+.98*phase(.14,2.18)-1.19*phase(2.36,5.67)+.46*phase(5.75,7.73)+.60*lift,
      lean:.16-.53*phase(.1,2.05)+.79*phase(3.57,6.63)+.45*lift,
      dx:154*lift+1090*exit,dy:-125*lift-118*exit,turn:-.20*lift+.105*exit};
  }
  // Reach, catch, walk the grip left across the rail, then take a second load.
  const settle=[[.76,2.04],[.92,2.20],[1.22,2.57],[1.47,2.95]];
  const changes=[[3.66,4.59,5.14,6.12],[4.26,5.15,5.76,6.58],
                 [6.10,6.95,7.48,8.38],[6.69,7.46,8.08,8.98]];
  const distance=[-49,-47,-42,-38];
  const seat=[],curl=[];
  for(let i=0;i<4;i++){
    const [a,b,c,d]=changes[i];
    const lift=phase(a,b)*(1-phase(c,d));
    seat.push(distance[i]*phase(b-.23,c+.20));
    curl.push(phase(...settle[i])*(1-[.76,.66,.59,.67][i]*lift)
      -[.02,.01,.11,.32][i]*phase(10.05+i*.15,11.12+i*.19)*(1-phase(11.80+i*.10,13.16+i*.12)));
  }
  const back=1-phase(0,2.08);
  return {curl,seat,pressure:curl,
    thumb:.08+.87*phase(1.15,2.80)-.51*phase(3.11,4.49)+.52*phase(5.15,6.25)
      -.20*phase(6.70,7.45)+.23*phase(8.00,9.05)-.30*phase(11.70,13.73),
    roll:-.32+1.20*phase(.84,2.87)-1.38*phase(3.18,5.28)+1.26*phase(5.67,7.97)
      -.92*phase(8.00,9.70)+1.02*phase(9.75,11.26)-1.39*phase(11.41,13.95),
    lean:.7-.99*phase(.54,3.09)-.40*phase(3.55,5.60)+.94*phase(6.12,8.45)
      -.94*phase(9.00,11.17)+.98*phase(11.38,13.97),
    dx:174*back,dy:-61*back,turn:-.07*back};
}

// Rotate and flex the heel around the bearing fingers. Each knuckle's dorsal
// skin follows its own finger; the moving finger roots ease the palm forward.
function handSurface(action){
  const {curl,seat,roll,lean}=action;
  const mean=a=>a.reduce((sum,v)=>sum+v,0)/a.length;
  const closed=mean(curl),shift=mean(seat);
  const angle=.030-.055*closed+.145*roll;
  const co=Math.cos(angle),si=Math.sin(angle);
  const wristX=shift+9-15*closed+11*lean;
  const wristY=-4-9*closed+22*roll;
  function point(x,y){
    const wrist=smooth(x,12,179);
    // Blend the nearest two knuckles rather than moving a single skin plate.
    let local=0,spread=0,total=0;
    for(let i=0;i<4;i++){
      const delta=(x-graspDigits[i].held[0][0])/32;
      const weight=1/(1+delta*delta*delta*delta);
      local+=weight*curl[i];spread+=weight*seat[i];total+=weight;
    }
    local/=total;spread/=total;
    const dorsal=clamp((-32-y)/64);
    const knuckle=1-smooth(x,21,127);
    const twist=roll*(.43+.57*wrist);
    const bow=knuckle*((1-local)*9-11*local)*dorsal;
    const knuckleX=x+lerp(spread,shift,.40)+lean*(4+9*dorsal)+2*local;
    const knuckleY=y+bow+twist*(13+12*dorsal)+4.5*local*(1-dorsal);
    const u=(x-194)*co-(y+45)*si+194+wristX;
    const v=(x-194)*si+(y+45)*co-45+wristY;
    return [lerp(knuckleX,u,wrist),lerp(knuckleY,v,wrist)];
  }
  return {point,wristX,wristY,angle,closed};
}
function cuffSpace(c,surface){
  c.translate(194+surface.wristX,-45+surface.wristY);
  c.rotate(surface.angle);c.translate(-194,45);
}
function grip(c,action){
  const surface=handSurface(action),p=surface.point,closed=surface.closed;
  c.save();
  const poses=graspDigits.map((digit,i)=>digit.open.map((rest,j)=>{
    const amount=action.curl[i],curl=smooth(amount,.035*j,.82+.06*j);
    const rx=lerp(rest[0],digit.held[j][0],curl),ry=lerp(rest[1],digit.held[j][1],curl);
    const [skinX,skinY]=p(rx,ry);
    // The two middle phalanges transmit the moving root into a planted pad.
    const weight=[1,.68,.26,0][j];
    const x=lerp(rx+action.seat[i],skinX,weight);
    const y=lerp(ry,skinY,weight)-[0,2.4,1.2,0][j]*action.roll;
    return [x,y];
  }));
  // A continuous soft cast shadow under the palm is separated from the tight
  // contact at each pad. Clip it to the top and near side of the wooden rail.
  const nearRail=clamp(1+action.dy/72);
  c.save();c.globalAlpha*=nearRail;c.beginPath();c.rect(-210,-43,660,196);c.clip();
  c.translate(44+surface.wristX*.55,-8+surface.wristY*.28);c.rotate(.08);c.scale(1,.37);
  const shade=c.createRadialGradient(0,0,20,0,0,171);
  shade.addColorStop(0,'rgba(66,47,32,'+(.16+.25*closed)+')');
  shade.addColorStop(.6,'rgba(70,50,33,'+(.12+.14*closed)+')');
  shade.addColorStop(1,'rgba(66,47,32,0)');
  c.fillStyle=shade;c.fillRect(-174,-174,348,348);c.restore();
  if(closed>.05){
    c.save();c.globalAlpha*=closed*.49*nearRail;
    for(let i=0;i<poses.length;i++){
      const [px,py]=poses[i][3];
      c.save();c.globalAlpha*=smooth(action.pressure[i],.53,.94);
      oval(c,px+3.7,py+5.5,graspDigits[i].r[3]*1.16,graspDigits[i].r[3]*.85,'#5a493d',-.18);
      c.restore();
    }
    c.restore();
  }
  c.save();cuffSpace(c,surface);
  shape(c,'M163 -96 C211 -107 277 -81 340 -46 Q466 33 608 101 L1115 272 L1026 649 L537 355 Q345 237 255 134 Q191 53 145 -5Z',grad(c,250,-87,172,124,[[0,'#91a094'],[.25,'#66857a'],[.58,'#45695f'],[1,'#254a49']]),'#203e3e',6);
  shape(c,'M177 -80 Q254 -72 338 -26 Q456 58 557 102 Q447 83 342 16 Q242 -44 177 -48Z','#769083');
  shape(c,'M248 54 Q361 153 519 228 L807 358 Q567 306 427 227 Q325 168 248 54Z','#345852');
  shape(c,'M153 -90 Q185 -113 217 -91 Q248 -80 269 -60 Q238 -20 226 31 Q195 39 169 18 L133 -6Z','#bea16e','#304c45',4);
  shape(c,'M257 -32 Q310 -10 349 25 Q416 94 509 134 M267 -4 Q327 33 366 75 M308 53 Q382 140 508 191',null,'rgba(164,181,154,.35)',2.7);
  shape(c,'M166 -76 Q184 -92 207 -86 L243 -71 Q231 -58 224 -37 L203 -43 Q183 -55 163 -58Z','#cbb586');
  c.restore();
  const skins=['#caa37b','#d3ac83','#d6b087','#d5af85'];
  for(let i=0;i<poses.length;i++)curledDigit(c,poses[i],graspDigits[i].r,skins[i],action.pressure[i]);

  // Trace one contour from the wrist, around the moving thumb and back to the
  // finger roots. The thumb is part of the palm; there is no pasted-on cap.
  const opposition=clamp(action.thumb);
  const thumbX=lerp(35,71,opposition),thumbY=lerp(-55,-13,opposition);
  const palm=new Path2D();
  palm.moveTo(...p(205,-76));
  palm.bezierCurveTo(...p(159,-96),...p(134,-103),...p(104,-100));
  palm.bezierCurveTo(...p(68,-99),...p(53,-90),...p(25,-85));
  palm.bezierCurveTo(...p(3,-81),...p(-13,-86),...p(-38,-77));
  palm.quadraticCurveTo(...p(-67,-73),...p(-76,-57));
  palm.quadraticCurveTo(...p(-77,-53),...p(-76,-49));
  palm.quadraticCurveTo(...p(-61,-56),...p(-52,-51));
  palm.quadraticCurveTo(...p(-44,-48),...p(-36,-42));
  palm.quadraticCurveTo(...p(-23,-47),...p(-10,-39));
  palm.quadraticCurveTo(...p(-1,-39),...p(12,-29));
  palm.quadraticCurveTo(...p(23,-34),...p(35,-28));
  palm.quadraticCurveTo(...p(47,-25),...p(57,-34));
  // The web narrows during opposition; the blunt pad rolls onto the upper lip.
  palm.quadraticCurveTo(...p(72,-43-7*opposition),...p(thumbX+15,thumbY-19));
  palm.bezierCurveTo(...p(thumbX+5,thumbY-11),...p(thumbX-12,thumbY-4),...p(thumbX-8,thumbY+3));
  palm.bezierCurveTo(...p(thumbX-4,thumbY+11),...p(thumbX+9,thumbY+10),...p(thumbX+18,thumbY+4));
  palm.quadraticCurveTo(...p(111,-23+5*opposition),...p(126,-28));
  palm.quadraticCurveTo(...p(150,-27),...p(167,-20));
  palm.quadraticCurveTo(...p(188,-15),...p(202,-8));
  palm.bezierCurveTo(...p(218,-20),...p(224,-55),...p(205,-76));
  palm.closePath();
  const wash=c.createLinearGradient(...p(51,-104),...p(67,-14));
  for(const [stop,tone] of [[0,'#edcca2'],[.32,'#e3be94'],[.69,'#d5ad83'],[1,'#c09671']])wash.addColorStop(stop,tone);
  c.fillStyle=wash;c.fill(palm);

  c.save();c.clip(palm);
  // Tendons separate when the four knuckles take weight. Each wash fades
  // into the surrounding skin before reaching the wrist or the finger.
  for(let i=0;i<4;i++){
    const [rootX,rootY]=graspDigits[i].open[0];
    const flex=action.curl[i];
    const start=p(143-i*8,-73+i*9),end=p(rootX-5,rootY-9-3*flex);
    const tendon=c.createLinearGradient(...start,...end);
    tendon.addColorStop(0,'rgba(242,213,170,0)');
    tendon.addColorStop(.53,'rgba(245,215,176,'+(.21+.27*flex)+')');
    tendon.addColorStop(1,'rgba(245,215,176,.05)');
    c.beginPath();c.moveTo(...start);
    c.bezierCurveTo(...p(103,-77+i*8),...p(23+i*5,-81+i*6),...end);
    c.quadraticCurveTo(...p(35,-72+i*8),...start);
    c.fillStyle=tendon;c.fill();
    // Skin draws up over a bent knuckle and flattens out as that finger reaches.
    c.save();c.translate(...end);c.rotate(-.32-.25*flex);c.scale(1,.52+.24*flex);
    const relief=c.createRadialGradient(-4,-4,1,0,0,24);
    relief.addColorStop(0,'rgba(255,228,186,'+(.10+.25*flex)+')');
    relief.addColorStop(.62,'rgba(218,174,130,.05)');
    relief.addColorStop(1,'rgba(186,143,102,0)');
    c.fillStyle=relief;c.fillRect(-25,-25,50,50);c.restore();
  }
  // A short fold over each metacarpal head changes direction and gains
  // contrast during flexion. Its ends disappear into the skin wash.
  for(const [x,y,span] of [[-53,-65,18],[-26,-70,21],[4,-65,20]]){
    const a=p(x,y+5), b=p(x+span,y-1-2.5*opposition);
    const fold=c.createLinearGradient(...a,...b);
    fold.addColorStop(0,'rgba(145,106,73,0)');
    fold.addColorStop(.48,'rgba(145,106,73,'+(.21+.28*opposition)+')');
    fold.addColorStop(1,'rgba(145,106,73,0)');
    c.beginPath();c.moveTo(...a);
    c.quadraticCurveTo(...p(x+span*.43,y+.4-3*opposition),...b);
    c.strokeStyle=fold;c.lineWidth=1.55;c.stroke();
  }
  const heel=p(112,-36);
  const mound=c.createRadialGradient(...heel,2,...heel,37);
  mound.addColorStop(0,'rgba(244,205,158,'+(.07+.19*opposition)+')');
  mound.addColorStop(1,'rgba(244,205,158,0)');
  c.fillStyle=mound;c.fill(palm);c.restore();

  // Only the free edges receive ink. Soft short joints at the origins of the
  // fingers replace the straight dividing line between the palm and digits.
  c.lineCap='round';c.strokeStyle='#62533f';c.lineWidth=2.9;
  c.beginPath();c.moveTo(...p(205,-76));
  c.bezierCurveTo(...p(159,-96),...p(134,-103),...p(104,-100));
  c.bezierCurveTo(...p(68,-99),...p(53,-90),...p(25,-85));
  c.bezierCurveTo(...p(3,-81),...p(-13,-86),...p(-38,-77));
  c.stroke();
  // When the outside finger reaches, its own contour becomes the free edge.
  // Fade the dorsal ink into it instead of leaving a stroke across the finger.
  const seam=c.createLinearGradient(...p(-38,-77),...p(-76,-57));
  seam.addColorStop(0,'#62533f');
  seam.addColorStop(1,'rgba(98,83,63,'+(.07+.77*action.curl[0])+')');
  c.strokeStyle=seam;c.beginPath();c.moveTo(...p(-38,-77));
  c.quadraticCurveTo(...p(-67,-73),...p(-76,-57));c.stroke();
  c.lineWidth=1.85;c.strokeStyle='#947152';c.beginPath();
  c.moveTo(...p(106,-64+6*opposition));c.quadraticCurveTo(...p(90,-57),...p(thumbX+15,thumbY-19));
  c.bezierCurveTo(...p(thumbX+5,thumbY-11),...p(thumbX-12,thumbY-4),...p(thumbX-8,thumbY+3));
  c.bezierCurveTo(...p(thumbX-4,thumbY+11),...p(thumbX+9,thumbY+10),...p(thumbX+18,thumbY+4));
  c.quadraticCurveTo(...p(108,-19+5*opposition),...p(124,-27));c.stroke();
  c.beginPath();c.moveTo(...p(155,-24));c.quadraticCurveTo(...p(186,-16),...p(202,-8));c.stroke();
  const nail=p(thumbX+1,thumbY+1);
  oval(c,...nail,6.2,3.7,'#e1c2a0',-.36-.27*opposition);
  c.beginPath();c.moveTo(...p(143,-40));
  c.quadraticCurveTo(...p(134,-37+4*opposition),...p(128,-37+5*opposition));
  c.strokeStyle='rgba(139,105,74,'+(.23+.30*opposition)+')';c.lineWidth=1.4;c.stroke();
  c.save();cuffSpace(c,surface);
  // The cuff opening curves around the outside of the wrist.
  const cuffShade=grad(c,182,-84,239,20,[[0,'#d6bd8a'],[.44,'#ae905f'],[.84,'#ccb27f'],[1,'#917b56']]);
  shape(c,'M175 -90 Q199 -98 214 -88 Q247 -79 269 -60 Q244 -26 225 31 Q207 32 180 18 L163 8 Q190 1 199 -22 Q217 -58 204 -73 Q194 -86 175 -90Z',cuffShade);
  shape(c,'M176 -89 Q195 -89 204 -73 Q219 -54 198 -19 Q185 2 164 8',null,'#6d654e',2.7);
  shape(c,'M185 -90 Q210 -88 217 -71 M208 -13 Q203 -2 193 8 M220 22 Q238 -18 258 -51',null,'#dec79a',1.5);
  c.restore();c.restore();
}
function onboard(c,t,returning){
  const u=t-(returning?456:364);
  const action=handAction(u,returning);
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
  drawRail(c,u,force);
  c.save();c.translate(1+action.dx,action.dy);c.rotate(action.turn);
  c.scale(1.37,1.37);grip(c,action);c.restore();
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
