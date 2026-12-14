import * as THREE from 'three';
import {bevelBox, addContactShadows, mergeFinishedMeshes} from './material-detail.js';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { createSurfaces, createSea } from './surfaces.js';
import { buildLandscape, heightAt } from './landscape.js';
import { buildNeighborhood } from './neighborhood.js';
import { createStoreys, frontWall, sideWall, dressHouse } from './architecture.js';

// Axis House. All geometry and animation are local, with no external requests.
const rainy = Math.random() < .5;
const scene = new THREE.Scene();
const background = rainy ? 0x9baebc : 0xbad3d5;
scene.background = new THREE.Color(background);
scene.fog = new THREE.Fog(background, 62, 115);
const renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=rainy?1.0:1.0;
renderer.domElement.setAttribute('aria-label','Axis House，可旋转和缩放的日本沿海小屋三维模型');
renderer.domElement.setAttribute('role','img');
document.body.appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.1,150);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(-.8,2.6,-1.35);
controls.enablePan=false; controls.enableDamping=true;controls.dampingFactor=.055;
controls.minDistance=12;controls.maxDistance=88;
controls.minPolarAngle=.20;controls.maxPolarAngle=Math.PI*.485;
controls.rotateSpeed=.6;controls.zoomSpeed=.8;
controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE};
controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_ROTATE};
function updateLens(){camera.aspect=innerWidth/innerHeight;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(18))*Math.max(1,1.40/camera.aspect)));camera.updateProjectionMatrix();}
function fit(){updateLens();camera.position.set(controls.target.x+29,controls.target.y+23,controls.target.z+35);controls.update();}
fit();
scene.add(new THREE.HemisphereLight(rainy?0xb7ccdf:0xe4f2f8,0x727967,rainy?.88:.67));
const sun=new THREE.DirectionalLight(rainy?0xcbd9ed:0xffdfae,rainy?1.30:3.35);
sun.position.set(-16,22,12);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);
Object.assign(sun.shadow.camera,{left:-27,right:27,top:28,bottom:-26,near:.5,far:85});
sun.shadow.bias=-.00035;sun.shadow.normalBias=.018;sun.shadow.radius=3;scene.add(sun);
const fill=new THREE.DirectionalLight(0x8fbed4,.38);fill.position.set(14,12,-12);scene.add(fill);
const surfaces=createSurfaces(scene,rainy);
const mat=surfaces.material;
const C={cream:0xe6dfcd,concrete:0xb8bdb5,wood:0xb18660,darkwood:0x765d48,ink:0x384f55,metal:0x56676a,leaf:0x78946b,pale:0xf0e7d2,terracotta:0xbd795f,blue:0x7696a3};
const edgeMat=new THREE.LineBasicMaterial({color:0x3c5053,transparent:true,opacity:.045});
const geoBox=new THREE.BoxGeometry(1,1,1);
const bevelCache=new Map();
const outlineCache=new Map();
function mesh(geo,material,x=0,y=0,z=0,parent=scene,outline=false){const o=new THREE.Mesh(geo,typeof material==='number'?mat(material):material);o.position.set(x,y,z);o.castShadow=!o.material.transparent;o.receiveShadow=true;parent.add(o);if(outline){let e=outlineCache.get(geo);if(!e){e=new THREE.EdgesGeometry(geo,28);outlineCache.set(geo,e);}o.add(new THREE.LineSegments(e,edgeMat));}return o;}
function box(w,h,d,x,y,z,c=C.cream,parent=scene,outline=false){
 const smallest=Math.min(w,h,d),largest=Math.max(w,h,d);
 // Furniture and architectural edges get real 8–24 mm radii; tiny details stay light.
 if(smallest>=.075&&largest>.36&&largest<10&&!(typeof c==='object'&&c.transparent)){
  const radius=Math.min(.024,smallest*.10),key=[w,h,d,radius].join(':');
  if(!bevelCache.has(key))bevelCache.set(key,bevelBox(w,h,d,radius));
  return mesh(bevelCache.get(key),c,x,y,z,parent,false);
 }
 const o=mesh(geoBox,c,x,y,z,parent,outline);o.scale.set(w,h,d);return o;
}
const cylinderCache=new Map();
function cyl(rt,rb,h,x,y,z,c=C.wood,parent=scene,n=12){const key=n+":"+(rb/rt);if(!cylinderCache.has(key))cylinderCache.set(key,new THREE.CylinderGeometry(1,rb/rt,1,n));const o=mesh(cylinderCache.get(key),c,x,y,z,parent);o.scale.set(rt,h,rt);return o;}
const sphereGeo=new THREE.SphereGeometry(1,12,8);
function ball(r,x,y,z,c=C.leaf,parent=scene){const o=mesh(sphereGeo,c,x,y,z,parent);o.scale.setScalar(r);return o;}
function rod(a,b,r,c=C.metal,parent=scene){const v1=new THREE.Vector3(...a),v2=new THREE.Vector3(...b),o=cyl(r,r,v1.distanceTo(v2),0,0,0,c,parent,8);o.position.copy(v1.clone().add(v2).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v2.sub(v1).normalize());return o;}
function line(points,c=0xa9d0cf,opacity=1,parent=scene){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const o=new THREE.Line(g,new THREE.LineBasicMaterial({color:c,transparent:opacity<1,opacity}));parent.add(o);return o;}
function group(x,y,z,parent=scene){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
const random=(a,b)=>a+Math.random()*(b-a);
const glow=new THREE.MeshStandardMaterial({color:0xffdda0,emissive:0xffbe65,emissiveIntensity:rainy?2.2:1.1,roughness:.55});
const screen=new THREE.MeshStandardMaterial({color:0x8bb3bd,emissive:0x80bacd,emissiveIntensity:1.2,roughness:.35});
const glass=surfaces.glass;
const foliage=[],curtains=[],bells=[],boats=[],gulls=[],bulbs=[],wires=[];
function plant(x,y,z,s=1,parent=scene){const g=group(x,y,z,parent);cyl(.17*s,.12*s,.32*s,0,.16*s,0,C.terracotta,g);cyl(.145*s,.145*s,.015*s,0,.325*s,0,0x5b6150,g);const leaves=group(0,.32*s,0,g);for(let i=0;i<6;i++){const a=i*2.4;rod([0,0,0],[Math.cos(a)*.22*s,(.25+i%3*.1)*s,Math.sin(a)*.22*s],.018*s,0x647d52,leaves);const l=ball(.16*s,Math.cos(a)*.22*s,(.28+i%3*.1)*s,Math.sin(a)*.22*s,i%2?0x789b71:0x94ac7d,leaves);l.scale.multiply(new THREE.Vector3(.55,1.6,.8));l.rotation.z=Math.cos(a)*.65;}foliage.push({o:leaves,p:random(0,6),a:.035});return g;}
function tree(x,y,z,s=1){const g=group(x,y,z);cyl(.12*s,.19*s,1.9*s,0,.95*s,0,0x89745e,g);const crown=group(0,1.6*s,0,g);for(let i=0;i<9;i++){const a=i*2.4;ball(random(.48,.75)*s,Math.cos(a)*.55*s,random(0,.8)*s,Math.sin(a)*.5*s,[0x829b75,0x91aa7f,0x6c8b70][i%3],crown);}foliage.push({o:crown,p:random(0,6),a:.018});}
function books(x,y,z,w,h=.5,parent=scene){let xx=-w/2;while(xx<w/2){const bw=random(.07,.14),bh=random(h*.6,h);box(bw,bh,.25,x+xx+bw/2,y+bh/2,z,[0xc1a279,0x7a9191,0xb4735e,0xd0cbbb,0x6b7a88,0xe0c997][Math.floor(random(0,6))],parent);if(Math.random()>.5)box(bw*.6,.016,.008,x+xx+bw/2,y+bh*.8,z+.13,C.pale,parent);xx+=bw+.025;}}
function shelf(x,y,z,w=1.5,h=1.8,parent=scene){box(w,h,.12,x,y+h/2,z-.16,C.darkwood,parent);for(const dx of [-w/2,w/2])box(.07,h,.42,x+dx,y+h/2,z,C.wood,parent);for(let i=0;i<4;i++){const yy=y+i*h/4;box(w,.065,.44,x,yy,z,C.wood,parent);books(x,yy+.04,z+.04,w-.12,h/4-.07,parent);}box(w,.07,.44,x,y+h,z,C.wood,parent);}
function table(x,y,z,w=1.25,d=.7,h=.72,parent=scene){box(w,.09,d,x,y+h,z,C.wood,parent,true);for(const dx of [-1,1])for(const dz of [-1,1])box(.045,h,.045,x+dx*(w/2-.09),y+h/2,z+dz*(d/2-.09),C.ink,parent);}
function chair(x,y,z,angle=0,parent=scene){const g=group(x,y,z,parent);g.rotation.y=angle;box(.46,.08,.46,0,.42,0,C.wood,g);box(.46,.44,.06,0,.66,-.2,C.wood,g);for(const dx of [-.18,.18])for(const dz of [-.18,.18])rod([dx,0,dz],[dx,.42,dz],.025,C.ink,g);return g;}
function paper(x,y,z,w=.35,d=.24,c=0xe8e1d1,parent=scene){const o=box(w,.015,d,x,y,z,c,parent);o.rotation.y=random(-.3,.3);return o;}
function cup(x,y,z,parent=scene){cyl(.045,.035,.09,x,y+.045,z,C.pale,parent);cyl(.036,.036,.003,x,y+.092,z,0x6b5142,parent);}
function turntable(x,y,z,parent=scene){box(.46,.1,.35,x,y+.05,z,C.darkwood,parent);cyl(.135,.135,.012,x-.055,y+.107,z,0x26353b,parent,24);cyl(.032,.032,.014,x-.055,y+.116,z,C.terracotta,parent);rod([x+.15,y+.12,z-.1],[x+.04,y+.13,z+.04],.009,C.pale,parent);}
function pendant(x,y,z,parent=scene){rod([x,y+.38,z],[x,y,z],.012,C.ink,parent);cyl(.08,.23,.14,x,y-.03,z,C.ink,parent);cyl(.19,.19,.02,x,y-.11,z,glow,parent);}
function lamp(x,y,z,parent=scene){cyl(.19,.19,.045,x,y+.02,z,C.ink,parent);rod([x,y,z],[x,y+1.32,z],.018,C.ink,parent);cyl(.15,.25,.3,x,y+1.4,z,C.pale,parent);cyl(.20,.20,.015,x,y+1.24,z,glow,parent);}
function railing(x,y,z,w,along='x',parent=scene){for(let i=0;i<=Math.ceil(w/.65);i++){const k=-w/2+i*w/Math.ceil(w/.65);box(.035,.68,.035,x+(along==='x'?k:0),y+.34,z+(along==='z'?k:0),C.ink,parent);}box(along==='x'?w:.045,.045,along==='z'?w:.045,x,y+.69,z,C.ink,parent);}
function ac(x,y,z,parent=scene){box(.72,.5,.31,x,y,z,0xd4d3c4,parent,true);const g=mesh(new THREE.CircleGeometry(.17,20),mat(0x7e8984),x-.12,y,z+.161,parent);for(let i=-2;i<=2;i++)box(.36,.012,.018,x-.12,y+i*.065,z+.176,C.cream,parent);for(let i=0;i<3;i++)box(.14,.018,.02,x+.24,y+.10-i*.07,z+.17,C.concrete,parent);}
function bicycle(x,y,z,angle=0,parent=scene){const g=group(x,y,z,parent);g.rotation.y=angle;for(const wx of [-.42,.42]){const tire=mesh(new THREE.TorusGeometry(.29,.025,6,24),C.ink,wx,.3,0,g);mesh(new THREE.TorusGeometry(.247,.008,4,24),C.concrete,wx,.3,0,g);for(let i=0;i<8;i++){const a=i*Math.PI/4;rod([wx,.3,0],[wx+Math.cos(a)*.245,.3+Math.sin(a)*.245,0],.004,C.metal,g);}}for(const [a,b] of [[[-.42,.3,0],[-.1,.64,0]],[[-.42,.3,0],[.02,.3,0]],[[-.1,.64,0],[.02,.3,0]],[[-.1,.64,0],[.32,.65,0]],[[.02,.3,0],[.32,.65,0]],[[.32,.65,0],[.42,.3,0]],[[.32,.65,0],[.29,.85,0]]])rod(a,b,.022,0xc3bba2,g);box(.21,.045,.12,-.1,.69,0,C.darkwood,g);rod([.28,.85,-.13],[.28,.85,.13],.022,C.ink,g);rod([0,.3,-.09],[0,.3,.09],.02,C.ink,g);}

// A single sculpted island with an exposed sea-blue model edge.
const island=group(0,0,0);
function roundedShape(w,d,r){const s=new THREE.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);return s;}
const plinthGeo=new THREE.ExtrudeGeometry(roundedShape(31.4,27.4,1.25),{depth:.85,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.12,bevelThickness:.12,curveSegments:8});plinthGeo.rotateX(-Math.PI/2);
mesh(plinthGeo,0x68868a,0,-1.05,-1.9,island);
box(30.8,.65,18.5,0,-.015,-5.86,0xb8b9a4,island);
box(30.8,.09,18.5,0,.34,-5.86,0xd2cfb9,island);
box(30.8,.54,.18,0,.13,3.48,0xa8afa4,island,true);
for(let x=-15.1;x<15.2;x+=.66){box(.61,.21,.2,x,.17,3.58,0xbec0ae);box(.61,.20,.2,x+.15,-.06,3.58,0xb4b8ab);}
const ground=mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:background,roughness:1}),0,-1.35,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
const seaGeo=new THREE.PlaneGeometry(30.7,8.05,100,44);seaGeo.rotateX(-Math.PI/2);
const seaSurface=createSea(rainy);
const sea=mesh(seaGeo,seaSurface.material,0,-.025,7.56);sea.castShadow=false;
const seaPositions=seaGeo.attributes.position;
// Narrow neighborhood street, painted white edge lines and drainage grates.
box(30.5,.045,2.0,0,.40,2.2,rainy?0x71818a:0x969e98);
for(const z of [1.28,3.12])box(30.2,.009,.04,0,.428,z,0xd9d7c4);
for(let x=-14.8;x<15;x+=2.5)box(.8,.009,.035,x,.43,2.25,0xd2d1be);

