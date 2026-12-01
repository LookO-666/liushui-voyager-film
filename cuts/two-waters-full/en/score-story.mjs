import {rubbingPad} from './archive-3d.mjs';
import {pluckHand,pressHand,contactShade,wash} from './performance-hands.mjs';
// A paper-and-ink reconstruction. All views are original illustrations, not facsimiles.
// Screen coordinates are 1920×1080, and times use the full film clock.
const W = 1920, H = 1080;
const blue = '#10232b', night = '#0c1920', stone = '#304d50', deep = '#173d40';
const green = '#4b8279', jade = '#91c0a7', pale = '#c7d5b4', foam = '#eee5c8';
const paper = '#e7d9ab', shadow = '#b8a47b', gold = '#ddb579', rust = '#ad503e';
const black = '#203335', silk = '#ccad80';
const kai = '"STKaiti","KaiTi","SimSun",serif', serif = 'Georgia,"Times New Roman",serif';
const ui = '"Segoe UI","Microsoft YaHei",sans-serif';
const clamp = x => Math.min(1, Math.max(0, x));
const progress = (t, a, b) => clamp((t-a)/(b-a));
function smooth(t,a,b) { const p=progress(t,a,b); return p*p*(3-2*p); }
const mix = (a,b,p) => a+(b-a)*p;
const shapes = new Map();
function path(c,d,color,outline,weight=2) {
  if (!shapes.has(d)) shapes.set(d,new Path2D(d));
  const p=shapes.get(d);
  if(color){c.fillStyle=color;c.fill(p);}
  if(outline){c.strokeStyle=outline;c.lineWidth=weight;c.lineJoin='round';c.lineCap='round';c.stroke(p);}
}
function line(c,x1,y1,x2,y2,col,w=1){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function ellipse(c,x,y,rx,ry,color){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function text(c,s,x,y,size,col,font=ui,align='left'){
  c.fillStyle=col;c.font=size+'px '+font;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(s,x,y);
}
function vertical(c,s,x,y,gap,size,col,font=kai){
  Array.from(s).forEach((ch,i)=>text(c,ch,x,y+i*gap,size,col,font,'center'));
}
function within(c,x,y,scale,angle,draw){
  c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(angle);draw();c.restore();
}
let fibers, veil;
function materials(c){
  if(fibers)return;
  const tile=document.createElement('canvas');tile.width=256;tile.height=256;
  const a=tile.getContext('2d');let seed=1133;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<1500;i++){
    const x=rand()*256,y=rand()*256;
    a.strokeStyle=i%3?'rgba(41,53,41,.09)':'rgba(255,250,207,.20)';
    a.lineWidth=.45+rand()*.85;a.beginPath();a.moveTo(x,y);a.quadraticCurveTo(x+2,y+rand()*1.4,x+2+rand()*8,y+.3-rand());a.stroke();
  }
  fibers=c.createPattern(tile,'repeat');
  veil=c.createLinearGradient(0,710,0,927);
  veil.addColorStop(0,'rgba(12,25,32,0)');veil.addColorStop(.44,'rgba(12,25,32,.15)');
  veil.addColorStop(.8,'rgba(12,25,32,.90)');veil.addColorStop(1,night);
}
function grain(c,x,y,w,h,opacity=1){
  c.save();c.globalAlpha*=opacity;c.fillStyle=fibers;c.fillRect(x,y,w,h);c.restore();
}
function caption(c,t,start,end,x,y,small,cn,en){
  // Small bilingual locator sits off the illustration's main action.
  c.save();
  c.globalAlpha*=smooth(t,start,start+.42)*(1-smooth(t,end-.46,end));
  const w=Math.max(250,Math.min(424,Math.max(en.length*13,cn.length*31)+57));
  c.fillStyle='rgba(13,31,36,.91)';c.fillRect(x,y,w,112);
  c.fillStyle=rust;c.fillRect(x,y,5,112);
  text(c,small,x+21,y+28,17,'#e0bc82');text(c,cn,x+19,y+63,31,foam,kai);
  text(c,en,x+20,y+92,22,'#c4cbb6',serif);
  c.restore();
}
function seal(c,x,y,s){
  // Ornamental printer's rosette without simulated historic script.
  c.save();c.translate(x,y);c.rotate(-.055);c.fillStyle=rust;c.fillRect(0,0,s,s);
  c.strokeStyle=paper;c.lineWidth=s*.036;c.strokeRect(s*.14,s*.14,s*.72,s*.72);
  c.beginPath();for(let i=0;i<8;i++){
    const a=i*Math.PI*.25,b=a+Math.PI*.125;
    const x1=s*(.5+.27*Math.cos(a)),y1=s*(.5+.27*Math.sin(a));
    const x2=s*(.5+.12*Math.cos(b)),y2=s*(.5+.12*Math.sin(b));
    if(!i)c.moveTo(x1,y1);else c.lineTo(x1,y1);c.lineTo(x2,y2);
  }c.closePath();c.stroke();c.restore();
}
function paperSheet(c,x,y,w,h){
  c.fillStyle='#152b2c';c.fillRect(x+9,y+11,w,h);
  c.fillStyle='#9e8d6f';c.fillRect(x+5,y+6,w,h);
  c.fillStyle=paper;c.fillRect(x,y,w,h);grain(c,x,y,w,h);
}
// A traced current. The same compound curve is a brush mark, a river, and an afterimage.
const streamPath=new Path2D('M-210 455 C90 385 235 510 400 475 S641 312 806 365 S994 534 1178 463 S1370 251 1568 290 S1785 406 2020 266');
const traceX = p => -469+1069*p;
const traceY = p => 91+38*Math.sin(p*12+.6)+26*Math.cos(p*7)-69*p;
function brush(c,x,y,rot){
  within(c,x,y,1,rot,()=>{
    path(c,'M-7 -2 Q-15 -18 -9 -58 L-5 -81 6 -78 10 -57 Q12 -32 2 -7 L-3 3 Z','#3c3930');
    path(c,'M-6 -64 Q-1 -78 8 -71 L19 -101 3 -106 Z','#b9a371');
    path(c,'M2 -102 L84 -381 Q89 -389 99 -384 L17 -100 Z','#996b43','#614e3c',1.7);
    path(c,'M8 -110 L88 -377',null,'#dec08a',2);
    for(let i=0;i<3;i++)line(c,-2+i*3,-60,-5+i*2,-14,'#8b8267',.9);
  });
}
function openingLeaf(c,t){
  c.fillStyle=blue;c.fillRect(0,0,W,H);
  const u=smooth(t,260,268.9);
  within(c,960-280*u,438,1+.20*u,-.025+.032*u,()=>{
    paperSheet(c,-755,-331,1505,702);
    c.strokeStyle='#a8976a';c.lineWidth=2;c.strokeRect(-717,-295,1429,628);
    text(c,'水',-360,-12,203,'#485747',kai,'center');
    vertical(c,'流水',-570,-122,51,47,'#6e7057');
    const p=smooth(t,260.1,266.6);
    c.save();c.beginPath();c.rect(-713,-292,1420,617);c.clip();
    for(let j=0;j<4;j++){
      c.beginPath();
      for(let k=0;k<=96;k++){
        const h=k*p/96,xx=traceX(h),yy=traceY(h)+(j*5.2)*Math.sin(h*8+p*2);
        if(k===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);
      }
      c.strokeStyle=j===0?'#637c69':j===1?'#97a181':'#8c997d';c.lineWidth=j===0?7.2:1.6;c.lineCap='round';c.stroke();
    }
    c.save();c.globalAlpha=.42*smooth(t,263.2,266);
    path(c,'M-143 20 Q-86 -8 -32 -9 L27 -35 63 -18 110 -52 140 -41 201 -103 223 -74 255 -88 303 -54 341 -65 378 -18 430 -32 494 -14 530 -22 627 6 Q519 -8 379 -10 Q230 -42 130 -12 Q4 13 -143 20Z','#8d9e85');
    path(c,'M173 -53 L201 -103 198 -79 220 -58 M251 -79 L269 -61 277 -53',null,'#758b74',2);
    c.restore();c.restore();
    seal(c,-616,183,50);
    brush(c,traceX(p)+3,traceY(p)-79*smooth(t,266.35,267.5),.3+.13*Math.sin(p*8));
  });
  // Blunt edge of the sliding book leaf carries the eye onto the printer's bench.
  const turn=smooth(t,267.9,269.7);
  if(turn){
    const x=1970-2220*turn;
    c.fillStyle='#bdad87';c.beginPath();c.moveTo(x,0);c.lineTo(x+116,0);c.lineTo(x-69,855);c.lineTo(x-184,855);c.closePath();c.fill();
    c.fillStyle='#827b60';c.beginPath();c.moveTo(x+116,0);c.lineTo(1940,0);c.lineTo(1940,865);c.lineTo(x-69,855);c.closePath();c.fill();
  }
}
function table(c){
  c.fillStyle='#785e49';c.fillRect(0,0,W,920);
  for(let i=0;i<14;i++){
    const y=-35+i*66;
    c.beginPath();c.moveTo(-80,y);c.bezierCurveTo(260,y-40,610,y+47,930,y+5);
    c.bezierCurveTo(1270,y-35,1630,y+23,1960,y-17);
    c.strokeStyle=i%2?'#83694e':'#6e5745';c.lineWidth=i%2?5:2;c.stroke();
  }
  grain(c,0,0,W,920,.97);
}
function printGrip(c,pressure){
  // The wood bow passes behind the thumb web. The other fingers wrap over
  // its far rim while the forearm follows the pressure of the rubbing stroke.
  c.save();c.rotate(.058*pressure);c.translate(0,1.6*pressure);
  path(c,'M-135 1600 Q-56 327 -33 122 L-30 45 Q-21 31 -3 32 L23 36 Q33 44 36 68 Q68 236 225 1600Z',wash(c,-61,118,48,116,'#869b80','#54776b','#345653'),black,3);
  path(c,'M-45 321 Q-30 179 -23 100 Q-20 74 -27 52 M36 91 Q32 150 48 204',null,'#315650',3);
  path(c,'M-29 54 Q-30 41 -26 30 Q-5 25 16 29 L28 34 31 49 Q0 42 -29 54Z',silk,'#465547',2.3);
  path(c,'M-23 37 Q-17 24 -21 11 L-30 -10 Q-37 -20 -36 -32 Q-36 -41 -31 -44 Q-26 -49 -21 -39 Q-23 -50 -17 -54 Q-10 -58 -6 -50 Q-6 -60 1 -61 Q9 -62 12 -51 Q17 -55 23 -48 Q28 -42 26 -34 L22 -18 Q26 -27 33 -32 Q40 -37 44 -32 Q48 -27 42 -22 L33 -13 Q29 0 21 12 Q13 23 16 32 Q-4 29 -23 37Z',wash(c,-29,-46,23,26,'#edcda3','#d6ae86','#b88c6a'),'#685849',2.7);
  path(c,'M-30 -41 Q-24 -42 -21 -32 L-19 -23 M-16 -51 Q-11 -54 -7 -45 L-4 -30 M2 -57 Q10 -59 12 -48 L14 -36 M16 -17 Q12 -6 17 -2 M-16 12 Q-9 19 3 17',null,'#987859',2);
  // Short near-side creases deepen as the heel of the hand bears down.
  c.save();c.translate(1.1*pressure,1.8*pressure);
  path(c,'M-31 -32 Q-28 -35 -25 -33 M-16 -41 Q-13 -44 -10 -41 M0 -47 Q3 -49 6 -47 M16 -40 Q19 -41 22 -38',null,'#f0d1a8',1.7);
  path(c,'M-19 -8 Q-13 -5 -8 -8 M-4 -13 Q4 -11 9 -15 M0 7 Q9 5 15 -4',null,'#b28766',1.45);
  c.restore();
  path(c,'M31 -21 Q34 -24 37 -21 M-22 -39 Q-20 -39 -18 -36',null,'#efcca1',1.4);
  c.restore();
}
function studyArm(c,kind,tipX,tipY,scale,mirror,angle,release=0){
  c.save();c.translate(tipX,tipY);c.scale(scale*mirror,scale);c.rotate(angle);
  c.translate(kind==='press'?-42:-62,-48);
  path(c,'M-1750 -173 Q-330 -66 -123 -42 L-35 -32 Q-9 -25 -2 -16 L-6 19 Q-19 28 -44 32 Q-262 36 -1750 191Z',wash(c,-150,-38,-155,31,'#8a9c80','#55796d','#325753'),black,3.6);
  path(c,'M-237 -39 Q-144 -18 -87 -14 M-178 24 Q-104 7 -57 8',null,'#315650',2.8);
  path(c,'M-242 -48 Q-154 -36 -93 -23 Q-138 -26 -168 -25Z','#819883');
  if(kind==='press')pressHand(c,1-release);else pluckHand(c,release);
  path(c,'M-36 -32 Q-19 -30 -4 -18 L2 -14 -3 15 Q-20 16 -38 24 Q-26 -8 -36 -32Z',silk,'#405249',2.1);
  c.restore();
}
function binder(c,x,y,w,h,col){
  c.fillStyle='#263c39';c.fillRect(x+9,y+11,w,h);c.fillStyle='#b6ab83';c.fillRect(x+4,y+5,w,h);
  c.fillStyle=col;c.fillRect(x,y,w,h);grain(c,x,y,w,h);
  line(c,x+w-46,y+5,x+w-46,y+h-5,'#b8b493',1.5);
  for(let j=0;j<5;j++){
    const yi=y+40+j*(h-80)/4;ellipse(c,x+w-31,yi,4.4,4.4,black);
    line(c,x+w-31,yi,x+w+1,yi-3,'#d2c8a4',3);
    if(j!==4)line(c,x+w-31,yi,x+w-31,yi+(h-80)/4,'#d2c8a4',2.5);
  }
}
function woodcut(c,t){
  table(c);
  const dolly=smooth(t,269.45,279.9);
  within(c,990-35*dolly,431,1.03+.11*dolly,-.071+.029*dolly,()=>{
    // Carved block, paper and rubbing pad. The visible label is editorial typography.
    c.fillStyle='#453e32';c.fillRect(-545,-267,1120,586);
    for(let i=0;i<8;i++)line(c,-529,-248+i*77,552,-251+i*77,'#5a513e',3);
    paperSheet(c,-512,-237,1016,520);
    const slant=c.createLinearGradient(-512,-237,300,355);
    slant.addColorStop(0,'rgba(255,246,202,.34)');slant.addColorStop(.60,'rgba(237,219,166,.05)');slant.addColorStop(1,'rgba(108,77,48,.14)');
    c.fillStyle=slant;c.fillRect(-512,-237,1016,520);
    const p=smooth(t,271.4,276.7);
    c.save();c.beginPath();c.rect(-501,-231,1000*p,504);c.clip();
    c.strokeStyle=black;c.lineWidth=3;c.strokeRect(-482,-204,948,439);
    c.strokeStyle='#7e8170';c.lineWidth=1;c.strokeRect(-474,-196,932,423);
    vertical(c,'神奇秘譜',348,-125,72,57,'#354e43');
    text(c,'流水',-50,54,133,'#3b5043',kai,'center');
    seal(c,113,90,49);
    for(let k=0;k<4;k++){
      c.save();c.translate(-457,58+k*8);c.scale(.28,.28);c.strokeStyle='#879077';c.lineWidth=3;c.stroke(streamPath);c.restore();
    }
    c.restore();
    const rub=progress(t,270.1,276.75),rx=mix(-430,574,rub)+Math.sin(rub*Math.PI*6)*18,ry=44-73*Math.sin(rub*Math.PI);
    const lift=smooth(t,276.4,278.25);
    // On lifting the block, its shadow separates from the pad and loses its hard edge.
    contactShade(c,rx+346*lift+10,ry-281*lift+20,126+29*lift,49+18*lift,-.12,.45-.17*lift);
    within(c,rx+341*lift,ry-329*lift,.93,-.12,()=>{
      rubbingPad(c,Math.sin(rub*Math.PI*6),lift);
      printGrip(c,Math.sin(rub*Math.PI*6));
    });
  });
  caption(c,t,269.45,279.73,89,126,'MING  /  明','1425 · 神奇秘谱','Shenqi Mipu');
}

function qin(c,plucks=0,mark=false){
  // Seven strings cross a gently waisted lacquer soundboard. Plucks are illustrative.
  path(c,'M-536 -74 Q-490 -94 -443 -81 L-374 -70 Q-340 -68 -307 -86 Q-275 -102 -238 -94 Q-190 -78 -149 -87 Q130 -124 405 -111 L481 -94 Q525 -85 540 -61 Q553 -27 545 48 Q532 79 486 89 L440 96 Q172 110 -137 90 Q-190 86 -239 109 Q-269 122 -304 105 Q-338 88 -385 91 L-450 99 Q-509 102 -536 80 Z',wash(c,0,-100,16,109,'#587768','#2a4a47','#162e32'),'#a2875f',4.1);
  path(c,'M-534 65 Q-488 86 -430 81 Q-373 68 -321 78 Q-282 99 -249 99 Q-198 76 -144 75 Q156 99 447 81 L514 64',null,'#71594b',6);
  path(c,'M-457 -60 Q-183 -93 12 -89 T450 -87 Q275 -73 84 -73 T-457 -60Z','rgba(223,218,164,.18)');
  path(c,'M-438 62 Q-288 42 -167 56 T152 66 Q227 64 315 62 M-373 52 Q-294 46 -252 49',null,'rgba(212,179,120,.23)',1.2);
  path(c,'M474 -90 L487 -77 484 80 472 86 467 72 468 -74Z','#bd976a','#8a775b',2);
  for(let s=0;s<7;s++){
    const yy=-43+s*14,hit=(plucks*1.75+s*.142857)%1;
    const vib=mark?(s===2?plucks:0):(plucks?Math.sin(hit*47)*Math.exp(-hit*8)*5:0);
    c.beginPath();c.moveTo(-510,yy*.89);c.bezierCurveTo(-163,yy*.95+vib,247,yy*1.02-vib,477,yy*1.01);
    c.strokeStyle=s===2&&mark?'#ffdb8e':'#ddd0a0';c.lineWidth=1.7-s*.07;c.stroke();
    if(mark&&s===2){c.strokeStyle='rgba(246,193,111,.65)';c.lineWidth=2.6;c.stroke();}
  }
  const hui=[.09,.15,.22,.29,.35,.42,.50,.58,.65,.71,.78,.85,.91];
  for(let i=0;i<hui.length;i++)ellipse(c,-510+987*hui[i],-63,2.9+(i===6),2.6+(i===6),'#d0ceb4');
}
function macro(c,t){
  const u=progress(t,279.6,287.3);
  c.fillStyle='#d5c89f';c.fillRect(0,0,W,900);grain(c,0,0,W,900);
  // Enlarging the physical string directly follows the printed lines from the last shot.
  within(c,925-52*u,478,1.73+.14*u,-.145+.031*u,()=>{
    let curl=0,vibration=0,preparation=0;
    for(const at of [283.28,284.55,285.93]){
      const dt=t-at;
      preparation+=smooth(dt,-.38,-.21)*(1-smooth(dt,-.19,-.025));
      curl+=smooth(dt,0,.11)*(1-smooth(dt,.21,.58));
      if(dt>=0)vibration+=8*Math.exp(-dt*4.0)*Math.sin(dt*45);
    }
    qin(c,vibration,true);
    const a=smooth(t,279.75,281.2),b=smooth(t,281.90,283.2);
    const pressX=-158-66*(1-a)+10*smooth(t,284.0,285.7),pluckX=268+54*(1-b);
    contactShade(c,pressX-34,-2,80+12*(1-a),16+15*(1-a),-.08,.28+.21*a);
    contactShade(c,pluckX+29,-6,64+24*(1-b),14+18*(1-b),-.18,.25+.21*b);
    contactShade(c,pressX,-12,12,3.2,0,.60*a);
    contactShade(c,pluckX,-13+curl*3,11+5*curl,3+3*curl,0,.49*b);
    studyArm(c,'press',pressX,-14.3-97*(1-a),.96,1,.55);
    studyArm(c,'pluck',pluckX,-15.1-95*(1-b)-8*preparation-3*curl,.98,-1,.98+.062*curl-.05*preparation,curl);
    for(const at of [283.28,284.55,285.93]){
      const age=t-at;
      if(age<=0||age>1.05)continue;
      c.beginPath();c.ellipse(268,-15,8+90*age,4+28*age,0,0,Math.PI*2);
      c.strokeStyle='rgba(245,198,122,'+(.46*(1-age/1.05))+')';c.lineWidth=1.2;c.stroke();
    }
  });
  caption(c,t,279.73,287.05,89,118,'GESTURE STUDY  /  示意','减字谱','Qin tablature');
}

function pine(c,x,y,s,lean){
  within(c,x,y,s,lean,()=>{
    path(c,'M-5 5 Q2 -39 6 -82 Q13 -133 -5 -166 Q-10 -184 -22 -195 Q-5 -187 5 -170 Q25 -134 17 -89 Q15 -41 9 6Z','#253d3b');
    path(c,'M10 -67 Q-14 -96 -55 -100 M13 -111 Q32 -134 63 -139 M11 -143 Q-8 -161 -40 -164',null,'#2a4340',6);
    for(const [a,b,w] of [[-54,-103,44],[54,-143,38],[-38,-168,33],[-9,-192,28]]){
      within(c,a,b,w/44,0,()=>path(c,'M-44 4 Q-33 -11 -22 -10 Q-14 -24 0 -18 Q14 -24 21 -14 Q38 -12 44 1 Q22 -1 15 6 Q-14 -1 -44 4Z','#345650','#9aab89',1.1));
    }
  });
}
function gorge(c,t){
  const run=smooth(t,287,297),parallax=-96*run;
  c.fillStyle='#d4ceab';c.fillRect(0,0,W,900);
  const sky=c.createLinearGradient(0,0,0,670);
  sky.addColorStop(0,'#93a89a');sky.addColorStop(.57,'#d4d1ae');sky.addColorStop(1,'#c4c8a4');c.fillStyle=sky;c.fillRect(0,0,W,885);
  ellipse(c,1390+parallax*.12,152,57,57,'#eee1b9');
  c.save();c.translate(parallax*.27,12);
  path(c,'M-80 427 Q20 371 138 300 L207 351 346 231 476 294 591 214 676 254 823 144 965 236 1109 189 1242 281 1376 120 1468 178 1543 123 1634 216 1749 186 1898 286 2058 210 2058 573 -80 573Z','#94a692');
  path(c,'M-80 447 L121 370 227 429 409 305 499 355 583 306 726 237 850 342 951 254 1012 322 1127 291 1203 349 1354 235 1467 348 1640 223 1737 290 1859 241 1980 361 2045 337 2045 575 -80 575Z','#77998a');
  c.restore();
  c.save();c.translate(parallax*.6,0);
  path(c,'M-80 525 L-50 180 124 108 188 136 265 208 302 174 379 229 398 331 468 365 511 408 624 444 587 492 443 527 366 591 102 618Z','#537970');
  path(c,'M-20 301 L103 141 132 128 107 204 140 328 188 403 230 427 162 406 124 369 78 244 30 328Z','#739186');
  path(c,'M61 528 L135 269 158 270 184 334 206 347 255 472 336 522 271 496 193 453 129 352Z','#3b6861');
  path(c,'M1194 484 L1300 429 1353 359 1431 348 1501 275 1622 222 1691 124 1788 77 1898 160 2039 77 2040 577 1297 600Z','#6d8b7e');
  path(c,'M1483 488 L1596 335 1642 328 1708 203 1794 98 1768 178 1735 262 1684 342 1658 408 1590 425Z','#4e776d');
  c.restore();
  c.fillStyle='#89b1a0';c.fillRect(0,558,W,324);
  path(c,'M-20 589 C361 503 665 565 883 507 S1240 479 1400 457 C1308 495 1228 509 1136 524 C977 564 815 565 683 623 C534 696 308 710 99 837 L-20 860Z','#d7d7af');
  path(c,'M-20 650 C368 591 550 658 786 566 S1080 534 1269 487 C1037 566 1005 560 850 616 S403 696 292 797 L-20 882Z','#76a291');
  path(c,'M418 854 C697 702 1020 667 1158 605 Q1362 543 1838 549 L1945 869Z','#5d8f81');
  c.save();c.translate(parallax*1.22,0);
  path(c,'M-80 517 Q41 485 123 498 L262 461 411 482 498 459 633 477 781 454 812 463 658 501 549 507 441 541 215 554 -80 621Z','#456b5f');
  for(const [x,y,s,r] of [[49,506,1.08,-.10],[167,491,.72,-.04],[264,473,.54,.10],[385,476,.52,-.05],[486,461,.37,.12],[591,471,.44,-.15],[682,456,.22,.11]])pine(c,x,y,s,r);
  c.restore();
  for(let i=0;i<26;i++){
    const xx=(i*191+Math.sin(i*18)*81+15*t)%2000-53,yy=581+(i%8)*25+12*Math.sin(i);
    c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+28,yy-6,xx+58+(i%3)*23,yy-5);
    c.strokeStyle=i%3?'rgba(228,224,184,.64)':'rgba(50,91,81,.37)';c.lineWidth=i%4===0?2.75:1.5;c.stroke();
  }
  // Grain and a cluster of swifts give scale and keep the camera movement readable.
  grain(c,0,0,W,848,.65);
  for(let i=0;i<4;i++){
    const x=780+i*62+(t-287)*23,y=172+i%2*28-Math.sin(t*2+i)*5;
    c.beginPath();c.moveTo(x-14,y-5);c.quadraticCurveTo(x-5,y-7,x,y+4);c.quadraticCurveTo(x+6,y-5,x+15,y-6);
    c.strokeStyle='#496358';c.lineWidth=2.7;c.stroke();
  }
}
const collar='M-158 113 Q-112 63 -76 64 L-27 87 11 86 51 107 43 126 -12 141 -69 221 -96 251 -97 223 -62 151Z';
const shoulderBrocade=new Path2D();
shoulderBrocade.rect(-900,-700,1800,1500);
shoulderBrocade.addPath(new Path2D('M-158 113 Q-112 63 -76 64 L-27 87 11 86 51 107 43 126 -12 141 -35 172 -73 172 -62 151Z'),new DOMMatrix().translate(-67,13).scale(1.14));
function master(c,x,y,s){
  within(c,x,y,s,0,()=>{
    // Three-quarter right-facing head, cloth cap and scholar's loose crossing collar.
    path(c,'M-92 67 Q-157 68 -210 151 Q-262 246 -270 313 L-315 379 Q-191 405 -41 386 L115 339 152 231 107 139 36 79Z',wash(c,-145,128,125,295,'#7d9b87','#52766a','#2e514c'),black,5);
    path(c,'M-209 181 Q-192 291 -236 354 L-150 329 -122 212 -146 361 -68 334 -13 207 -14 112Z','#355953');
    path(c,collar,wash(c,-102,74,-20,177,'#e3cc99','#bda982','#8c8063'),black,3);
    path(c,'M-151 115 Q-111 76 -78 74 M-27 98 L7 97 M-30 147 L-82 219',null,'#e7d09d',2.1);
    path(c,'M-92 76 Q-75 55 -74 23 L9 16 37 79 -6 110 -36 127Z','#bf9b71','#4b5146',3);
    path(c,'M-89 -80 Q-67 -142 5 -117 Q58 -113 72 -75 L66 -30 83 -8 75 1 63 2 59 25 43 37 33 65 2 60 -37 35 -60 23 -70 4 Q-92 7 -100 -15 Q-110 -40 -89 -40Z',wash(c,-58,-66,54,40,'#e9c395','#d6b389','#b08866'),'#354440',4);
    path(c,'M-47 -56 Q-15 -75 23 -70 L39 -61 Q4 -65 -32 -45Z','rgba(246,217,165,.48)');
    path(c,'M-22 -9 Q-5 8 20 12 Q36 13 43 8 Q32 29 7 35 Q-12 26 -22 -9Z','#c69c76');
    path(c,'M-91 -72 Q-104 -106 -92 -147 Q-66 -187 -7 -178 Q42 -175 66 -137 L74 -114 74 -89 Q51 -77 10 -72 Q-46 -72 -77 -51 L-88 -16 -100 -34Z','#273e3c',black,3.5);
    path(c,'M-98 -103 Q-29 -106 69 -127 L74 -108 Q9 -91 -87 -75Z','#795348',black,2.5);
    path(c,'M-87 -146 Q-48 -169 -13 -166 M-29 -176 Q-10 -167 -7 -148',null,'#547067',2);
    path(c,'M-66 -44 Q-41 -22 -34 4 Q-17 28 17 29 Q45 28 63 12 L58 41 Q52 63 68 74 Q38 73 16 65 Q11 90 24 107 Q-17 91 -28 69 Q-54 43 -66 13Z','#344941');
    path(c,'M39 12 Q49 6 62 8 L71 13 Q59 15 48 19Z','#3c4940');
    path(c,'M-49 2 Q-34 36 -13 47 M-32 31 Q-9 57 7 62 M4 44 Q20 52 38 49 M13 55 Q27 63 38 62',null,'#627267',1.8);
    path(c,'M12 -43 Q32 -55 53 -43 M23 -32 Q38 -35 51 -30',null,'#514b40',4);
    ellipse(c,43,-30,3.2,3.3,'#293831');
    path(c,'M54 -30 Q52 -12 61 -4 M-76 -32 Q-87 -37 -87 -23 Q-85 -9 -72 -10 M-26 26 Q-13 50 4 56 M-27 42 Q-15 64 3 72',null,'#8e8b6c',2.2);
  });
}

