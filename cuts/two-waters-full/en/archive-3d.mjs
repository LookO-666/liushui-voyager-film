// Three-dimensional props in the historical chapters. Rotations are functions
// of the film clock, so scrubbing and parallel rendering land on the same pose.
import * as THREE from './vendor/three.module.js';
import {renderModel} from './three-stage.mjs';

const clamp=t=>Math.max(0,Math.min(1,t));
const sm=t=>{t=clamp(t);return t*t*(3-2*t);};
const mesh=(group,geometry,material)=>{
  const object=new THREE.Mesh(geometry,material);group.add(object);return object;
};
const physical=(color,roughness=.75,metalness=.08)=>
  new THREE.MeshStandardMaterial({color,roughness,metalness});
function lathe(points,segments){
  return new THREE.LatheGeometry(points.map(([r,h])=>new THREE.Vector2(r,h)),segments);
}
function studio(scene){
  scene.add(new THREE.HemisphereLight(0xffe7b8,0x577673,1.9));
  for(const [x,y,z,col,power] of [[-3,5,3,0xffddaa,2.8],[4,3,-2,0xd2efde,1.9]]){
    const light=new THREE.DirectionalLight(col,power);light.position.set(x,y,z);scene.add(light);
  }
}

// The spindle bore, shoulders, burnished lip and the groove valleys are all in
// the radial section. The surface normal follows the local flank of each cut.
function pressedFace(){
  const points=[[.023,-.012],[.991,-.012],[.998,-.008],[1,.001],[.998,.010],
    [.993,.015],[.987,.013],[.979,.014]];
  const outer=.979,inner=.372,tracks=76;
  for(let i=0;i<tracks;i++){
    const r=outer-(outer-inner)*i/tracks, step=(outer-inner)/tracks;
    points.push([r-.23*step,.0144],[r-.53*step,.0131],[r-.80*step,.0117],[r-step,.014]);
  }
  points.push([.369,.013],[.359,.014],[.350,.0135],[.333,.014],
    [.327,.017],[.321,.017],[.318,.014],[.099,.014],[.091,.013],[.081,.014],
    [.028,.014],[.023,.010],[.023,-.012]);
  const geometry=lathe(points,144);geometry.rotateX(Math.PI/2);return geometry;
}

// A brushed surface reflects long strips of light along the tangent to the
// groove. Each lobe is evaluated against the camera ray in world space.
// Filter the tiny striations by their screen footprint during the pullback.
const brassVertex=`
  varying vec3 pointWorld, normalWorld, tangentWorld;
  varying vec2 discPoint;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.0);
    pointWorld=world.xyz;
    normalWorld=mat3(modelMatrix)*normal;
    tangentWorld=mat3(modelMatrix)*vec3(-position.y,position.x,0.);
    discPoint=position.xy;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`;
const brassFragment=`
  varying vec3 pointWorld, normalWorld, tangentWorld;
  varying vec2 discPoint;
  float brushed(vec3 tangent,vec3 halfVector,float exponent){
    return pow(max(.001,1.-abs(dot(tangent,halfVector))),exponent);
  }
  void main(){
    vec3 V=normalize(cameraPosition-pointWorld),N=normalize(normalWorld),T=normalize(tangentWorld);
    vec3 L=normalize(vec3(-.91,.79,1.2)),K=normalize(vec3(.81,-.19,.55));
    float r=length(discPoint),cut=smoothstep(.369,.379,r)*(1.-smoothstep(.975,.981,r));
    float plane=smoothstep(.015,.29,dot(V,N));
    float sheen=brushed(T,normalize(V+L),5.3);
    float narrow=brushed(T,normalize(V+L),24.);
    float bounce=brushed(T,normalize(V+K),12.);
    float nlight=clamp(dot(N,L),0.,1.);
    vec3 metal=mix(vec3(.090,.048,.017),vec3(.48,.265,.078),.29+.62*nlight);
    float broad=brushed(T,normalize(V+L),1.55);
    float cool=brushed(T,normalize(V+vec3(-.65,-.62,.40)),3.7);
    metal+=broad*vec3(.22,.121,.045)+sheen*vec3(.28,.222,.110)
      +narrow*vec3(.34,.292,.179)+bounce*vec3(.13,.12,.073)+cool*vec3(.055,.078,.08);
    float spiral=(r*1600.+atan(discPoint.y,discPoint.x))*.97;
    float micro=sin(spiral)*max(0.,1.-smoothstep(.18,2.8,fwidth(r)*1600.));
    metal*=1.+cut*(.010*micro+.14*(nlight-.59));
    metal=mix(metal,metal*vec3(.80,.86,.88)+vec3(.045,.034,.025),1.-cut);
    metal=mix(vec3(.18,.107,.050)+.26*nlight,metal,plane);
    gl_FragColor=vec4(metal,1.);
    #include <colorspace_fragment>
  }`;
