// Visual revision for the full film. Times are absolute, including the uncut A/B examples.
// The independent two-chapter edition continues to use its own original scene selection.
import {prepareQin, drawQinGround, sceneHarm, sceneTechnique, sceneFigures, diagram,
  textHeader, strip, qinBody, sy, grad, type, circ, line, ease, sat, lerp, withAlpha,
  arrow, speechTime, paper, amber, aqua, serif, sans, uiEn} from './qin-base.mjs';
export {prepareQin};

const tau=Math.PI*2;
const ink=['#24444b','#396765','#51877d','#6eaa99','#9ecbb4','#e8e0b5'];
const mod=(value,n)=>((value%n)+n)%n;
const windowAt=(t,start,open,close,end)=>ease(t,start,open)*(1-ease(t,close,end));
const noHeader=()=>{};

// A widening current crosses the frame in three planes. The main wave travels
// in the same direction as the short, breaking brushstrokes on its surface.
const planes=[
  {y:416,span:530,speed:126,height:56,phase:.61},
  {y:483,span:654,speed:170,height:80,phase:.22},
  {y:550,span:805,speed:211,height:102,phase:.83}
];
function sampleEnergy(shared,t) {
  const levels=shared.peaks.sections.rush;
  const index=sat((t-104)/30)*(levels.length-1),lo=Math.floor(index);
  return lerp(levels[lo],levels[Math.min(lo+1,levels.length-1)],index-lo);
}
function swell(x,p,clock) {
  const phase=mod((x-clock*p.speed)/p.span+p.phase,1);
  const crest=Math.exp(-Math.pow((phase-.50)/.112,2))+.43*Math.exp(-Math.pow((phase-.412)/.22,2));
  return p.y-crest*p.height+13*Math.sin(x*.0032+clock*.38+p.phase*8)
    +11*Math.sin(phase*tau+.6);
}
let accentTimes;
function playAccents(c,t,shared){
  if(t<104 || t>134)return;
  if(!accentTimes){
    const values=shared.peaks.sections.rush;
    accentTimes=[];
    // Local energy maxima are illustrative accents, not transcribed fingerings.
    for(let i=4;i<values.length-2;i++){
      if(values[i]<.43 || values[i]<=values[i-1] || values[i]<=values[i+1] ||
        values[i]-Math.min(...values.slice(i-4,i))<.14)continue;
      const at=104+30*i/values.length;
      if(!accentTimes.length || at-accentTimes.at(-1).at>.35)
        accentTimes.push({at,amplitude:values[i]});
    }
  }
  for(const accent of accentTimes){
    const age=t-accent.at;
    if(age<=0 || age>=3.25)continue;
    const x=145+age*505;
    const yAt=xx=>swell(xx,planes[2],t-100)+22+accent.amplitude*25;
    const fade=windowAt(age,0,.16,1.1,3.25)*(1-.43*age/3.25);
    withAlpha(c,fade,()=>{
      const trail=c.createLinearGradient(x-120,0,x,0);
      trail.addColorStop(0,'rgba(227,213,156,0)');trail.addColorStop(1,'#f5dd99');
      c.beginPath();
      for(let i=0;i<=12;i++){
        const xx=x-120+i*10;
        if(i===0)c.moveTo(xx,yAt(xx));else c.lineTo(xx,yAt(xx));
      }
      c.strokeStyle=trail;c.lineWidth=2.8;c.stroke();
      circ(c,x,yAt(x),2.8,'#fff0be');
    });
  }
}
function current(c,t,shared) {
  const clock=t-100;
  c.save();
  c.beginPath();c.rect(0,273,1920,397);c.clip();
  for(const [depth,p] of planes.entries()) {
    const ridge=x=>swell(x,p,clock);
    const path=new Path2D();
    path.moveTo(-12,ridge(-12));
    for(let x=0;x<=1944;x+=12)path.lineTo(x,ridge(x));
    path.lineTo(1944,p.y+112);path.lineTo(-12,p.y+112);path.closePath();
    c.fillStyle=grad(c,0,p.y-p.height*1.3,0,p.y+100,[
      [0,['#3a6768','#548b83','#74a897'][depth]],
      [.45,['#223e48','#325757','#395e5d'][depth]],
      [1,'rgba(22,41,48,0)']]);
    c.fill(path);
    // Broken tapered ridges slide against the larger swells, like dry brush on paper.
    for(let row=0;row<8;row++) {
      const count=4+row%3, spacing=2020/count;
      for(let k=0;k<count;k++) {
        const head=mod(k*spacing+row*131+depth*139+clock*(p.speed+20+row*7),2200)-125;
        const width=85+mod(61*k+row*57,140);
        const trail=new Path2D();
        for(let part=0;part<=16;part++){
          const f=part/16,x=head-width+f*width;
          const y=ridge(x+row*6)+row*(4.5+depth)+3*Math.sin(x*.018+row*1.4);
          if(!part)trail.moveTo(x,y);else trail.lineTo(x,y);
        }
        for(let part=16;part>=0;part--){
          const f=part/16,x=head-width+f*width,thick=(1+depth*.55)*Math.sin(Math.PI*f);
          trail.lineTo(x,ridge(x+row*6)+row*(4.5+depth)+3*Math.sin(x*.018+row*1.4)+thick);
        }
        trail.closePath();c.fillStyle=ink[Math.min(5,2+depth+(row===0?1:0))];c.fill(trail);
      }
    }
    // A few separate flecks curl over each moving crest. Their lift follows the
    // recent loudness of the music at their emergence on the left.
    for(let k=-2;k<=4;k++){
      const cx=(k+.5-p.phase)*p.span+mod(clock*p.speed,p.span);
      if(cx < -120 || cx > 2010)continue;
      const loud=sampleEnergy(shared,t-Math.max(0,cx)/p.speed);
      for(let j=0;j<9;j++){
        const life=mod(clock*(.48+.05*depth)+j/9+depth*.16,1);
        const x=cx-12+life*(48+depth*13)+Math.sin(j*7)*7;
        const y=ridge(cx)-Math.sin(Math.PI*life)*(13+depth*8+26*loud)-4+Math.cos(j*11)*6;
        withAlpha(c,Math.sin(Math.PI*life)*(.42+depth*.13),()=>{
          c.beginPath();c.ellipse(x,y,2+depth*.6+j%3,1.1+j%2,-.45,0,tau);
          c.fillStyle='#e5e0c5';c.fill();
        });
      }
    }
  }
  playAccents(c,t,shared);
  // Let the current enter and leave the page; no rectangular illustration border.
  for(const [left,right,reverse] of [[0,150,false],[1770,1920,true]]){
    const g=grad(c,left,0,right,0,reverse?[[0,'rgba(12,20,28,0)'],[1,'#0c141c']]:
      [[0,'#0c141c'],[1,'rgba(12,20,28,0)']]);
    c.fillStyle=g;c.fillRect(left,273,right-left,397);
  }
  c.restore();
}

