import * as THREE from './vendor/three.module.js';
import { renderModel } from './three-stage.mjs';

// Survey the original painted river onto a horizontal plane from its original
// camera. The foreground rock consequently matches the reprise at 10:54.
const width = 1920, height = 1080;
const eye = new THREE.Vector3(0, 4.7, 8.5);
const aim = new THREE.Vector3(0, 3.7, -4);
const camera = new THREE.PerspectiveCamera(39, width / height, .08, 900);
camera.position.copy(eye);
camera.lookAt(aim);
camera.updateMatrixWorld();
const survey = camera.clone();
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const ray = new THREE.Raycaster();
function ground(x, y) {
  ray.setFromCamera(new THREE.Vector2(2*x/width-1, 1-2*y/height), survey);
  return ray.ray.intersectPlane(floor, new THREE.Vector3());
}
const path = new THREE.CatmullRomCurve3([
  [1011,1,497], [1002,26,511], [1055,67,540], [1098,108,578], [1063,185,616],
  [916,255,654], [874,391,711], [920,563,767], [981,830,866], [952,1080,1000],
  [941,1310,1150]
].map(v=>new THREE.Vector3(...v)), false, 'catmullrom', .5);
function channel(u) {
  const p=path.getPoint(Math.min(1,u/1.22));
  return [p.x,p.y,p.z];
}

const rocks = [[1048,545,.33,1],[1003,515,.13,1],[1135,594,.60,-1],
               [735,645,1.16,1],[1285,714,1.15,-1],[325,817,1.56,-1]];
const waterVertex = `
  varying vec2 river;
  varying vec3 world;
  uniform float clock;
  void main() {
    river=uv;
    world=position;
    float ripples=sin(world.z*3.4-clock*2.8+sin(world.x*2.4))
                 +.34*sin(world.x*5.1-world.z*4.7+clock*3.4);
    world.y+=.046*ripples*smoothstep(.16,.59,uv.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
  }`;
const waterFragment = `
  varying vec2 river;
  varying vec3 world;
  uniform float clock;
  uniform vec3 amber, farWater, deepWater, jade, foam;
  uniform vec3 stones[6];
  void main() {
    float u=river.y, lateral=river.x*2.-1.;
    vec2 p=world.xz;
    float bend=.13*sin(8.0*u+2.*lateral)+.05*sin(p.y*.70-clock*.52);
    float lane=lateral+bend;
    float bands=sin(lane*21.+u*9.+.45*sin(u*28.+clock*.37));
    vec3 color=mix(farWater,deepWater,smoothstep(.04,.95,u));
    color=mix(color,jade,.22+.17*bands);
    float crests=sin(p.y*5.4-clock*2.9+1.3*sin(p.x*3.41+p.y*.43));
    float drift=sin(32.*lane+12.*u+.55*sin(25.*u-clock*.73));
    float strokes=smoothstep(.91,.99,drift)*smoothstep(-.30,.70,crests);
    color=mix(color,foam,strokes*.27);
    float streams=sin(115.*lane+1.75*sin(20.*u+lane*7.-clock*.73));
    float breaks=sin(u*37.-clock*2.1+lane*9.);
    color=mix(color,foam,smoothstep(.94,.997,streams)*smoothstep(.18,.81,breaks)*.34*smoothstep(.24,.62,u));
    float gold=smoothstep(.962,.998,crests) * smoothstep(.54,.94,bands);
    color=mix(color,amber,.30*gold*smoothstep(.14,.56,u));
    for(int i=0;i<6;i++){
      vec2 d=(p-stones[i].xy)/stones[i].z;
      float dist=length(d*vec2(1.,1.35));
      float wake=(1.-smoothstep(.08,1.,abs(dist-1.08)))*(.5+.5*cos(dist*14.-clock*3.+d.x*2.5));
      float shade=exp(-2.*dot(d-vec2(.12,.28),d-vec2(.12,.28)));
      color*=1.-.25*shade;
      color=mix(color,foam,.61*wake);
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`;

