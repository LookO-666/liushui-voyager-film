// Painted three-quarter views. The origin is the wrist, on the edge of the cuff.
// At contact the right index meets (62,48); the left thumb pad meets (42,48).
const skin='#dbb58c', shade='#bb9271', ink='#535349', edge='#a78265';
const curves=new Map();
function paint(c,d,fill,stroke,width){
  if(!curves.has(d))curves.set(d,new Path2D(d));
  const p=curves.get(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}

// The far fingers overlap in painter's order. Their knuckles and folded tips
// are seen at three different angles, including a foreshortened little finger.
function restingFingers(c,release){
  const fingers=[
    [30,-9,.13,'M-5 0 Q3 -9 13 -13 Q20 -15 25 -10 L35 -3 Q40 1 38 5 Q35 8 30 4 L19 -2 Q15 -4 10 0 L1 7Z','#be9676'],
    [33,-9,.09,'M-6 0 C3 -7 12 -11 19 -9 Q27 -8 33 0 L42 12 Q45 17 41 20 Q37 22 33 17 L24 8 Q20 3 15 3 L2 9Z','#cda683'],
    [36,-7,.05,'M-7 0 C1 -7 13 -7 21 -2 Q29 3 34 12 L41 26 Q44 32 40 35 Q36 37 32 31 L23 18 Q18 10 11 10 L-2 12Z','#d9b18b']
  ];
  for(const [x,y,follow,d,col] of fingers){
    c.save();c.translate(x,y);c.rotate(follow*release);
    paint(c,d,col,ink,1.55);c.restore();
  }
}

export function pluckHand(c,release){
  c.save();c.lineJoin='round';c.lineCap='round';
  restingFingers(c,release);
  // Curl the distal joints under the index's raised knuckle after release.
  const ex=62-15*release,ey=48-12*release,kx=56+2*release,ky=3-4*release;
  c.beginPath();c.moveTo(-13,-11);
  c.bezierCurveTo(-1,-11,5,-18,16,-18);c.bezierCurveTo(28,-19,33,-13,42,-12);
  c.bezierCurveTo(48,-11,kx-2,ky-8,kx,ky);c.bezierCurveTo(kx+7,ky+4,ex+5,ey-15,ex+3,ey-6);
  c.quadraticCurveTo(ex+3,ey-1,ex,ey);c.quadraticCurveTo(ex-4,ey+1,ex-6,ey-6);
  c.bezierCurveTo(ex-8,ey-12,kx-4,ky+19,kx-9,ky+15);
  c.quadraticCurveTo(40,12,35,12);c.quadraticCurveTo(32,16,32,20);
  c.quadraticCurveTo(34,26,42,29);c.quadraticCurveTo(48,32,46,36);
  c.quadraticCurveTo(44,40,38,38);c.quadraticCurveTo(23,34,19,27);
  c.bezierCurveTo(10,24,8,17,-12,12);c.closePath();
  c.fillStyle=skin;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  paint(c,'M-10 7 Q5 9 18 21 Q22 28 32 32 Q24 32 16 26 Q5 17 -11 12Z',shade);
  paint(c,'M7 -8 Q16 -9 24 -6 M31 -6 Q36 -6 40 -3 M24 22 Q23 16 28 11',null,edge,1.15);
  c.beginPath();c.moveTo(ex+1,ey-9);c.quadraticCurveTo(ex-3,ey-11,ex-4,ey-7);
  c.strokeStyle=edge;c.lineWidth=1.1;c.stroke();
  c.restore();
}

export function pressHand(c){
  c.save();c.lineJoin='round';c.lineCap='round';
  restingFingers(c,-.65);
  // The curved index is free while the broad edge of the thumb bears the weight.
  paint(c,'M29 -9 Q42 -15 52 -9 Q62 -3 64 3 L67 17 Q68 23 64 24 Q60 25 58 19 L52 8 45 4 32 7Z','#d4ac87',ink,1.6);
  paint(c,'M-13 -11 C0 -11 9 -17 19 -17 Q30 -18 39 -12 Q46 -10 53 -4 Q58 1 56 6 Q54 9 48 8 L39 5 Q35 5 32 10 Q27 16 28 21 Q31 28 40 35 Q48 40 47 45 Q46 48 42 48 Q37 48 33 44 L17 31 Q11 27 8 21 Q3 16 -13 12Z',skin,ink,2);
  paint(c,'M-11 7 Q4 10 13 22 Q18 29 34 41 Q36 45 42 47 Q38 48 32 43 L16 30 Q9 25 7 20 Q-1 15 -12 12Z',shade);
  paint(c,'M6 -8 Q19 -10 28 -5 M24 17 Q20 19 19 23 M34 37 Q37 34 40 36 M43 41 Q45 42 45 45',null,edge,1.1);
  c.restore();
}