function pavilion(c,t){
  const pan=smooth(t,287,291.05),close=smooth(t,291.05,296.9);
  gorge(c,t);
  // A pavilion enters in the near foreground while the opposite banks move slowly.
  within(c,2385-1187*pan-32*close,431-12*close,.83+.13*pan+.035*close,-.008,()=>{
    path(c,'M-672 -207 Q-429 -233 -235 -316 Q-155 -344 -41 -415 Q-52 -381 37 -358 Q234 -293 414 -317 Q468 -324 504 -355 Q500 -299 423 -269 Q345 -238 289 -237 L-476 -143Z','#264d4b','#254340',5);
    path(c,'M-682 -207 Q-520 -197 -364 -226 Q-209 -250 -50 -326 Q-6 -305 87 -290 Q246 -254 404 -283 Q283 -223 109 -232 Q25 -236 -39 -248 Q-250 -155 -492 -145 L-623 -166Z','#354e48','#a19d76',3);
    path(c,'M-625 -190 Q-301 -209 -51 -311 Q170 -223 391 -277 Q254 -220 77 -229 Q-1 -235 -45 -250 Q-351 -144 -506 -153Z',wash(c,0,-294,0,-151,'#223c38','#425549','#a19571'));
    path(c,'M-506 -158 Q-298 -180 -49 -266 Q138 -218 306 -248',null,'#d1bb86',2.2);
    for(let i=0;i<15;i++){
      const x=-466+i*57, rise=31*Math.sin(i*.28);
      line(c,x,-207-rise,x+21,-182-rise,'#718773',2.5);
    }
    path(c,'M-481 -150 L-454 -155 -436 334 -473 342Z','#8c654c','#3b5149',3);
    path(c,'M261 -233 L286 -238 295 329 267 336Z','#855b48','#3b5149',3);
    path(c,'M-478 -149 L-471 -151 -455 334 -471 337Z','#b6956c');
    path(c,'M270 -232 L285 -235 294 328 283 330Z','#5f5949');
    path(c,'M-473 -147 L-450 -153 -447 -102 -472 -89Z M260 -233 L287 -240 288 -194 261 -180Z','rgba(43,57,46,.38)');
    path(c,'M-512 261 L334 256 340 281 -521 290Z','#737a5e','#3a544b',3);
    for(let i=0;i<10;i++)line(c,-462+i*82,281,-468+i*82,335,'#6c7558',8);
    // The long robe settles behind the soundboard and the front apron of the table.
    c.save();c.beginPath();c.rect(-430,-300,790,609);c.clip();master(c,-67,13,1.14);c.restore();
    contactShade(c,19,317,478,39,-.036,.52);
    within(c,29,288,.84,-.035,()=>qin(c,t-287));
    contactShade(c,-199,269,47,9,.17,.44);
    contactShade(c,204,278,54,10,.10,.43);
    // The forearms overlap the near strings. Keep the fingertips visible on the soundboard.
    const phase=(t-287)%1.22,stroke=smooth(phase,.28,.46)*(1-smooth(phase,.54,1.0));
    const slide=Math.sin((t-287)*1.34);
    // The brocade lapel lies over both sleeve roots; keep its sewn edge intact.
    c.save();
    c.clip(shoulderBrocade,'evenodd');
    within(c,-130,174,1,0,()=>{
      c.transform(1,0,slide*.042,1,slide*2.3,0);
      const cloth=c.createLinearGradient(-90,-45,-110,68);
      cloth.addColorStop(0,'#436f69');cloth.addColorStop(.48,'#49776e');cloth.addColorStop(1,'#5c8475');
      path(c,'M-79 -64 Q-110 -68 -130 -50 Q-158 -33 -170 0 Q-179 24 -163 43 Q-144 64 -115 70 L-78 79 -51 75 -50 53 Q-73 43 -92 34 Q-108 25 -111 16 Q-105 1 -85 -17 Q-57 -40 -57 -58Z',cloth);
      path(c,'M-91 -64 Q-141 -61 -166 -12 Q-182 16 -169 37 Q-155 60 -123 67 L-80 79',null,'#304e49',3);
      path(c,'M-137 -26 Q-151 -6 -151 12 Q-150 25 -140 33 M-114 21 Q-126 15 -133 16 M-126 45 Q-100 49 -83 59',null,'#436a5e',2.3);
      path(c,'M-158 -22 Q-163 -6 -161 9 Q-155 25 -151 26 Q-158 3 -151 -15Z','#72927e');
      c.save();c.translate(-70,65);c.rotate(.63);c.scale(.72,.72);pressHand(c);c.restore();
      path(c,'M-80 40 Q-64 35 -40 57 L-45 74 -65 83 -86 72 -94 61Z','#c0ac80','#455e52',2);
    });
    within(c,38,181,1,-.025*stroke,()=>{
      const cloth=c.createLinearGradient(-65,-38,84,61);
      cloth.addColorStop(0,'#436f69');cloth.addColorStop(.53,'#547d73');cloth.addColorStop(1,'#6b9181');
      path(c,'M-92 -24 Q-83 -48 -66 -53 Q-38 -62 -17 -42 C0 -24 13 -5 38 10 Q62 24 87 29 L118 39 Q133 56 118 77 Q103 87 83 80 Q38 68 8 51 Q-25 34 -55 18 Q-87 1 -92 -24Z',cloth);
      path(c,'M-46 -54 Q-28 -55 -13 -36 C6 -11 18 1 40 13 Q75 33 116 39 M96 82 Q56 73 27 60 Q-4 46 -26 34',null,'#375b52',3);
      path(c,'M-64 -27 Q-54 -6 -35 4 M-36 -29 Q-24 -13 -9 -6 M35 44 Q59 56 78 56',null,'#50786c',2.35);
      path(c,'M-13 -28 Q14 4 28 12 Q54 32 92 42 L77 43 Q41 33 17 16Z','#8ba18a');
      c.save();c.translate(131,64);c.rotate(.11);c.scale(.80,.80);pluckHand(c,stroke);c.restore();
      path(c,'M100 26 Q121 32 139 47 L144 62 132 83 110 90 96 74 Q113 57 100 26Z','#c7b287','#486254',2.3);
    });
    c.restore();
    // Bench, legs, and the cloth hanging over the edge anchor the player in the setting.
    path(c,'M-488 333 L462 302 486 323 -485 361Z','#ac9268','#334b43',3);
    path(c,'M-484 342 L471 311 484 322 -485 360Z',wash(c,0,321,0,361,'#b7a27c','#89765a','#605b49'));
    path(c,'M-475 337 L455 306',null,'#d2be8b',2);
    path(c,'M-430 358 L-403 356 -415 414 -447 419Z M392 332 L416 332 432 389 409 393Z','#5c5e4b');
  });
  if(t<291.4){
    caption(c,t,287.05,291.4,89,119,'SICHUAN  /  四川','川中琴人','Qin players of Sichuan');
  }else{
    caption(c,t,291.4,296.88,89,119,'LATE QING  /  清末','张孔山','Zhang Kongshan');
  }
}
// Paper folds open into seven contour lines. The contours gradually swell into surf.
function rapids(c,t,scale){
  const sway=t-300, flow=smooth(t,301,305.8)*scale;
  for(let i=0;i<16;i++){
    const pts=[];
    for(let j=0;j<=48;j++){
      const x=-180+j*49;
      const envelope=Math.exp(-Math.pow((x-975)/690,2));
      const roll=Math.sin(x*.0063-sway*2.1+i*.17);
      const edge=roll+Math.sin(x*.0124-sway*4.2+i*.26)*.39;
      const v=i*9.6+Math.sin(x*.0024+i*.062)*54;
      pts.push([x,409+v+flow*envelope*edge*90]);
    }
    c.beginPath();c.moveTo(...pts[0]);
    for(let j=1;j<pts.length-1;j++){
      const [x,y]=pts[j],[nx,ny]=pts[j+1];
      c.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);
    }
    c.lineTo(...pts.at(-1));c.strokeStyle=i%5===0?gold:i%3===0?foam:i%2?jade:green;c.lineWidth=i%5===0?3.3:1.5;c.stroke();
  }
}
function qingBook(c,t){
  const u=smooth(t,297,301.7);
  table(c);
  within(c,975,425,1.05+u*.08,.035-u*.055,()=>{
    // Laid-down book, stitched binding and cloth title slips. Dates refer to the printing.
    const drop=1-smooth(t,296.75,297.48);
    c.translate(0,-72*drop);
    binder(c,-480,-270,959,569,'#364f50');
    c.fillStyle='#2e4240';c.fillRect(-412,-217,217,451);
    c.fillStyle=paper;c.fillRect(-418,-223,216,451);grain(c,-418,-223,216,451);
    c.strokeStyle='#938665';c.lineWidth=2;c.strokeRect(-407,-213,194,431);
    vertical(c,'天聞閣琴譜',-309,-141,72,60,'#354942');
    for(let i=0;i<9;i++){
      c.save();c.translate(-170,2+i*12);c.scale(.244,.28);
      c.lineWidth=2;c.strokeStyle=i%3?'#69867a':'#a2ad8d';c.stroke(streamPath);c.restore();
    }
    seal(c,290,120,67);
    // The fore-edge lifts and a fan of leaves leads into the current.
    const turn=smooth(t,300.25,302.7);
    if(turn){
      for(let i=8;i>=0;i--){
        const part=clamp(turn*1.45-i*.045),xx=414-1065*part;
        const bend=111*Math.sin(Math.PI*part);
        c.beginPath();c.moveTo(414,-246);c.bezierCurveTo(395,-263,xx+57,-221-bend,xx,-220-bend);
        c.lineTo(xx-22,217-bend*.35);c.bezierCurveTo(xx+86,261,353,252,414,263);c.closePath();
        const curlLight=c.createLinearGradient(xx-21,0,Math.max(xx+21,414),0);
        curlLight.addColorStop(0,'#f2e3ba');curlLight.addColorStop(.24,'#ddcca3');curlLight.addColorStop(.65,'#c7b48e');curlLight.addColorStop(1,'#a18f6f');
        c.fillStyle=curlLight;c.fill();c.strokeStyle='#a39471';c.lineWidth=1.5;c.stroke();
      }
    }
  });
  caption(c,t,296.88,301.8,89,119,'QING PRINT  /  清刊','1876 · 天闻阁琴谱','Tianwenge Qinpu');
}
function riverFromPage(c,t){
  const start=smooth(t,301.65,302.5);
  c.fillStyle=blue;c.fillRect(0,0,W,925);
  const wash=c.createLinearGradient(0,125,0,813);wash.addColorStop(0,'#17323a');wash.addColorStop(.55,'#2d5b5b');wash.addColorStop(1,'#112b34');
  c.fillStyle=wash;c.fillRect(0,0,W,875);
  for(let k=0;k<3;k++){
    c.save();c.translate(16-22*k,94+k*28);c.globalAlpha=.13+.04*k;
    path(c,'M-90 369 Q89 293 279 332 Q442 356 539 287 Q633 225 744 229 Q831 163 899 227 Q1014 230 1083 302 Q1171 323 1238 299 Q1443 205 1570 291 Q1670 320 1759 270 Q1855 208 2030 234 L2015 420 Q1572 412 1123 420 Q652 456 -90 407Z',jade);
    c.restore();
  }
  rapids(c,t,1);
  // A few ink beads leave the crest and return to it; deterministic at every film frame.
  for(let i=0;i<31;i++){
    const a=((t-301)*.83+i*.6180339887)%1;
    const x=440+((i*127)%1080)+66*a,y=408-(62+i%5*15)*Math.sin(a*Math.PI);
    c.save();c.globalAlpha=.44*Math.sin(a*Math.PI)*start;
    ellipse(c,x,y,2.0+(i%3),1.2+(i%2),i%3?foam:gold);c.restore();
  }
  grain(c,0,0,W,830,.53);
}
export function scoreStory(c,t){
  c.save();materials(c);c.fillStyle=night;c.fillRect(0,0,W,H);
  if(t<269.45)openingLeaf(c,t);
  else if(t<279.73)woodcut(c,t);
  else if(t<287.05)macro(c,t);
  else if(t<296.88)pavilion(c,t);
  else if(t<301.8)qingBook(c,t);
  else{
    riverFromPage(c,t);
    const wipe=1-smooth(t,301.8,302.53);
    if(wipe){
      c.save();c.beginPath();c.moveTo(-1,0);c.lineTo(W*wipe+140,0);c.lineTo(W*wipe-140,900);c.lineTo(-1,900);c.closePath();c.clip();qingBook(c,t);c.restore();
    }
  }
  c.fillStyle=veil;c.fillRect(0,710,W,217);
  c.fillStyle=night;c.fillRect(0,926,W,H-926);
  // The small burst travels out before the original recording's waveform enters.
  const out=smooth(t,306.75,308);
  if(out){c.fillStyle='rgba(12,25,32,'+out+')';c.fillRect(0,0,W,H);}
  c.restore();
}
