import {silhouette} from './silhouette.mjs';
import {recordingPluck,recordingPress} from './performance-hands.mjs';
// Two editorial views: a cited performance in 1956 and a separate catalogue in 1977.
// The qin player and spacecraft are drawn illustrations. Times are absolute film seconds.
const W = 1920, H = 1080, TAU = 2 * Math.PI;
const ink = '#152b30', earth = '#48463b', shell = '#eee3c7', gold = '#e8bc79';
const book = 'Georgia, "Times New Roman", serif';
const song = '"STKaiti", "KaiTi", "SimSun", serif';
const sans = '"Segoe UI", "Microsoft YaHei", sans-serif';
const clamp = v => Math.max(0, Math.min(1, v));
function ease(a,b,t) { const v=clamp((t-a)/(b-a)); return v*v*(3-2*v); }
const mix=(a,b,t)=>a+(b-a)*t;
const paths=new Map();
function draw(c, d, fill, outline, w=2) {
  if(!paths.has(d)) paths.set(d,new Path2D(d));
  const p=paths.get(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(outline){c.strokeStyle=outline;c.lineJoin='round';c.lineCap='round';c.lineWidth=w;c.stroke(p);}
}
function line(c,x,y,x2,y2,color,width=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
}
function oval(c,x,y,rx,ry,color) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();
}
function text(c,s,x,y,px,font,color,align='left') {
  c.fillStyle=color;c.font=px+'px '+font;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(s,x,y);
}
function gradient(c,x,y,x2,y2,stops) {
  const g=c.createLinearGradient(x,y,x2,y2);for(const [at,col] of stops)g.addColorStop(at,col);return g;
}
function surface(w,h,f){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;f(canvas.getContext('2d'));return canvas;
}
function seeded(s) {return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
let room, fibres, space, brass;
function prepare() {
  if(room)return;
  fibres=surface(192,192,c=>{
    const r=seeded(473);for(let i=0;i<6900;i++){
      c.fillStyle=i%3?'rgba(19,38,38,.075)':'rgba(247,229,193,.16)';
      c.fillRect(r()*192,r()*192,.5+r()*2,.4+r()*.9);
    }
    for(let i=0;i<240;i++){const x=r()*192,y=r()*192;line(c,x,y,x+2+r()*5,y+1.3*r(),'rgba(106,91,65,.11)',.5);}
  });
  room=surface(W,H,c=>{
    c.fillStyle=gradient(c,80,30,1600,910,[[0,'#cbc8a7'],[.52,'#aac1af'],[1,'#597c70']]);c.fillRect(0,0,W,H);
    // Flat shadows and a soft window shape suggest a quiet room, without assigning a recording location.
    draw(c,'M0 70 L1040 0 550 664 0 812Z','#d9d1ac');
    draw(c,'M0 445 L710 0 770 0 0 480Z','#c3c5a5');
    draw(c,'M0 621 L910 0 928 0 0 649Z','#b6baa0');
    draw(c,'M0 665 Q480 626 701 589 T1406 557 L1920 522 1920 869 0 869Z','#93a492');
    draw(c,'M0 755 Q528 678 1040 673 L1920 625 1920 915 0 930Z','#768d7d');
    const box=gradient(c,0,700,0,960,[[0,'rgba(16,35,40,0)'],[1,'#12272e']]);
    c.fillStyle=box;c.fillRect(0,700,W,380);
    c.fillStyle=c.createPattern(fibres,'repeat');c.fillRect(0,0,W,H);
  });
  space=surface(W,H,c=>{
    c.fillStyle=gradient(c,0,0,W,900,[[0,'#223e43'],[.36,'#132e35'],[.74,'#0b1d28'],[1,'#101b24']]);c.fillRect(0,0,W,H);
    const r=seeded(1441);
    for(let i=0;i<350;i++){
      const x=r()*W,y=r()*855,rad=.3+r()**3*2.1;
      oval(c,x,y,rad,rad,i%5?'#879f9a':'#ead9ad');
      if(rad>1.9 && i%2===0){line(c,x-4.8,y,x+4.8,y,'#bac3a7',.8);line(c,x,y-4.8,x,y+4.8,'#bac3a7',.8);}
    }
    c.fillStyle=c.createPattern(fibres,'repeat');c.globalAlpha=.35;c.fillRect(0,0,W,H);
  });
  brass=surface(1050,1050,c=>{
    c.translate(525,525);
    c.fillStyle='#3b3e34';c.beginPath();c.arc(0,0,514,0,TAU);c.fill();
    const r=seeded(848);
    for(let i=0;i<720;i++){
      const a=i*TAU/720;
      const light=.5+.5*Math.cos(2*a-.16),l=.47+.35*light+.14*Math.max(0,Math.cos(3*a+.9));
      const col='rgb('+[Math.round(103+l*137),Math.round(68+l*129),Math.round(30+l*94)].join(',')+')';
      c.beginPath();c.moveTo(0,0);c.arc(0,0,507,a,a+TAU/720+.0012);c.closePath();c.fillStyle=col;c.fill();
    }
    for(let i=108;i<506;i+=2.55){
      c.beginPath();c.arc(0,0,i,0,TAU);c.strokeStyle=i%14<2.5?'rgba(73,58,35,.67)':'rgba(88,61,25,.31)';c.lineWidth=.8+r()*.6;c.stroke();
    }
    for(const [radius,col,w] of [[502,'#f4d296',2.5],[499,'#8e764d',1.7],[272,'#dfbd7a',1.4],[109,'#8e724d',2.3],[96,'#f3d599',1.4]]) {
      c.beginPath();c.arc(0,0,radius,0,TAU);c.strokeStyle=col;c.lineWidth=w;c.stroke();
    }
    oval(c,0,0,79,79,'#bba06d');oval(c,0,0,69,69,'#b09668');
    oval(c,0,0,11,11,'#162c32');oval(c,-1,-2,5,5,'#27383b');
  });
}
// A three-quarter seated figure. The robe carries through both shoulders.
function garment(c){
  draw(c,'M862 298 C844 306 824 311 801 315 C768 321 742 333 724 358 C728 390 770 403 785 422 C799 445 796 480 794 508 Q789 574 770 650 L1051 665 Q1033 602 1026 546 C1019 506 1019 455 1031 422 C1042 396 1060 373 1072 353 Q1056 332 1030 323 L964 298Z',ink,ink,3.5);
  draw(c,'M900 257 Q902 282 886 300 L884 307 Q905 322 924 321 Q950 313 968 297 C959 284 958 271 962 252Z',ink,ink,3);
  draw(c,'M870 306 L893 287 Q913 304 939 301 Q954 297 965 288 L974 307 Q952 328 918 339 Q890 335 870 318Z',ink,ink,2.7);
}
function head(c,t){
  const inclination=.007*ease(326.35,327.45,t)-.006*ease(328.70,330.70,t);
  c.save();c.translate(931,287);c.rotate(-.21+inclination);c.translate(-934,-282);
  draw(c,'M874 156 C878 126 903 111 934 111 C970 111 999 131 1007 162 C1016 191 1004 222 982 247 Q969 262 953 274 Q938 290 922 289 Q905 285 891 274 L885 265 Q880 264 880 259 Q877 257 878 254 L882 249 Q881 245 878 244 L867 241 Q861 240 859 236 Q858 233 861 228 L869 207 Q868 188 871 174Z',ink,ink,3.25);
  // A few short points along the crown survive at review size.
  draw(c,'M871 166 Q865 146 872 129 L870 130 Q871 123 876 117 L875 120 Q879 109 889 104 L885 104 Q898 96 912 95 L909 94 Q927 88 947 93 Q967 91 979 104 C1002 119 1012 146 1012 167 Q1016 192 998 214 L986 226 953 208 933 149 879 151Z',ink,ink,2.8);
  c.restore();
}
// The yueshan (raised bridge) is on the seated player's right, at screen left.
// Reflect the instrument in its sloping long axis to retain the room perspective.
const qinA=-.94, qinB=.141, qinX=1975, qinY=-132;
// A single illustrated gesture under the archive narration.
const pluckAt=327.45, playedString=2;
function stringY(x,n){
  const u=(x-qinX)/qinA;
  return mix(649+n*8.7,548+n*9.3,(u-222)/1390)+qinB*u+qinY;
}
const soundboard='M168 664 Q195 633 244 630 L417 611 Q451 610 481 599 L508 589 Q543 579 610 579 L1459 523 Q1519 520 1552 535 L1648 528 Q1701 524 1724 547 L1744 599 Q1739 623 1692 632 L781 727 Q711 730 668 716 Q627 702 589 709 L281 745 Q207 751 166 720Z';
// Include the thick rim painted around the far edge of the recording instrument.
const recordingBoard=new Path2D();
recordingBoard.addPath(new Path2D(soundboard),new DOMMatrix([qinA,qinB,0,1,qinX,qinY-7]));
function instrument(c,t){
  draw(c,'M112 716 Q416 674 730 645 L1680 568 1784 592 1807 651 306 827 124 825Z','#263d3b',ink,5);
  draw(c,'M112 716 L305 741 1784 592 1800 611 310 775 119 748Z','#937f5f',ink,4);
  draw(c,'M307 804 L365 796 342 891 285 891Z M1666 640 L1707 637 1749 787 1703 787Z','#354b46',ink,3);
  draw(c,soundboard,'#563e32',ink,5);
  draw(c,'M168 660 Q194 633 244 630 L417 612 Q451 611 481 599 L508 589 Q547 578 610 579 L1459 524 Q1512 521 1551 537 L1648 530 Q1696 526 1717 549 L1736 592 Q1735 610 1690 616 L778 711 Q710 715 670 700 Q628 689 592 694 L276 729 Q208 736 167 711Z','#80624a',ink,3);
  draw(c,'M247 635 Q525 609 656 597 L1525 537 M240 716 Q411 702 583 680 M915 682 Q1329 649 1705 599',null,'#a0835b',2.1);
  draw(c,'M1599 539 Q1606 538 1611 541 L1631 608 Q1622 614 1617 610Z','#4b4034','#b59d75',1.8);
  const age=t-pluckAt;
  const vibration=age>=0&&age<1.4 ? 2.35*Math.exp(-3.6*age)*Math.sin(43*age) : 0;
  for(let j=0;j<7;j++){
    const y0=649+j*8.7,y1=548+j*9.3;
    const amp=j===playedString?vibration:0;
    c.beginPath();c.moveTo(222,y0);
    for(let k=1;k<=32;k++){const u=k/32;c.lineTo(222+1390*u,mix(y0,y1,u)+amp*Math.sin(Math.PI*u));}
    c.lineWidth=1.55+j*.18;c.strokeStyle=j===playedString?'#f6d79e':'#e3c89a';c.stroke();
  }
  const hui=[.08,.18,.28,.34,.39,.44,.50,.57,.62,.67,.72,.82,.92];
  for(const u of hui)oval(c,241+1352*u,637-96*u,3.6,2.6,'#dfca9f');
}
// Wrists grow from shallow, angled cuffs. The forearms turn at relaxed elbows;
// only the hand and the last part of each sleeve follow the small finger action.
function sleeves(c, pluckWrist, pressWrist) {
  const [x,y]=pluckWrist, [u,v]=pressWrist;
  c.lineJoin='round';c.lineCap='round';
  // Player's right arm at screen left. The top has no enclosing shoulder seam.
  c.beginPath();c.moveTo(805,316);
  c.bezierCurveTo(770,319,742,331,727,351);
  c.bezierCurveTo(698,389,712,458,695,496);
  c.bezierCurveTo(677,522,x+52,y-54,x+9,y-22);
  c.quadraticCurveTo(x+4,y-12,x+10,y+1);
  c.lineTo(x+29,y+16);
  c.bezierCurveTo(x+82,y-10,736,568,759,545);
  c.bezierCurveTo(775,525,776,474,793,434);
  c.bezierCurveTo(807,404,819,384,823,360);c.closePath();
  c.fillStyle=ink;c.fill();
  c.beginPath();c.moveTo(803,316);c.bezierCurveTo(764,320,741,332,727,351);
  c.bezierCurveTo(698,389,712,458,695,496);c.bezierCurveTo(677,522,x+52,y-54,x+9,y-22);
  c.moveTo(x+29,y+16);c.bezierCurveTo(x+82,y-10,736,568,759,545);c.bezierCurveTo(775,522,776,474,793,434);
  c.strokeStyle=ink;c.lineWidth=3.4;c.stroke();
  c.save();c.translate(x,y);
  draw(c,'M7 -23 L26 -31 Q32 -21 43 -12 L49 -3 27 15 Q17 9 11 1Z',ink,ink,2.7);
  c.restore();
  // The left elbow stays low beside the ribs.
  c.beginPath();c.moveTo(988,315);
  c.bezierCurveTo(1033,317,1065,336,1077,365);
  c.bezierCurveTo(1091,403,1070,472,1082,495);
  c.bezierCurveTo(1092,514,u-72,v-40,u-10,v-18);
  c.lineTo(u-13,v+11);
  c.bezierCurveTo(u-60,v+6,1050,562,1034,545);
  c.bezierCurveTo(1014,524,1003,470,999,448);
  c.bezierCurveTo(992,416,990,387,984,358);c.closePath();
  c.fillStyle=ink;c.fill();
  c.beginPath();c.moveTo(988,315);c.bezierCurveTo(1033,317,1065,336,1077,365);
  c.bezierCurveTo(1091,403,1070,472,1082,495);c.bezierCurveTo(1092,514,u-72,v-40,u-10,v-18);
  c.moveTo(u-13,v+11);c.bezierCurveTo(u-60,v+6,1050,562,1034,545);c.bezierCurveTo(1014,524,1003,470,999,448);
  c.strokeStyle=ink;c.lineWidth=3.4;c.stroke();
  c.save();c.translate(u,v);
  draw(c,'M-33 -27 L-6 -20 Q2 -18 6 -13 L-2 10 -15 14 -42 4Z',ink,ink,2.7);
  c.restore();
}
function arms(c,t) {
  const approach=ease(326.32,327.31,t);
  const release=ease(pluckAt,pluckAt+.17,t)*(1-ease(pluckAt+.27,328.48,t));
  const rest=ease(pluckAt+.20,328.48,t);
  const px=575-6*approach+5*release+3*rest;
  const py=stringY(px-56,playedString)-30-15*(1-approach)-6*release-8*rest;
  c.save();c.translate(px,py);c.scale(-1,1);recordingPluck(c,release);c.restore();

  // The left thumb meets the same string, travels along its slope, then stays.
  // The wrist can turn slightly while the pad stays in contact with the board.
  const press=ease(327.80,328.42,t),slide=ease(328.58,330.76,t);
  const angle=-.06*(1-press)+.052*Math.sin(Math.PI*slide);
  const sx=1118+91*slide;
  const padX=57*Math.cos(angle)-32*Math.sin(angle);
  const padY=57*Math.sin(angle)+32*Math.cos(angle);
  const sy=stringY(sx+padX,playedString)-padY-12*(1-press);
  c.save();c.translate(sx,sy);c.rotate(angle);recordingPress(c);c.restore();
  sleeves(c,[px,py],[sx,sy]);
}
function playerShot(c,t){
  c.fillStyle='#11242b';c.fillRect(0,0,W,H);c.drawImage(room,0,0);
  // Hold the whole seated figure, both wrists and the bridge in the same shot.
  c.save();c.translate(3,11);
  silhouette(c,layer=>{garment(layer);head(layer,t);arms(layer,t);});
  c.save();c.transform(qinA,qinB,0,1,qinX,qinY);instrument(c,t);c.restore();
  c.save();c.clip(recordingBoard);
  silhouette(c,layer=>arms(layer,t));
  c.restore();c.restore();
  line(c,131,111,131,238,'#944f41',6);
  text(c,'1956',161,173,79,book,'#243e3d');
  text(c,'演奏记录  /  Performance record',163,220,28,sans,'#36534e');
  const inkOn=ease(331.07,331.85,t);
  if(inkOn>0){
    c.save();c.globalAlpha*=inkOn;
    text(c,'管平湖',163,345,57,song,'#334b45');
    text(c,'Guan Pinghu',165,389,32,book,'#416058');
    c.restore();
  }
  const veil=gradient(c,0,722,0,920,[[0,'rgba(12,25,32,0)'],[.44,'rgba(12,25,32,.32)'],[1,'#0c1920']]);
  c.fillStyle=veil;c.fillRect(0,722,W,198);c.fillStyle='#0c1920';c.fillRect(0,919,W,161);
}


function disc(c,x,y,r,tilt,angle,t){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r/510,r/510*tilt);
  c.save();c.rotate(t*.040);c.drawImage(brass,-525,-525);c.restore();
  c.strokeStyle='#d6a95f';c.lineWidth=2.3;c.beginPath();c.arc(0,0,510,.04,Math.PI*.97);c.stroke();c.restore();
}
function voyager(c,x,y,z,angle) {
  c.save();c.translate(x,y);c.scale(z,z);c.rotate(angle);
  // Long science boom, instrument brackets, and paired antenna whiskers.
  line(c,-64,-11,-312,58,'#7d9289',5);line(c,-60,2,-312,64,'#c5c4a4',2.4);
  for(let j=0;j<11;j++){const a=j/11,b=(j+1)/11;line(c,mix(-67,-310,a),mix(-10,57,a),mix(-66,-310,b),mix(2,63,b),'#98a397',2);}
  draw(c,'M-324 52 L-303 47 -294 64 -315 74Z','#b1ad86',ink,2.5);
  line(c,28,17,291,-75,'#d2ccb1',3);line(c,36,21,334,-25,'#859b9c',1.5);
  // Equipment bus, faceted blanket, and the darker thermal louvers.
  draw(c,'M-70 -26 L-28 -52 48 -46 83 -21 75 27 26 52 -44 40 -77 14Z','#a27d48','#19363a',3);
  draw(c,'M-70 -26 L-28 -52 48 -46 26 -20 -38 -2Z','#d7bb79');
  draw(c,'M26 -20 L48 -46 83 -21 75 27 44 38Z','#7d663e');
  draw(c,'M-63 -3 L-40 -12 -33 35 -64 22Z','#384747');
  for(let j=0;j<7;j++)line(c,-60,-1+j*3.5,-39,-8+j*4.5,'#7b8272',1.6);
  draw(c,'M-24 4 L-3 -5 15 5 13 24 -9 30 -26 18Z','#c39b5d','#776649',1.5);
  draw(c,'M-16 -41 L11 -35 26 -22 M31 21 L54 9 71 15 M-30 27 L-4 41 19 31',null,'#ecce8c',1.7);
  // Power boom carries three dark finned canisters.
  line(c,34,26,110,73,'#baaf83',6);
  c.save();c.translate(109,74);c.rotate(.43);
  for(let i=0;i<3;i++){draw(c,'M-7 -14 L7 -17 13 -10 12 12 -3 17 -9 10Z','#687268','#2a3e3d',1.7);
    for(let j=0;j<3;j++)line(c,-8+j*5,-12,-7+j*5,11,'#253839',1.6);c.translate(22,0);}
  c.restore();
  // Concave high-gain dish. The feed mast stands above the bowl.
  draw(c,'M-106 -122 Q-95 -68 -22 -42 Q36 -32 71 -75 L108 -139Z','#9d9e89','#293d3d',3);
  draw(c,'M-107 -122 C-81 -151 7 -162 82 -153 Q111 -149 109 -139 C78 -108 -16 -98 -77 -106 Q-97 -110 -107 -122Z','#e9e2c7','#344749',2.6);
  draw(c,'M-83 -124 C-50 -142 11 -148 69 -146 M-49 -119 Q15 -119 74 -139',null,'#b8b89c',2.1);
  for(const [a,b] of [[-93,-121],[-21,-110],[93,-145]])line(c,a,b,-29,-228,'#b0b4a5',2.7);
  line(c,-35,-227,-22,-225,'#f1dfac',4.2);line(c,-29,-229,-33,-241,'#d0d4c4',2.8);
  c.restore();
}
function spaceShot(c,t) {
  c.drawImage(space,0,0);
  const pull=ease(335.70,338.80,t);
  const leave=ease(339.30,342.65,t);
  const r=mix(1700,265,pull);
  const x=mix(922,470,pull)-62*leave,y=mix(-198,406,pull)-30*leave;
  disc(c,x,y,r,mix(.74,.66,pull),-.20-.08*pull,t-335.7);
  // A separate spacecraft view comes into focus after the dated cut.
  const craft=ease(337.0,338.65,t);
  c.save();c.globalAlpha*=craft;
  voyager(c,mix(1410,1325,pull)+38*leave,455-27*leave,1.37-.2*leave,-.18+.035*leave);
  c.restore();
  if(t<341.3){
    c.save();c.globalAlpha*=ease(336.65,337.62,t)*(1-ease(340.2,341.3,t));
    line(c,137,116,186,116,gold,2.3);
    text(c,'1977',204,130,54,book,shell);
    text(c,'旅行者号  /  Voyager',204,171,28,sans,'#b1c5b9');c.restore();
  }
  c.fillStyle=gradient(c,0,685,0,910,[[0,'rgba(12,25,32,0)'],[1,'#0c1920']]);c.fillRect(0,685,W,395);
}
function catalogueTrace(c,t) {
  // The original, sourced catalogue row is already on the underlying canvas.
  // Its column coordinates stay fixed as the glint makes two passes along it.
  const from=ease(341.0,342.15,t),to=1-ease(350.55,351.15,t);
  if(from*to<.001)return;
  c.save();c.globalAlpha*=from*to;
  const fields=[
    [151,318,341.15,342.55,344.26], [445,862,343.10,344.60,346.78],
    [1605,1720,345.60,346.65,348.36], [1000,1396,347.78,350.30,351.50]
  ];
  for(const [x,end,a,b,d] of fields){
    const u=ease(a,b,t),fade=1-ease(d-.55,d,t);
    if(u*fade<.001)continue;
    c.save();c.globalAlpha*=fade;line(c,x,738,mix(x,end,u),738,gold,2.5);
    const k=mix(x,end,u);oval(c,k,738,4.3,4.3,'#e9c68f');c.restore();
  }
  c.restore();
}
let composite;
export function recordStory(c,t){
  if(t<325.55||t>=351.15)return;
  prepare();
  if(t<335.70){
    const enter=ease(325.55,325.98,t);
    if(enter<.999){
      if(!composite)composite=surface(W,H,()=>{});
      const g=composite.getContext('2d');playerShot(g,t);
      c.save();c.globalAlpha*=enter;c.drawImage(composite,0,0);c.restore();
    }else playerShot(c,t);
    return;
  }
  // A clean cut separates the 1956 performance from the 1977 selection.
  if(t<343.0){
    const u=ease(340.65,343.0,t);
    c.save();
    if(u>0){
      // Like turning a page of a catalogue, reveal the genuine row underneath.
      const y=H*(1-u);
      c.beginPath();c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,y+56);c.lineTo(0,y-56);c.closePath();c.clip();
    }
    spaceShot(c,t);c.restore();
  }
  if(t>=340.65)catalogueTrace(c,t);
}
