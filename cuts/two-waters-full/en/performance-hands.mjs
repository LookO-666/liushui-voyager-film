// Painted three-quarter views. The origin is the wrist, on the edge of the cuff.
// At contact the right index meets (62,48); the left thumb pad meets (42,48).
const shade='#ac8067', ink='#685949', edge='#9e7961';

// Each soft mark has an inner contact and a penumbra. Draw it on the receiving
// surface before the hand; increasing the height widens and lightens the mark.
export function contactShade(c,x,y,rx,ry,angle,opacity){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);
  const penumbra=c.createRadialGradient(0,0,0,0,0,1);
  penumbra.addColorStop(0,'rgba(30,32,27,'+opacity+')');
  penumbra.addColorStop(.50,'rgba(31,35,28,'+opacity*.57+')');
  penumbra.addColorStop(1,'rgba(30,35,29,0)');
  c.fillStyle=penumbra;c.fillRect(-1,-1,2,2);c.restore();
}
export function wash(c,x1,y1,x2,y2,light,mid,dark){
  const g=c.createLinearGradient(x1,y1,x2,y2);
  g.addColorStop(0,light);g.addColorStop(.50,mid);g.addColorStop(1,dark);return g;
}
function handLight(c){
  return wash(c,12,-20,25,45,'#efd2a8','#d6ae87','#b9896d');
}
const curves=new Map();
function paint(c,d,fill,stroke,width){
  if(!curves.has(d))curves.set(d,new Path2D(d));
  const p=curves.get(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}

// The far fingers overlap in painter's order. Their knuckles and folded tips
// are seen at three different angles, including a foreshortened little finger.
const farDigits=[
  {base:[27,-7],lengths:[14,12,8],angles:[-.62,-.03,.41],radius:4.0,follow:.26,skin:'#bc9474'},
  {base:[30,-9],lengths:[17,15,9],angles:[-.48,.30,.70],radius:4.5,follow:.20,skin:'#cba27e'},
  {base:[34,-9],lengths:[18,17,11],angles:[-.33,.53,1.02],radius:4.9,follow:.12,skin:'#d9b18b'}
];
function restingFingers(c,release){
  for(const digit of farDigits){
    const joints=[digit.base],upper=[],lower=[];
    const angles=digit.angles.map((angle,i)=>angle+release*digit.follow*(i+.45));
    for(let i=0;i<3;i++){
      const [x,y]=joints[i],length=digit.lengths[i];
      joints.push([x+length*Math.cos(angles[i]),y+length*Math.sin(angles[i])]);
    }
    joints.forEach(([x,y],i)=>{
      const angle=i===0?angles[0]:i===3?angles[2]:(angles[i-1]+angles[i])/2;
      const r=digit.radius*[1.24,1.05,.86,.66][i];
      const dx=-r*Math.sin(angle),dy=r*Math.cos(angle);
      upper.push([x-dx,y-dy]);lower.push([x+dx,y+dy]);
    });
    const last=joints[3],a=angles[2],tip=[last[0]+3.7*Math.cos(a),last[1]+3.7*Math.sin(a)];
    c.beginPath();c.moveTo(...upper[0]);
    c.quadraticCurveTo(...upper[1],(upper[1][0]+upper[2][0])/2,(upper[1][1]+upper[2][1])/2);
    c.quadraticCurveTo(...upper[2],...upper[3]);c.quadraticCurveTo(...tip,...lower[3]);
    c.quadraticCurveTo(...lower[2],(lower[1][0]+lower[2][0])/2,(lower[1][1]+lower[2][1])/2);
    c.quadraticCurveTo(...lower[1],...lower[0]);c.closePath();
    c.fillStyle=wash(c,0,-22,4,23,'#e4c5a1',digit.skin,'#aa8065');
    c.fill();c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
    const joint=joints[1];
    c.save();c.translate(...joint);c.rotate(angles[1]);
    paint(c,'M-1 -3 Q1 -3.5 3 -2',null,'#eed0aa',1.1);c.restore();
    c.save();c.translate(...last);c.rotate(a);
    paint(c,'M-3.6 -2.4 Q-.8 -3 1 -1.9',null,'#edccaa',1);c.restore();
  }
}

export function pluckHand(c,release){
  c.save();c.lineJoin='round';c.lineCap='round';
  restingFingers(c,release);
  // Curl the distal joints under the index's raised knuckle after release.
  const ex=62-19*release,ey=48-14*release,kx=56+3*release,ky=3-5*release;
  c.beginPath();c.moveTo(-13,-11);
  c.bezierCurveTo(-1,-11,5,-18,16,-18);c.bezierCurveTo(28,-19,33,-13,42,-12);
  c.bezierCurveTo(48,-11,kx-2,ky-8,kx,ky);c.bezierCurveTo(kx+7,ky+4,ex+5,ey-15,ex+3,ey-6);
  c.quadraticCurveTo(ex+3,ey-1,ex,ey);c.quadraticCurveTo(ex-4,ey+1,ex-6,ey-6);
  c.bezierCurveTo(ex-8,ey-12,kx-4,ky+19,kx-9,ky+15);
  c.quadraticCurveTo(40,12,35,12);c.quadraticCurveTo(32,16,32,20);
  c.quadraticCurveTo(34,26,42,29);c.quadraticCurveTo(48,32,46,36);
  c.quadraticCurveTo(44,40,38,38);c.quadraticCurveTo(23,34,19,27);
  c.bezierCurveTo(10,24,8,17,-12,12);c.closePath();
  c.fillStyle=handLight(c);c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  paint(c,'M-10 7 Q5 9 18 21 Q22 28 32 32 Q24 32 16 26 Q5 17 -11 12Z',shade);
  paint(c,'M7 -8 Q16 -9 24 -6 M31 -6 Q36 -6 40 -3 M24 22 Q23 16 28 11',null,edge,1.15);
  paint(c,'M-8 -7 Q3 -9 16 -14 Q21 -15 25 -12 M12 -3 Q28 -4 38 0 M35 4 Q42 6 48 10',null,'#edd1aa',1.55);
  c.save();c.translate(ex,ey);c.rotate(.20+.55*release);
  paint(c,'M-3 -11 Q0 -12 2 -10 L2 -5 Q1 -2 -1 -3 Q-4 -5 -3 -11Z','#e7c9a9','#ac846a',.8);
  c.restore();
  c.beginPath();c.moveTo(ex+1,ey-9);c.quadraticCurveTo(ex-3,ey-11,ex-4,ey-7);
  c.strokeStyle=edge;c.lineWidth=1.1;c.stroke();
  c.restore();
}

export function pressHand(c,weight=1){
  c.save();c.lineJoin='round';c.lineCap='round';
  restingFingers(c,-.65+.53*(1-weight));
  // The curved index is free while the broad edge of the thumb bears the weight.
  paint(c,'M29 -9 Q42 -15 52 -9 Q62 -3 64 3 L67 17 Q68 23 64 24 Q60 25 58 19 L52 8 45 4 32 7Z','#d4ac87',ink,1.6);
  paint(c,'M-13 -11 C0 -11 9 -17 19 -17 Q30 -18 39 -12 Q46 -10 53 -4 Q58 1 56 6 Q54 9 48 8 L39 5 Q35 5 32 10 Q27 16 28 21 Q31 28 40 35 Q48 40 47 45 Q46 48 42 48 Q37 48 33 44 L17 31 Q11 27 8 21 Q3 16 -13 12Z',handLight(c),ink,2);
  paint(c,'M-11 7 Q4 10 13 22 Q18 29 34 41 Q36 45 42 47 Q38 48 32 43 L16 30 Q9 25 7 20 Q-1 15 -12 12Z',shade);
  paint(c,'M6 -8 Q19 -10 28 -5 M24 17 Q20 19 19 23 M34 37 Q37 34 40 36 M43 41 Q45 42 45 45',null,edge,1.1);
  paint(c,'M-7 -8 Q6 -10 16 -13 M13 -4 Q26 -4 35 1 M31 29 Q34 33 37 34',null,'#f0d1a7',1.45);
  paint(c,'M38 37 Q42 37 45 41 Q46 44 44 45 Q40 45 37 41 Q36 39 38 37Z','#e7c6a3','#ad8469',.9);
  c.restore();
}
