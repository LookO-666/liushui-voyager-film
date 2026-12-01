// Source time runs left to right; a higher detected fundamental puts the pale
// lip of the current higher in the frame. Body width follows measured level.
// Foam on the separate bed only describes energy when a note cannot be traced.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, u) => a + (b - a) * u;
const cached = new WeakMap();

function paper(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

function noise(i) {
  let x = Math.imul((i | 0) ^ 0x5bd1e995, 0x27d4eb2d);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}

// Octaves occupy equal height across all excerpts. Reserve the bottom of the
// frame for the unpitched bed. The source recordings share the same axis.
function pitchPosition(hz, height) {
  const octave = Math.log2(hz / 43);
  return height * (.73 - .675 * clamp(octave / 4.9, 0, 1));
}

function accepted(track, i) {
  return track.hz[i] > 0 && track.confidence[i] > 0;
}

function sameNote(a, b) {
  // Across a fresh, discrete interval, leave two separate banks of water.
  // Smaller continuous movements retain the measured bends of a slide.
  return a > 0 && b > 0 && Math.abs(Math.log2(a / b)) < .36;
}

function trace(ctx, points, at, reverse = false) {
  let i = reverse ? points.length - 1 : 0, stop = reverse ? -1 : points.length;
  for (; i !== stop; i += reverse ? -1 : 1) {
    const p = points[i];
    ctx.lineTo(p.x, at(p));
  }
}

function band(ctx, points, top, bottom, color) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, top(points[0]));
  trace(ctx, points, top);
  trace(ctx, points, bottom, true);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function thread(ctx, points, y, color, weight) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, y(points[0]));
  trace(ctx, points, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function drawVoiced(ctx, points, height) {
  if (!points.length) return;
  if (points.length === 1) {
    const p = points[0];
    ctx.fillStyle = '#a5cbb4';
    ctx.beginPath(); ctx.ellipse(p.x,p.y,1.45,1.05,0,0,Math.PI*2); ctx.fill();
    return;
  }
  // Wash and short broken glazes follow the exact same contour as the lip.
  // Their weight and cross-section may vary; none displace the pitch line.
  const lip = p => p.y;
  const left=points[0].x, right=points[points.length-1].x;
  const edge=Math.min((right-left)*.45,Math.max(3,height*.095));
  for(const p of points){
    const u=clamp((p.x-left)/edge,0,1),v=clamp((right-p.x)/edge,0,1);
    p.width*=.15+.85*Math.sqrt(u*v);
  }
  const a=points[0],b=points[points.length-1],bedY=height*.88;
  // Ink washes fold up from the water into each note. Only the upper gold edge
  // carries pitch. Its lower, curved return is soft even at an abrupt release.
  const depth=Math.max(1,bedY-Math.min(a.y,b.y));
  const sweep=Math.max(1,Math.min(height*.13,depth*.26,(right-left)*.5+4));
  const wash=ctx.createLinearGradient(0,Math.min(a.y,b.y),0,bedY);
  wash.addColorStop(0,'rgba(133,176,151,.50)');
  wash.addColorStop(.27,'rgba(88,152,139,.53)');
  wash.addColorStop(.73,'rgba(48,112,111,.48)');
  wash.addColorStop(1,'rgba(46,108,107,.20)');
  ctx.fillStyle=wash;ctx.beginPath();ctx.moveTo(left-sweep*1.9,bedY);
  ctx.bezierCurveTo(left+sweep*.66,bedY-depth*.22,left-sweep*.72,a.y+depth*.29,left,a.y);
  trace(ctx,points,lip);
  ctx.bezierCurveTo(right-sweep*.16,b.y+depth*.45,right+sweep*1.65,bedY-depth*.1,right+sweep*3.1,bedY);
  ctx.closePath();ctx.fill();
  const glint=ctx.createLinearGradient(0,Math.min(a.y,b.y),0,bedY);
  glint.addColorStop(0,'rgba(206,212,163,.70)');
  glint.addColorStop(.18,'rgba(137,184,156,.65)');
  glint.addColorStop(.65,'rgba(93,157,144,.40)');
  glint.addColorStop(1,'rgba(101,165,148,0)');
  ctx.beginPath();ctx.moveTo(right-Math.min(sweep*.38,(right-left)*.2),b.y+1);
  ctx.bezierCurveTo(right-sweep*.45,b.y+depth*.38,right+sweep*.58,bedY-depth*.19,right+sweep*2.6,bedY);
  ctx.bezierCurveTo(right+sweep*1.36,bedY-depth*.13,right-sweep*.13,b.y+depth*.42,right,b.y+1);
  ctx.fillStyle=glint;ctx.fill();
  const under = p => p.y + p.width;
  const lower = p => p.y + p.width * 1.6;
  const bottom = p => p.y + p.width * 2.8;
  band(ctx,points,under,bottom,'rgba(30,85,83,.15)');
  band(ctx,points,lip,lower,'rgba(42,106,100,.28)');
  band(ctx,points,lip,under,'rgba(78,146,130,.71)');
  band(ctx,points,p=>p.y+p.width*.11,p=>p.y+p.width*.48,'rgba(145,195,162,.69)');
  band(ctx,points,p=>p.y+p.width*.55, p=>p.y+p.width*.72,'rgba(37,90,86,.52)');
  thread(ctx, points, lip, '#e6d39d', clamp(height*.012,1.7,3.6));
  // Fine fibers begin and end at source-defined offsets, so repeated excerpts
  // retain identical markings on the same audio even if the clip starts later.
  for (let i=1; i<points.length; i++) {
    const a=points[i-1], b=points[i];
    const seed=Math.floor(a.index/5);
    const offset=.18+.47*noise(seed);
    ctx.strokeStyle='rgba(205,216,170,'+(.20+.37*noise(seed+17))+')';
    ctx.lineWidth=clamp(height*.005,.75,1.55);
    if ((a.index % 5) < 3 && a.level>.15) {
      ctx.beginPath();
      ctx.moveTo(a.x,a.y+a.width*offset);
      ctx.lineTo(b.x,b.y+b.width*offset);
      ctx.stroke();
    }
    if (a.conf>.60 && a.level>.40 && (a.index%11)<3) {
      ctx.strokeStyle='rgba(237,218,160,.76)';
      ctx.lineWidth=clamp(height*.007,.85,2.2);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
  }
}

function energy(track,band,i) {
  return track[band]?.[i] ?? track.level[i] ?? 0;
}

// Wavelets use one brush outline in different proportions. The crest turns
// over, with a hollow below the foam. Its fixed lane carries brightness and
// texture only; the gold ridge above is the sole measured pitch trace.
function wavelet(c,x,y,width,rise,seed,glaze){
  c.save();c.translate(x,y);c.scale(width,rise);
  c.beginPath();c.moveTo(-.93,.36);
  c.bezierCurveTo(-.48,.31,-.37,-.28,-.07,-.68);
  c.bezierCurveTo(.09,-.90,.23,-.84,.32,-.53);
  c.bezierCurveTo(.05,-.76,.05,-.30,.30,-.10);
  c.bezierCurveTo(.56,.12,.73,.20,1.03,.23);
  c.bezierCurveTo(.73,.50,-.50,.57,-.93,.36);
  c.fillStyle=glaze?'#498a82':'#285d60';c.fill();
  c.beginPath();c.moveTo(-.77,.30);
  c.bezierCurveTo(-.47,.17,-.27,-.45,-.04,-.72);
  c.bezierCurveTo(.10,-.88,.23,-.78,.32,-.53);
  c.bezierCurveTo(.17,-.70,.04,-.70,-.12,-.46);
  c.bezierCurveTo(-.36,-.09,-.54,.25,-.77,.30);
  c.fillStyle=glaze?'#b0c8a9':'#75a59a';c.fill();
  c.beginPath();c.moveTo(-.80,.42);
  c.bezierCurveTo(-.49,.34,-.31,.06,-.08,-.27);
  c.bezierCurveTo(-.26,.12,-.47,.39,-.80,.42);
  c.fillStyle=glaze?'#83b1a1':'#4c827e';c.fill();
  c.beginPath();c.moveTo(.11,-.16);
  c.bezierCurveTo(.31,.13,.53,.21,.83,.23);
  c.bezierCurveTo(.50,.31,.26,.18,.11,-.16);
  c.fillStyle=glaze?'#7ba89a':'#558780';c.fill();
  if(glaze){
    for(let j=0;j<3;j++){
      const r=noise(seed*5+j);
      c.beginPath();c.ellipse(.16+j*.075-r*.08,-.81-r*.18+j*.08,
        .009+r*.014,.025+r*.043,-.4,0,Math.PI*2);
      c.fillStyle=j?'#adc7ac':'#ded6af';c.fill();
    }
  }
  c.restore();
}

// A slower accent leaves an unbroken eddy instead of throwing a whitecap.
// Its long parallel scratches are the pen strokes used for stiller water.
function eddy(c,x,y,width,rise,seed,bright){
  c.save();c.translate(x,y);c.scale(width,rise);
  const bend=.10+.23*noise(seed+5);
  c.beginPath();c.moveTo(-1,.23);
  c.bezierCurveTo(-.5,.19,-.33,-.55,bend,-.58);
  c.bezierCurveTo(.55,-.61,.71,-.03,1.06,-.09);
  c.bezierCurveTo(.63,.22,.40,-.36,bend,-.31);
  c.bezierCurveTo(-.15,-.30,-.44,.45,-1,.23);
  c.fillStyle=bright?'#86b1a2':'#4b8580';c.fill();
  c.beginPath();c.moveTo(-.85,.42);
  c.bezierCurveTo(-.37,.45,-.17,-.20,.27,-.19);
  c.bezierCurveTo(.07,-.08,-.28,.60,-.85,.42);
  c.fillStyle=bright?'#b3c6a6':'#699c93';c.fill();
  c.restore();
}

function bed(c,track,start,step,scale,w,h,first,last) {
  const points=[];
  for(let i=first;i<=last;i++){
    const low=energy(track,'low',i),mid=energy(track,'mid',i),high=energy(track,'high',i);
    const level=track.level[i];
    points.push({i,x:(i*step-start)*scale,level,low,mid,high,
      lip:h*(.905-.084*low*low-.020*mid),
      bottom:h*(.905+.075*level)});
  }
  if(!points.length)return;
  const base=c.createLinearGradient(0,h*.78,0,h);
  base.addColorStop(0,'rgba(68,132,127,.90)');
  base.addColorStop(.28,'rgba(50,113,111,.89)');
  base.addColorStop(.68,'rgba(32,87,91,.82)');
  base.addColorStop(1,'rgba(28,67,72,.38)');
  band(c,points,p=>p.lip,p=>p.bottom,base);

  // Select accents in fixed cells of absolute source time. Two presentations
  // of the same performance at the same horizontal scale carry the same marks.
  // Each lane uses its own measured band, sampling different musical details.
  const lanes=[
    {key:'low', spacing:clamp(h*.29,23,65),y:.925,reach:.12,swell:.65},
    {key:'mid', spacing:clamp(h*.22,19,52),y:.877,reach:.20,swell:.89},
    {key:'high',spacing:clamp(h*.32,25,76),y:.847,reach:.28,swell:1.34}
  ];
  const lastIndex=track.level.length-1;
  for(let k=0;k<lanes.length;k++){
    const lane=lanes[k];
    const cell=Math.max(3,Math.round(lane.spacing/(scale*step)));
    const firstBlock=Math.floor(first/cell)-1, lastBlock=Math.ceil(last/cell)+1;
    for(let b=Math.max(0,firstBlock);b<=lastBlock;b++){
      const from=b*cell;
      if(from>lastIndex)break;
      const to=Math.min(lastIndex, from+cell-1);
      let picked=from,best=-1;
      for(let i=from;i<=to;i++){
        const value=energy(track,lane.key,i);
        const attack=value-energy(track,lane.key,Math.max(0,i-2));
        const priority=value+.78*Math.max(0,attack);
        if(priority>best){best=priority;picked=i;}
      }
      const a=energy(track,lane.key,picked),q=track.level[picked];
      if(a<.13 || q<.08)continue;
      const seed=37*b+145*k;
      const level=clamp((a-.10)*1.23,0,1);
      const relief=level*level;
      const reach=(to-from+1)*scale*step;
      const width=reach*(.75+.32*noise(seed+4));
      const rise=h*lane.reach*(.12+.88*relief)*(.74+.31*noise(seed+2));
      const y=h*(lane.y+(noise(seed+1)-.5)*.043);
      const x=(picked*step-start)*scale;
      c.globalAlpha=clamp(.06+lane.swell*level,.04,.96);
      const attack=Math.max(0,a-energy(track,lane.key,Math.max(0,picked-3)));
      const breaking=k>0 && a>.41 && attack+noise(seed)*.19 > (k===2 ? .141 : .21);
      if(breaking){
        wavelet(c,x,y,width,rise*(.87+attack*.8),seed,k===2);
      }else{
        eddy(c,x,y,width*(1.02+noise(seed)*.28),rise*(.78+noise(seed+8)*.35),seed,k===2);
      }
    }
  }
  c.globalAlpha=1;
}

function makeChart(track, step, start, end, w, h) {
  const canvas=paper(w,h), c=canvas.getContext('2d');
  const scale=w/(end-start);
  const first=clamp(Math.floor(start/step),0,track.hz.length-1);
  const last=clamp(Math.ceil(end/step),0,track.hz.length-1);
  bed(c,track,start,step,scale,w,h,first,last);
  let run=[];
  for(let i=first;i<=last;i++){
    const hz=track.hz[i];
    if(!accepted(track,i) || (run.length && !sameNote(run[run.length-1].hz,hz))) {
      drawVoiced(c,run,h);run=[];
    }
    if(accepted(track,i)){
      const level=track.level[i];
      run.push({index:i,hz,level,conf:track.confidence[i],x:(i*step-start)*scale,
                y:pitchPosition(hz,h),width:h*(.014+.122*Math.pow(level,.88))});
    }
  }
  drawVoiced(c,run,h);
  return canvas;
}

function chart(track,step,start,end,w,h) {
  let entries=cached.get(track);
  if(!entries){entries=new Map();cached.set(track,entries);}
  const key=[step,start,end,w,h].join('|');
  if(entries.has(key))return entries.get(key);
  const surface=makeChart(track,step,start,end,w,h);
  // Bound memory even if a caller later supplies an animated viewport.
  if(entries.size>=14)entries.delete(entries.keys().next().value);
  entries.set(key,surface);
  return surface;
}

function waterAt(track, step, t, h) {
  const sample=t/step,index=Math.floor(sample),next=index+1;
  if(index<0 || index>=track.hz.length || !accepted(track,index))return null;
  const y=pitchPosition(track.hz[index],h);
  if(next>=track.hz.length || !accepted(track,next) || !sameNote(track.hz[index],track.hz[next])){
    return {y,level:track.level[index]};
  }
  return {y:mix(y,pitchPosition(track.hz[next],h),sample-index),
          level:mix(track.level[index],track.level[next],sample-index)};
}

function playing(c,track,step,start,end,now,w,h,cursor) {
  const scale=w/(end-start),x=(now-start)*scale;
  const current=waterAt(track,step,now,h);
  if(cursor) {
    const beam=c.createLinearGradient(0,0,0,h);
    beam.addColorStop(0,'rgba(226,213,163,0)');
    beam.addColorStop(.43,'rgba(217,208,165,.21)');
    beam.addColorStop(1,'rgba(189,194,160,.08)');
    c.fillStyle=beam;c.fillRect(x-.65,0,1.3,h);
  }
  // The fresh sweep moves briefly through water already heard. A real increase
  // in the high band throws spray even when the string roll has no single f0.
  const sample=clamp(Math.floor(now/step),0,track.level.length-1);
  const trail=Math.min(.68,(end-start)*.09);
  for(let i=Math.max(0,Math.ceil((now-trail)/step));i<=sample;i++){
    const high=energy(track,'high',i);
    const attack=high-energy(track,'high',Math.max(0,i-2));
    if(high<.26 || attack<.035 || attack<energy(track,'high',i+1)-high)continue;
    const age=now-i*step,u=age/trail;
    for(let k=0;k<3;k++){
      const f=noise(i*3+k);
      const speed=clamp(scale*.20,12,80)*(.18+.74*f);
      const xx=(i*step-start)*scale+age*speed;
      const y=h*(.85-.18*high-(.12+.12*f)*4*u*(1-u));
      const r=clamp(h*.006,.8,2.3)*(.64+.48*f);
      c.fillStyle='rgba(217,228,185,'+(.75*(1-u))+')';
      c.beginPath();c.ellipse(xx,y,r*1.3,r*.78,-.44,0,2*Math.PI);c.fill();
    }
  }
  if(!current) return;
  // A short glint runs through the most recent water. Sampling source time keeps
  // the animation repeatable if the playhead visits the same passage twice.
  const len=Math.min(1.6, .12*(end-start));
  const dots=Math.min(13,Math.ceil(len*7));
  for(let j=0;j<dots;j++){
    const cell=Math.floor(now*3.4)-j;
    const drift=now*3.4-cell;
    const t=now-drift*(len/dots)*.88;
    if(t<start)continue;
    const p=waterAt(track,step,t,h);
    if(!p || p.level<.10)continue;
    const streak=clamp(h*.034,2.2,10)*(1-j/dots)*(.46+p.level);
    const v=p.y+h*(.018+.042*noise(cell))*p.level;
    const xx=(t-start)*scale;
    c.strokeStyle='rgba(225,230,178,'+((1-j/dots)*.68)+')';
    c.lineWidth=clamp(h*.005,.8,1.55);c.lineCap='round';
    c.beginPath();c.moveTo(xx-streak,v+.6);c.lineTo(xx,v);c.stroke();
  }
  if(cursor) {
    const rad=clamp(h*.017,1.8,5);
    c.fillStyle='rgba(230,207,145,.16)';
    c.beginPath();c.ellipse(x,current.y,rad*2,rad*1.55,0,0,2*Math.PI);c.fill();
    c.fillStyle='#f5dfa8';c.beginPath();c.arc(x,current.y,rad*.72,0,2*Math.PI);c.fill();
  }
}

export function drawPitchRiver(c,{data,source,start,end,now,x,y,w,h,cursor=true}) {
  const track=data?.tracks?.[source];
  if(!track || !track.hz.length || end<=start || w<2 || h<2)return;
  const width=Math.round(w),height=Math.round(h),step=data.step;
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
  const f=Number.isFinite(now)?clamp((now-start)/(end-start),0,1):0;
  if(f>0){
    const surface=chart(track,step,start,end,width,height);
    c.save();c.beginPath();c.rect(0,0,f*w,h);c.clip();c.drawImage(surface,0,0,w,h);c.restore();
    if(now<end)playing(c,track,step,start,end,now,w,h,cursor);
  }
  c.restore();
}