for(let i=0;i<5;i++)box(1.75,.013,.23,-6.7,.44,1.46+i*.37,0xe1decb);
for(let x=-15.0;x<15;x+=.22)box(.065,.016,.18,x,.46,1.06,0x647577);
box(30.3,.025,.21,0,.405,1.06,rainy?0x587a85:0x939d96);
// Building pavement and broad entrance steps.
box(8.1,.22,6.9,-2,.52,-2.22,0xc9c6b3,scene,true);
for(let i=0;i<3;i++)box(1.77,.07,.30,-4.42,.49+i*.07,.78-i*.29,C.concrete);
for(let x=-5.8;x<2.0;x+=.62)for(let z=-5.4;z<1;z+=.62)box(.59,.009,.59,x,.637,z,0xd6d1be);
const house=group(-2,.66,-2.4);
const levels=createStoreys(house);
const W=6.6,D=5.2,H=2.65;
const frontWindows=[];
// Solid plaster walls, timber reveals and smaller residential windows.
for(let floor=0;floor<4;floor++){
 const y=floor*H;
 const floorGroup=levels[floor];
 if(floor===3){
  box(4.84,.20,D+.3,-1.02,y,0,C.concrete,floorGroup,true);
  box(1.20,.20,D+.3,2.84,y,0,C.concrete,floorGroup,true);
  box(.84,.20,1.57,1.82,y,-1.965,C.concrete,floorGroup,true);
  box(.84,.20,2.87,1.82,y,1.315,C.concrete,floorGroup,true);
  break;
 }
 box(W+.28,.20,D+.3,0,y,0,C.concrete,floor===2?levels[1]:floorGroup,true);
 box(W-.12,.04,D-.12,0,y+.12,0,C.wood,floorGroup);
 for(let x=-3.1;x<3.2;x+=.24)box(.013,.012,5.0,x,y+.148,0,0x967a5d,floorGroup);
 box(W,.0+2.45,.15,0,y+1.36,-D/2,C.cream,floorGroup);
 box(.16,2.45,D,-W/2,y+1.36,0,C.cream,floorGroup);
 frontWindows.push(frontWall({floor,H,house:floorGroup,box,rod,glass,C}));
 sideWall({floor,H,house:floorGroup,box,glass,C});
 box(.6,2.5,.22,-2.94,y+1.36,-2.39,C.concrete,floorGroup);
 const roomLight=new THREE.PointLight(floor===1?0xa0d5ee:0xffcb86,rainy?16:7,6.8,2);roomLight.position.set(.1,y+2.15,.8);floorGroup.add(roomLight);
}
// Cedar privacy screen on the left; each slat catches the sun.
for(let i=0;i<17;i++)box(.075,2.40,.12,-3.39,3.94,-2.35+i*.29,C.wood,levels[1]);
box(.17,.15,5.55,-3.39,5.19,0,C.darkwood,levels[1]);
// Overhanging front canopy and metal drainage downpipe.