let record;
function makeRecord(labelCanvas){
  const scene=new THREE.Scene(),body=new THREE.Group();scene.add(body);
  const camera=new THREE.PerspectiveCamera(25,1,0.1,30);
  camera.position.set(0,0,5);
  mesh(body,pressedFace(),new THREE.ShaderMaterial({
    vertexShader:brassVertex,fragmentShader:brassFragment,side:THREE.DoubleSide
  }));
  const texture=new THREE.CanvasTexture(labelCanvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const label=mesh(body,new THREE.PlaneGeometry(2,2),
    new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  label.position.z=.018;
  body.rotation.order='ZXY';
  return {scene,body,camera};
}
export function goldenRecord(c,makeLabel,x,y,radius,pull,leave,seconds){
  if(!record)record=makeRecord(makeLabel());
  const {scene,body,camera}=record;
  body.rotation.set(1.04-.36*pull+.075*leave,-.14+.25*pull,.20+.095*pull,'ZXY');
  body.rotation.z+=.042*Math.sin(seconds*.47);
  // A perspective view of the complete object is composited in its original
  // picture rectangle. The near side eclipses the far edge as the plate turns.
  const span=2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*radius;
  if(radius>480){
    // Render the camera window at the film's pixel pitch: enlarging an already
    // rasterised disc produces moiré in the close-up and blurs the engraving.
    camera.setViewOffset(span,span,span/2-x,span/2-y,1920,1080);
    c.drawImage(renderModel(scene,camera,1920,1080),0,0);
  }else{
    camera.clearViewOffset();
    c.drawImage(renderModel(scene,camera,960,960),x-span/2,y-span/2,span,span);
  }
}

let pad;
function makeRubbingPad(){
  const scene=new THREE.Scene(),tool=new THREE.Group();scene.add(tool);studio(scene);
  const camera=new THREE.OrthographicCamera(-1.28,1.28,.88,-.88,.1,15);
  camera.position.set(0,2.55,5.3);camera.lookAt(0,.12,0);
  mesh(tool,lathe([[.002,-.032],[.84,-.032],[.97,-.005],[1,.042],[.99,.085],[.94,.104],[.01,.104]],80),
    physical('#746c4f',.92));
  mesh(tool,lathe([[.01,.081],[.91,.081],[.98,.103],[.98,.137],[.89,.177],[.005,.179]],80),
    physical('#9a8860',.77));
  mesh(tool,lathe([[.01,.165],[.82,.165],[.89,.181],[.84,.205],[.32,.245],[.008,.25]],72),
    physical('#b2a078',.82));
  // Bow and grip form a single wooden arch with a hole visible under the palm.
  const bow=new THREE.Shape();
  bow.moveTo(-.48,.19);bow.bezierCurveTo(-.47,.81,.40,.84,.51,.20);
  bow.lineTo(.31,.18);bow.bezierCurveTo(.21,.56,-.23,.56,-.31,.18);bow.closePath();
  const arch=mesh(tool,new THREE.ExtrudeGeometry(bow,{depth:.19,bevelEnabled:true,
    bevelSegments:3,steps:1,bevelSize:.019,bevelThickness:.017,curveSegments:18}),
    physical('#746046',.68));
  arch.position.z=-.095;
  // Narrow waxed cord catches light around the edge of the layered pad.
  const cord=mesh(tool,new THREE.TorusGeometry(.976,.012,5,96),physical('#c9ab7b',.8));
  cord.rotation.x=Math.PI/2;cord.position.y=.09;
  return {scene,tool,camera};
}
export function rubbingPad(c,pressure,lift){
  if(!pad)pad=makeRubbingPad();
  const {scene,tool,camera}=pad;
  tool.rotation.set(.045*lift,-.065+.075*pressure,.020*pressure+.075*lift);
  const image=renderModel(scene,camera,384,264);
  c.drawImage(image,-146,-94,292,201);
}
let probe;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
function strut(group,a,b,radius,mat){
  const d=b.clone().sub(a);
  const rod=mesh(group,new THREE.CylinderGeometry(radius,radius,d.length(),5),mat);
  rod.position.copy(a).add(b).multiplyScalar(.5);rod.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());
  return rod;
}
function makeVoyager(){
  const scene=new THREE.Scene(),craft=new THREE.Group();scene.add(craft);studio(scene);
  const camera=new THREE.PerspectiveCamera(34,1.52,.1,30);
  camera.position.set(1.7,2.20,6.6);camera.lookAt(0,.43,0);
  const blanket=physical('#a78856',.50,.37),fold=physical('#c4a574',.48,.23);
  const steel=physical('#9baba7',.47,.41),white=physical('#d0d9d3',.64,.20);
  const dark=physical('#38454a',.81,.22),coal=physical('#202d32',.84,.09);
  const bus=mesh(craft,new THREE.CylinderGeometry(.73,.72,.61,10),blanket);
  bus.rotation.y=Math.PI/10;
  // Individual blankets have slightly crumpled facets rather than a flat drum.
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,f=new THREE.Group();craft.add(f);
    f.rotation.y=a;f.position.set(Math.sin(a)*.695,0,Math.cos(a)*.695);
    if(i===0||i===2||i===8){
      const panel=mesh(f,new THREE.BoxGeometry(.37,.41,.022),dark);
      panel.position.z=.013;
      for(let j=0;j<7;j++){
        const louver=mesh(f,new THREE.BoxGeometry(.33,.022,.025),steel);
        louver.position.set(0,-.166+j*.052,.034);louver.rotation.x=.25;
      }
    }else{
      strut(f,v(-.18,.21,0),v(.03,.04,.033),.011,fold);
      strut(f,v(.03,.04,.033),v(.17,-.20,.006),.007,fold);
    }
  }
  // A parabolic bowl, the metal lip, three feed struts and receiver.
  const aerial=new THREE.Group();craft.add(aerial);
  aerial.position.set(-.09,.53,.03);aerial.rotation.z=-.29;aerial.rotation.x=.33;
  const dishProfile=[[.012,-.081],[.25,-.067],[.50,-.030],[.75,.041],[1.012,.166],[1.021,.195],[1.001,.209]];
  for(let i=20;i>=0;i--){const r=.995*i/20;dishProfile.push([Math.max(.006,r),-.007+.211*r*r]);}
  mesh(aerial,lathe(dishProfile,96),white);
  // The bowl's shallow dish and concentric panel boundaries catch different light.
  const seams=[];
  const surface=(r,a)=>[r*Math.sin(a),-.003+.211*r*r,r*Math.cos(a)];
  for(const r of [.36,.69,.967]){
    for(let j=0;j<96;j++)seams.push(...surface(r,j*Math.PI/48),...surface(r,(j+1)*Math.PI/48));
  }
  for(let j=0;j<12;j++)for(let k=1;k<12;k++)
    seams.push(...surface(k/13,j*Math.PI/6),...surface((k+1)/13,j*Math.PI/6));
  const seamGeometry=new THREE.BufferGeometry();
  seamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(seams,3));
  aerial.add(new THREE.LineSegments(seamGeometry,new THREE.LineBasicMaterial({color:0x747b73,transparent:true,opacity:.33})));
  const rim=mesh(aerial,new THREE.TorusGeometry(1.012,.009,6,96),steel);
  rim.rotation.x=Math.PI/2;rim.position.y=.195;
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+.35;
    strut(aerial,v(.9*Math.sin(a),.170,.9*Math.cos(a)),v(0,1.24,0),.014,steel);
  }
  strut(aerial,v(0,.0,0),v(0,.14,0),.09,dark);
  const horn=mesh(aerial,new THREE.CylinderGeometry(.035,.062,.15,10),white);horn.position.y=1.25;
  // Three rails form the triangular science boom; the broad end carries instruments.
  const root=v(-.66,-.03,0),end=v(-3.34,-.51,.08);
  const offsets=[v(0,.061,.038),v(0,-.060,.043),v(0,0,-.065)];
  for(const o of offsets)strut(craft,root.clone().add(o),end.clone().add(o),.011,steel);
  for(let i=0;i<12;i++){
    const t=i/12,t1=(i+1)/12;
    const a=root.clone().lerp(end,t).add(offsets[i%2]),b=root.clone().lerp(end,t1).add(offsets[(i+1)%2]);
    strut(craft,a,b,.008,steel);
  }
  const sensors=mesh(craft,new THREE.BoxGeometry(.22,.17,.19),fold);
  sensors.rotation.z=.17;sensors.position.copy(end);
  for(const [z,target] of [[.25,v(3.30,-.73,.62)],[-.25,v(3.01,.30,-1.0)]]){
    strut(craft,v(.51,.03,z),target,.013,white);
  }
  // The power boom is shorter and ends in three separate finned cylinders.
  const battery=new THREE.Group();craft.add(battery);
  battery.position.set(.42,-.28,.48);battery.rotation.z=-.86;battery.rotation.x=.54;
  strut(battery,v(0,0,0),v(0,-1.01,0),.035,steel);
  for(let i=0;i<3;i++){
    const h=-1.08-i*.25;
    mesh(battery,new THREE.CylinderGeometry(.085,.085,.22,12),coal).position.y=h;
    for(let k=0;k<5;k++){
      mesh(battery,new THREE.CylinderGeometry(.131,.131,.012,12),dark).position.y=h-.09+k*.044;
    }
  }
  return {scene,craft,camera};
}
export function voyagerModel(c,x,y,pull,leave){
  if(!probe)probe=makeVoyager();
  const {scene,craft,camera}=probe;
  craft.rotation.set(.03-.055*leave,-.58+.34*pull+.11*leave,.12+.055*pull);
  const width=968-75*leave;
  const frame=renderModel(scene,camera,768,506);
  c.drawImage(frame,x-width*.5,y-width/1.52*.5,width,width/1.52);
}