function rushStudy(c,t,shared){
  current(c,t,shared);
  strip(c,shared,t,{title:['Successive plucks','连续拨弦选段'],source:247,
    duration:30,key:'rush',start:104,end:134,absolute:1});
}

// A fingertip is the origin in both drawings. The hands remain over the same
// string plane, so the audience can follow the right-hand attack into the left-hand slide.
const leftHand=new Path2D('M 0 0 C 6 3 8 10 4 18 L -9 44 Q -16 56 -26 62 L -50 79 Q -59 87 -67 104 L -80 124 L -117 103 Q -103 78 -98 61 Q -96 48 -85 39 L -69 25 Q -60 18 -51 22 L -35 33 Q -30 34 -25 23 L -14 3 Q -8 -4 0 0 Z');
const rightHand=new Path2D('M 0 0 Q 6 -4 12 2 Q 19 8 23 18 L 36 46 Q 40 52 44 48 L 35 22 Q 32 14 38 12 Q 44 10 48 18 L 64 48 Q 68 54 72 50 L 65 30 Q 62 23 67 21 Q 72 19 77 25 L 92 51 Q 97 60 104 66 L 122 82 L 97 111 L 73 96 Q 65 91 52 90 Q 30 87 21 77 L 2 58 Q -6 49 -3 43 Q 1 38 9 44 L 22 53 Q 26 56 26 51 L -1 13 Q -6 5 0 0 Z');
function hand(c,x,y,path,col,side){
  c.save();c.translate(x,y);c.rotate(side==='left'?-.10:-.12);
  c.fillStyle=side==='left'?'rgba(35,65,62,.92)':'rgba(80,61,46,.92)';
  c.fill(path);c.lineWidth=2.4;c.strokeStyle=col;c.stroke(path);
  c.beginPath();
  if(side==='left'){
    c.moveTo(-9,9);c.quadraticCurveTo(-3,7,2,12);
    c.moveTo(-64,37);c.quadraticCurveTo(-52,43,-45,48);
    c.moveTo(-77,48);c.quadraticCurveTo(-69,53,-65,57);
  }else{
    c.moveTo(3,8);c.quadraticCurveTo(9,4,14,10);
    c.moveTo(35,73);c.quadraticCurveTo(42,78,52,78);
  }
  c.lineWidth=1.25;c.stroke();c.restore();
}
function linkedHands(c,t,shared) {
  const start=speechTime(shared,'slide',163.75);
  if(t<start-.15) {
    const join=speechTime(shared,'overlap',155.05);
    const switches=[134.7,speechTime(shared,'fu',148.1),
      ...Array.from({length:6},(_,n)=>join+.05+n*1.43),start-.15];
    const next=switches.find(v=>v>t),previous=switches.filter(v=>v<=t).at(-1)??134.7;
    diagram(c,t,shared,draw=>withAlpha(c,windowAt(t,previous,previous+.23,next-.21,next),draw));
    return;
  }
  const scale=2.50,ox=1190-1375*scale,oy=492-134*scale;
  const seconds=Math.max(0,t-start+.12),period=1.62,step=.172;
  const which=Math.floor(seconds/period),local=seconds-which*period;
  const direction=which%2===0?-1:1,from=direction<0?6:0;
  const pass=sat(local/(6*step)),position=from+direction*6*pass;
  const contactX=j=>1375+(j-3)*5+(direction<0?-4:7);
  const sweepX=j=>ox+scale*contactX(j),sweepY=j=>oy+scale*sy(j,contactX(j));
  const events=[];
  for(let n=0;n<=6;n++){
    const j=from+n*direction,age=local-n*step;
    if(age>=-.047 && age<.43)events.push({j,age,x:contactX(j),strength:4.2,direction});
  }
  c.save();c.beginPath();c.rect(414,251,1506,482);c.clip();
  qinBody(c,ox,oy,scale,0,events);c.restore();
  c.fillStyle=grad(c,411,0,780,0,[[0,'#111b23'],[.5,'rgba(16,26,34,.73)'],[1,'rgba(16,26,34,0)']]);
  c.fillRect(411,251,370,482);
  withAlpha(c,ease(t,start-.15,start+.23),()=>{
    type(c,'滑音',145,483,105,paper,serif);
    type(c,'Huáyīn',373,471,34,amber,uiEn);
    line(c,150,518,234,518,amber,1.8);
    type(c,'Two hands on one phrase',150,578,33,'#ead8b9',uiEn);
    type(c,'两手共奏一句',151,624,28,'#becac5',sans);
  });
  // Keep the fourth string pressed through the right-hand strokes; slide after
  // its release, then back on the answering pass. This is a gesture study.
  const movement=ease(local,3*step+.03,1.48);
  const leftX=lerp(755,1014,direction<0?movement:1-movement);
  const leftY=oy+scale*sy(3,(leftX-ox)/scale);
  const px=sweepX(position),py=sweepY(position);
  const phaseLift=ease(local,6*step+.18,period)*7;
  const pickup=Math.exp(-Math.max(0,local-3*step)*5)*(local>=3*step?1:0);
  line(c,leftX,leftY,px,leftY,'rgba(171,216,191,'+(.23+.67*pickup)+')',2.7);
  arrow(c,direction<0?751:1016,leftY-32,direction<0?1013:755,leftY-32,aqua,2);
  arrow(c,sweepX(from)+80,sweepY(from),sweepX(6-from)+80,sweepY(6-from),amber,2);
  for(const event of events) {
    const a=Math.exp(-Math.max(0,event.age)*6);
    withAlpha(c,a,()=>{const xx=sweepX(event.j),yy=sweepY(event.j);
      c.beginPath();c.arc(xx,yy,11+Math.max(0,event.age)*46,0,tau);
      c.strokeStyle=amber;c.lineWidth=2;c.stroke();});
  }
  hand(c,leftX,leftY,leftHand,aqua,'left');
  hand(c,px+phaseLift,py+phaseLift,rightHand,amber,'right');
  circ(c,leftX,leftY,4.5,'#bbebd9');circ(c,px,py,3.9,'#ffe0a0');
}

