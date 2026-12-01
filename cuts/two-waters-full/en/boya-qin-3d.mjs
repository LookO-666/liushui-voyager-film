import * as THREE from './vendor/three.module.js';
import {renderModel} from './three-stage.mjs';

// World x runs along the string, y is height and positive z faces the viewer.
// The sculpted hands and the bridge/string share this coordinate system.
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const VUP=v(0,1,0), XAXIS=v(1,0,0);
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,k)=>a+(b-a)*k;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k);};
let set;
function mat(color,roughness=.72,extras={}){
  return new THREE.MeshStandardMaterial({color,roughness,...extras});
}
function mesh(group,geometry,material){
  const m=new THREE.Mesh(geometry,material);group.add(m);m.castShadow=true;m.receiveShadow=true;return m;
}
function grain(kind){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=128;
  const c=cv.getContext('2d');const data=c.createImageData(cv.width,cv.height);
  let state=34907;
  for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){
    state=(1664525*state+1013904223)>>>0;
    const noise=state/4294967296-.5;
    const value=kind==='silk'?236+5*Math.sin(x*2.35)+5*Math.cos(y*1.5)+noise*8:
      223+10*Math.sin(y*.45+1.12*Math.sin(x*.004+y*.14))+
      4*Math.sin(y*1.7+.4*Math.cos(x*.013))+noise*5;
    const i=(y*cv.width+x)*4;
    data.data[i]=value;data.data[i+1]=value;data.data[i+2]=value;data.data[i+3]=255;
  }
  c.putImageData(data,0,0);
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  return tex;
}
function geo(points,indices,uvs){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  if(uvs)g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function gridFaces(rows,cols){
  const index=[];
  for(let i=0;i<rows-1;i++)for(let j=0;j<cols-1;j++){
    const a=i*cols+j;index.push(a,a+1,a+cols,a+1,a+cols+1,a+cols);
  }return index;
}
function tube(group,points,radius,material,segments=20){
  return mesh(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,radius,7,false),material);
}
const outline=[[-3.94,.03],[-3.90,.25],[-3.77,.31],[-3.58,.32],[-2.60,.34],[-2.37,.32],[-2.29,.275],
  [-2.16,.275],[-2.00,.35],[-1.03,.378],[-.87,.35],[-.75,.327],[-.64,.336],[-.47,.39],
  [.57,.413],[1.31,.431],[2.00,.446],[3.15,.471],[3.51,.475],[3.63,.445],[3.71,.345],[3.76,.12],[3.765,.015]];
