import {recordStory} from './record-story.mjs';
import {boyaStory} from './boya-story.mjs';
import {scoreStory} from './score-story.mjs';

const W=1920,H=1080, TAU=Math.PI*2;
const paper='#efe8d8', gold='#dfb579', mist='#a9bcb9';
const display='Georgia, "Times New Roman", serif', song='"SimSun","Songti SC",serif';
const literary='"STKaiti","KaiTi","SimSun",serif', ui='"Segoe UI","Microsoft YaHei",sans-serif';
const mono='"Consolas","SFMono-Regular",monospace';
const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,n)=>a+(b-a)*n;
function ease(t,a,b){let n=clamp((t-a)/(b-a));return n*n*(3-2*n)}
function window(t,a,b,c,d){return ease(t,a,b)*(1-ease(t,c,d))}
function layer(c,opacity,draw){if(opacity<=.0001)return;c.save();c.globalAlpha*=opacity;draw();c.restore()}
function type(c,txt,x,y,size,color=paper,family=ui,align='left',weight='400'){
  c.font=weight+' '+size+'px '+family;c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(txt,x,y);
}
function rule(c,x1,y1,x2,y2,color,width=1){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function grad(c,x1,y1,x2,y2,stops){const g=c.createLinearGradient(x1,y1,x2,y2);for(const [p,col] of stops)g.addColorStop(p,col);return g}
function el(w,h){const o=document.createElement('canvas');o.width=w;o.height=h;return o}
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const art={};
function ground(){
  const o=el(W,H),c=o.getContext('2d'),r=random(21876);
  c.fillStyle=grad(c,0,0,1750,960,[[0,'#0a141a'],[.47,'#101d25'],[.8,'#132128'],[1,'#0a151d']]);c.fillRect(0,0,W,H);
  const g=c.createRadialGradient(1250,485,20,1250,485,910);g.addColorStop(0,'rgba(62,75,67,.26)');g.addColorStop(.69,'rgba(31,48,46,.17)');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let j=0;j<31000;j++){const p=r();c.fillStyle=p>.52?'rgba(177,180,152,'+(r()*.06)+')':'rgba(2,8,12,'+(r()*.13)+')';c.fillRect(r()*W,r()*H,.4+r()*1.5,.3+r()*1.45)}
  return o;
}
function heading(c,a,b){
  rule(c,150,104,190,104,gold,1.65);
  type(c,a,207,111,24,mist,ui);
  c.font='400 24px '+ui;const end=207+c.measureText(a).width;
  rule(c,end+18,90,end+18,113,'rgba(173,191,178,.50)',1);
  type(c,b,end+36,111,23,'#b8c4bc',ui);
}
function notes(c,top,bottom,x,y,scale=1){
  type(c,top,x,y,Math.round(27*scale),mist,ui);type(c,bottom,x,y+Math.round(35*scale),Math.round(25*scale),'#94a7a5',ui)
}
function wavePath(data,x,y,w,h){
  const p=new Path2D();if(!data?.length)return p;
  const n=Math.min(1200,data.length);
  const top=i=>Math.pow(Math.max(0,data[Math.round(i*(data.length-1)/(n-1))]),.82)*h;
  p.moveTo(x,y);for(let i=0;i<n;i++)p.lineTo(x+w*i/(n-1),y-Math.max(1,top(i)));
  for(let i=n-1;i>=0;i--)p.lineTo(x+w*i/(n-1),y+Math.max(1,top(i))*.51);
  p.closePath();return p;
}
function listening(c,t,shared){
  const a=window(t,308.46,309.25,324.8,325.36);if(!a)return;
  const clip=shared?.peaks?.clips?.rolls,arr=clip?.rms||clip?.peak;
  layer(c,a,()=>{
    heading(c,'Guan Pinghu · Flowing Streams','管平湖 ·《流水》');
    type(c,'第六段',151,310,90,paper,song);type(c,'Section six',158,383,51,gold,display);
    const begin=309,duration=16,u=clamp((t-begin)/duration);
    const x=152,y=592,w=1616,px=x+w*u;
    rule(c,x,y,x+w,y,'rgba(168,185,171,.4)');
    if(arr?.length){
      if(arr!==art.rms){art.rms=arr;const mx=Math.max(...arr)||1;art.wave=wavePath(arr.map(v=>v/mx),x,y,w,125);}
      c.fillStyle='rgba(154,178,162,.27)';c.fill(art.wave);
      c.save();c.beginPath();c.rect(x-1,y-138,w*u+1,220);c.clip();c.fillStyle='#d7bb84';c.fill(art.wave);c.restore();
    }
    for(let j=0;j<=16;j++){const xx=x+w*j/16,l=j%4?7:15;
      rule(c,xx,692,xx,692+l,j%4?'rgba(169,187,180,.3)':'rgba(191,202,180,.62)',1);
      if(j%4===0)type(c,j+'s',xx,747,23,mist,mono,j===16?'right':'left')}
    rule(c,px,450,px,663,'#f2e6c9',1.8);c.fillStyle=gold;c.beginPath();c.arc(px,450,4.1,0,TAU);c.fill();
    type(c,'Original recording  /  原速实录',1768,381,26,mist,ui,'right');
  });
}
function recordGrooves(c,t,alpha){
  layer(c,alpha,()=>{c.save();c.translate(1614,302);c.rotate(-.21);c.scale(1,.65);
    for(let n=0;n<67;n++){const rr=155+n*4.5;c.strokeStyle='rgba(185,150,93,'+(.06+.1*(.5+.5*Math.cos(n*.55)))+')';c.lineWidth=n%7===0?1.4:.7;c.beginPath();c.arc(0,0,rr,2.08+.10*Math.sin(t*.039),5.99);c.stroke()}
    c.restore()});
}
function credit(c,t){
  const a=ease(t,325.37,326.4);if(!a)return;
  layer(c,a,()=>{
    const nasa=ease(t,335.60,336.85), read=ease(t,345.8,350.1);
    layer(c,1-ease(t,334.50,335.55),()=>{
      heading(c,'A documented performance','有记录的一次演奏');
      type(c,'1956',147,390,154,gold,display);type(c,'管平湖',674,355,106,paper,literary);
      type(c,'Guan Pinghu',679,444,66,paper,display);
      rule(c,151,532,1680,532,'rgba(195,174,138,.62)',1.4);
      notes(c,'Performance listed by the Chinese Music Archive','中国民族音乐资料馆收录的演奏资料',153,627);
    });
    layer(c,nasa,()=>{
      heading(c,'Music from Earth','来自地球的音乐');
      recordGrooves(c,t,.65);
      type(c,'1977',148,307,107,gold,display);type(c,'Voyager Golden Record',149,407,68,paper,display);
      type(c,'旅行者号金唱片',151,472,42,'#c9c7b6',song);
      const X=[151,445,1000,1605], widths=[246,489,535,160], majors=['China','“Flowing Streams”',"Kuan P’ing-hu",'7:37'], minor=['中国','《流水》','管平湖','7分37秒'];
      rule(c,151,544,1769,544,'rgba(205,186,145,.59)',1.4);
      const translation=['Origin  /  地区','Piece  /  曲目','Performer  /  演奏者','Length  /  时长'];
      for(let k=0;k<4;k++){const x=X[k];
        type(c,translation[k],x,590,25,mist,ui);
        type(c,majors[k],x,665,k===2?55:49,k===2?lerpColor('#ded8c6','#f1c37f',read):paper,k===3?mono:display);
        type(c,minor[k],x,711,k===2?35:29,k===2?gold:mist,k===2?song:ui);
        if(k<3)rule(c,x+widths[k],574,x+widths[k],724,'rgba(159,180,166,.26)',1)
      }
      rule(c,1000,736,1000+330*read,736,gold,2);
      type(c,'NASA · Catalogue extract  /  目录摘录',151,806,25,mist,ui);
    });
  });
}
function lerpColor(a,b,v){const c=k=>Math.round(lerp(parseInt(a.slice(k,k+2),16),parseInt(b.slice(k,k+2),16),v));return 'rgb('+[1,3,5].map(c).join(',')+')'}
export async function prepareHistory(){if(!art.bg)art.bg=ground()}
export function history(c,t,shared){
  if(t<260){boyaStory(c,t);return}
  if(t<308){scoreStory(c,t);return}
  if(!art.bg)prepareHistory();c.save();c.drawImage(art.bg,0,0);
  listening(c,t,shared);credit(c,t);
  if(t >= 325.55 && t < 351.15) recordStory(c,t);
  // Clear the archive row before the listener's new vantage point appears.
  layer(c,ease(t,353.1,355),()=>{c.fillStyle='#0b171e';c.fillRect(0,0,W,H)});
  c.restore();
}