function heading(c,t,start,open,close,end,labels){
  const opacity=windowAt(t,start,open,close,end);
  withAlpha(c,opacity,()=>{
    c.translate(0,8*(1-ease(t,start,open)));
    textHeader(c,...labels);
  });
}
const titles={
  harmonics:['Flowing Streams · Guqin solo','《流水》· 古琴独奏','How far can one note travel?','一声能走多远？'],
  rush:['Flowing Streams · Section 6, second half','《流水》· 第六段后半','From one note to a current','从一颗音，到一股水','zh'],
  technique:['Flowing Streams · Playing technique','《流水》· 演奏技法','An outward sweep, then a return','一去，一回','zh'],
  question:['Flowing Streams · Close listening','《流水》· 细听','How do the two figures meet?','两串拨弦，怎样相接？'],
  answer:['Flowing Streams · Close listening','《流水》· 细听','One figure rings into the next','前一串未尽，后一串已至']
};
export function qin(c,t,shared){
  drawQinGround(c);
  const question=speechTime(shared,'replay',173.4);
  const seam=shared.cues.music.find(item=>item.id==='figures_joined')?.end??191.01;
  withAlpha(c,1-ease(t,99.5,100.8),()=>sceneHarm(c,t,shared,noHeader));
  withAlpha(c,windowAt(t,100.55,101.75,133.9,134.95),()=>rushStudy(c,t,shared));
  withAlpha(c,windowAt(t,134.7,135.95,question-.30,question+1.13),()=>{
    sceneTechnique(c,t,shared,noHeader,linkedHands);
  });
  withAlpha(c,ease(t,question+1.25,question+2.75),()=>sceneFigures(c,t,shared,noHeader));
  heading(c,t,55,59.5,99.22,100.2,titles.harmonics);
  heading(c,t,100.25,101.45,133.64,134.53,titles.rush);
  heading(c,t,134.57,135.65,question-.91,question-.03,titles.technique);
  heading(c,t,question,question+.87,seam-.32,seam+.48,titles.question);
  heading(c,t,seam+.52,seam+1.5,213.92,215,titles.answer);
}
