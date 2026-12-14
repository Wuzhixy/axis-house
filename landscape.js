import * as THREE from 'three';

const clamp=THREE.MathUtils.clamp;
function smooth(a,b,v){const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}
function bump(x,z,cx,cz,rx,rz,h){return h*Math.exp(-(((x-cx)/rx)**2)-(((z-cz)/rz)**2));}
const streamX=z=>9.25+Math.sin(z*.73)*.38;
export function heightAt(x,z){
 const leftMask=smooth(-15.38,-14.35,x)*(1-smooth(-7.2,-6.05,x))*smooth(-15.1,-13.9,z)*(1-smooth(-1.2,1.04,z));
 const left=(bump(x,z,-11.7,-6.95,3.55,5.0,4.70)+bump(x,z,-8.9,-10.7,3.0,3.55,3.60))*leftMask;
 const rearMask=smooth(-9,-6.8,x)*(1-smooth(8.9,10.65,x))*smooth(-15.1,-13.7,z)*(1-smooth(-8.0,-5.92,z));
 const rear=(bump(x,z,-2.2,-11.7,6.2,3.4,2.90)+bump(x,z,5.7,-10.8,3.5,3.3,2.25))*rearMask;
 const rightMask=smooth(3.3,4.45,x)*(1-smooth(9.6,10.78,x))*smooth(-14.1,-12.8,z)*(1-smooth(-1.0,.97,z));
 const right=(bump(x,z,6.55,-6.35,3.5,5.2,2.27)+bump(x,z,5.2,-2.2,2.1,2.25,.60))*rightMask;
 const town=1-smooth(2.8,3.8,x)* (1-smooth(9.0,10.2,x))*smooth(-9,-7.8,z);
 const hill=Math.max(left,rear,right)*town,detail=hill*(.027*Math.sin(x*2.13)*Math.cos(z*1.7)+.016*Math.sin(z*3.1+x));
 const streamMask=smooth(-8.2,-7.8,z)*(1-smooth(.75,1.04,z));
 const streamCut=Math.exp(-Math.pow((x-streamX(z))/.27,2))*.12*streamMask;
 return .42+hill+detail-streamCut;
}