rod([-3.55,.12,-2.38],[-3.55,5.27,-2.38],.045,C.metal,house);
rod([-3.55,5.27,-2.38],[3.07,5.27,-2.38],.05,C.metal,house);
rod([3.54,5.32,-2.75],[3.54,7.96,-2.75],.035,C.metal,levels[2]);
// Ground floor: books, espresso, records, stools and a reading table.
shelf(-1.45,.16,-2.17,2.35,1.95,levels[0]);shelf(1.20,.16,-2.17,1.72,1.95,levels[0]);
box(1.65,.90,.67,-2.16,.61,-.55,C.darkwood,levels[0],true);box(1.8,.09,.82,-2.16,1.10,-.55,C.wood,levels[0]);
for(let i=0;i<10;i++)box(.035,.77,.03,-2.9+i*.16,.61,-.2,C.wood,levels[0]);
box(.59,.43,.40,-2.42,1.36,-.55,C.metal,levels[0],true);box(.50,.06,.44,-2.42,1.20,-.51,C.ink,levels[0]);box(.42,.05,.025,-2.42,1.45,-.335,C.concrete,levels[0]);
for(const x of [-2.55,-2.3]){rod([x,1.35,-.31],[x,1.25,-.31],.014,C.ink,levels[0]);cup(x,1.2,-.29,levels[0]);}cyl(.085,.085,.23,-1.80,1.28,-.53,C.ink,levels[0]);cyl(.08,.11,.19,-1.80,1.49,-.53,glass,levels[0]);
table(.60,.16,.4,1.55,.82,.72,levels[0]);chair(.60,.16,1.16,Math.PI,levels[0]);chair(.60,.16,-.35,0,levels[0]);paper(.50,.94,.45,.48,.30,0xc8b999,levels[0]);cup(.98,.94,.38,levels[0]);
box(2.0,.09,.42,1.35,1.01,2.22,C.wood,levels[0]);for(const x of [.55,1.5,2.2]){cyl(.20,.20,.065,x,.67,1.98,C.wood,levels[0]);for(const dx of [-.12,.12])rod([x+dx,.16,1.98],[x+dx,.65,1.98],.025,C.ink,levels[0]);}paper(1.4,1.075,2.20,.42,.27,0xd9d0b9,levels[0]);
plant(2.75,.16,1.65,1.2,levels[0]);plant(-2.85,.16,1.78,.8,levels[0]);
for(const x of [-1.9,.5,2.0])pendant(x,2.12,.60,levels[0]);
box(.78,.77,.055,-2.6,1.72,-2.455,C.darkwood,levels[0]);box(.68,.66,.01,-2.6,1.72,-2.42,0x3d544e,levels[0]);
// No readable lettering: the requested physical boards carry abstract chalk strokes.
for(let i=0;i<5;i++)box(.27+i%2*.18,.015,.009,-2.65,1.95-i*.10,-2.409,0xb9c8ae,levels[0]);
const mag=group(-.9,.16,1.75,levels[0]);box(.65,.74,.07,0,.4,0,C.darkwood,mag);for(let i=0;i<3;i++){box(.67,.07,.19,0,.15+i*.24,.1,C.wood,mag);for(let j=0;j<3;j++)box(.18,.22,.035,-.21+j*.21,.28+i*.24,.13,[0xc4ab82,0x77989d,0xb88272][j],mag);}
box(.8,.6,.42,2.55,.46,-.65,C.wood,levels[0]);turntable(2.55,.78,-.65,levels[0]);
// Entry objects: cafe bench, folded umbrella rack, wooden sandwich board and bicycle.
const bench=group(.50,.66,.70);box(1.35,.1,.42,0,.4,0,C.wood,bench);box(1.35,.34,.07,0,.66,-.18,C.wood,bench);for(const x of [-.5,.5])box(.055,.4,.35,x,.2,0,C.ink,bench);
bicycle(2.22,.44,-1.08,Math.PI/2);plant(-5.7,.66,.7,1.1);plant(1.72,.66,.62,.85);
const sign=group(-3.55,.66,.81);for(const z of [-.15,.15]){const b=box(.56,.76,.055,0,.40,z,C.darkwood,sign);b.rotation.x=z>0?-.18:.18;}box(.44,.52,.015,0,.46,.217,0x566760,sign);for(let i=0;i<4;i++)box(.26-i%2*.08,.016,.008,0,.6-i*.095,.23,0xc7ceb4,sign);
box(.42,.40,.3,-.7,.86,.41,C.ink);for(let i=0;i<4;i++){rod([-.86+i*.10,.76,.4],[-.86+i*.10,1.51,.4],.012,C.darkwood);cyl(.03,.055,.42,-.86+i*.10,1.13,.4,[0x81929c,0xa7a388,0x7f7873,0xaf8f7b][i]);}
box(.7,.65,.08,-5.82,1.65,.1,C.wood);for(let i=0;i<3;i++)box(.15,.22,.012,-6.03+i*.2,1.68,.15,[0xd6c9ac,0x9eb3b1,0xc7a48d][i]);
// Studio: a cool screen glow within a dense, quiet creative workspace.
const sy=H+.16;
table(.70,sy,-.40,2.65,.90,.77,levels[1]);
box(1.40,.58,.08,.45,sy+1.23,-.65,C.ink,levels[1],true);box(1.30,.48,.013,.45,sy+1.23,-.603,screen,levels[1]);
for(let i=0;i<7;i++)box(.12+random(0,.3),.015,.008,.05+random(0,.65),sy+1.39-i*.047,-.592,i%2?0xb1d0bf:0x638a9a,levels[1]);
box(.06,.19,.08,.45,sy+.89,-.65,C.ink,levels[1]);box(.36,.025,.20,.45,sy+.795,-.61,C.ink,levels[1]);
box(.63,.027,.20,.42,sy+.825,-.18,0x606c6c,levels[1]);for(let i=0;i<8;i++)box(.045,.008,.13,.16+i*.075,sy+.843,-.18,C.concrete,levels[1]);
const tablet=box(.5,.045,.32,1.28,sy+.85,-.21,C.ink,levels[1]);tablet.rotation.x=.12;box(.43,.008,.25,1.28,sy+.88,-.20,0x729095,levels[1]);rod([1.45,sy+.89,-.02],[1.60,sy+.89,-.16],.009,C.pale,levels[1]);
box(.36,.66,.59,1.72,sy+.35,-.44,C.ink,levels[1],true);box(.014,.40,.013,1.56,sy+.40,-.132,screen,levels[1]);
chair(.35,sy,.46,Math.PI,levels[1]);shelf(-2.15,sy,-2.16,1.34,1.95,levels[1]);
box(.72,1.95,.53,2.63,sy+.975,-2.1,C.ink,levels[1],true);for(let i=0;i<8;i++){box(.61,.17,.02,2.63,sy+.18+i*.22,-1.82,C.metal,levels[1]);box(.04,.025,.01,2.40,sy+.18+i*.22,-1.80,screen,levels[1]);}
box(1.3,1.7,.44,-2.48,sy+.85,.6,C.darkwood,levels[1]);for(let i=0;i<3;i++){box(1.2,.06,.46,-2.48,sy+.12+i*.52,.62,C.wood,levels[1]);for(let j=0;j<2;j++){cyl(.13,.13,.045,-2.78+j*.55,sy+.18+i*.52,.65,C.cream,levels[1]);ball(.12,-2.78+j*.55,sy+.35+i*.52,.65,i%2?C.blue:C.terracotta,levels[1]);}}box(1.2,1.55,.01,-2.48,sy+.86,.85,glass,levels[1]);
// Abstract concept studies, travel photographs and relief world map.
for(let i=0;i<5;i++){box(.48,.62,.035,-.95+i*.61,sy+1.55,-2.495,C.wood,levels[1]);box(.40,.53,.013,-.95+i*.61,sy+1.55,-2.47,[0x8ba3a4,0xbaa785,0xb8bfaa,0x79929d,0xd4b9a2][i],levels[1]);box(.30,.12,.009,-.95+i*.61,sy+1.41,-2.46,0x607d83,levels[1]);}
box(1.28,.74,.04,.10,sy+.57,-2.49,0xadc1ba,levels[1]);for(let i=0;i<14;i++){const o=ball(.11,random(-.44,.64),sy+random(.31,.84),-2.445,0x839785,levels[1]);o.scale.multiply(new THREE.Vector3(random(.6,1.5),.65,.15));}
table(1.65,sy,1.65,1.8,.48,.70,levels[1]);box(1.20,.12,.33,1.7,sy+.8,1.65,C.ink,levels[1]);for(let i=0;i<15;i++)box(.064,.03,.23,1.19+i*.071,sy+.875,1.70,C.pale,levels[1]);for(let i=0;i<10;i++)box(.032,.027,.13,1.25+i*.106,sy+.897,1.65,C.ink,levels[1]);
for(const x of [.89,2.49]){box(.22,.32,.22,x,sy+.89,1.64,C.ink,levels[1]);const sp=cyl(.065,.065,.02,x,sy+.91,1.762,C.metal,levels[1]);sp.rotation.x=Math.PI/2;}
const hp=mesh(new THREE.TorusGeometry(.13,.022,6,16,Math.PI*1.25),C.ink,1.63,sy+.95,-.2,levels[1]);hp.rotation.z=-.35;
rod([-.42,sy+.8,-.48],[-.49,sy+1.22,-.48],.018,C.ink,levels[1]);rod([-.49,sy+1.22,-.48],[-.22,sy+1.42,-.48],.018,C.ink,levels[1]);cyl(.07,.14,.08,-.18,sy+1.40,-.48,C.pale,levels[1]);
for(let i=0;i<6;i++)paper(random(-.6,1.5),sy+.82+i*.006,random(-.3,.0),.32,.22,0xd6d8c7,levels[1]);
plant(2.75,sy,.65,1.15,levels[1]);plant(-1.50,sy,1.84,.75,levels[1]);
// Home: linen bedding, tatami, a miniature kitchen, books and the roof stair.
const ly=H*2+.16;
box(1.65,.27,2.18,-1.58,ly+.14,-.98,C.darkwood,levels[2]);box(1.60,.19,2.08,-1.58,ly+.35,-.98,0xe4dbc3,levels[2]);box(1.63,.15,1.28,-1.58,ly+.49,-.56,0x97aaa8,levels[2]);
for(const x of [-1.97,-1.2])box(.60,.13,.43,x,ly+.51,-1.65,0xeee5d0,levels[2]);box(1.8,.70,.10,-1.58,ly+.42,-2.08,C.wood,levels[2]);
box(.52,.5,.43,-2.78,ly+.25,-1.35,C.wood,levels[2]);paper(-2.78,ly+.51,-1.35,.30,.20,C.blue,levels[2]);
box(2.1,.05,1.34,-1.38,ly+.045,1.5,0xbabf94,levels[2]);for(let i=0;i<3;i++)box(.018,.015,1.32,-2.35+i*.68,ly+.076,1.5,0x7a8c73,levels[2]);for(let i=0;i<24;i++)box(2.08,.003,.009,-1.38,ly+.076,.86+i*.055,0xa9b38c,levels[2]);
table(-1.47,ly+.08,1.45,.84,.60,.27,levels[2]);paper(-1.47,ly+.40,1.45,.35,.24,C.pale,levels[2]);box(.48,.10,.48,-.61,ly+.14,1.52,0xb7a28d,levels[2]);box(.48,.10,.48,-2.23,ly+.14,1.52,0x9caba0,levels[2]);
box(1.28,.79,.58,.30,ly+.395,-2.06,C.cream,levels[2],true);box(1.4,.065,.69,.30,ly+.83,-2.04,C.concrete,levels[2]);box(.45,.02,.36,.04,ly+.87,-2.05,C.ink,levels[2]);box(.32,.01,.25,.04,ly+.885,-2.05,0x8faaa8,levels[2]);rod([.04,ly+.88,-2.29],[.04,ly+1.15,-2.29],.015,C.metal,levels[2]);rod([.04,ly+1.15,-2.29],[.04,ly+1.15,-2.10],.015,C.metal,levels[2]);
for(const x of [.55,.84])cyl(.095,.095,.015,x,ly+.882,-2.05,C.ink,levels[2]);box(.50,1.25,.53,1.35,ly+.625,-2.1,0xd7d8c7,levels[2],true);box(.025,.25,.025,1.52,ly+.8,-1.82,C.metal,levels[2]);
shelf(2.48,ly,-2.16,.82,1.60,levels[2]);box(.7,.54,.45,.45,ly+.27,.55,C.wood,levels[2]);turntable(.45,ly+.56,.55,levels[2]);lamp(-.15,ly,1.96,levels[2]);plant(-2.79,ly,1.85,.8,levels[2]);plant(2.70,ly,1.94,.85,levels[2]);
box(.55,.4,1.12,2.84,ly+.22,.69,C.wood,levels[2]);box(.54,.11,1.10,2.84,ly+.47,.69,0xb5b7a2,levels[2]);
for(let i=0;i<3;i++)ball(.085,2.27+i*.22,ly+1.72,-2.15,[C.terracotta,C.pale,C.blue][i],levels[2]);
// Open, narrow stair at the back-right up to the roof.
for(let i=0;i<12;i++)box(.68,.09,.21,1.79,ly+.12+i*.216,1.49-i*.205,C.wood,levels[2]);
rod([2.18,ly+.72,1.65],[2.18,ly+3.10,-.80],.022,C.ink,levels[2]);for(let i=0;i<6;i++)rod([2.18,ly+.18+i*.43,1.49-i*.41],[2.18,ly+.77+i*.43,1.49-i*.41],.016,C.ink,levels[2]);
// Curtains hang at the edges instead of obscuring the rooms.
for(const x of [-2.12,-.11]){const g=new THREE.PlaneGeometry(.28,1.18,6,12);const o=mesh(g,new THREE.MeshStandardMaterial({color:0xe7e2cc,roughness:1,side:THREE.DoubleSide,transparent:true,opacity:.92}),x,ly+1.45,2.49,levels[2]);curtains.push({o,base:Float32Array.from(g.attributes.position.array),p:x});}
// Roof terrace and garden; an open stair hatch lands beside the planted screen.
const ry=H*3+.15;
for(let x=-3.18;x<3.2;x+=.24){if(x>1.3&&x<2.28){box(.222,.06,1.35,x,ry,-1.85,C.wood,levels[3]);box(.222,.06,2.6,x,ry,1.23,C.wood,levels[3]);}else box(.222,.06,5.05,x,ry,0,C.wood,levels[3]);}
// Dark inset and raised open-sided hatch canopy make the stair destination legible.
for(const x of [1.30,2.28])box(.055,1.00,.055,x,ry+.5,-1.13,C.ink,levels[3]);box(1.11,.06,.66,1.79,ry+1.02,-1.0,C.wood,levels[3]);
railing(0,ry,2.59,6.6,'x',levels[3]);railing(3.31,ry,0,5.2,'z',levels[3]);railing(-3.31,ry,0,5.2,'z',levels[3]);railing(0,ry,-2.59,6.6,'x',levels[3]);
for(let i=0;i<11;i++)box(.12,1.03,.09,-3.2+i*.30,ry+.52,-2.48,C.wood,levels[3]);
cyl(.54,.54,.075,-.6,ry+.65,.65,C.wood,levels[3],32);cyl(.045,.065,.62,-.6,ry+.31,.65,C.ink,levels[3]);cyl(.32,.32,.04,-.6,ry+.04,.65,C.ink,levels[3]);cup(-.5,ry+.69,.64,levels[3]);paper(-.78,ry+.7,.68,.26,.2,C.pale,levels[3]);
function campChair(x,z,a){const g=group(x,ry,z,levels[3]);g.rotation.y=a;const fabric=new THREE.MeshStandardMaterial({color:0xd8c6a4,roughness:.97,side:THREE.DoubleSide});box(.58,.035,.53,0,.38,0,fabric,g);const back=box(.58,.59,.035,0,.68,-.28,fabric,g);back.rotation.x=-.15;for(const xx of [-.33,.33]){rod([xx,.04,-.31],[xx,.57,.32],.022,C.ink,g);rod([xx,.04,.31],[xx,.97,-.35],.022,C.ink,g);rod([xx,.59,-.24],[xx,.59,.26],.025,C.darkwood,g);}}
campChair(-1.60,.40,-.5);campChair(.3,1.05,2.0);
const telescope=group(2.28,ry,1.40,levels[3]);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;rod([0,.86,0],[Math.cos(a)*.4,.04,Math.sin(a)*.4],.026,C.metal,telescope);}const tube=cyl(.13,.15,.79,0,1.07,0,C.pale,telescope,18);tube.rotation.z=-.96;const lens=cyl(.14,.14,.055,.335,1.30,0,C.ink,telescope);lens.rotation.z=-.96;rod([-.32,.91,0],[-.40,.91,0],.045,C.ink,telescope);
for(const [x,z,s] of [[-2.75,-1.85,1.25],[-2,-1.85,1],[-1.1,-1.85,.9],[2.8,-2.1,1.05],[2.8,-1.3,.75],[-2.8,1.8,1.1]])plant(x,ry,z,s,levels[3]);
box(1.8,.33,.55,-1.5,ry+.18,-1.78,C.darkwood,levels[3]);for(let i=0;i<6;i++)plant(-2.22+i*.29,ry+.28,-1.78,.58,levels[3]);
const bell=group(-2.86,ry+1.2,2.40,levels[3]);rod([0,.25,0],[0,0,0],.006,C.ink,bell);const dome=mesh(new THREE.SphereGeometry(.10,12,8,0,Math.PI*2,0,Math.PI/2),glass,0,0,0,bell);rod([0,0,0],[0,-.25,0],.005,C.darkwood,bell);box(.075,.18,.007,0,-.30,0,0xb5c8bd,bell);bells.push(bell);

