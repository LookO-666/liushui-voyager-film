// Visual revision for the full film. Times are absolute, including the uncut A/B examples.
// The independent two-chapter edition continues to use its own original scene selection.
import {prepareQin, drawQinGround, sceneHarm, sceneTechnique, sceneFigures, diagram,
  textHeader, strip, qinBody, sy, grad, circ, line, ease, sat, lerp, withAlpha,
  speechTime} from './qin-base.mjs';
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

// The four fingers turn out of the same metacarpal arch. The contact switches
// from the ring finger to the index while the wrist turns above the last string.
const handTones={
  left:{edge:'#604e40',skin:'#c4a481',light:'#eed1a8',fold:'#a27c5c',deep:'#866f59',sleeve:'#4e726b',clothLight:'#88a494',clothDark:'#294c4b',nail:'#e8cab2'},
  right:{edge:'#634938',skin:'#cea27d',light:'#f1cda3',fold:'#a47a59',deep:'#8b654d',sleeve:'#765942',clothLight:'#b18c63',clothDark:'#4b4539',nail:'#efcdb0'}
};
const palm=new Path2D('M -30 2 Q -29 -6 -21 -7 Q -13 -12 -4 -11 Q 7 -13 15 -8 Q 24 -7 29 2 C 34 15 31 28 27 41 Q 24 54 24 69 L -13 77 Q -13 61 -20 50 C -27 39 -34 28 -34 17 Q -35 9 -30 2 Z');
const thumb=new Path2D('M -11 54 C -22 54 -27 44 -31 36 Q -34 29 -43 24 L -53 17 Q -62 10 -60 5 C -58 0 -52 2 -46 6 L -33 12 Q -27 15 -23 18 Q -18 22 -12 22 L -6 32 Z');
const sleeve=new Path2D('M -19 63 Q 2 68 26 57 Q 30 93 65 158 Q 116 250 183 425 L 82 470 Q 41 322 7 215 Q -9 163 -17 126 Q -23 95 -19 63 Z');
const cuff=new Path2D('M -19 63 Q 2 68 26 57 L 29 69 Q 4 81 -18 75 Z');
const bases=[-22,-6,10,24], roots=[3,-2,0,7], widths=[7.2,7.6,7.2,5.8];
const lengths=[54,59,53,41];
function fingersPose(indexMix,pressure,left){
  return bases.map((root,i)=>{
    const reach=(i===2?1-indexMix:i===0?indexMix:0);
    // The unused digits fold at the last joint. A little space still separates
    // the middle and little fingers, even in the foreshortened return pose.
    const carried=pressure*(1-reach)*[.12,.09,.07,.05][i];
    const extend=.54+reach*.46+(i===1?.12:0)-carried;
    const spread=[-12,-5,1,6][i],len=lengths[i]*extend,y=roots[i];
    const bend=pressure*reach*(left?3.2:8.4);
    return {x:root,y,pipX:root+spread*.58+(1-extend)*2,pipY:y-len*.57,
      dipX:root+spread+(1-extend)*5+bend*.11,dipY:y-len*.90+bend*.30,
      tipX:root+spread+bend*.5+(1-extend)*13,
      tipY:y-len+bend+(1-extend)*5, w:widths[i]};
  });
}
function finger(c,f,p){
  const {x,y,pipX:a,pipY:b,dipX:d,dipY:e,tipX:u,tipY:v,w}=f;
  c.beginPath();c.moveTo(x-w,y+7);
  c.bezierCurveTo(x-w-1,y-4,a-w,b+6,a-w,b);
  c.quadraticCurveTo(d-w*.88,e+3,d-w*.72,e);
  c.bezierCurveTo(d-w*.68,e-1,u-w*.81,v+.7,u-w*.39,v-1.8);
  c.bezierCurveTo(u-w*.02,v-4.4,u+w*.64,v-2.9,u+w*.69,v+2);
  c.quadraticCurveTo(d+w*.86,e+2,a+w*.92,b+2);
  c.quadraticCurveTo(x+w,y-2,x+w,y+7);
  c.fillStyle=grad(c,a-w,b,a+w,b,[[0,p.deep],[.24,p.skin],[.60,p.light],[1,p.skin]]);
  c.fill();c.lineWidth=1.45;c.strokeStyle=p.edge;c.stroke();
  c.beginPath();c.moveTo(d-w*.47,e+1.8);c.quadraticCurveTo(d,e+.2,d+w*.40,e+.7);
  c.lineWidth=.8;c.strokeStyle=p.fold;c.stroke();
  c.beginPath();c.moveTo(a-w*.64,b+1);c.quadraticCurveTo(a,b-1,a+w*.47,b);
  c.lineWidth=1.1;c.strokeStyle=p.fold;c.stroke();
  c.beginPath();c.moveTo(u-w*.41,v+3);c.quadraticCurveTo(u-w*.33,v-1,u,v-1);
  c.quadraticCurveTo(u+w*.34,v-1,u+w*.38,v+3);c.quadraticCurveTo(u,v+5,u-w*.41,v+3);
  c.fillStyle=p.nail;c.fill();
}
function contactHand(c,x,y,side,indexMix,pressure,turn){
  const left=side==='left',p=handTones[side];
  const pose=fingersPose(indexMix,pressure,left);
  const tipX=lerp(pose[2].tipX,pose[0].tipX,indexMix);
  const tipY=lerp(pose[2].tipY,pose[0].tipY,indexMix)-3;
  c.save();c.translate(x,y);c.rotate((left?.47:-.52)+turn);
  c.scale(left?-1.05:1.12,left?1.05:1.12);c.translate(-tipX,-tipY);
  c.lineJoin='round';c.lineCap='round';
  // The cast shadow shortens where the working digit lands; the other fingers
  // remain above the soundboard even when one pad is firmly stopped.
  c.save();c.translate(left?-4:4,5+(1-pressure)*5);
  c.globalAlpha*=.39;c.fillStyle='#271b16';c.fill(palm);c.fill(thumb);c.fill(sleeve);
  for(const f of pose){
    c.beginPath();c.moveTo(f.x,f.y+2);c.quadraticCurveTo(f.pipX,f.pipY,f.tipX,f.tipY);
    c.lineWidth=1.8*f.w;c.strokeStyle='#271b16';c.stroke();
  }
  c.restore();
  c.fillStyle=grad(c,-20,110,82,102,[[0,p.clothDark],[.23,p.sleeve],[.41,p.clothLight],[.54,p.sleeve],[1,p.clothDark]]);
  c.fill(sleeve);
  c.save();c.clip(sleeve);
  c.fillStyle=p.sleeve;c.beginPath();c.moveTo(-10,75);c.bezierCurveTo(3,124,4,180,52,259);
  c.bezierCurveTo(21,165,34,134,10,77);c.fill();c.restore();
  const skin=grad(c,-30,-4,30,47,[[0,p.light],[.40,p.skin],[.82,p.skin],[1,p.deep]]);
  c.fillStyle=skin;c.fill(palm);c.strokeStyle=p.edge;c.lineWidth=1.65;c.stroke(palm);
  for(const f of pose)finger(c,f,p);
  // A single continuous plane joins the finger roots to the metacarpals.
  c.fillStyle=skin;c.beginPath();c.moveTo(-30,8);
  c.bezierCurveTo(-22,4,-10,3,0,1);c.quadraticCurveTo(14,2,26,10);
  c.lineTo(27,28);c.lineTo(-25,31);c.closePath();c.fill();
  c.save();c.globalAlpha*=.60;
  for(const i of [0,1,2]){
    const f=pose[i];
    c.beginPath();c.moveTo(f.x-2,f.y+6);
    c.quadraticCurveTo(f.x*.75-6,22,4+f.x*.45,47+.16*f.x);
    c.strokeStyle=p.fold;c.lineWidth=1.5;c.stroke();
    c.beginPath();c.moveTo(f.x,f.y+8);c.quadraticCurveTo(f.x*.75-3,21,2+f.x*.45,41);
    c.strokeStyle=p.light;c.lineWidth=1.05;c.stroke();
  }
  c.restore();
  c.fillStyle=grad(c,-41,14,-13,43,[[0,p.light],[.5,p.skin],[1,p.deep]]);
  c.strokeStyle=p.edge;c.lineWidth=1.6;c.fill(thumb);c.stroke(thumb);
  c.fillStyle=skin;c.beginPath();c.ellipse(-14,36,11,17,-.30,0,tau);c.fill();
  c.fillStyle=p.nail;c.beginPath();c.ellipse(-55.5,7.1,3.9,2.4,.60,0,tau);c.fill();
  c.fillStyle=grad(c,-18,60,27,74,[[0,p.clothDark],[.54,p.clothLight],[1,p.sleeve]]);
  c.fill(cuff);c.lineWidth=1.3;c.strokeStyle=p.edge;c.stroke(cuff);
  c.beginPath();c.moveTo(-17,69);c.quadraticCurveTo(2,74,27,63);c.strokeStyle=p.clothLight;c.lineWidth=1.45;c.stroke();
  c.restore();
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
  const elapsed=t-start, settle=ease(elapsed,-.15,.45);
  const scale=lerp(2.59,2.50,settle), axisX=lerp(1196,1190,settle),axisY=lerp(495,492,settle);
  const ox=axisX-1375*scale,oy=axisY-134*scale;
  const fourth=3, first=.40, step=.235;
  const speechEnd=shared.cues.speech.find(cue=>cue.id==='slide')?.end??start+6.467;
  const sweep=speechEnd-start+.14, sweepAge=elapsed-sweep;
  const contactX=j=>1371+(j-fourth)*5;
  const xOnBoard=j=>ox+scale*contactX(j);
  const yOnBoard=j=>oy+scale*sy(j,contactX(j));
  const events=[];
  function pluck(j,age){
    if(age>=-.047&&age<.43)events.push({j,age,x:contactX(j),strength:4.2,direction:-1});
  }
  pluck(fourth,elapsed-first);
  for(let n=0;n<7;n++)pluck(6-n,sweepAge-n*step);
  // Match the previous close-up before easing out to show both wrists.
  const top=lerp(207,251,settle),bottom=lerp(743,737,settle);
  c.save();c.beginPath();c.rect(414,top,1506,bottom-top);c.clip();
  qinBody(c,ox,oy,scale,0,events);
  c.restore();
  c.fillStyle=grad(c,411,0,780,0,[[0,'#111b23'],[.5,'rgba(16,26,34,.73)'],[1,'rgba(16,26,34,0)']]);
  c.fillRect(411,top,370,bottom-top);

  // The stopped fourth string is sounded once, then shortened and lengthened
  // under continuous left-finger pressure. Only the final pass spans seven strings.
  const forward=ease(elapsed,.91,3.48),back=ease(elapsed,3.82,6.06);
  const finalSlide=ease(sweepAge,3*step+.10,2.06);
  const leftX=758+254*forward-231*back+198*finalSlide;
  const leftY=oy+scale*sy(fourth,(leftX-ox)/scale);
  const leftTurn=.035*(Math.sin(Math.PI*forward)-Math.sin(Math.PI*back)+Math.sin(Math.PI*finalSlide));
  // The finger clears the string after release, then stays quiet while the left moves.
  const ready=ease(sweepAge,-.83,0),position=6-sat(sweepAge/(6*step))*6;
  const loss=ease(elapsed,first,first+.27),bend=ease(elapsed,first-.047,first);
  const onceX=xOnBoard(fourth)+14*loss;
  const onceY=yOnBoard(fourth)+14*(1-ease(elapsed,-.12,first-.047))-4.2*scale*bend-10*loss;
  const near=Math.round(sweepAge/step);
  const touch=near>=0&&near<=6?Math.exp(-((sweepAge-near*step)**2)/.00075):0;
  const lift=ease(sweepAge,6*step+.04,6*step+.30);
  const rightX=lerp(onceX,xOnBoard(position)+10*lift,ready);
  const rightY=lerp(onceY,yOnBoard(position)-4.2*scale*touch-16*lift,ready);
  c.save();c.beginPath();c.rect(413,top,1506,bottom-top);c.clip();
  withAlpha(c,ease(elapsed,-.15,.16),()=>{
    contactHand(c,leftX,leftY,'left',0,.73+.12*Math.sin(Math.PI*forward),leftTurn);
    contactHand(c,rightX,rightY,'right',0,lerp(bend*(1-loss),touch,ready),-.055+.045*loss);
  });
  c.restore();
  // The flash at the pluck comes from the string renderer. Once it clears,
  // one warm point stays on the pressing fingertip until the whole gesture returns.
  withAlpha(c,windowAt(elapsed,first+.42,first+.60,sweep-.68,sweep-.26),()=>{
    c.shadowColor='#ecc487';c.shadowBlur=8;
    circ(c,leftX,leftY,6.1,'#ffe6a8');
  });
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
  slide:['Flowing Streams · Playing technique','《流水》· 演奏技法','Huáyīn · Sliding on one string','滑音','zh'],
  question:['Flowing Streams · Close listening','《流水》· 细听','How do the two figures meet?','两串拨弦，怎样相接？'],
  answer:['Flowing Streams · Close listening','《流水》· 细听','One figure rings into the next','前一串未尽，后一串已至']
};
export function qin(c,t,shared){
  drawQinGround(c);
  const slide=speechTime(shared,'slide',163.75),question=speechTime(shared,'replay',173.4);
  const seam=shared.cues.music.find(item=>item.id==='figures_joined')?.end??191.01;
  const handoff=ease(t,214.2,215);
  withAlpha(c,1-ease(t,99.5,100.8),()=>sceneHarm(c,t,shared,noHeader));
  withAlpha(c,windowAt(t,100.55,101.75,133.9,134.95),()=>rushStudy(c,t,shared));
  withAlpha(c,windowAt(t,134.7,135.95,question-.30,question+1.13),()=>{
    linkedHands(c,t,shared);
    withAlpha(c,1-ease(t,slide-.15,slide+.36),()=>sceneTechnique(c,t,shared,noHeader,noHeader));
  });
  withAlpha(c,(1-handoff)*ease(t,question+1.25,question+2.75),()=>sceneFigures(c,t,shared,noHeader));
  heading(c,t,55,59.5,99.22,100.2,titles.harmonics);
  heading(c,t,100.25,101.45,133.64,134.53,titles.rush);
  heading(c,t,134.57,135.65,slide-.15,slide+.13,titles.technique);
  heading(c,t,slide+.13,slide+.46,question-.91,question-.03,titles.slide);
  heading(c,t,question,question+.87,seam-.32,seam+.48,titles.question);
  heading(c,t,seam+.52,seam+1.5,213.92,215,titles.answer);
  // Match the recording axis to the fourth string in the opening wide shot of Boya.
  withAlpha(c,handoff,()=>{
    c.fillStyle='#0c1a22';c.fillRect(0,0,1920,1080);
    line(c,lerp(150,480,handoff),lerp(542,629,handoff),
      lerp(1770,1013,handoff),lerp(542,603,handoff),'rgba(146,192,181,.82)',2);
  });
}