export function buildLandscape({scene,group,box,cyl,rod,plant,foliage,C,surfaces,rainy}){
 let seed=81072;
 const rand=(a,b)=>{seed=(seed*1664525+1013904223)>>>0;return a+(b-a)*seed/4294967296;};
 const time={value:0},landscape=group(0,0,0);landscape.name='Deep wooded hillside and coastal gardens';
 const path=new THREE.CatmullRomCurve3([[-9.30,.88],[-9.8,-.78],[-10.8,-2.8],[-12.20,-4.5],[-11.65,-6.42],[-10.2,-7.60],[-8.65,-9.32],[-8.80,-10.50]].map(([x,z])=>new THREE.Vector3(x,0,z)));
 const gardenPath=new THREE.CatmullRomCurve3([[3.50,.92],[4.16,-.34],[4.52,-1.52],[5.80,-2.68]].map(([x,z])=>new THREE.Vector3(x,0,z)));
 const samples=path.getSpacedPoints(220),gardenSamples=gardenPath.getSpacedPoints(65);
 function distance(samples,x,z){let d=1e4;for(const p of samples)d=Math.min(d,(p.x-x)**2+(p.z-z)**2);return Math.sqrt(d);}
 const pathDistance=(x,z)=>Math.min(distance(samples,x,z),distance(gardenSamples,x,z));
 const shrineClear=(x,z)=>Math.hypot(x+7.86,z+.58)<1.22;
 const gardenClear=(x,z)=>x>3.35&&x<10.8&&z>-8.4;
 function growingGround(x,z){return (x<-6.7&&z<.3)||(z<-6.65&&x<9.9)||(x>3.95&&x<10.60&&z<.45);}
 // One continuous terrain mesh connects the enlarged left ridge with the rear woods.
 const terrain=new THREE.PlaneGeometry(30.70,16.08,174,116);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,-7.06);
 const positions=terrain.attributes.position,colors=new Float32Array(positions.count*3);
 const moss=new THREE.Color(0x697952),sunGrass=new THREE.Color(0x94a071),dirt=new THREE.Color(0xb4b29a);
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i),y=heightAt(x,z);positions.setY(i,y);
  const c=growingGround(x,z)?moss.clone().lerp(sunGrass,.45+.20*Math.sin(x*.8+z*.6)+.10*Math.cos(x*3.0-z)):dirt.clone();
  const d=pathDistance(x,z);if(d<.72)c.lerp(new THREE.Color(0xb3a88e),1-smooth(.42,.72,d));
  const slope=Math.hypot(heightAt(x+.1,z)-heightAt(x-.1,z),heightAt(x,z+.1)-heightAt(x,z-.1))/.2;
  if(slope>1.35)c.lerp(new THREE.Color(0x89907a),smooth(1.35,2.5,slope)*.65);
  c.toArray(colors,i*3);
 }
 terrain.setAttribute('color',new THREE.BufferAttribute(colors,3));terrain.computeVertexNormals();
 const ground=new THREE.Mesh(terrain,surfaces.earthMaterial);ground.castShadow=ground.receiveShadow=true;landscape.add(ground);
 function trail(curve,width,count){
  const pos=[],uv=[],indices=[];
  for(let i=0;i<=count;i++){
   const t=i/count,p=curve.getPointAt(t),tangent=curve.getTangentAt(t),side=new THREE.Vector3(-tangent.z,0,tangent.x).multiplyScalar(width/2);
   for(const sign of [-1,1]){const x=p.x+side.x*sign,z=p.z+side.z*sign;pos.push(x,heightAt(x,z)+.045,z);uv.push(sign<0?0:1,t*14);}
   if(i<count){const k=i*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({color:0xb5a68c,map:surfaces.mineral,bumpMap:surfaces.mineral,bumpScale:.04,roughness:.97,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;landscape.add(mesh);
 }
 trail(path,.89,150);
 for(let i=0;i<69;i++){
  const t=.024+i*.0141,p=path.getPointAt(t),tan=path.getTangentAt(t),step=box(.92+rand(-.035,.055),.15,.22,p.x,heightAt(p.x,p.z)+.095,p.z,surfaces.stone,landscape);step.rotation.y=Math.atan2(tan.x,tan.z);
 }
 for(let i=0;i<0;i++){const p=gardenPath.getPointAt(.03+i*.062),tan=gardenPath.getTangentAt(.03+i*.062);const stone=box(.58,.09,.31,p.x,heightAt(p.x,p.z)+.076,p.z,surfaces.stone,landscape);stone.rotation.y=Math.atan2(tan.x,tan.z)+rand(-.12,.12);}
 // Irregular retaining stone courses and scattered outcrops reveal the height of the land.
 const rockGeometry=new THREE.IcosahedronGeometry(1,1),rp=rockGeometry.attributes.position;
 for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),k=1+.12*Math.sin(x*7.1+y*3.5+z*5.2);rp.setXYZ(i,x*k,y*k,z*k);}rockGeometry.computeVertexNormals();
 function rock(x,z,s=1,y=heightAt(x,z),tall=1){const r=new THREE.Mesh(rockGeometry,surfaces.stone);r.position.set(x,y+.06,z);r.scale.set(.39*s,.28*s*tall,.32*s);r.rotation.set(rand(-.17,.17),rand(0,6),rand(-.1,.1));r.castShadow=r.receiveShadow=true;landscape.add(r);return r;}
 for(let i=0;i<43;i++){
  const z=.18-i*.285,x=-6.52+Math.sin(i*.23)*.09;
  rock(x,z,rand(.65,1.0));if(z<-5.9)rock(x-.19,z,rand(.8,1.3),heightAt(x,z)+.18);
 }
 for(let i=0;i<240;i++){
  const x=rand(-14.8,10.5),z=rand(-14.35,.42);
  if(!growingGround(x,z)||pathDistance(x,z)<.65||shrineClear(x,z)||gardenClear(x,z))continue;
  rock(x,z,rand(.30,1.65),heightAt(x,z),rand(.6,1.25));
 }
 // A narrow spring descends through the right garden and into the street drain.
 const streamVertices=[],streamIndices=[];
 for(let i=0;i<=80;i++){
  const z=-8.05+i*9.04/80,x=streamX(z),w=.14+.025*Math.sin(z*3);
  for(const sign of [-1,1])streamVertices.push(x+sign*w,heightAt(x,z)+.075,z);
  if(i<80){const k=i*2;streamIndices.push(k,k+1,k+2,k+1,k+3,k+2);}
  if(i%3===0)for(const sign of [-1,1])rock(x+sign*(w+.12),z,rand(.45,.75));
 }
 const streamGeo=new THREE.BufferGeometry();streamGeo.setAttribute('position',new THREE.Float32BufferAttribute(streamVertices,3));streamGeo.setIndex(streamIndices);streamGeo.computeVertexNormals();
 const stream=new THREE.Mesh(streamGeo,new THREE.MeshPhysicalMaterial({color:rainy?0x668887:0x7daca0,roughness:.22,clearcoat:.8,metalness:.13,side:THREE.DoubleSide}));stream.receiveShadow=true;landscape.add(stream);
 // Dense tree crowns use a shared leaf draw and a shared inner canopy draw.
 const leafGeometry=new THREE.BufferGeometry();
 leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-1,-.40,.02,-.12,0,.13,0,.40,.02,-.12,0,0,1],3));
 leafGeometry.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);leafGeometry.computeVertexNormals();
 const crownGeometry=new THREE.IcosahedronGeometry(1,1);
 const leafList=[],crownList=[],treeLocations=[];
 const greens=[0x4d6d46,0x718b51,0x879e60,0x597a4b,0x9cae70],pinks=[0xdfb6b7,0xe9cdd0,0xefded4,0xd9a7b0];
 function addLeaf(x,y,z,s,color,wide=.50){leafList.push({x,y,z,s,color,wide,a:rand(0,6.28),b:rand(-1.2,1.2)});}
 function tree(x,z,s=1,type='broadleaf'){
  const cherry=type==='sakura',pine=type==='pine',y=heightAt(x,z),root=group(x,y,z,landscape);root.name=type+' tree';root.scale.setScalar(s);treeLocations.push({x,z,s,type});
  const bark=surfaces.material(pine?0x6a6550:0x7a6350),trunkHeight=pine?2.95:1.73;
  cyl(.062,.135,trunkHeight,0,trunkHeight/2,0,bark,root,9);
  const centers=[];
  const branches=pine?10:9;
  for(let b=0;b<branches;b++){
   const a=b*2.399+rand(-.25,.25),reach=pine?(1-b/branches)*.93+.08:rand(.50,1.01),base=pine?.72+b*.21:.66+b*.075;
   const end=[Math.cos(a)*reach,(pine?base+.25:1.78+b*.077),Math.sin(a)*reach];
   const bend=[end[0]*.48,base+.39,end[2]*.48];rod([0,base,0],bend,.031,bark,root);rod(bend,end,.017,bark,root);
   const center={x:x+end[0]*s,y:y+end[1]*s,z:z+end[2]*s};centers.push(center);
   const radius=(pine?.30:cherry?.42:.40)*s;
   crownList.push({...center,s:radius,color:cherry?pinks[b%4]:greens[b%5],wide:pine?1.8:1.16,flat:pine?.52:.78});
   if(!pine){const tip=[end[0]+Math.cos(a+.6)*.24,end[1]+.22,end[2]+Math.sin(a+.6)*.24];rod(end,tip,.009,bark,root);}
  }
  const count=pine?390:cherry?900:600;
  for(let i=0;i<count;i++){
   const c=centers[i%centers.length],a=rand(0,6.28),r=Math.sqrt(rand(0,1))*(pine?.45:.56)*s,h=rand(-.31,.39)*s;
   addLeaf(c.x+Math.cos(a)*r,c.y+h*(pine?.48:1),c.z+Math.sin(a)*r,rand(.068,.127)*s,cherry?pinks[i%4]:greens[i%5],cherry?.87:pine?.25:.5);
  }
 }
 const sakuraPositions=[[-11.6,-1.37,1.27],[-8.0,-3.26,1.20],[-13.25,-4.55,1.12],[-10.9,-6.24,1.26],[-8.0,-8.58,1.08],[1.9,-9.56,1.22]];
 for(const [x,z,s] of sakuraPositions)tree(x,z,s,'sakura');
 for(let x=-14.3;x<10.1;x+=2.65)for(let z=-13.7;z<.1;z+=2.55){
  const xx=x+rand(-.30,.30),zz=z+rand(-.30,.30);
  if(!growingGround(xx,zz)||pathDistance(xx,zz)<.94||shrineClear(xx,zz)||gardenClear(xx,zz)||Math.abs(xx-streamX(zz))<.56)continue;
  if(xx>-6.8&&xx<3.75&&zz>-7.15)continue;
  if(sakuraPositions.some(([tx,tz])=>Math.hypot(xx-tx,zz-tz)<1.13))continue;
  const s=rand(.84,1.37)*(zz< -7.8?1.10:1);
  tree(xx,zz,s,rand(0,1)<.22?'pine':'broadleaf');
 }
 // Low, irregular shrubs fill the spaces between trunks rather than becoming more trees.
 for(let i=0;i<90;i++){
  const x=rand(-14.75,10.4),z=rand(-14.1,.4);
  if(!growingGround(x,z)||pathDistance(x,z)<.66||shrineClear(x,z)||gardenClear(x,z)||Math.abs(x-streamX(z))<.35)continue;
  const y=heightAt(x,z),r=rand(.22,.43);
  crownList.push({x,y:y+r*.7,z,s:r,color:greens[i%5],wide:1.2,flat:.78});
  for(let j=0;j<35;j++){const a=rand(0,6.28),rr=Math.sqrt(rand(0,1))*r;addLeaf(x+Math.cos(a)*rr,y+r*.8+rand(-r*.3,r*.7),z+Math.sin(a)*rr,rand(.065,.11),greens[j%5]);}
 }
 // Hydrangeas by the lane and shrine use small clustered heads above broad leaves.
 for(const [x,z] of [[-7.17,.3],[-7.56,.35],[-10.65,.4],[4.26,.42],[5.02,.34],[7.03,.48],[7.62,.46]]){
  const y=heightAt(x,z);
  for(let j=0;j<7;j++){
   const a=j*2.4,xx=x+Math.cos(a)*.22,zz=z+Math.sin(a)*.22,yy=y+.34+rand(0,.21);rod([x,y,z],[xx,yy,zz],.012,0x58734a,landscape);
   for(let k=0;k<18;k++)addLeaf(xx+rand(-.09,.09),yy+rand(-.06,.09),zz+rand(-.09,.09),rand(.028,.045),[0xb9c6d2,0xd0c5d6,0x9eafca][j%3],1.0);
   for(let k=0;k<4;k++)addLeaf(xx+rand(-.15,.15),y+.2,zz+rand(-.15,.15),.14,0x557f51,.78);
  }
 }
 const leafMaterial=new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:.94});
 leafMaterial.onBeforeCompile=shader=>{
  shader.uniforms.uForestTime=time;shader.vertexShader='uniform float uForestTime;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 forestWorld=modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);
   float breeze=sin(uForestTime*.63+forestWorld.x*.67+forestWorld.z*.32)*.020;
   mvPosition.xyz+=mat3(viewMatrix)*vec3(breeze,0.0,breeze*.43);
   gl_Position=projectionMatrix*mvPosition;
  `);
 };
 leafMaterial.customProgramCacheKey=()=> 'axis-forest-breeze-v3';
 const leaves=new THREE.InstancedMesh(leafGeometry,leafMaterial,leafList.length),dummy=new THREE.Object3D();leaves.name='Instanced forest foliage';
 for(let i=0;i<leafList.length;i++){
  const l=leafList[i];dummy.position.set(l.x,l.y,l.z);dummy.rotation.set(l.b,l.a,l.b*.5);dummy.scale.set(l.s*l.wide,l.s,l.s);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);leaves.setColorAt(i,new THREE.Color(l.color));
 }
 leaves.castShadow=leaves.receiveShadow=true;leaves.computeBoundingSphere();landscape.add(leaves);
 const crowns=new THREE.InstancedMesh(crownGeometry,new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),crownList.length);crowns.name='Layered canopy interiors';
 for(let i=0;i<crownList.length;i++){
  const c=crownList[i];dummy.position.set(c.x,c.y,c.z);dummy.rotation.set(rand(-.2,.2),rand(0,6.28),rand(-.2,.2));dummy.scale.set(c.s*c.wide,c.s*c.flat,c.s);dummy.updateMatrix();crowns.setMatrixAt(i,dummy.matrix);crowns.setColorAt(i,new THREE.Color(c.color).multiplyScalar(.94));
 }
 crowns.castShadow=crowns.receiveShadow=true;crowns.computeBoundingSphere();landscape.add(crowns);
 // Meadow blades follow the actual terrain; clear paths, station and shrine remain readable.
 const grassGeo=new THREE.BufferGeometry();grassGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.019,0,0,.019,0,0,.028,.21,.025],3));grassGeo.computeVertexNormals();
 const grass=new THREE.InstancedMesh(grassGeo,new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:1}),8600);let filled=0;
 for(let i=0;i<26000&&filled<8600;i++){
  const x=rand(-15.0,10.55),z=rand(-14.5,.65);
  if(!growingGround(x,z)||pathDistance(x,z)<.57||shrineClear(x,z)||gardenClear(x,z)||Math.abs(x-streamX(z))<.29)continue;
  dummy.position.set(x,heightAt(x,z)+.009,z);dummy.rotation.set(rand(-.12,.12),rand(0,6.28),rand(-.15,.15));dummy.scale.setScalar(rand(.50,1.85));dummy.updateMatrix();grass.setMatrixAt(filled,dummy.matrix);grass.setColorAt(filled,new THREE.Color([0x798959,0x8e9e69,0x6c8451,0xa4af79][filled%4]));filled++;
 }
 grass.count=filled;grass.receiveShadow=true;grass.computeBoundingSphere();landscape.add(grass);
 // Shrine and torii remain at the street-side mountain-path entrance.
 const gateX=-9.44,gateZ=.26,gateY=heightAt(gateX,gateZ)+.02;
 const gate=group(gateX,gateY,gateZ,landscape);gate.name='Torii at the hillside path entrance';gate.rotation.y=.17;
 for(const x of [-.72,.72]){cyl(.083,.115,1.96,x,.98,0,0x9e4f3e,gate);cyl(.13,.15,.23,x,.115,0,0x515954,gate);}
 box(1.85,.13,.17,0,1.55,0,0x9e4f3e,gate);box(2.26,.16,.29,0,1.99,0,0x914e3e,gate);box(2.37,.07,.32,0,2.09,0,0x434f4b,gate);box(.23,.39,.07,0,1.7,.03,C.darkwood,gate);
 const sx=-7.86,sz=-.58,sy=heightAt(sx,sz)+.11;
 box(1.65,.24,1.46,sx,sy,sz,surfaces.stone,landscape);box(1,.92,.72,sx,sy+.54,sz,C.darkwood,landscape);box(.42,.59,.045,sx,sy+.48,sz+.38,C.wood,landscape);
 for(const dir of [-1,1]){const roof=box(.82,.10,1.22,sx+dir*.32,sy+1.14,sz,0x596960,landscape);roof.rotation.z=-dir*.33;}
 box(.13,.12,1.31,sx,sy+1.29,sz,0x4c5c55,landscape);
 for(let i=0;i<4;i++)box(.87,.10,.19,sx,sy-.08+i*.035,sz+.60+(3-i)*.18,surfaces.stone,landscape);
 function lantern(x,z){
  const y=heightAt(x,z);box(.38,.10,.35,x,y+.06,z,surfaces.stone,landscape);cyl(.10,.15,.54,x,y+.35,z,surfaces.stone,landscape);box(.26,.27,.26,x,y+.72,z,surfaces.stone,landscape);
  box(.13,.15,.014,x,y+.72,z+.139,new THREE.MeshStandardMaterial({color:0xe6cda2,emissive:0xd5a966,emissiveIntensity:rainy?.8:.15}),landscape);cyl(.03,.30,.19,x,y+.93,z,surfaces.stone,landscape,4);
 }
 lantern(-10.38,.34);lantern(-8.45,.43);lantern(-11.09,-2.57);lantern(-11.71,-5.66);
 const petalMaterial=new THREE.MeshStandardMaterial({color:0xe7c8c7,roughness:1,side:THREE.DoubleSide}),petalGeo=new THREE.PlaneGeometry(.055,.036),fallen=new THREE.InstancedMesh(petalGeo,petalMaterial,360);
 for(let i=0;i<360;i++){
  const p=samples[Math.floor(rand(0,samples.length))],x=p.x+rand(-.7,.7),z=p.z+rand(-.3,.3);dummy.position.set(x,heightAt(x,z)+.09,z);dummy.rotation.set(-Math.PI/2,0,rand(0,6.28));dummy.scale.setScalar(rand(.6,1.4));dummy.updateMatrix();fallen.setMatrixAt(i,dummy.matrix);
 }
 fallen.computeBoundingSphere();landscape.add(fallen);
 const petals=[];
 for(let i=0;i<38;i++){const o=new THREE.Mesh(petalGeo,petalMaterial);scene.add(o);const tree=sakuraPositions[i%sakuraPositions.length];petals.push({o,x:tree[0],z:tree[1],p:rand(0,1),s:rand(.85,1.3)});}
 return {petals,heightAt,time,treeCount:treeLocations.length,leafCount:leafList.length};
}
