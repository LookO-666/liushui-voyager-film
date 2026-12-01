// The wide shot follows the same sheer, strakes and light as the onboard detail.
// World Y is vertical. X runs from the transom to the upswept bow.
import * as THREE from './vendor/three.module.js';
import {renderModel} from './three-stage.mjs';

const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
const hullWidth=1120, hullHeight=430, detailWidth=2220, detailHeight=380;
const riverLevel=-6; // the loaded skiff sits just below mid-strake
let wood, boat, rail;

function woodMap() {
  if(wood)return wood;
  const paper=document.createElement('canvas');
  paper.width=1024;paper.height=256;
  const c=paper.getContext('2d');
  c.fillStyle='#e1d3ba';c.fillRect(0,0,1024,256);
  let seed=19312;
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  // Long grain curls round the occasional knot instead of reading as noise.
  const knots=[[171,82,21],[609,166,29],[943,39,13]];
  for(let row=0;row<178;row++){
    const y=noise()*256, start=noise()*220-120, length=320+noise()*880;
    const wave=noise()*6+.8,phase=noise()*6;
    c.beginPath();
    for(let i=0;i<=90;i++){
      const x=start+length*i/90;
      let dy=Math.sin(phase+x*.009)*wave+2*Math.sin(x*.022+phase);
      for(const [kx,ky,size] of knots){
        const d=y-ky;
        dy+=Math.sign(d)*size*.53*Math.exp(-((x-kx)**2)/(size*size*8)-Math.abs(d)/size);
      }
      if(i)c.lineTo(x,y+dy);else c.moveTo(x,y+dy);
    }
    c.lineWidth=.5+noise()*2;
    c.strokeStyle=row%3?'rgba(83,61,43,.18)':'rgba(255,237,194,.48)';c.stroke();
  }
  for(const [x,y,size] of knots)for(let i=1;i<=5;i++){
    c.beginPath();c.ellipse(x,y,size*i*.25,1+size*i*.046,-.039,0,Math.PI*2);
    c.lineWidth=1.5;c.strokeStyle='rgba(101,74,48,.35)';c.stroke();
  }
  wood=new THREE.CanvasTexture(paper);wood.colorSpace=THREE.SRGBColorSpace;
  wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.anisotropy=2;
  return wood;
}
function woodMaterial(color){
  return new THREE.MeshLambertMaterial({color,map:woodMap(),side:THREE.DoubleSide,emissive:color,emissiveIntensity:.19});
}
function lightRig(scene,near) {
  scene.add(new THREE.HemisphereLight('#fff0d1','#668d85',1.10));
  const sun=new THREE.DirectionalLight('#ffe4b8',1.70);
  sun.position.set(-420,635,200);sun.castShadow=!near;
  sun.shadow.mapSize.set(1024,512);
  Object.assign(sun.shadow.camera,{left:near?-750:-550,right:near?750:550,top:near?230:185,bottom:near?-260:-160,near:30,far:1700});
  sun.shadow.normalBias=.8;sun.shadow.bias=-.00025;
  scene.add(sun);
  const river=new THREE.DirectionalLight('#9ccac4',.42);river.position.set(220,50,-470);scene.add(river);
}
function mesh(group,g,m) {
  const obj=new THREE.Mesh(g,m);obj.castShadow=true;obj.receiveShadow=true;group.add(obj);return obj;
}
// A pair of curves bounds each plank. Its UVs follow the length of the timber.
function strip(group,steps,edge,material,v0=0,v1=1) {
  const points=[],uv=[],faces=[];
  for(let n=0;n<=steps;n++){
    const u=n/steps;
    for(let side=0;side<2;side++){
      const p=edge(u,side);points.push(p.x,p.y,p.z);uv.push(u*1.42,side?v1:v0);
    }
    if(n){const o=(n-1)*2;faces.push(o,o+2,o+1,o+1,o+2,o+3);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();
  return mesh(group,g,material);
}
function bar(group,a,b,radius,material) {
  const direction=b.clone().sub(a);
  const obj=mesh(group,new THREE.CylinderGeometry(radius,radius,direction.length(),8),material);
  obj.position.copy(a).add(b).multiplyScalar(.5);
  obj.quaternion.setFromUnitVectors(vec(0,1,0),direction.normalize());return obj;
}
function section(u,v,side){
  const end=Math.abs(u),upbow=Math.max(0,u)**5;
  const beam=100*Math.max(0,1-end**1.82)**.78+10*(1-u)*.5;
  const bottom=-61+54*end**2.4+21*upbow,top=34+32*end**2.8+41*upbow;
  return vec(390*u+25*u*v, bottom+(top-bottom)*v,
    side*beam*(.14+.86*Math.sin(v*1.34)**.74));
}
function buildBoat(paint){
  const scene=new THREE.Scene(),ship=new THREE.Group(),mirror=new THREE.Group();scene.add(mirror);mirror.add(ship);lightRig(scene,false);
  const colors=['#8b7961','#a18360','#af8b62','#bb986e','#c3a27c'];
  const seams=woodMaterial('#554d3f'),rail=woodMaterial('#dac39a'),frame=woodMaterial('#8f7e63');
  const boards=colors.map(woodMaterial);
  for(const side of [-1,1]){
    for(let plank=0;plank<boards.length;plank++){
      const low=plank/boards.length, high=(plank+1)/boards.length;
      strip(ship,42,(a,b)=>section(2*a-1,b?high:low,side),boards[plank],plank*.17,plank*.17+.16);
      // The overhanging top of a lapstrake leaves a real step casting shade.
      strip(ship,42,(a,b)=>{
        const p=section(2*a-1,high,side);p.y-=b?2.0:0;p.z+=b?0:side*1.7;return p;
      },seams,0,.07);
    }
    strip(ship,42,(a,b)=>{
      const p=section(2*a-1,1,side);p.z-=b?side*9:-side*2;p.y+=b?2:1;return p;
    },rail,.42,.72);
    strip(ship,42,(a,b)=>{
      const p=section(2*a-1,1,side);p.z-=side*8;p.y-=b?6:-2;return p;
    },frame,0,.21);
  }
  // The interior floor is a separate set of planks and cross-grain ribs.
  for(let k=-2;k<=2;k++){
    strip(ship,26,(a,b)=>{
      const u=1.62*a-.81,p=section(u,.17,1);
      p.y+=11;p.z=(k+(b?.48:-.48))*p.z*.35;return p;
    },woodMaterial(k%2?'#947d5d':'#a58c69'),.0,.4);
  }
  for(const u of [-.78,-.59,-.39,-.17,.10,.34,.56,.75])for(const s of [-1,1]){
    const pts=[.16,.34,.61,.94].map(v=>{const p=section(u,v,s);p.z-=s*6;return p;});
    const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),10,4.5,6,false);
    mesh(ship,g,frame);
  }
  for(const u of [-.56,-.11,.43]){
    const p=section(u,.80,1);const obj=mesh(ship,new THREE.BoxGeometry(38,6.5,2*(p.z-6)),woodMaterial('#ccb28a'));
    obj.position.set(p.x,p.y+2,0);
    for(const side of [-1,1]){
      const pin=mesh(ship,new THREE.CylinderGeometry(2.7,2.7,1,9),seams);
      pin.position.set(p.x-7,p.y+5.65,side*(p.z-18));
    }
  }
  for(const s of [-1,1]){
    const tip=section(s,1,s);
    bar(ship,section(s,.04,s),tip,5.1,frame);
    bar(ship,section(s,.68,s),tip.clone().add(vec(s*13,11,0)),3.2,rail);
  }
  // Pitch-dark caulking is interrupted by flush wooden fasteners.
  for(const u of [-.82,-.68,-.49,-.27,-.04,.18,.4,.62,.80]){
    const pos=section(u,.80,1),peg=mesh(ship,new THREE.CylinderGeometry(2.1,2.5,2.3,7),frame);
    peg.rotation.x=Math.PI/2;peg.position.copy(pos);
  }
  const rope=new THREE.MeshLambertMaterial({color:'#b99c72',emissive:'#76644e',emissiveIntensity:.15});
  const perch=section(-.56,.80,1);
  for(let loop=0;loop<3;loop++){
    const twist=new THREE.Curve();
    twist.getPoint=v=>vec(perch.x+Math.cos(2*Math.PI*v)*(14+loop*2),perch.y+8+v*1.15,-13+Math.sin(2*Math.PI*v)*(29+loop*3));
    mesh(ship,new THREE.TubeGeometry(twist,40,1.65,5,false),rope);
  }
  // Render the river as a depth-only occluding plane. Submerged boards vanish
  // behind the painted river when the hull rolls; the waterline is a true 3D intersection.
  const mask=new THREE.BufferGeometry();
  mask.setAttribute('position',new THREE.BufferAttribute(new Float32Array(2*97*6*3),3)
    .setUsage(THREE.DynamicDrawUsage));
  const water=new THREE.Mesh(mask,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,side:THREE.DoubleSide}));
  water.renderOrder=-5;water.frustumCulled=false;scene.add(water);
  // Paint the established passenger on an upright card inside the open hull;
  // nearby boards, ribs and seats now occlude the figure at the correct depth.
  const canvas=document.createElement('canvas');canvas.width=280;canvas.height=310;
  const c=canvas.getContext('2d');c.scale(2,2);c.translate(52,78);paint(c);
  const portrait=new THREE.CanvasTexture(canvas);portrait.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map:portrait,transparent:true,alphaTest:.035,side:THREE.DoubleSide});
  const sitter=mesh(ship,new THREE.PlaneGeometry(140,155),material);
  sitter.position.set(45,72,-5);sitter.castShadow=false;
  const cam=new THREE.PerspectiveCamera(22,hullWidth/hullHeight,10,4000);
  const reflection=document.createElement('canvas');reflection.width=hullWidth;reflection.height=hullHeight;
  return {scene,ship,sitter,cam,water,mirror,reflection};
}
// Intersect the heel- and pitch-transformed planking with the horizontal river.
// The camera projection of each intersection point is shared by wet wood,
// displaced water and the reflection. No shoreline lives in screen coordinates.
function waterEdge(ship,cam,side) {
  const edge=[];
  for(let i=0;i<=96;i++){
    const u=-1+2*i/96;
    const world=v=>section(u,v,side).applyMatrix4(ship.matrixWorld);
    if(world(0).y>riverLevel||world(1).y<riverLevel)continue;
    let low=0,high=1;
    for(let k=0;k<10;k++){
      const mid=(low+high)*.5;
      if(world(mid).y>riverLevel)high=mid;else low=mid;
    }
    const p=world((low+high)*.5),screen=p.clone().project(cam);
    edge.push({p,x:screen.x*hullWidth*.5,y:-screen.y*hullHeight*.5});
  }
  return edge;
}
function updateWaterMask(water,near,far){
  // Keep the open floor inside the hull dry. Triangles occupy the water
  // outside the intersection loop, so the surface can occlude the keel but
  // never cut through the benches, ribs or feet above the boat's bilge.
  const loop=near.concat([...far].reverse());
  const positions=water.geometry.getAttribute('position');
  let count=0;
  function add(p,scale){positions.setXYZ(count++,p.x*scale,riverLevel,p.z*scale);}
  for(let i=0;i<loop.length;i++){
    const a=loop[i].p,b=loop[(i+1)%loop.length].p;
    add(a,1);add(b,1);add(a,60);add(b,1);add(b,60);add(a,60);
  }
  positions.needsUpdate=true;water.geometry.setDrawRange(0,count);
}
function contactBand(c,edge,low,high,shade){
  c.beginPath();
  for(let i=0;i<edge.length;i++){
    const p=edge[i],u=i/(edge.length-1),width=Math.sin(Math.PI*u)**.52;
    if(!i)c.moveTo(p.x,p.y+low*width);else c.lineTo(p.x,p.y+low*width);
  }
  for(let i=edge.length-1;i>=0;i--){
    const p=edge[i],u=i/(edge.length-1);
    c.lineTo(p.x,p.y+high*Math.sin(Math.PI*u)**.52);
  }
  c.closePath();c.fillStyle=shade;c.fill();
}
export function drawSkiff(c,t,approach,paintPassenger){
  boat??=buildBoat(paintPassenger);
  const {scene,ship,sitter,cam,water,mirror,reflection}=boat;
  const yaw=.61-.95*approach;
  cam.position.set(1000*Math.sin(yaw),345-113*approach,1050*Math.cos(yaw));
  cam.lookAt(0,5,0);cam.updateMatrixWorld();
  ship.rotation.set(.052*Math.sin(t*1.22),0,.020*Math.sin(t*.93)-.019);
  sitter.rotation.set(0,yaw,-.048*Math.sin(t*1.11-.3));
  mirror.updateMatrixWorld(true);
  const near=waterEdge(ship,cam,1);
  const far=waterEdge(ship,cam,-1);
  updateWaterMask(water,near,far);
  // Exact planar mirror. The far bow cannot detach as the camera travels,
  // because the transformed hull touches its reflection at the same world Y.
  mirror.scale.y=-1;mirror.position.y=2*riverLevel;water.visible=false;
  const inverted=renderModel(scene,cam,hullWidth,hullHeight);
  const scratch=reflection.getContext('2d');scratch.clearRect(0,0,hullWidth,hullHeight);
  scratch.drawImage(inverted,0,0);
  mirror.scale.y=1;mirror.position.y=0;water.visible=true;
  const first=near[0],last=near.at(-1);
  c.save();c.beginPath();c.moveTo(-hullWidth/2,first.y-4);
  for(const p of near)c.lineTo(p.x,p.y-3);
  c.lineTo(hullWidth/2,last.y-4);c.lineTo(hullWidth/2,hullHeight/2);
  c.lineTo(-hullWidth/2,hullHeight/2);c.closePath();c.clip();
  const surfaceTop=Math.min(...near.map(p=>p.y));
  for(let y=Math.floor(surfaceTop-5);y<hullHeight*.5;y+=4){
    const depth=Math.max(0,y-surfaceTop);
    const shift=(.45+Math.min(depth,95)*.088)*(Math.sin(y*.21+t*1.7)+.35*Math.sin(y*.53-t));
    const broken=.46+.17*Math.sin(.28*y+t*1.3)+.09*Math.sin(.58*y-t*.86);
    c.save();c.globalAlpha*=Math.exp(-depth/74)*broken;
    c.drawImage(reflection,0,Math.floor(y+hullHeight*.5),hullWidth,4,
      -hullWidth*.5+shift,y,hullWidth,4);c.restore();
  }
  c.restore();
  // The displaced water pushes right up to the wet lap. A dark green trough
  // is filled first, then broken reflections of the warm boards skim its face.
  contactBand(c,near,-7,21,'rgba(45,82,74,.44)');
  contactBand(c,near,-4,12,'rgba(62,73,57,.50)');
  contactBand(c,near,-3,5,'rgba(77,68,49,.72)');
  for(const edge of [far,near])for(let strip=0;strip<3;strip++){
    const phase=(t*.31+strip*.31)%1,away=5+phase*36;
    c.beginPath();
    for(let i=0;i<edge.length;i++){
      const u=i/(edge.length-1),p=edge[i].p.clone();
      p.z+=(edge===near?1:-1)*away*Math.sin(Math.PI*u);
      p.x-=phase*12*u;p.project(cam);
      const x=p.x*hullWidth/2,y=-p.y*hullHeight/2;
      if(i)c.lineTo(x,y);else c.moveTo(x,y);
    }
    c.lineWidth=1.6-.4*phase;
    c.strokeStyle='rgba(191,205,173,'+(.22*Math.sin(Math.PI*phase))+')';c.stroke();
  }
  const picture=renderModel(scene,cam,hullWidth,hullHeight);
  c.drawImage(picture,-hullWidth/2,-hullHeight/2);
  // An uneven green meniscus overlaps the dry boards by a few pixels.
  for(let i=1;i<near.length;i++){
    const p=near[i],a=near[i-1],u=i/(near.length-1);
    const swell=.5+.5*Math.sin(18*u+t*1.4)+.22*Math.sin(32*u-t*.8);
    const width=Math.sin(Math.PI*u)**.65;
    c.beginPath();c.moveTo(a.x-.2,a.y-2.0*width);
    c.lineTo(p.x+.2,p.y-(1.5+2.1*swell)*width);
    c.lineTo(p.x+.2,p.y+(3.5+2.2*swell)*width);
    c.lineTo(a.x-.2,a.y+4*width);c.closePath();
    c.fillStyle='rgba(73,111,93,.90)';c.fill();
    if(swell>.88){
      c.beginPath();c.moveTo(a.x,a.y+.5*width);c.lineTo(p.x,p.y+(1.3-swell)*width);
      c.lineWidth=1.15*width;c.strokeStyle='rgba(199,207,162,.72)';c.stroke();
    }
  }
}