function waterMesh(stones) {
  const positions=[],uv=[],indices=[];
  const rows=118, columns=54;
  for(let j=0;j<=rows;j++) {
    const u=.003+1.22*j/rows;
    const [cx,r,y]=channel(u);
    for(let i=0;i<=columns;i++){
      const x=i/columns, p=ground(cx+(2*x-1)*r,y);
      positions.push(p.x,0,p.z);
      uv.push(x,u);
      if(i<columns && j<rows) {
        const a=j*(columns+1)+i,b=a+columns+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const uniforms={clock:{value:0},stones:{value:stones}};
  for(const [key,hex] of Object.entries({amber:'#efe1ac',farWater:'#abba9c',deepWater:'#2c625e',jade:'#5d9884',foam:'#c5d7b5'})){
    uniforms[key]={value:new THREE.Color(hex)};
  }
  const material=new THREE.ShaderMaterial({uniforms,vertexShader:waterVertex,
                         fragmentShader:waterFragment,side:THREE.DoubleSide});
  return new THREE.Mesh(geometry,material);
}

function stoneMesh(base,radius,orientation,index) {
  // Rings follow an uneven wet foot, a steep cleft and a weathered crown.
  const outline=[[-1,-.15],[-.67,-.57],[-.09,-.69],[.58,-.47],[.99,-.10],
                 [.73,.38],[.23,.62],[-.43,.57],[-.93,.29]];
  const rings=[[1,0,0,0],[.94,.14,.03,0],[.65,.36,-.09,-.05],[.31,.52,-.23,-.03],[.07,.63,-.32,0]];
  const coords=[],colors=[];
  const light=new THREE.Vector3(-.78,.85,-.43).normalize();
  const tones=['#1e3f3f','#38564f','#517161','#728771','#a5ac89'].map(c=>new THREE.Color(c));
  function vertex(level,i) {
    const [x,z]=outline[i%outline.length], [scale,h,dx,dz]=rings[level];
    const heightOffset=level>0?.085*Math.sin(i*2.07+index):0;
    return new THREE.Vector3((x*scale+dx)*orientation,h+heightOffset,z*scale+dz);
  }
  function tri(a,b,c,level,i){
    const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if(normal.y<0)normal.negate();
    const value=normal.dot(light)+.07*Math.sin(index+i*.82);
    const color=tones[level===0?0:(value<.04?1:value<.44?2:value<.76?3:4)];
    for(const p of [a,b,c]){coords.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);}
  }
  for(let l=0;l<rings.length-1;l++)for(let i=0;i<outline.length;i++){
    const a=vertex(l,i),b=vertex(l,i+1),c=vertex(l+1,i),d=vertex(l+1,i+1);
    tri(a,c,b,l,i);tri(b,c,d,l,i);
  }
  const top=rings.length-1;
  for(let i=1;i<outline.length-1;i++)tri(vertex(top,0),vertex(top,i),vertex(top,i+1),top,i);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.position.copy(base);mesh.position.y=-radius*.035;mesh.scale.setScalar(radius);
  return mesh;
}

function bankMesh(side){
  const positions=[],colors=[];
  const count=74,rows=[];
  const tones=['#486b60','#567768','#6a846e','#577560','#4d685c','#476459'].map(c=>new THREE.Color(c));
  const haze=new THREE.Color('#9aa899');
  for(let j=0;j<=count;j++){
    const u=.004+1.215*j/count, [cx,r,y]=channel(u);
    const ridge=.48+.26*Math.sin(u*24+side)+.16*Math.sin(u*69+1.9);
    const p=ground(cx+side*r,y), perPixel=ground(cx+side*r+1,y).distanceTo(p);
    const breadth=(1.5+u*(78+42*Math.sin(15*u+side)))*perPixel;
    rows.push([[0,-.025],[.06,.018],[.39,.20*ridge],[.92,.31*ridge],[2.5,.65*ridge],[5,.48*ridge],[12,.31*ridge]].map(([x,h])=>
      new THREE.Vector3(p.x+side*breadth*x,h*breadth,p.z)));
  }
  function face(vertices,alpha,tone){
    for(let i=0;i<3;i++){
      const p=vertices[i];positions.push(p.x,p.y,p.z);colors.push(tone.r,tone.g,tone.b,alpha[i]);
    }
  }
  const opacity=[.95,.98,1,.96,.70,.42,0];
  for(let j=0;j<count;j++)for(let k=0;k<6;k++){
    const a=rows[j][k], b=rows[j+1][k], c=rows[j][k+1], d=rows[j+1][k+1];
    const tone=tones[k].clone().lerp(haze,1-THREE.MathUtils.smoothstep(j/count,0,.38));
    tone.multiplyScalar(.96+.045*Math.sin(j*.27+side*.4));
    face([a,b,c],[opacity[k],opacity[k],opacity[k+1]],tone);
    face([b,d,c],[opacity[k],opacity[k+1],opacity[k+1]],tone.clone().multiplyScalar(.98));
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
}

let set, water, spray;
const sprayMarks=[], drop=new THREE.Object3D();
function paintSpray(t){
  for(let i=0;i<sprayMarks.length;i++){
    const {p,r,seed}=sprayMarks[i];
    const phase=(t*(.68+.16*Math.sin(seed*5))+seed)%1;
    const angle=seed*5.41;
    const reach=.77+.34*phase;
    drop.position.set(p.x+Math.cos(angle)*r*reach, r*(.014+.20*Math.sin(phase*Math.PI)),
                      p.z+(Math.sin(angle)*.43+.28+.42*phase)*r);
    const size=r*.013*Math.sin(Math.PI*phase);
    drop.scale.set(size*1.45,size*.68,size);
    drop.updateMatrix();spray.setMatrixAt(i,drop.matrix);
  }
  spray.instanceMatrix.needsUpdate=true;
}
export function drawRiverModel(c,t) {
  if(!set) {
    set=new THREE.Scene();
    const stones=[];
    rocks.forEach(([x,y,size,side],i)=>{
      const p=ground(x,y), r=ground(x+78*size,y).distanceTo(p);
      stones.push(new THREE.Vector3(p.x,p.z,r));
      set.add(stoneMesh(p,r,side,i));
      if(i>1)for(let j=0;j<17;j++)sprayMarks.push({p,r,seed:((j+1)*.618+i*.293)%1});
    });
    water=waterMesh(stones);set.add(water,bankMesh(-1),bankMesh(1));
    spray=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
      new THREE.MeshBasicMaterial({color:'#ced6b1'}),sprayMarks.length);
    spray.frustumCulled=false;set.add(spray);
  }
  const u=THREE.MathUtils.smoothstep(t,18,27);
  camera.position.set(eye.x+.24*u,eye.y-.08*u,eye.z-.29*u);
  camera.lookAt(aim.x+.08*u,aim.y-.03*u,aim.z-.1*u);
  water.material.uniforms.clock.value=t-18;
  paintSpray(t);
  c.drawImage(renderModel(set,camera),0,0);
}