function width(x){
  const k=outline.findIndex(p=>p[0]>=x);
  if(k<1)return k<0?.015:.03;
  const [a,b]=[outline[k-1],outline[k]];return mix(a[1],b[1],ease(a[0],b[0],x));
}
function top(x,z){
  const w=width(x);return .033+.107*(1-Math.min(1,(z/w)**2))+.012*Math.cos((x+.6)*.55);
}
const bridgeX=3.19,anchorX=-3.68;
function lane(x,j){return (j-3)*mix(.073,.103,clamp((x-anchorX)/(bridgeX-anchorX)));}
function stringH(x,j){
  const u=clamp((x-anchorX)/(bridgeX-anchorX));
  return mix(top(anchorX,lane(anchorX,j))+.007,.222-.012*((j-3)/3)**2,u);
}
function blocks(group,x,y,z,sx,sy,sz,material){
  const m=mesh(group,new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);return m;
}
function makeQin(group){
  const wood=grain('wood'),topMat=mat('#79462f',.38,{map:wood}),edgeMat=mat('#56392c',.51,{map:wood});
  const positions=[],indices=[],uvs=[],n=143,cross=25;
  for(let i=0;i<n;i++){
    const x=mix(-3.94,3.765,i/(n-1)),w=width(x);
    for(let j=0;j<cross;j++){
      const z=mix(-w,w,j/(cross-1));positions.push(x,top(x,z),z);uvs.push(i/(n-1),j/(cross-1));
    }
  }
  indices.push(...gridFaces(n,cross));
  mesh(group,geo(positions,indices,uvs),topMat);
  // Rounded lacquer lip, lower body and rebound toward the underside form a
  // continuous, carved cross section; the waist remains visible in silhouette.
  for(const sign of [-1,1]){
    const p=[],uv=[];const rings=[[1,0],[1.018,-.026],[1.023,-.079],[1.01,-.168],[.96,-.207],[.80,-.230]];
    for(let i=0;i<n;i++){
      const x=mix(-3.94,3.765,i/(n-1)),w=width(x);
      for(const [fac,dy] of rings){p.push(x,top(x,sign*w)+dy,sign*w*fac);uv.push(i/(n-1),dy*2);}
    }
    const strips=gridFaces(n,rings.length);
    if(sign<0)strips.reverse();
    mesh(group,geo(p,strips,uv),edgeMat);
  }
  const bridge=mat('#49382c',.37);const bone=mat('#bf9d68',.51);
  for(const loc of [bridgeX,anchorX]){
    const main=loc===bridgeX,halfWidth=width(loc)*.89,path=[];
    for(let k=0;k<=16;k++){
      const z=mix(-halfWidth,halfWidth,k/16);
      path.push(v(loc,main?.204-.017*(z/halfWidth)**2:top(loc,z),z));
    }
    tube(group,path,main?.024:.012,bridge,30);
    if(main){
      const p=[],uv=[];
      for(const a of path){
        p.push(a.x-.047,top(loc,a.z),a.z,a.x-.029,a.y-.002,a.z,a.x+.018,a.y+.006,a.z,a.x+.052,top(loc,a.z),a.z);
        uv.push(0,0,0,1,1,1,1,0);
      }
      const bg=geo(p,gridFaces(path.length,4),uv);bridge.side=THREE.DoubleSide;mesh(group,bg,bridge);
    }
  }
  const ratios=[1/8,1/6,1/5,1/4,1/3,2/5,1/2,3/5,2/3,3/4,4/5,5/6,7/8];
  const shell=mat('#e5d1a9',.26,{metalness:.16});const huigeo=new THREE.SphereGeometry(1,14,8);
  for(const u of ratios){
    const x=mix(bridgeX,anchorX,u),z=-width(x)*.86;
    const h=mesh(group,huigeo,shell);h.position.set(x,top(x,z)+.003,z);h.scale.set(u===.5?.058:.043,.006,u===.5?.050:.037);
  }
  // The cutaway leaves a little of the low table and the feet in view.
  blocks(group,-2.61,-.25,0,.14,.21,.30,bridge);blocks(group,2.75,-.25,0,.16,.21,.36,bridge);
  blocks(group,0,-.41,-.065,8.55,.096,1.37,mat('#394b42',.82));
  const lip=mat('#616353',.72);blocks(group,-.12,-.469,.586,8.12,.04,.035,lip);
  const materials=[0xE7C89F,0xEACDA7,0xE7CAA6,0xEBD2AC,0xDBC7A9,0xDDCCB2,0xD0BD9F];
  const all=[];
  for(let j=0;j<7;j++){
    const z0=lane(anchorX,j),z1=lane(bridgeX,j),h0=stringH(anchorX,j),h1=stringH(bridgeX,j);
    const path=[v(anchorX,h0,z0),v(bridgeX,h1,z1),v(3.57,top(3.57,z1)+.002,z1)];
    const segment=tube(group,path.slice(0,2),.0078-j*.00046,mat(materials[j],.5),60);
    const arr=segment.geometry.attributes.position;
    all.push({mesh:segment,base:new Float32Array(arr.array)});
    tube(group,path.slice(1),.0075-j*.00045,segment.material,6);
  }
  return all;
}
// Watertight rings around the palm travel from under the cuff to the line of
// knuckles. The dorsal and thenar sides have different curves and thickness.
function palm(group,skin,side){
  const sections=[[-.43,.114,.064,.096],[-.30,.138,.079,.088],[-.21,.158,.093,.066],
    [-.13,.197,.106,.040],[-.055,.219,.106,.014],[.025,.228,.095,-.014],
    [.103,.213,.079,-.027],[.153,.174,.050,-.040],[.169,.121,.020,-.047]];
  const p=[],uv=[],dye=[],slices=24;
  for(let i=0;i<sections.length;i++){
    const [z,w,h,base]=sections[i];
    for(let j=0;j<=slices;j++){
      const a=side*Math.PI*2*j/slices,n=Math.cos(a),up=Math.sin(a);
      const x=side*w*n;const thenar=.022*(1-n)*(.54-Math.abs(i-4)*.075);
      const hem=clamp((up+.6)*.62),warm=.026*Math.max(0,i-5);dye.push(.87+.13*hem,.78+.22*hem-warm*.22,.71+.29*hem-warm*.39);
      p.push(x,base+up*h*(up>0?1:.82)-thenar+n*.012,z+.021*(1-n*n));uv.push(j/slices,i/(sections.length-1));
    }
  }
  const body=geo(p,gridFaces(sections.length,slices+1),uv);
  body.setAttribute('color',new THREE.Float32BufferAttribute(dye,3));
  return mesh(group,body,skin);
}
const FINGER_RINGS=17, SIDES=14;
function makeDigit(group,skin,nail,w,r){
  const columns=SIDES+1,buffer=new Float32Array(FINGER_RINGS*columns*3),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(buffer,3).setUsage(THREE.DynamicDrawUsage));
  const dye=[];
  for(let i=0;i<FINGER_RINGS;i++)for(let j=0;j<columns;j++){
    const u=i/(FINGER_RINGS-1),lit=(1+Math.sin(2*Math.PI*j/SIDES))*.5;
    const pad=ease(.65,1,u);
    dye.push(.88+.12*lit,.76+.24*lit-.035*pad,.70+.30*lit-.042*pad);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(dye,3));
  g.setIndex(gridFaces(FINGER_RINGS,columns));const digit=mesh(group,g,skin);digit.frustumCulled=false;
  const cap=mesh(group,new THREE.SphereGeometry(1,16,8),nail);cap.castShadow=false;
  const freeEdge=mesh(group,new THREE.SphereGeometry(1,12,6),mat('#e3ceb0',.69));freeEdge.castShadow=false;
  const lineMat=mat('#a68260',.87);
  const crease=mesh(group,new THREE.SphereGeometry(1,12,6),lineMat);crease.castShadow=false;
  return {digit,cap,freeEdge,crease,w,r};
}
function sculptFinger(f,points){
  const spline=new THREE.CatmullRomCurve3(points,false,'centripetal');
  const p=f.digit.geometry.attributes.position;let index=0;
  const tangent=new THREE.Vector3(),lift=new THREE.Vector3(),side=new THREE.Vector3(),at=new THREE.Vector3();
  // Contour widens gently at PIP, tapers across DIP, then closes round the pad.
  for(let i=0;i<FINGER_RINGS;i++){
    const u=i/(FINGER_RINGS-1);spline.getPoint(u,at);spline.getTangent(u,tangent);
    lift.crossVectors(tangent,XAXIS).normalize();side.crossVectors(lift,tangent).normalize();
    const joint=1+.065*Math.exp(-((u-.38)**2)/.009);
    const taper=(1-.27*u)*joint*(u>.83?Math.max(.024,Math.sqrt(Math.max(0,1-((u-.83)/.17)**2))):1);
    for(let j=0;j<=SIDES;j++){
      const a=2*Math.PI*j/SIDES,w=f.w*taper*Math.cos(a),r=f.r*taper*Math.sin(a);
      p.setXYZ(index++,at.x+side.x*w+lift.x*r,at.y+side.y*w+lift.y*r,at.z+side.z*w+lift.z*r);
    }
  }
  p.needsUpdate=true;f.digit.geometry.computeVertexNormals();
  for(const [obj,u,scale,raise] of [[f.cap,.815,[f.w*.56,.0052,f.w*.72],.797],[f.freeEdge,.865,[f.w*.36,.0028,f.w*.15],.773],[f.crease,.40,[f.w*.50,.0021,.0028],.948]]){
    spline.getPoint(u,at);spline.getTangent(u,tangent);lift.crossVectors(tangent,XAXIS).normalize();
    side.crossVectors(lift,tangent).normalize();obj.position.copy(at).addScaledVector(lift,f.r*raise);
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side,lift,tangent));obj.scale.set(...scale);
  }
}
function sleeve(group,centres,radii,palette){
  // Cloth panels hang from the forearm. Shallow flutes follow the centreline;
  // the inside of the broad cuff has a darker lining and a warm silk binding.
  const path=new THREE.CatmullRomCurve3(centres),steps=27,radial=38,positions=[],uv=[],ids=[];
  const geo0=new THREE.BufferGeometry();
  for(let i=0;i<=steps;i++){
    const u=i/steps,idx=u*(radii.length-1),k=Math.min(radii.length-2,Math.floor(idx));
    const base=mix(radii[k],radii[k+1],idx-k),centre=path.getPoint(u),axis=path.getTangent(u);
    const right=v(0,0,0).crossVectors(VUP,axis).normalize(),up=v(0,0,0).crossVectors(axis,right).normalize();
    for(let j=0;j<=radial;j++){
      const a=j*2*Math.PI/radial;
      const fold=1+.063*Math.sin(7*a+u*1.7)+.025*Math.sin(13*a-u*3);
      const r=base*fold,du=r*Math.sin(a);const pt=centre.clone().addScaledVector(right,r*Math.cos(a)).addScaledVector(up,du*(du>0?.87:1.20));
      positions.push(pt.x,pt.y,pt.z);uv.push(u*1.8,j/radial);
    }
  }
  ids.push(...gridFaces(steps+1,radial+1));geo0.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo0.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo0.setIndex(ids);
  geo0.addGroup(0,(steps-2)*radial*6,0);geo0.addGroup((steps-2)*radial*6,radial*6,1);geo0.addGroup((steps-1)*radial*6,radial*6,2);
  geo0.computeVertexNormals();mesh(group,geo0,palette);
  const end=centres.at(-1),start=centres.at(-2),dir=end.clone().sub(start).normalize();
  // Sewn raised piping makes the edge read edge-on as the wrist turns.
  for(const [row,m] of [[steps-1,palette[1]],[steps,palette[2]]]){
    const seam=[];
    for(let j=0;j<=radial;j++){const off=3*(row*(radial+1)+j);seam.push(v(...positions.slice(off,off+3)));}
    tube(group,seam,.007,m,72);
  }
  const disk=mesh(group,new THREE.CircleGeometry(radii.at(-1)*.98,36),palette[3]);
  disk.position.copy(end).addScaledVector(dir,-.031);disk.quaternion.setFromUnitVectors(v(0,0,1),dir);
}
function makeHand(scene,right){
  const group=new THREE.Group();scene.add(group);
  const skin=mat('#c8ab7f',.81,{side:THREE.DoubleSide,vertexColors:true}),nail=mat('#dfc3a0',.61);
  const side=right?1:-1;
  palm(group,skin,side);
  const tendon=mat('#c8ad87',.86),fold=mat('#ad8c69',.89);
  for(const [x,n] of [[-.105,.024],[-.008,.019],[.089,.014]]){
    tube(group,[v(side*(x*.62),.153,-.29),v(side*(x*.82),.129,-.17),
      v(side*x,.099,-.051),v(side*(x+n),.075,.019)],.0046,tendon,13);
  }
  tube(group,[v(side*-.14,.057,-.136),v(side*-.177,.055,-.096),
    v(side*-.193,.040,-.055)],.0024,fold,9);
  const digits=[];
  for(const [w,r] of [[.053,.051],[.055,.055],[.050,.049],[.039,.039],[right?.065:.080,right?.056:.066]])digits.push(makeDigit(group,skin,nail,w,r));
  return {group,digits,right};
}
function poseHand(hand,x,y,z,s,slide){
  const {group,digits,right}=hand,dir=right?1:-1;
  group.position.set(x,y,z);
  const sec=s.age;
  const trail=ease(.045,.22,sec)*(1-ease(.33,.9,sec));
  for(let i=0;i<4;i++){
    const knuckleX=dir*[-.147,-.037,.072,.165][i],reach=[.385,.420,.369,.301][i];
    const fingerX=(n)=>knuckleX+dir*n;
    let a,b,tip;
    if(right&&i===0){
      const zz=lane(x+knuckleX,3)-z+.022*s.pull;
      const yy=stringH(x+knuckleX,3)-y;
      a=v(fingerX(-.017),-.091,.15+.30*(zz-.15));
      b=v(fingerX(-.022)+.025*s.curl, -.19+.065*s.curl,.15+.80*(zz-.15)+.023*s.lean);
      tip=v(fingerX(-.026)+.044*s.curl,yy-.003+.080*(1-s.lean)+.126*s.curl,zz-.110*s.curl);
    }else if(right){
      const n=i-1,lift=[.012,.045,.092][n],away=[.010,.044,.110][n];
      const delay=.027*n;
      const follow=ease(.035+delay,.23+delay,sec)*(1-ease(.32+delay,.92+delay,sec));
      // A relaxed arch, with distinct knuckle heights. The ring finger folds
      // across the palm and the little finger rests higher and slightly out.
      a=v(fingerX(away*.29),-.025+lift,.153+reach*.31);
      b=v(fingerX(away*.83),-.107+lift+.018*follow,.153+reach*.68);
      tip=v(fingerX(away-.037*follow),-.167+lift+.028*follow,.15+reach*(.21+.06*n)-.050*follow);
    }else{
      a=v(fingerX(.009*i),-.016+.008*i,.158+reach*.29);
      b=v(fingerX(.015*i),-.076+.009*i,.144+reach*.52);
      tip=v(fingerX(.009*i-.023*trail),-.115+.009*i+.012*Math.sin(slide*2+i*.83),.128+reach*.35-.010*i);
    }
    sculptFinger(digits[i],[v(knuckleX,-.03,.055),a,b,tip]);
  }
  // Opposed thumb emerges from the radial edge of the palm. On the left its
  // pad stays planted on the same fourth string through the wrist's glide.
  if(right){
    sculptFinger(digits[4],[v(-.112,.035,-.145),v(-.235,-.001,-.088),
      v(-.339,-.092,.031),v(-.346,-.175,.176),v(-.36,-.205,.2)]);
  }else{
    const tx=.277,py=stringH(x+tx,3)-y,pz=lane(x+tx,3)-z;
    // Press with the fleshy radial side, not a point at the end of an
    // elongated finger. The pad lies nearly parallel to this string.
    sculptFinger(digits[4],[v(.107,.026,-.098),v(.201,-.037,-.070),
      v(.268,-.122,-.002),v(tx,py+.044,pz-.032),v(.266,py+.040,pz+.047)]);
  }
}
function assemble(){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(31,16/9,.06,45);
  const hemi=new THREE.HemisphereLight(0xffe4d0,0x9daea5,1.31);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe1c5,2.18);sun.position.set(-3.8,6.4,2.7);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-4.9,right:4.9,top:3.8,bottom:-3.8,near:.1,far:15});sun.shadow.normalBias=.004;sun.shadow.bias=-.00012;scene.add(sun);
  const rim=new THREE.DirectionalLight(0xc8ded4,.92);rim.position.set(3.9,2.6,-1.8);scene.add(rim);
  const strings=makeQin(scene);
  const silk=grain('silk'),robe=mat('#a85940',.82,{map:silk,side:THREE.DoubleSide}),seam=mat('#824c38',.85,{side:THREE.DoubleSide});
  const binding=mat('#c6a574',.70,{map:silk,side:THREE.DoubleSide}),lining=mat('#715744',.89,{side:THREE.DoubleSide});
  const l=makeHand(scene,false),r=makeHand(scene,true);
  // Sloped sleeve axes intersect the proximal wrist beneath the woven binding.
  sleeve(scene,[v(-.90,2.44,-2.37),v(-.01,1.90,-1.93),v(.93,1.38,-1.43),v(1.82,.91,-1.07),v(2.11,.75,-.66)], [.71,.70,.42,.30,.22],[robe,seam,binding,lining]);
  sleeve(scene,[v(-2.59,2.46,-2.11),v(-2.37,1.62,-1.66),v(-1.91,1.13,-1.25),v(-1.35,.77,-.72),v(-1.22,.54,-.414)], [.78,.74,.53,.32,.22],[robe,seam,binding,lining]);
  // Part of the crossed vermilion robe lies behind the two sleeves. The top
  // is deliberately beyond the framing of this hand insert.
  const p=[],u=[],N=25,J=30;
  for(let i=0;i<=N;i++){
    const h=i/N;
    for(let j=0;j<=J;j++){
      const a=-2*Math.PI*j/J;
      const wave=1+.050*Math.sin(7*a+h*4.4)+.024*Math.sin(13*a-h*2.7);
      const rad=(1.24-.32*h+.20*Math.sin(h*Math.PI))*wave;
      p.push(-1.54-.35*h+rad*Math.cos(a),-2.45+6.34*h,-1.74-.23*h+(.68-.26*h)*wave*Math.sin(a));u.push(j/J*2,i/N);
    }
  }
  mesh(scene,geo(p,gridFaces(N+1,J+1),u),robe);
  const collarMat=mat('#b6a180',.79,{side:THREE.DoubleSide});
  const ca=[],cu=[];
  for(let i=0;i<=26;i++){
    const h=i/26;
    for(const side of [-1,1]){
      const x=-2.02+1.35*h+side*.074,y=1.25+2.32*h;
      const f=(x-(-1.54-.35*y/3.91))/1.2;
      ca.push(x,y,-1.70-.22*y/3.91+.65*Math.sqrt(Math.max(.07,1-f*f)));cu.push((side+1)/2,h);
    }
  }
  mesh(scene,geo(ca,gridFaces(27,2),cu),collarMat);
  return {scene,camera,strings,l,r};
}
const beats=[2.68,6.58,13.78,16.37,29.17,34.45];
export function drawBoyaInstrument(c,t,mode){
  if(!set)set=assemble();
  const {scene,camera,strings,l,r}=set;const first=mode==='first',late=mode==='return';
  let age=2;
  for(const beat of beats)if(t>=beat-.72&&t<beat+1.45){age=t-beat;break;}
  const lean=ease(-.70,-.12,age)*(1-ease(.09,.78,age));
  const pull=ease(-.16,0,age)*(1-ease(0,.075,age));
  const curl=ease(0,.145,age)*(1-ease(.22,.86,age));
  const stroke={age,lean,pull,curl};
  const roll=ease(13.85,15.3,t)-ease(16.50,17.6,t)+ease(33.70,35.2,t)-ease(35.85,37.05,t);
  const rx=2.075+.009*lean,ry=.585-.021*lean+.011*curl,rz=-.32+.01*lean;
  poseHand(r,rx,ry,rz,stroke,roll);poseHand(l,-1.22+.088*roll,.407+.006*Math.sin(t*1.4),-.169+.006*roll,stroke,roll);
  const struck=strings[3],pos=struck.mesh.geometry.attributes.position;
  const px=rx-.17,ripple=age>=0?Math.exp(-age*5.7):0;
  for(let i=0;i<pos.count;i++){
    const x=struck.base[3*i],u=clamp((x-anchorX)/(bridgeX-anchorX));
    const tent=x<px?clamp((x-anchorX)/(px-anchorX)):clamp((bridgeX-x)/(bridgeX-px));
    const ring=Math.sin(age*56-4.6*u)*Math.sin(Math.PI*u)*ripple*.018;
    pos.setZ(i,struck.base[3*i+2]+.022*pull*tent+ring);
  }pos.needsUpdate=true;
  const drift=first?ease(1.59,3.675,t):late?ease(32.8,37.7,t):ease(12.4,17.9,t);
  const centre=first?1.44+.10*drift:late?-.22-.12*drift:.24+.15*drift;
  camera.fov=first?26.0:34.5;
  camera.position.set(centre+(first?2.02:late?-1.16:1.33)-drift*.19,first?2.62:3.28,first?2.81:4.13);
  camera.lookAt(centre,first?.50:.49,-.20);camera.updateProjectionMatrix();
  c.drawImage(renderModel(scene,camera),0,0,1920,1080);
}