function buildRail(){
  const scene=new THREE.Scene();lightRig(scene,true);
  // A bevel and a slight flare expose end-grain along the top and cast a
  // four-millimetre lip shadow on the first plank.
  const profile=[[-90,-9],[-77,0],[42,0],[55,-5],[63,-12],[63,-36],[56,-45],
    [48,-48],[47,-101],[38,-104],[39,-172],[33,-176],[32,-222],[-92,-222]];
  const shades=['#9f825f','#d1b28c','#dfc49b','#c1a37c','#a78a64','#967854',
    '#6b614d','#a08061','#6c614c','#a28a69','#695e4b','#8c795d','#6c634d'];
  for(let i=0;i<profile.length-1;i++){
    strip(scene,6,(u,b)=>{
      const [z,y]=profile[i+b];return vec((u-.5)*3500,y,z);
    },woodMaterial(shades[i]),(i*.193)%1,(i*.193)%1+.41);
  }
  const dark=woodMaterial('#6b5c46'),endGrain=woodMaterial('#b59b73');
  for(const x of [-960,-705,-438,-259,9,326,583,822,1080]){
    const pin=mesh(scene,new THREE.CylinderGeometry(8.3,8.9,4.8,16),dark);
    pin.rotation.x=Math.PI/2;pin.position.set(x,-79,49.4);
    const head=mesh(scene,new THREE.CylinderGeometry(6.8,7.5,2.5,16),endGrain);
    head.rotation.x=Math.PI/2;head.position.set(x,-79,51.6);
  }
  // A scarf splice and its two flush pegs read as joinery even in the raking light.
  const spliceX=-405,scar=woodMaterial('#8d795c');
  bar(scene,vec(spliceX,1.0,-75),vec(spliceX+134,1,41),1.15,scar);
  for(const x of [spliceX+36,spliceX+94]){
    const pin=mesh(scene,new THREE.CylinderGeometry(3.7,4.0,1.8,12),scar);
    pin.position.set(x,1,0);
  }
  const cam=new THREE.OrthographicCamera(-detailWidth/2,detailWidth/2,94,94-detailHeight,5,3200);
  return {scene,cam};
}
export function drawRail(c,t,force){
  rail??=buildRail();
  const {scene,cam}=rail;
  // Keep the point beneath the pads locked while the far edge shifts with the roll.
  const lean=Math.sin(t*.83+.3)*force;
  cam.position.set(19*lean,423+16*lean,1150);cam.lookAt(0,-6,57);cam.updateMatrixWorld();
  const picture=renderModel(scene,cam,detailWidth,detailHeight);
  c.drawImage(picture,-detailWidth/2,-94);
}