const architecture=dressHouse({house,levels,group,box,cyl,rod,plant,C,H,surfaces,foliage});

// Hillside gardens wrap behind the house, opening towards the small cove.
const landscape=buildLandscape({scene,group,box,cyl,rod,plant,foliage,C,surfaces,rainy});
ac(-5.54,1.03,-4.23);ac(-5.54,3.74,-4.23);
bicycle(-6.38,.44,.10,.34);
for(let i=0;i<6;i++)box(.55,.07,.48,3.0,.46,-1.65-i*.72,0xb7bbaa);
// Vending machine, road sign, lanterns and a small utility cabinet.
const vend=group(2.75,.44,.12);box(.74,1.55,.64,0,.775,0,0xc6d8d7,vend,true);box(.57,.80,.025,0,1.02,.334,C.ink,vend);box(.51,.73,.013,0,1.02,.351,screen,vend);for(let i=0;i<3;i++)for(let j=0;j<4;j++){cyl(.036,.036,.13,-.18+j*.12,.81+i*.22,.383,[0xc3b68c,0xe0d8bb,0x9cbbbe,0xbe8d75][j],vend,8);box(.07,.025,.015,-.18+j*.12,.71+i*.22,.376,glow,vend);}box(.37,.14,.025,0,.30,.335,C.ink,vend);box(.06,.06,.02,.24,.48,.338,C.metal,vend);
rod([8,.42,2.92],[8,2.04,2.92],.03,C.metal);const rs=mesh(new THREE.CircleGeometry(.22,24),0x668596,8,1.82,2.925);mesh(new THREE.RingGeometry(.16,.20,24),C.pale,8,1.82,2.93);box(.26,.025,.012,8,1.82,2.94,C.pale);
const streetLights=[];
function streetlamp(x,z){rod([x,.43,z],[x,3.04,z],.042,C.ink);rod([x,3.04,z],[x+.34,3.04,z],.034,C.ink);box(.47,.09,.29,x+.34,2.99,z,C.ink);box(.39,.016,.23,x+.34,2.933,z,glow);if(rainy){const l=new THREE.PointLight(0xffd8a0,5,4);l.position.set(x+.34,2.7,z);scene.add(l);streetLights.push(l);}}
streetlamp(-6.7,3.0);streetlamp(7.45,.77);
for(let x=-15.0;x<15.1;x+=1.4){if(x>-8.0&&x<-5.5)continue;box(.065,.7,.065,x,.79,3.25,C.pale);}rod([-15.0,1.11,3.25],[-8.0,1.11,3.25],.026,C.pale);rod([-5.4,1.11,3.25],[15.0,1.11,3.25],.026,C.pale);
// Utility poles with gently swaying catenary cables.
const poles=[[-6.1,-5.6],[-6.6,.6],[5.0,.50],[10.4,-.5]];
for(const [x,z]of poles){cyl(.075,.12,5.0,x,2.93,z,0x8e9186);box(1.05,.09,.09,x,4.81,z,C.darkwood);for(const xx of [-.4,0,.4]){cyl(.043,.043,.15,x+xx,4.94,z,C.pale);cyl(.075,.075,.06,x+xx,4.96,z,C.pale);}cyl(.18,.18,.52,x+.21,4.14,z,C.concrete);box(.10,.35,.10,x,1.08,z,0xddd2a5);}
for(let j=0;j<poles.length-1;j++)for(const offset of [-.39,0,.39]){const a=poles[j],b=poles[j+1],pts=[];for(let i=0;i<=30;i++){const t=i/30;pts.push([THREE.MathUtils.lerp(a[0],b[0],t)+offset,4.96-Math.sin(t*Math.PI)*.60,THREE.MathUtils.lerp(a[1],b[1],t)]);}const o=line(pts,0x4e6166,.7);wires.push({o,base:Float32Array.from(o.geometry.attributes.position.array),p:j});}
// The local electric line runs down the right edge of the model, beside the trees.
const railway=group(12.40,0,-6.10);railway.name='Right-side coastal railway';railway.rotation.y=Math.PI/2;
box(15.10,.17,1.24,0,.47,0,0x8f968a,railway);
for(let i=0;i<48;i++)box(.14,.07,1.10,-7.34+i*.31,.60,0,C.darkwood,railway);
for(const z of [-.34,.34])box(15.0,.042,.047,0,.66,z,C.metal,railway);
const train=group(0,.69,0,railway);train.name='Two-car coastal tram';
for(let car=0;car<2;car++){const g=group(-1.45+car*2.9,0,0,train);box(2.68,.90,.96,0,.62,0,0xe5ddc4,g,true);box(2.69,.17,.98,0,.35,0,0x648e8c,g);box(2.75,.12,1.00,0,1.12,0,0x839c99,g);for(let i=0;i<5;i++){box(.34,.35,.016,-1.0+i*.50,.79,.488,0x536c7a,g);box(.34,.35,.016,-1.0+i*.50,.79,-.488,0x536c7a,g);}for(const x of [-.82,.82]){const wheel=cyl(.18,.18,1.01,x,.17,0,C.ink,g);wheel.rotation.x=Math.PI/2;}box(.015,.35,.70,-1.35,.80,0,0x62828d,g);box(.017,.07,.11,-1.37,.48,.32,glow,g);box(.017,.07,.11,-1.37,.48,-.32,glow,g);box(.60,.12,.48,0,1.24,0,C.concrete,g);}box(.22,.13,.20,0,.35,0,C.ink,train);

