import * as THREE from 'three';
import {finishMaterial} from './material-detail.js';

// Small, locally generated material maps; the scene needs no remote assets.
function grainTexture(wood=false){
 const n=128,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const hash=Math.sin(x*127.1+y*311.7)*43758.5453;
  const noise=hash-Math.floor(hash);
  const grain=wood ? Math.sin(x*.65+Math.sin(y*.09)*.6)*7+Math.sin(x*2.3+y*.015)*3 : Math.sin(x*.17)*Math.sin(y*.13)*3;
  const v=Math.max(0,Math.min(255,wood?231+grain+noise*9:238+grain+noise*12));
  const k=(y*n+x)*4;data[k]=data[k+1]=data[k+2]=v;data[k+3]=255;
 }
 const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function createSurfaces(scene,rainy){
 const woodGrain=grainTexture(true),mineral=grainTexture();
 const envData=new Uint8Array(256*128*4);
 const zenith=new THREE.Color(rainy?0x8298ad:0x87b4d0),horizon=new THREE.Color(rainy?0xc0c9ce:0xe6e3d6),earth=new THREE.Color(0x555f58);
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
  const h=Math.cos(y/127*Math.PI),c=h>=0?horizon.clone().lerp(zenith,Math.pow(h,.65)):horizon.clone().lerp(earth,Math.pow(-h,.36));
  const sunPatch=Math.exp(-Math.pow((x-70)/18,2)-Math.pow((y-34)/13,2))*(rainy?.10:.45);
  c.addScalar(sunPatch);const k=(y*256+x)*4;envData[k]=Math.min(255,c.r*255);envData[k+1]=Math.min(255,c.g*255);envData[k+2]=Math.min(255,c.b*255);envData[k+3]=255;
 }
 const environment=new THREE.DataTexture(envData,256,128,THREE.RGBAFormat);environment.mapping=THREE.EquirectangularReflectionMapping;environment.needsUpdate=true;
 scene.environment=environment;scene.environmentIntensity=.65;
 const cache=new Map();
 function material(color){
  if(cache.has(color))return cache.get(color);
  const wood=[0xb18660,0x765d48,0x967a5d,0x89745e].includes(color);
  const bark=[0x7a6350,0x6a6550].includes(color);
  const metal=[0x384f55,0x56676a,0x26353b,0x586f76].includes(color);
  const asphalt=[0x71818a,0x969e98].includes(color);
  const stone=[0xb8bdb5,0xc9c6b3,0xa8afa4,0xbec0ae,0xb4b8ab,0xc1c2ac].includes(color);
  const kind=wood?'wood':bark?'bark':asphalt?'asphalt':stone?'stone':'plaster';
  const m=new THREE.MeshStandardMaterial({color,roughness:wood?.68:metal?.34:asphalt?.94:.88,metalness:metal?.72:0,envMapIntensity:metal?1.0:.55});
  if(!metal)finishMaterial(m,kind,rainy);
  cache.set(color,m);return m;
 }
 const glass=new THREE.MeshPhysicalMaterial({color:rainy?0xb9ccd2:0xdce5de,roughness:rainy?.14:.065,metalness:0,ior:1.45,transparent:true,opacity:rainy?.32:.26,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.35,clearcoat:.8,clearcoatRoughness:.1});
 const stone=finishMaterial(new THREE.MeshStandardMaterial({color:0x8c9282,roughness:.96}),'stone',rainy);
 const earthMaterial=finishMaterial(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),'stone',rainy);
 return {material,glass,stone,earthMaterial,mineral};
}
export function createSea(rainy){
 const time={value:0};
 const material=new THREE.MeshPhysicalMaterial({color:rainy?0x315563:0x326e77,roughness:rainy?.24:.17,metalness:.08,ior:1.333,clearcoat:.85,clearcoatRoughness:.22,envMapIntensity:1.05});
 material.onBeforeCompile=shader=>{
  shader.uniforms.uSeaTime=time;
  shader.vertexShader='uniform float uSeaTime; varying vec2 vSeaWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 seaWorld=modelMatrix*vec4(position,1.0);
   vSeaWorld=seaWorld.xz;
   transformed.y+=sin(seaWorld.x*.47+seaWorld.z*.31+uSeaTime*.22)*.014+sin(seaWorld.x*.18-seaWorld.z*.62-uSeaTime*.17)*.010;
  `);
  shader.fragmentShader='uniform float uSeaTime; varying vec2 vSeaWorld;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float a=vSeaWorld.x*.47+vSeaWorld.y*.31+uSeaTime*.22;
   float b=vSeaWorld.x*.18-vSeaWorld.y*.62-uSeaTime*.17;
   float softDetail=sin(vSeaWorld.x*3.2+vSeaWorld.y*2.1+sin(vSeaWorld.y*.6)+uSeaTime*.31);
   float micro=sin(vSeaWorld.x*12.7-vSeaWorld.y*9.3+uSeaTime*.65)*sin(vSeaWorld.x*5.1+vSeaWorld.y*7.8-uSeaTime*.43);
   vec2 slope=vec2(cos(a)*.009+cos(b)*.003,cos(a)*.006-cos(b)*.008)+vec2(softDetail*.018+micro*.006,softDetail*.014-micro*.004);
   normal=normalize(mat3(viewMatrix)*normalize(vec3(-slope.x,1.0,-slope.y)));
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.20,1.31,1.15),diffuseColor.rgb*.80,smoothstep(3.7,10.8,vSeaWorld.y));
  `);
 };
 material.customProgramCacheKey=()=> 'axis-smooth-sea-v3';
 return {material,time};
}
