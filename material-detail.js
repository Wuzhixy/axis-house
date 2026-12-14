import * as THREE from 'three';

// Packed, seamless material studies: R = albedo variation, G = relief, B = roughness.
// Project in world units so a thin mullion and a large wall have the same grain scale.
const fract=x=>x-Math.floor(x);
const hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453123);
function noise(x,y,period=16){
 const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y);
 const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
 const h=(a,b)=>hash((a%period+period)%period,(b%period+period)%period);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(ix,iy),h(ix+1,iy),sx),THREE.MathUtils.lerp(h(ix,iy+1),h(ix+1,iy+1),sx),sy);
}
function packedTexture(kind){
 const size=256,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,n=noise(u*16,v*16),fine=hash(x,y);
  let a=.85,h=.5,r=.8;
  if(kind==='wood'||kind==='bark'){
   const warp=Math.sin(v*Math.PI*2)*.8+noise(u*8,v*8,8)*1.2;
   const rings=Math.sin(u*Math.PI*56+warp*3.5),fibers=Math.sin(u*Math.PI*184+warp*7);
   const knot=Math.exp(-((u-.62)**2/.008+(v-.42)**2/.04));
   a=.76+rings*.095+fibers*.033+n*.12-knot*.13;
   h=.50+rings*.17+fibers*.05; r=.57+(1-a)*.55;
   if(kind==='bark'){a=.58+n*.27+rings*.10;h=.45+rings*.26+n*.15;r=.96;}
  }else if(kind==='asphalt'){
   const chip=fine>.93? .19:0;a=.64+n*.13+(fine-.5)*.20+chip;h=fine*.55+n*.3;r=.87+fine*.11;
  }else if(kind==='cloth'){
   const weave=(Math.sin(x*Math.PI/2)*Math.sin(y*Math.PI/2));a=.88+weave*.06+n*.05;h=.5+weave*.28;r=.96;
  }else if(kind==='stone'){
   const coarse=noise(u*8,v*8,8);a=.70+coarse*.22+(fine-.5)*.13;h=n*.65+fine*.20;r=.86+n*.14;
  }else{
   const pore=fine<.04?-.19:0;a=.86+(n-.5)*.17+(fine-.5)*.055+pore;h=.47+n*.13+pore;r=.79+n*.14;
  }
  const k=(y*size+x)*4;data[k]=Math.min(255,a*255);data[k+1]=Math.min(255,h*255);data[k+2]=Math.min(255,r*255);data[k+3]=255;
 }
 const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
const textures=new Map();
export function finishMaterial(material,kind='plaster',rainy=false){
 if(!textures.has(kind))textures.set(kind,packedTexture(kind));
 const scale={wood:1.2,bark:1.8,plaster:1.35,stone:1.6,asphalt:2.7,cloth:5}[kind]||1.5;
 const relief={wood:.045,bark:.08,plaster:.016,stone:.05,asphalt:.022,cloth:.015}[kind]||.02;
 material.onBeforeCompile=shader=>{
  shader.uniforms.uFinishMap={value:textures.get(kind)};
  shader.vertexShader='varying vec3 vFinishWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 finishPosition=vec4(position,1.0);
   #ifdef USE_INSTANCING
    finishPosition=instanceMatrix*finishPosition;
   #endif
   vFinishWorld=(modelMatrix*finishPosition).xyz;
  `);
  shader.fragmentShader='varying vec3 vFinishWorld; uniform sampler2D uFinishMap;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 finishNormal=normalize(cross(dFdx(vFinishWorld),dFdy(vFinishWorld)));
   vec3 finishWeights=pow(abs(finishNormal),vec3(6.0));
   finishWeights/=max(dot(finishWeights,vec3(1.0)),.0001);
   vec3 finishP=vFinishWorld*${scale.toFixed(3)};
   vec3 finishSample=texture2D(uFinishMap,finishP.zy).rgb*finishWeights.x
    +texture2D(uFinishMap,finishP.xz).rgb*finishWeights.y
    +texture2D(uFinishMap,finishP.xy).rgb*finishWeights.z;
   diffuseColor.rgb*=finishSample.r;
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor*(.55+finishSample.b*.55),.06,1.0);
   ${rainy&&['asphalt','stone'].includes(kind)?'roughnessFactor=mix(roughnessFactor,.23,finishWeights.y*.70); diffuseColor.rgb*=.85;':''}
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 finishDx=dFdx(-vViewPosition),finishDy=dFdy(-vViewPosition);
   vec3 finishR1=cross(finishDy,normal),finishR2=cross(normal,finishDx);
   float finishDet=dot(finishDx,finishR1);
   vec3 finishGrad=sign(finishDet)*(dFdx(finishSample.g)*finishR1+dFdy(finishSample.g)*finishR2);
   normal=normalize(abs(finishDet)*normal-${relief.toFixed(3)}*finishGrad);
  `);
 };
 material.customProgramCacheKey=()=>`axis-finish-${kind}-${rainy}-v1`;
 material.userData.finish=kind;return material;
}

// Rounded normals on real geometry produce a slender highlight along each edge.
export function bevelBox(w,h,d,r){
 const g=new THREE.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,n=g.attributes.normal;
 const inner=new THREE.Vector3(w/2-r,h/2-r,d/2-r),v=new THREE.Vector3(),q=new THREE.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);
  for(const [axis,extent] of [['x',w],['y',h],['z',d]])if(Math.abs(Math.abs(v[axis])-extent*.25)<1e-5)v[axis]=Math.sign(v[axis])*(extent*.5-r);
  q.copy(v).clamp(inner.clone().negate(),inner);
  const direction=v.clone().sub(q).normalize();v.copy(q).addScaledVector(direction,r);
  p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,direction.x,direction.y,direction.z);
 }
 g.userData.beveled=true;g.computeBoundingSphere();return g;
}

export function addContactShadows(scene){
 const n=64,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(x/(n-1)-.5)*2,dy=(y/(n-1)-.5)*2,k=(y*n+x)*4;
  data[k]=27;data[k+1]=31;data[k+2]=28;data[k+3]=Math.round(Math.max(0,Math.exp(-(dx*dx+dy*dy)*4)-Math.exp(-4))*135);
 }
 const t=new THREE.DataTexture(data,n,n);t.needsUpdate=true;t.magFilter=THREE.LinearFilter;
 const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 // Broad grounding under the house, convenience store, neighbour and station.
 for(const [x,y,z,w,d] of [[-2,.644,-2.35,9.3,7.8],[6.5,.463,-1.55,5.8,4.3],[6.38,.468,-6.24,4.8,4.2],[11.5,.47,-4.4,3.3,7.0]]){
  const o=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.name='Soft contact shade';scene.add(o);
 }
}

export function mergeFinishedMeshes(list){
 const positions=[],normals=[],uvs=[],indices=[];
 const p=new THREE.Vector3(),n=new THREE.Vector3(),normalMatrix=new THREE.Matrix3();let offset=0;
 for(const o of list){
  const g=o.geometry;normalMatrix.getNormalMatrix(o.matrixWorld);
  for(let i=0;i<g.attributes.position.count;i++){
   p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(o.matrixWorld);positions.push(p.x,p.y,p.z);
   n.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(normalMatrix).normalize();normals.push(n.x,n.y,n.z);
   uvs.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));
  }
  for(const i of g.index.array)indices.push(i+offset);offset+=g.attributes.position.count;
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeBoundingSphere();
 const o=new THREE.Mesh(g,list[0].material);o.name='Batched architectural bevels';o.castShadow=o.receiveShadow=true;return o;
}