for(const x of [-6.7,-2.3,2.3,6.7]){
 rod([x,.5,-.80],[x,3.38,-.80],.035,C.metal,railway);rod([x,3.38,-.8],[x,3.38,.14],.024,C.metal,railway);
}
line([[-7.45,3.35,0],[7.45,3.35,0]],0x657b7b,.60,railway);
// Rails remain open at both model boundaries, with no artificial buffer walls.
// The platform faces the town; its open ends and street path stay unobstructed.
const station=group(0,0,0,railway);station.name='Open town-facing station';
box(5.5,.35,1.30,-1.20,.56,-1.43,C.concrete,station);
box(5.5,.04,.16,-1.20,.76,-.86,0xddc98d,station);
for(const x of [-2.70,.30])rod([x,.75,-1.94],[x,2.46,-1.94],.04,C.darkwood,station);
const shelter=box(4.25,.12,1.55,-1.20,2.51,-1.46,0x738775,station);shelter.rotation.x=.08;
box(1.65,.085,.33,-1.20,1.12,-1.69,C.wood,station);box(1.65,.37,.055,-1.20,1.34,-1.87,C.wood,station);
for(const x of [-1.85,-.55])box(.05,.37,.28,x,.93,-1.68,C.ink,station);
// Short fence sections only: gaps at the station and lane provide actual access.
for(const [a,b] of [[-7.4,-4.4],[2.9,5.2]]){
 for(let x=a;x<=b;x+=.35)box(.038,.58,.038,x,.93,-2.56,C.darkwood,railway);
 box(b-a,.045,.045,(a+b)/2,1.22,-2.56,C.darkwood,railway);
}
for(let i=0;i<4;i++)box(.32,.28-.07*i,1.05,-4.10-i*.31,.44+(.28-.07*i)/2,-1.43,C.concrete,station);
box(1.22,.025,7.3,10.40,.46,-2.62,0xc6c4b2);
buildNeighborhood({scene,group,box,cyl,rod,plant,bicycle,ac,glass,C,house,levels,H});
// Harbor, timber pier, mooring bollards, fishing boats and a long breakwater.
box(4.0,.42,1.05,8.6,.03,6.85,C.concrete,scene,true);box(.75,.43,3.36,10.22,.03,5.02,C.concrete,scene,true);
box(4.1,.08,1.1,8.6,.29,6.85,0xc1c2ac);for(let i=0;i<7;i++){cyl(.09,.12,.18,6.9+i*.54,.43,6.62,C.ink);}
box(1.04,.13,2.9,3.50,.19,4.89,C.darkwood);for(let i=0;i<15;i++)box(1.1,.065,.17,3.5,.285,3.55+i*.19,C.wood);for(const x of [3.05,3.95])for(const z of [3.68,5.8])cyl(.07,.1,.9,x,-.1,z,C.darkwood);
function boat(x,z,s=1,angle=0){const g=group(x,.04,z);g.rotation.y=angle;g.scale.setScalar(s);const shape=new THREE.Shape();shape.moveTo(-.40,-.80);shape.lineTo(.40,-.80);shape.lineTo(.48,.38);shape.quadraticCurveTo(.42,.93,0,1.22);shape.quadraticCurveTo(-.42,.93,-.48,.38);shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:.34,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1,steps:1});geo.rotateX(-Math.PI/2);mesh(geo,0xdfdacc,0,.01,0,g,true);box(.71,.035,1.17,0,.37,-.07,0x879d9a,g);box(.60,.46,.60,0,.59,-.35,C.pale,g,true);box(.63,.075,.66,0,.85,-.35,C.blue,g);box(.43,.25,.015,0,.64,-.037,0x638690,g);box(.015,.25,.40,.311,.64,-.35,0x638690,g);rod([0,.88,-.4],[0,1.63,-.4],.013,C.ink,g);rod([-.30,1.34,-.4],[.3,1.34,-.4],.009,C.ink,g);for(let i=0;i<3;i++){const ring=mesh(new THREE.TorusGeometry(.095,.032,5,16),C.ink,.50,.31,-.57+i*.36,g);ring.rotation.y=Math.PI/2;}cyl(.15,.15,.18,0,.48,.42,C.terracotta,g);line([[-.34,.39,-.6],[-.35,.39,.3],[0,.40,.95],[.35,.39,.3],[.34,.39,-.6]],C.metal,1,g);boats.push({o:g,p:random(0,6)});return g;}
boat(5.0,5.1,.85,.1);boat(8.0,5.50,.78,Math.PI/2);boat(-8,5.7,.62,-.75);
// Mooring ropes.
line([[4,.31,5.6],[4.45,.15,5.45],[4.8,.42,5.6]],0x7d7c65,.8);line([[8.6,.45,6.6],[8.3,.14,6.1],[8.3,.39,5.8]],0x7d7c65,.8);
for(let i=0;i<9;i++){const x=6.85+i*.37;box(.20,.16,.25,x,.46,7.0,0xb8ad8b);}
// Sea gulls are quiet strokes in space, their two wings actually flap.
for(let i=0;i<7;i++){const g=group(0,0,0);const body=ball(.058,0,0,0,0xeee9d9,g);body.scale.multiply(new THREE.Vector3(1,.5,1.7));const left=group(0,0,0,g),right=group(0,0,0,g);rod([0,0,0],[-.24,.07,0],.022,0xf2eddd,left);rod([-.24,.07,0],[-.40,.03,-.045],.014,0x718589,left);rod([0,0,0],[.24,.07,0],.022,0xf2eddd,right);rod([.24,.07,0],[.40,.03,-.045],.014,0x718589,right);gulls.push({o:g,left,right,p:i*1.7,r:5+i*.72});}
// Weather lives in the scene itself: glints, rain traces, water and warm reflections.
let rain, rainBase,drips;const ripples=[];
if(rainy){
const rainCount=1800,positions=new Float32Array(rainCount*6);rainBase=[];for(let i=0;i<rainCount;i++){rainBase.push({x:random(-15.3,15.3),z:random(-15,7.5),y:random(0,15),speed:random(6,10),len:random(.10,.24)});}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xc6d8e3,transparent:true,opacity:.28,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
const puddleMat=new THREE.MeshPhysicalMaterial({color:0x677a7d,transparent:true,opacity:.40,roughness:.10,metalness:.12,clearcoat:1,envMapIntensity:1.2,depthWrite:false});for(let i=0;i<26;i++){const o=mesh(new THREE.CircleGeometry(random(.15,.5),24),puddleMat,random(-12.4,12.4),.439,random(1.45,2.95));o.rotation.x=-Math.PI/2;o.scale.set(random(1.2,2.9),.35,1);o.castShadow=false;}
for(let i=0;i<18;i++){const o=mesh(new THREE.CircleGeometry(random(.05,.18),16),new THREE.MeshBasicMaterial({color:0xe0be85,transparent:true,opacity:.12,depthWrite:false}),random(-4.7,.8),.444,random(1.4,2.2));o.rotation.x=-Math.PI/2;o.scale.set(.7,random(1.6,4),1);o.castShadow=false;}
// Short rain traces stay inside the new recessed window panes.
for(let floor=0;floor<3;floor++)for(const pane of frontWindows[floor])for(let i=0;i<6;i++){
 const x=pane.x+random(-pane.w*.40,pane.w*.40),y=floor*H+pane.b+random(.20,pane.h-.12),len=random(.055,.16);
 line([[x,y,2.594],[x-.004,y-len*.5,2.594],[x+.004,y-len,2.594]],0xd5e4e7,.17,levels[floor]);
}
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(90*6),3));drips=new THREE.LineSegments(dg,new THREE.LineBasicMaterial({color:0xd4e1e6,transparent:true,opacity:.45}));house.add(drips);
}
const gutterFlow=[];
if(rainy)for(let i=0;i<26;i++)gutterFlow.push(box(random(.06,.18),.008,.038,-12+i,.43,1.06,new THREE.MeshBasicMaterial({color:0xadced3,transparent:true,opacity:.28})));
// Espresso vapor: small translucent particles expand and dissolve above the machine.
const steam=[];const steamGeo=new THREE.SphereGeometry(.026,6,4);for(let i=0;i<14;i++){const m=new THREE.MeshBasicMaterial({color:0xe3e8dc,transparent:true,opacity:0,depthWrite:false});const o=mesh(steamGeo,m,-2.20,1.6,-.55,house);o.castShadow=false;steam.push(o);}
// Small construction traces make the clean architecture feel made from real materials.
const jointMat=new THREE.MeshStandardMaterial({color:0x777f75,roughness:1});
for(const y of [1.31,2.62,3.93,5.24,6.55,7.86]){
 box(.375,.012,.012,3.27,y,-2.184,jointMat,house);
 for(const x of [3.16,3.38]){const tie=mesh(new THREE.CircleGeometry(.023,8),jointMat,x,y-.18,-2.183,house);tie.castShadow=false;}
}
for(let x=-14.8;x<15;x+=1.35){
 box(.022,.24,.007,x,.13,3.688,0x79877e);
 const stain=box(.15,.06,.006,x+.19,-.08,3.69,new THREE.MeshStandardMaterial({color:0x536e59,transparent:true,opacity:.43,roughness:1}));stain.castShadow=false;
}
addContactShadows(scene);
// Instance repeated static geometry without freezing any animated object.
const moving=new Set([sea,train,...foliage.map(v=>v.o),...curtains.map(v=>v.o),...bells,...boats.map(v=>v.o),...gulls.map(v=>v.o),...bulbs.map(v=>v.o),...steam,...ripples.map(v=>v.o),...gutterFlow,...landscape.petals.map(v=>v.o)]);
scene.updateMatrixWorld(true);
const batches=new Map();
scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.material.transparent)return;for(let a=o;a;a=a.parent)if(moving.has(a))return;const key=(o.geometry.userData.beveled?'beveled':o.geometry.uuid)+o.material.uuid;let list=batches.get(key);if(!list){list=[];batches.set(key,list);}list.push(o);});
for(const list of batches.values()){if(list.length<3)continue;if(list[0].geometry.userData.beveled){const merged=mergeFinishedMeshes(list);for(const o of list)o.removeFromParent();scene.add(merged);continue;}const inst=new THREE.InstancedMesh(list[0].geometry,list[0].material,list.length);inst.castShadow=true;inst.receiveShadow=true;for(let i=0;i<list.length;i++){const o=list[i];inst.setMatrixAt(i,o.matrixWorld);for(const child of [...o.children]){child.matrix.copy(child.matrixWorld);child.matrixAutoUpdate=false;scene.add(child);}o.removeFromParent();}inst.computeBoundingSphere();scene.add(inst);}
const clock=new THREE.Clock();let elapsed=0,hidden=false;
document.addEventListener('visibilitychange',()=>{hidden=document.hidden;clock.getDelta();});
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(hidden)return;elapsed+=dt;const t=elapsed;
 seaSurface.time.value=t;landscape.time.value=t;
 for(const petal of landscape.petals){const life=(t*.063+petal.p)%1;const x=petal.x+Math.sin(life*5+petal.p)*.40+life*.55,z=petal.z+Math.cos(life*4+petal.p)*.38;petal.o.position.set(x,heightAt(x,z)+.10+(1-life)*2.70,z);petal.o.rotation.set(life*5,life*3+petal.p,Math.sin(life*8)*.8);petal.o.scale.setScalar(petal.s);}
 for(const f of foliage)f.o.rotation.z=Math.sin(t*.72+f.p)*f.a;
 for(const c of curtains){const p=c.o.geometry.attributes.position;for(let i=0;i<p.count;i++){const yy=c.base[i*3+1];p.array[i*3+2]=Math.sin(c.base[i*3]*10+t*1.1+c.p)*.047*(1.1-yy);}p.needsUpdate=true;}
 for(const b of bells)b.rotation.z=Math.sin(t*1.2)*.12;
 for(const b of bulbs)b.o.material.emissiveIntensity=(rainy?2.0:1.15)+Math.sin(t*.6+b.p)*.10;
 for(const w of wires){const p=w.o.geometry.attributes.position;for(let i=0;i<p.count;i++)p.array[i*3+2]=w.base[i*3+2]+Math.sin(i/(p.count-1)*Math.PI)*Math.sin(t*.63+w.p)*.028;p.needsUpdate=true;}
 for(const b of boats){b.o.position.y=.04+Math.sin(t*.7+b.p)*.046;b.o.rotation.z=Math.sin(t*.55+b.p)*.025;b.o.rotation.x=Math.sin(t*.65+b.p)*.02;}
 train.position.x=Math.sin(t*.040-.55)*4.04;
 for(const b of gulls){const a=t*.065+b.p;b.o.position.set(Math.cos(a)*b.r,5.4+Math.sin(a*1.5+b.p)*1.3,5.25+Math.sin(a)*1.4);b.o.rotation.y=-a;const flap=Math.sin(t*2.7+b.p)*.18;b.left.rotation.z=flap;b.right.rotation.z=-flap;}
 for(let i=0;i<steam.length;i++){const life=(t*.34+i/steam.length)%1,cycle=t%19;const o=steam[i];o.position.set(-2.3+Math.sin(life*7+i)*.034,1.6+life*.60,-.55+Math.sin(life*4)*.045);o.scale.setScalar(.6+life*2.3);o.material.opacity=cycle<6?Math.sin(life*Math.PI)*.15:0;}
 for(let i=0;i<gutterFlow.length;i++)gutterFlow[i].position.x=((i+t*.55)%26)-13;
 if(rain){const p=rain.geometry.attributes.position;for(let i=0;i<rainBase.length;i++){const r=rainBase[i],y=15-((t*r.speed+r.y)%15),x=r.x-y*.05;const k=i*6;const overHouse=x>-5.6&&x<1.6&&r.z>-5.25&&r.z<.85;const belowTerrain=r.z<3.4&&y<heightAt(x,r.z);const dropY=(overHouse&&y<8.80)||belowTerrain?-2:y;p.array[k]=x;p.array[k+1]=dropY;p.array[k+2]=r.z;p.array[k+3]=x-.016;p.array[k+4]=dropY+r.len;p.array[k+5]=r.z;}p.needsUpdate=true;const dp=drips.geometry.attributes.position;for(let i=0;i<90;i++){const y=2.06-((t*2.1+i*.127)%1.94),x=-1.53+(i/90)*5.08,k=i*6;dp.array[k]=x;dp.array[k+1]=y;dp.array[k+2]=3.89;dp.array[k+3]=x;dp.array[k+4]=y+.04;dp.array[k+5]=3.89;}dp.needsUpdate=true;for(const r of ripples){const a=(t*.5+r.p)%1;r.o.scale.setScalar(.3+a*2);r.o.material.opacity=(1-a)*.23;}for(let i=0;i<streetLights.length;i++)streetLights[i].intensity=5+Math.sin(t*.35+i)*.25;}
 controls.update();renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{updateLens();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));});
