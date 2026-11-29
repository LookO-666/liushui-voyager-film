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
function garment(c){
  // Rear sleeve and torso meet at the same seam, below the near arm.
  draw(c,'M954 315 Q1017 284 1091 299 L1187 327 Q1244 339 1274 412 L1343 600 1293 677 842 702 864 481 Q879 387 954 315Z','#345a58',ink,5);
  draw(c,'M950 328 Q998 314 1043 326 L1089 429 1048 446 927 364Z','#617e70');
  draw(c,'M1066 302 L1130 290 1184 320 1151 355 1128 399 1099 363Z','#b9916b',ink,4);
  draw(c,'M1151 335 L1183 311 1206 332 1180 366 1132 389Z','#d5c6a2',ink,3);
  draw(c,'M1045 315 L1076 300 1121 356 1131 390 1097 368Z','#b7b6a0',ink,3);
  draw(c,'M1128 387 Q1146 453 1171 503',null,'#1c3b40',4);
  for(const [x,y] of [[1137,419],[1149,461]]){line(c,x,y,x+24,y-5,'#263e40',5);oval(c,x+23,y-5,4.3,4,'#ac9971');}
  draw(c,'M915 429 Q922 467 901 522 M976 422 Q957 467 957 500 M1234 431 Q1235 468 1256 500',null,'#456d64',3);
}
function head(c,t){
  c.save();c.translate(1105,310);c.rotate(mix(.045,-.012,ease(328,331.5,t))+.008*Math.sin(t*1.35));c.translate(-1105,-310);
  draw(c,'M1033 214 Q1029 156 1060 129 Q1091 100 1141 107 Q1193 112 1212 147 L1210 190 1216 214 1234 238 Q1237 243 1226 248 L1215 250 1214 264 Q1199 270 1204 280 Q1199 304 1174 311 L1147 307 1125 335 1072 299 1077 273 Q1044 253 1033 214Z','#d0a985',ink,3.8);
  draw(c,'M1035 219 Q1017 196 1026 158 Q1025 132 1048 113 Q1081 83 1130 87 Q1187 85 1206 115 Q1217 122 1218 148 L1200 158 1184 153 1172 159 Q1143 161 1119 170 L1091 192 1080 223 1063 232 1053 220Z','#394747',ink,4.5);
  draw(c,'M1038 162 Q1044 130 1076 114 Q1104 94 1145 102 M1057 159 Q1071 135 1102 122 Q1121 113 1145 111 M1158 109 Q1192 108 1202 128',null,'#87968b',2.4);
  draw(c,'M1075 205 Q1057 187 1051 202 Q1047 222 1068 231',null,'#9c7659',3);
  draw(c,'M1166 196 Q1183 191 1200 201',null,'#353f39',5);
  draw(c,'M1177 211 Q1187 212 1198 215 M1166 219 L1175 224 M1194 181 L1200 187',null,'#776750',2.2);
  draw(c,'M1214 263 Q1206 263 1199 264 M1155 242 Q1162 252 1168 254',null,'#8b745c',2.7);
  draw(c,'M1115 278 Q1138 298 1162 302',null,'#9e8066',2.5);
  c.restore();
}
function instrument(c,t){
  draw(c,'M112 716 Q416 674 730 645 L1680 568 1784 592 1807 651 306 827 124 825Z','#263d3b',ink,5);
  draw(c,'M112 716 L305 741 1784 592 1800 611 310 775 119 748Z','#937f5f',ink,4);
  draw(c,'M307 804 L365 796 342 891 285 891Z M1666 640 L1707 637 1749 787 1703 787Z','#354b46',ink,3);
  draw(c,'M168 664 Q195 633 244 630 L417 611 Q451 610 481 599 L508 589 Q543 579 610 579 L1459 523 Q1519 520 1552 535 L1648 528 Q1701 524 1724 547 L1744 599 Q1739 623 1692 632 L781 727 Q711 730 668 716 Q627 702 589 709 L281 745 Q207 751 166 720Z','#563e32',ink,5);
  draw(c,'M168 660 Q194 633 244 630 L417 612 Q451 611 481 599 L508 589 Q547 578 610 579 L1459 524 Q1512 521 1551 537 L1648 530 Q1696 526 1717 549 L1736 592 Q1735 610 1690 616 L778 711 Q710 715 670 700 Q628 689 592 694 L276 729 Q208 736 167 711Z','#80624a',ink,3);
  draw(c,'M247 635 Q525 609 656 597 L1525 537 M240 716 Q411 702 583 680 M915 682 Q1329 649 1705 599',null,'#a0835b',2.1);
  draw(c,'M1599 539 Q1606 538 1611 541 L1631 608 Q1622 614 1617 610Z','#4b4034','#b59d75',1.8);
  const beats=[326.30,327.16,328.02,329.07,330.12,331.12,332.15,333.35];
  const notes=[3,1,5,4,2,0,4,2];
  for(let j=0;j<7;j++){
    const y0=649+j*8.7,y1=548+j*9.3;
    let amp=0;for(let i=0;i<beats.length;i++){
      const dt=t-beats[i],last=i===beats.length-1;
      if(dt>=0&&dt<(last?2.6:1.4)&&notes[i]===j)
        amp+=(last?5.5:3.1)*Math.exp(-dt*(last?1.25:3.5))*Math.sin(dt*49);
    }
    c.beginPath();c.moveTo(222,y0);
    for(let k=1;k<=32;k++){const u=k/32;c.lineTo(222+1390*u,mix(y0,y1,u)+amp*Math.sin(Math.PI*u));}
    c.lineWidth=1.55+j*.18;c.strokeStyle=j===2?'#f6d79e':'#e3c89a';c.stroke();
  }
  const hui=[.08,.18,.28,.34,.39,.44,.50,.57,.62,.67,.72,.82,.92];
  for(const u of hui)oval(c,241+1352*u,637-96*u,3.6,2.6,'#dfca9f');
}
function hand(c,x,y,scale,flip,lift,pluck){
  c.save();c.translate(x,y-lift);c.scale(scale*flip,scale);c.rotate(-.06-.12*pluck);
  draw(c,'M-22 -13 Q-8 -20 10 -13 L29 -2 Q41 4 48 12 L71 36 Q74 42 70 45 Q67 47 62 42 L43 28 58 50 Q60 55 56 57 Q52 60 48 54 L29 34 38 54 Q39 59 35 61 Q31 62 27 55 L16 39 18 51 Q17 57 12 57 Q8 56 6 50 L-4 28 Q-10 18 -23 12Z','#d8b28c',ink,2.5);
  draw(c,'M7 5 Q24 6 35 19 M38 28 L45 34',null,'#a38164',1.9);
  c.restore();
}
function pluckingHand(c,t,hit){
  const close=ease(333.36,334.15,t);
  c.save();c.translate(1352,554-hit*3);c.scale(1.06,1.06);c.rotate(-.06-.05*hit);
  // The index draws back under its knuckle. The next three fingers gather at staggered lengths.
  c.beginPath();c.moveTo(-22,-13);c.quadraticCurveTo(-6,-19,11,-13);
  c.bezierCurveTo(24,-7,34,-9,42,-2);
  c.bezierCurveTo(54,7,64-close*14,20-close*5,70-close*24,31-close*4);
  c.quadraticCurveTo(75-close*26,40-close*5,68-close*28,42-close*8);
  c.quadraticCurveTo(65-close*26,43-close*8,60-close*24,35-close*8);
  c.lineTo(42-close*7,21-close*4);
  c.quadraticCurveTo(51-close*3,36-close*5,57-close*15,47-close*10);
  c.quadraticCurveTo(61-close*19,57-close*9,52-close*23,55-close*9);
  c.lineTo(28-close*5,33-close*7);c.lineTo(38-close*11,52-close*10);
  c.quadraticCurveTo(41-close*14,60-close*11,32-close*17,58-close*12);
  c.lineTo(15-close*3,36-close*6);c.lineTo(19-close*7,50-close*8);
  c.quadraticCurveTo(18-close*8,58-close*8,12-close*10,55-close*8);
  c.bezierCurveTo(6,49-close*5,2,32,-6,25);c.quadraticCurveTo(-12,15,-23,12);c.closePath();
  c.fillStyle='#d8b28c';c.fill();c.lineWidth=2.5;c.strokeStyle=ink;c.stroke();
  draw(c,'M8 6 Q24 6 36 18 M-8 -5 Q4 -6 13 -3',null,'#a38164',1.65);
  c.restore();
}
function arms(c,t){
  const lift=ease(333.38,334.5,t)*23;
  const hit=(Math.cos((t-326.3)*6.6)*.5+.5)*(1-ease(333.35,333.60,t));
  const sway=3*Math.sin((t-325.55)*1.2);
  // Sleeve roots overlap the painted shoulders and wrist joints remain inside the cuffs.
  c.save();c.translate(0,sway*.3);
  draw(c,'M972 376 Q944 377 928 402 L886 474 Q866 511 834 544 L808 566 840 596 Q864 591 881 576 L968 498 Q1009 461 1023 410 Q1015 383 994 375Z','#52766a',ink,4);
  draw(c,'M839 545 L863 563 877 579 844 607 815 584 801 570Z','#b9b399',ink,3);
  hand(c,828,582,1.10,-1,-sway*.5,.23);
  c.restore();
  c.save();c.translate(1211,403);c.rotate(-lift*.0020);c.translate(-1211,-403);
  draw(c,'M1188 367 Q1207 365 1220 382 Q1231 402 1241 425 L1291 496 Q1311 516 1345 534 L1330 579 Q1295 580 1269 564 L1206 524 1145 447 Q1134 425 1145 395 Q1155 375 1188 367Z','#628477',ink,4.6);
  draw(c,'M1308 516 Q1329 526 1348 531 L1366 538 1346 581 1320 579 1304 570Z','#c0b79b',ink,3.2);
  pluckingHand(c,t,hit);
  draw(c,'M1172 402 Q1181 431 1194 448 M1253 496 Q1279 521 1301 528',null,'#789081',3);
  c.restore();
}
function playerShot(c,t){
  c.fillStyle='#11242b';c.fillRect(0,0,W,H);c.drawImage(room,0,0);
  const wide=ease(325.55,330.0,t),detail=ease(330.15,331.5,t),last=ease(333.9,335.60,t);
  const zoom=1+.055*wide+.88*detail+.47*last;
  c.save();c.translate(960,445);c.scale(zoom,zoom);
  c.translate(-mix(930,1273,detail)-18*last,-mix(427,538,detail)-13*last);
  garment(c);head(c,t);instrument(c,t);arms(c,t);c.restore();
  const label=1-ease(330.0,330.85,t);
  if(label>0){
    c.save();c.globalAlpha*=label;
    line(c,131,111,131,238,'#944f41',6);
    text(c,'1956',161,173,79,book,'#243e3d');
    text(c,'演奏记录  /  Performance record',163,220,28,sans,'#36534e');
    const inkOn=ease(328.70,329.65,t);
    if(inkOn>0){c.globalAlpha*=inkOn;text(c,'管平湖',163,345,57,song,'#334b45');text(c,'Guan Pinghu',165,389,32,book,'#416058');}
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
