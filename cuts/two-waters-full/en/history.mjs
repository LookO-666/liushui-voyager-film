// Section 3. A quotation, two printed titles, a performance, and a catalogue credit.
// Times are absolute film seconds. The paper leaves are contemporary transcriptions.
const W=1920,H=1080, TAU=Math.PI*2;
const ink='#101b22', paper='#efe8d8', gold='#dfb579', jade='#96c9bb', mist='#a9bcb9';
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
function paperSurface(w,h){
  const o=el(w,h),c=o.getContext('2d'),r=random(71636);
  c.fillStyle=grad(c,0,0,w,h,[[0,'#d5cbb1'],[.35,'#e4d8bd'],[.72,'#d7cbb1'],[1,'#c6bda4']]);c.fillRect(0,0,w,h);
  for(let n=0;n<55;n++){const x=r()*w,y=r()*h,rad=8+r()*125,g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'rgba(104,87,52,'+(r()*.036)+')');g.addColorStop(1,'rgba(104,87,52,0)');c.fillStyle=g;c.fillRect(x-rad,y-rad,2*rad,2*rad)}
  for(let n=0;n<24000;n++){const x=r()*w,y=r()*h;
    const a=r();c.strokeStyle=a>.55?'rgba(85,81,63,'+(.02+r()*.055)+')':'rgba(251,243,209,'+(.04+r()*.2)+')';
    c.lineWidth=.35+r()*.64;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+2+r()*6,y+r()*1.9,x+3+r()*13,y+2.7*r()-1.3);c.stroke();}
  return o;
}
function paperLeaf(c,ox,oy,w,h,angle,contents){
  c.save();c.translate(ox,oy);c.rotate(angle);
  for(let k=4;k>=1;k--){c.fillStyle='rgba(0,5,8,'+(.04+.06*(5-k))+')';c.fillRect(3*k,4*k,w,h)}
  c.drawImage(art.paper,0,0,w,h);
  c.strokeStyle='rgba(245,231,199,.72)';c.lineWidth=1.25;c.strokeRect(.7,.7,w-1.4,h-1.4);
  contents();c.restore();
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
const cols=['伯牙鼓琴鍾子期聽之','方鼓琴而志在太山','鍾子期曰善哉乎鼓琴','巍巍乎若太山','少選之間而志在流水','鍾子期又曰善哉乎鼓琴','湯湯乎若流水'];
function quotationLeaf(c,t){
  const xs=lerp(1114,1055,ease(t,215,228)),y=lerp(163,154,ease(t,217,241));
  paperLeaf(c,xs,y,662,575,lerp(.019,-.012,ease(t,216,246)),()=>{
    type(c,'呂氏春秋',39,65,38,'#333d38',song);
    type(c,'本味',613,64,28,'#585d50',song,'right');
    rule(c,35,85,623,85,'rgba(54,65,53,.52)');
    for(let col=0;col<cols.length;col++){
      const x=590-col*81, startY=144;
      const selected=col===6,highlight=selected?ease(t,231,235.5):0;
      if(selected){
        layer(c,highlight,()=>{
          c.fillStyle='rgba(170,100,58,.11)';c.fillRect(x-22,startY-32,46,83);
          rule(c,x-29,startY-31,x-29,startY+52,'#99683d',2.4)
        });
      }
      for(let k=0;k<cols[col].length;k++)
        type(c,cols[col][k],x,startY+37.5*k,31,selected&&k<2&&highlight>.45?'#854a2d':'#394039',song,'center');
    }
    rule(c,35,510,623,510,'rgba(54,65,53,.48)');
    type(c,'Typeset excerpt',38,548,22,'#454b41',ui);type(c,'引文排印',620,548,22,'#454b41',ui,'right');
  });
}
function legend(c,t){
  const leaving=ease(t,246.6,247.45);
  layer(c,(1-leaving)*ease(t,215,216.7),()=>{
    heading(c,'A listener in an early text','古书里的听者');
    const intro=1-ease(t,229.8,230.63);
    layer(c,intro,()=>{
      type(c,'Who heard the water?',150,254,70,paper,display);
      type(c,'谁听出了流水？',152,313,44,'#c8c5b5',song);
      const cursor=ease(t,217,226);
      rule(c,155,527,155+623*cursor,527,'rgba(146,192,181,.82)',2);
      for(const [x,name,roman,sub,a] of [[154,'伯牙','Boya','Qin player  /  弹琴者',ease(t,216,218.7)],[590,'钟子期','Zhong Ziqi','Listener  /  听琴人',ease(t,220.5,224)]]){
        layer(c,a,()=>{c.fillStyle=jade;c.beginPath();c.arc(x+5,527,5,0,TAU);c.fill();
          type(c,name,x,482,60,paper,song);type(c,roman,x,577,38,gold,display);type(c,sub,x,621,26,mist,ui)});
      }
    });
    const quote=ease(t,230.68,231.65);
    layer(c,quote,()=>{
      type(c,'钟子期听到的水',151,235,36,'#bacec1',song);
      type(c,'What Zhong Ziqi heard',152,281,34,mist,display);
      const a=ease(t,231,235.4);
      type(c,'汤汤',148,492,150,gold,literary);
      type(c,'乎若流水',465,481,89,paper,literary);
      rule(c,152,518,152+294*a,518,gold,2);
      type(c,'“Vast and surging, like flowing water.”',152,600,43,paper,display);
      type(c,'《吕氏春秋·本味》',152,690,29,mist,ui);
      type(c,'Annals of Lü Buwei · Benwei',152,729,27,mist,ui);
    });
    quotationLeaf(c,t);
  });
}
function calligraphyHandoff(c,t){
  const a=window(t,247.46,248.45,270.42,271.20);if(!a)return;
  layer(c,a,()=>{
    heading(c,'From a story to a score','从故事到琴谱');
    const lift=ease(t,253.0,265);
    const x=lerp(1287,1300,lift),y=lerp(493,481,lift);
    for(let j=0;j<9;j++){const off=j*13,exp=ease(t,247+j*.25,255+j*.15);
      const start=948+j*8,stop=1698-j*9;
      rule(c,start,y+77+off,lerp(start,stop,exp),y+77+off-j*1.2,'rgba(132,166,154,'+(.18*(1-j/10))+')',.8)}
    type(c,'流水',x,y,lerp(166,218,lift),paper,literary,'center');
    type(c,'Flowing Streams',x,y+149,49,gold,display,'center');
    const stage=1-ease(t,259.1,259.95);
    layer(c,stage,()=>{type(c,'What did Boya play?',150,327,68,paper,display);
      type(c,'伯牙当时怎样弹？',151,391,45,'#c7c5b5',song);
      notes(c,'A listener’s words','一位听者的回应',152,580)});
    layer(c,ease(t,260.0,260.9),()=>{type(c,'The title in a score',150,327,67,paper,display);
      type(c,'谱中留下的曲名',151,390,46,'#c7c5b5',song);
      notes(c,'Qin tablature','古琴减字谱',152,580)});
  });
}
function leafSpine(c,x,y,w,h,depth){
  for(let j=depth;j>0;j--){c.fillStyle=(j%3===0)?'#a59c85':j%2?'#c6bca1':'#dfd4b7';c.fillRect(x+j*2.2,y+j*1.3,w,h)}
}
function scoreLeaf(c,t,isQing){
  const arrival=ease(t,isQing?294:269.3,isQing?299:274);
  const dx=lerp(67,0,arrival),angle=lerp(.018,-.008,arrival);
  const x=1008+dx, y=174+10*Math.sin((t-269)*.027);
  c.save();c.translate(x,y);c.rotate(angle);leafSpine(c,2,4,667,563,6);c.restore();
  paperLeaf(c,x,y,667,563,angle,()=>{
    type(c,'Score title',36,53,23,'#4d5a50',ui);
    type(c,'题名排印',630,53,22,'#4d5a50',ui,'right');rule(c,37,72,628,72,'rgba(73,77,57,.6)');
    const book=isQing?'天聞閣琴譜':'神奇秘譜';
    c.fillStyle='#354c46';c.fillRect(551,89,63,344);
    Array.from(book).forEach((ch,i)=>type(c,ch,582,138+i*58,39,'#efe3c9',song,'center'));
    type(c,'流',319,244,127,'#2e3731',literary,'center');type(c,'水',319,383,127,'#2e3731',literary,'center');
    // Modern editorial caption on the leaf, deliberately separate from its historical title.
    rule(c,37,463,628,463,'rgba(73,77,57,.55)');
    type(c,isQing?'Tianwenge Qinpu':'Shenqi Mipu',37,515,33,'#35433a',display);
    type(c,isQing?'1876':'1425',624,515,27,'#4d5a50',mono,'right');
  })
}
function scores(c,t){
  const opacity=window(t,271.21,272.3,307.3,308.45);if(!opacity)return;
  layer(c,opacity,()=>{
    heading(c,'In the qin handbooks','琴谱里的《流水》');
    const q=ease(t,287.05,287.95);
    layer(c,1-ease(t,286.10,287.0),()=>{
      const n=ease(t,271,274.8);type(c,'1425',145,369,146,gold,display);
      type(c,'明 ·《神奇秘谱》',151,457,56,paper,song);type(c,'Shenqi Mipu',154,528,54,paper,display);
      rule(c,155,587,155+618*n,587,'rgba(216,184,134,.53)',1.4);
      const reading=ease(t,279.6,281.25);
      layer(c,1-reading,()=>notes(c,'The piece is already named here.','《流水》的曲名已见于此。',154,654));
      layer(c,reading,()=>{
        // These are the three types of information described by the narrator.
        const labels=[['Position','指位'],['String','弦序'],['Stroke','拨法']];
        for(let n=0;n<3;n++)layer(c,ease(t,279.7+n*1.2,281+n*1.2),()=>{
          const px=154+n*206;type(c,labels[n][0],px,651,33,paper,display);type(c,labels[n][1],px,694,30,mist,song);
          if(n<2)rule(c,px+168,624,px+168,702,'rgba(188,184,152,.38)');
        })
      });
    });
    layer(c,q,()=>{
      // Zhang appears before the dated book. The book's 1876 date enters with its VO cue.
      const half=ease(t,296.7,297.75);
      layer(c,1-ease(t,295.78,296.63),()=>{
        type(c,'张孔山',145,397,104,paper,literary);type(c,'Zhang Kongshan',153,482,61,gold,display);
        notes(c,'Sichuan qin tradition','川派古琴传承',154,626);
      });
      layer(c,half,()=>{
        type(c,'1876',145,369,146,gold,display);type(c,'清 ·《天闻阁琴谱》',151,456,54,paper,song);
        type(c,'Tianwenge Qinpu',154,527,52,paper,display);rule(c,155,587,782,587,'rgba(216,184,134,.53)',1.4);
        notes(c,'Section six · the extended sweeps','第六段 · 展开的滚拂',154,654)
      });
    });
    // Turn the catalogue leaf around its spine. Different titles never occupy the same ink.
    const flip=ease(t,295.72,297.55);
    c.save();c.translate(1007,0);c.scale(Math.max(.012,Math.abs(Math.cos(flip*Math.PI))),1);
    c.translate(-1007,0);scoreLeaf(c,t,flip>.5);c.restore();
  });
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
export async function prepareHistory(){if(!art.bg){art.bg=ground();art.paper=paperSurface(670,580)}}
export function history(c,t,shared){
  if(!art.bg)prepareHistory();c.save();c.drawImage(art.bg,0,0);
  legend(c,t);calligraphyHandoff(c,t);scores(c,t);listening(c,t,shared);credit(c,t);
  // Clear the archive row before the listener's new vantage point appears.
  layer(c,ease(t,353.1,355),()=>{c.fillStyle='#0b171e';c.fillRect(0,0,W,H)});
  c.restore();
}
