import * as THREE from 'three';
import {finishMaterial} from './material-detail.js';

export function createStoreys(house){
 const specs=[
  {name:'Garden café plinth',x:0,z:0,sx:1,sz:1},
  {name:'Offset cedar studio',x:-.20,z:0,sx:.95,sz:.88},
  {name:'Setback white living pavilion',x:.64,z:-.56,sx:.73,sz:.76},
  {name:'Upper roof garden',x:.64,z:-.56,sx:.73,sz:.76}
 ];
 return specs.map(s=>{const g=new THREE.Group();g.name=s.name;g.position.set(s.x,0,s.z);g.scale.set(s.sx,1,s.sz);house.add(g);return g;});
}

// Deep timber reveals and unequal bays give each storey its own rhythm.
export function frontWall({floor,H,house,box,rod,glass,C}) {
 const y=floor*H;
 const bays=floor===0
  ? [{l:-3.3,r:-1.55,x:-2.42,w:1.12,b:.14,h:2.12,door:true},{l:-1.55,r:1.56,x:.02,w:2.50,b:.48,h:1.61},{l:1.56,r:3.3,x:2.42,w:1.05,b:.63,h:1.46}]
  : floor===1
  ? [{l:-3.3,r:-.48,x:-1.98,w:1.74,b:.43,h:1.72},{l:-.48,r:3.3,x:1.27,w:2.12,b:.87,h:1.36}]
  : [{l:-3.3,r:.94,x:-1.12,w:2.34,b:.20,h:1.93},{l:.94,r:3.3,x:2.10,w:.81,b:.55,h:1.72}];
 for(const b of bays){
  const color=floor===0?(b.door?C.darkwood:0xd4decb):floor===1?(b.l>-.5?C.wood:0xe4e3d3):0xece7d7;
  const left=b.x-b.w/2,right=b.x+b.w/2;
  box(left-b.l,2.45,.28,(b.l+left)/2,y+1.355,2.55,color,house);
  box(b.r-right,2.45,.28,(b.r+right)/2,y+1.355,2.55,color,house);
  if(b.b>.14)box(b.w,b.b-.14,.28,b.x,y+(.14+b.b)/2,2.55,color,house);
  box(b.w,2.58-b.b-b.h,.28,b.x,y+(b.b+b.h+2.58)/2,2.55,color,house);
  box(b.w-.085,b.h-.07,.02,b.x,y+b.b+b.h/2,2.574,glass,house);
  for(const sign of [-1,1])box(.085,b.h+.12,.24,b.x+sign*b.w/2,y+b.b+b.h/2,2.66,C.darkwood,house);
  for(const yy of [b.b,b.b+b.h])box(b.w+.17,.08,.27,b.x,y+yy,2.67,C.wood,house);
  if(b.door){
   box(b.w-.10,.39,.08,b.x,y+.34,2.67,C.wood,house);
   box(b.w,.05,.075,b.x,y+1.67,2.71,C.darkwood,house);
   rod([b.x+.39,y+.90,2.76],[b.x+.39,y+1.23,2.76],.019,C.ink,house);
  }else{
   const partitions=floor===0?Math.ceil(b.w/.85):2;
   for(let i=1;i<partitions;i++)box(.045,b.h,.10,b.x-b.w/2+b.w*i/partitions,y+b.b+b.h/2,2.72,C.darkwood,house);
   if(floor===0)box(b.w,.04,.10,b.x,y+b.b+b.h*.69,2.71,C.darkwood,house);
   box(b.w+.28,.09,.40,b.x,y+b.b-.055,2.71,C.concrete,house);
  }
 }
 // Fine timber boards below the café display, plus a narrow projecting upstairs bay.
 if(floor===0)for(let i=0;i<22;i++)box(.084,.39,.05,-1.20+i*.114,y+.31,2.71,C.wood,house);
 if(floor===2){
  rod([-.17,y+.88,2.77],[-.17,y+1.16,2.77],.017,C.ink,house);
  for(const x of [1.59,2.61])box(.14,1.98,.38,x,y+1.39,2.74,C.wood,house);
  for(const yy of [.40,2.38])box(1.16,.13,.43,2.10,y+yy,2.78,C.wood,house);
 }
 return bays;
}

export function sideWall({floor,H,house,box,glass,C}){
 const y=floor*H;
 const bays=floor===0
  ?[{l:-2.6,r:-.72,z:-1.65,w:1.05,b:.67,h:1.36},{l:-.72,r:1.14,z:.16,w:1.09,b:.70,h:1.40},{l:1.14,r:2.6,z:1.86,w:.81,b:.71,h:1.42}]
  :floor===1
  ?[{l:-2.6,r:.32,z:-1.16,w:1.34,b:.73,h:1.58},{l:.32,r:2.6,z:1.38,w:.69,b:.46,h:1.89}]
  :[{l:-2.6,r:2.6,z:-.05,w:2.69,b:1.01,h:1.06}];
 const color=floor===1?C.wood:floor===0?0xc5d1bf:0xece7d7;
 for(const b of bays){
  const left=b.z-b.w/2,right=b.z+b.w/2;
  box(.28,2.45,left-b.l,3.25,y+1.355,(left+b.l)/2,color,house);
  box(.28,2.45,b.r-right,3.25,y+1.355,(right+b.r)/2,color,house);
  box(.28,b.b-.14,b.w,3.25,y+(.14+b.b)/2,b.z,color,house);
  box(.28,2.58-b.b-b.h,b.w,3.25,y+(b.b+b.h+2.58)/2,b.z,color,house);
  box(.02,b.h-.07,b.w-.07,3.277,y+b.b+b.h/2,b.z,glass,house);
  for(const sign of [-1,1])box(.28,b.h+.11,.085,3.38,y+b.b+b.h/2,b.z+sign*b.w/2,C.darkwood,house);
  for(const yy of [b.b,b.b+b.h])box(.31,.085,b.w+.17,3.39,y+yy,b.z,C.wood,house);
  box(.43,.09,b.w+.24,3.39,y+b.b-.08,b.z,C.concrete,house);
  if(b.w>1.2)box(.12,b.h,.045,3.42,y+b.b+b.h/2,b.z+.27,C.darkwood,house);
 }
 if(floor===1){
  for(let i=0;i<38;i++)box(.029,.42,.025,3.405,y+.35,-2.5+i*.134,C.darkwood,house);
 }
}

export function dressHouse({house,levels,group,box,cyl,rod,plant,C,H,surfaces,foliage}){
 const building=house;house=levels[0];
 const material=surfaces.material;
 let seed=521;
 const rand=(a,b)=>{seed=(seed*1664525+1013904223)>>>0;return a+(b-a)*(seed/4294967296);};
 const leafGeometry=new THREE.SphereGeometry(1,5,3);
 const leaves=[];
 function leaf(x,y,z,s,color=0x6c8952){leaves.push({x,y,z,s,color,a:rand(0,6.28),parent:house});}
 function planter(x,y,z,w,d=.44){
  box(w,.34,d,x,y+.17,z,0xdee0ca,house);
  box(w-.10,.025,d-.08,x,y+.345,z,0x4c5942,house);
  box(w+.05,.045,d+.03,x,y+.35,z,0xeee8d3,house);
  for(let i=0;i<Math.ceil(w*17);i++){
   const xx=x+rand(-w*.45,w*.45),zz=z+rand(-d*.37,d*.37),h=rand(.18,.52);
   rod([xx,y+.35,zz],[xx+.03,y+.35+h,zz],.008,0x72825a,house);
   for(let k=0;k<5;k++)leaf(xx+rand(-.12,.12),y+.35+h*k/5,zz+rand(-.12,.12),rand(.07,.13),[0x557348,0x7f9b58,0x9cad6c][i%3]);
  }
 }
 function vine(x,y,z,length,alongSide=false){
  let last=[x,y,z];
  for(let i=1;i<=Math.ceil(length/.11);i++){
   const t=i/Math.ceil(length/.11),p=[x+Math.sin(t*8)*.09,y-t*length,z+Math.sin(t*5)*.07];
   rod(last,p,.009,0x727b4c,house);last=p;
   for(let j=0;j<4;j++)leaf(p[0]+rand(-.13,.13),p[1]+rand(-.08,.08),p[2]+rand(-.13,.13),rand(.055,.11),[0x63874c,0x9eb36c,0x7b9958][i%3]);
  }
 }
 function balcony(x,y,z,w,d){
  box(w+.20,.14,d,x,y,z,0xc2c7b6,house);
  for(let i=0;i<Math.ceil(w/.14);i++)box(.12,.035,d-.06,x-w/2+.07+i*.14,y+.086,z,C.wood,house);
  const edge=z+d/2;
  for(let i=0;i<=Math.ceil(w/.23);i++)rod([x-w/2+i*w/Math.ceil(w/.23),y+.1,edge],[x-w/2+i*w/Math.ceil(w/.23),y+.86,edge],.019,C.ink,house);
  rod([x-w/2-.02,y+.88,edge],[x+w/2+.02,y+.88,edge],.029,C.wood,house);
  for(const sign of [-1,1])rod([x+sign*w/2,y+.88,edge],[x+sign*w/2,y+.88,z-d/2],.025,C.wood,house);
 }
 // The café has a curved, sewn canvas awning in butter yellow and linen stripes.
 const awning=group(0,0,0,house);awning.name='Striped café canvas awning';
 const width=5.08,start=-1.53,stripes=20;
 const fabrics=[0xd8b34e,0xeee6c9].map(color=>finishMaterial(new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:1}),'cloth'));
 for(let i=0;i<stripes;i++){
  const pos=[],indices=[],x1=start+i*width/stripes,x2=x1+width/stripes;
  for(let j=0;j<=10;j++){
   const t=j/10,y=2.57-.14*t-.27*t*t,z=2.66+t*1.22;
   pos.push(x1,y,z,x2,y,z);
   if(j<10){const k=j*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const canvas=fabrics[i%2];
  const strip=new THREE.Mesh(geometry,canvas);strip.castShadow=strip.receiveShadow=true;awning.add(strip);
  // Scalloped valance, cut from the same cloth rather than a heavy box edge.
  const p=[];for(let j=0;j<=8;j++){const t=j/8;p.push(x1+t*(x2-x1),2.165,3.882,x1+t*(x2-x1),2.02-Math.sin(t*Math.PI)*.065,3.889);}
  const idx=[];for(let j=0;j<8;j++){const k=j*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
  const vg=new THREE.BufferGeometry();vg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));vg.setIndex(idx);vg.computeVertexNormals();const valance=new THREE.Mesh(vg,canvas);valance.castShadow=true;awning.add(valance);
 }
 box(6.75,.20,.24,0,2.40,2.65,0x829356,house);
 box(1.60,.10,.92,-2.50,2.52,2.93,C.darkwood,house);
 for(const x of [-1.50,3.53])rod([x,1.63,2.62],[x,2.17,3.82],.025,C.ink,house);
 for(const x of [-2.8,1.05]){box(.08,.18,.15,x,2.09,2.85,0x485c52,house);cyl(.07,.15,.10,x,2.00,2.94,C.darkwood,house);}
 // The studio's planted balcony sits in front of a recessed timber-framed opening.
 house=levels[1];
 balcony(-1.94,H+.15,3.09,2.44,1.00);
 planter(-1.91,H+.27,3.42,2.12,.32);
 planter(1.26,H+.80,2.87,2.29,.41);
 for(const [x,y,z,length] of [[-2.73,3.35,3.64,.76],[-1.21,3.4,3.63,.40],[.48,3.92,3.10,.58],[2.14,3.97,3.10,.91]])vine(x,y,z,length);
 // A deep cedar frame projects beyond the studio wall and shades its recessed glazing.
 for(const x of [-.05,2.58])box(.17,1.96,.72,x,H+1.49,2.83,C.darkwood,house);
 for(const y of [H+.52,H+2.45])box(2.80,.15,.74,1.27,y,2.83,C.darkwood,house);
 for(let i=0;i<14;i++)box(.032,.12,.68,.04+i*.187,H+2.34,2.83,C.wood,house);
 // Left-hand screened outdoor room, a tall bamboo planter, and climbing greenery.
 box(.91,.17,2.76,-3.65,H+.15,-.65,C.concrete,house);
 for(let i=0;i<20;i++)box(.88,.05,.118,-3.65,H+.26,-1.91+i*.134,C.wood,house);
 for(let i=0;i<15;i++)box(.07,.92,.05,-4.04,H+.75,-1.95+i*.19,C.wood,house);
 planter(-3.70,H+.28,-.48,.65,1.76);
 for(let i=0;i<14;i++){
  const x=-3.69+rand(-.20,.20),z=-.50+rand(-.67,.67),base=H+.66,h=rand(3.25,4.65),tip=x+rand(-.35,.22);
  rod([x,base,z],[tip,base+h,z+.09],.018,0x839157,house);
  for(let j=0;j<9;j++){
   const y=base+h*(.48+j*.057),bx=THREE.MathUtils.lerp(x,tip,(y-base)/h),reach=rand(.20,.51)*(j%2?1:-1);
   rod([bx,y,z],[bx+reach,y+.12,z+.08],.009,0x748d50,house);
   for(let k=0;k<6;k++)leaf(bx+reach*k/6,y+.12+rand(-.05,.12),z+rand(-.15,.17),rand(.07,.12),j%2?0x96aa61:0x6a8549);
  }
 }
 // The smaller third storey leaves a real L-shaped garden on the studio roof.
 house=building;
 const terraceY=H*2+.12;
 // Separate strips surround the living pavilion without covering its interior floor.
 for(let x=-3.35;x<-1.87;x+=.14)box(.12,.065,4.70,x,terraceY,.01,C.wood,house);
 for(let x=-1.76;x<3.09;x+=.14)box(.12,.065,.83,x,terraceY,1.97,C.wood,house);
 for(let z=-2.22;z<2.40;z+=.32)rod([-3.43,terraceY,z],[-3.43,terraceY+.83,z],.021,C.ink,house);
 rod([-3.43,terraceY+.86,-2.25],[-3.43,terraceY+.86,2.39],.032,C.wood,house);
 for(let x=-3.40;x<3.04;x+=.34)rod([x,terraceY,2.42],[x,terraceY+.83,2.42],.021,C.ink,house);
 rod([-3.43,terraceY+.86,2.42],[3.04,terraceY+.86,2.42],.032,C.wood,house);
 // Planters gather at the corners, leaving clear views across the central terrace.
 planter(-2.92,terraceY+.03,-1.63,.57,1.18);
 planter(-2.76,terraceY+.04,2.14,1.23,.40);
 planter(2.24,terraceY+.04,2.13,1.18,.40);
 for(const [x,z,len] of [[-3.26,2.42,.88],[-2.45,2.43,.56],[1.90,2.42,.73],[2.69,2.42,1.14]])vine(x,terraceY+.66,z,len);
 // A low side pergola makes the two roof levels visibly different in silhouette.
 for(const x of [-3.30,-1.85])for(const z of [-1.53,.20])rod([x,terraceY,z],[x,terraceY+1.67,z],.039,C.darkwood,house);
 for(let i=0;i<12;i++)box(1.72,.085,.083,-2.57,terraceY+1.74,-1.62+i*.174,C.wood,house);
 for(const x of [-3.29,-1.86])box(.07,.10,2.09,x,terraceY+1.66,-.66,C.darkwood,house);
 box(.53,.11,1.09,-2.72,terraceY+.48,-.49,C.wood,house);
 box(.065,.43,1.09,-2.97,terraceY+.74,-.49,C.wood,house);
 for(const z of [-.89,-.10])box(.34,.41,.05,-2.72,terraceY+.23,z,C.ink,house);
 // A slender concrete chimney/stair spine ties the offset volumes back to the ground.
 box(.37,8.20,.38,3.27,4.12,-2.38,C.concrete,house);
 box(.53,.13,.54,3.27,8.28,-2.38,0xb0b9aa,house);
 // Cantilevered white roof trim is intentionally deeper on the side facing the sea.
 house=levels[2];
 box(.19,.20,5.60,3.41,H*3+.015,.02,0xece7d7,house);
 box(6.96,.20,.32,.04,H*3+.015,2.70,0xece7d7,house);
 // Roof garden rims are intentionally asymmetrical, framing the telescope and open deck.
 house=levels[3];
 const ry=H*3+.15;
 planter(-1.36,ry+.05,-2.40,3.12,.43);
 planter(-2.86,ry+.04,.14,.43,3.8);
 planter(.14,ry+.07,2.54,2.42,.42);
 planter(3.20,ry+.06,-.79,.43,2.50);
 for(const [x,z,len] of [[-.9,2.82,.88],[.07,2.82,1.22],[.68,2.82,.62],[1.23,2.82,.96],[3.44,-.58,1.36],[3.44,-1.62,.77],[-3.12,.3,1.4],[-3.1,1.31,.86]])vine(x,ry+.62,z,len);
 // A light triangular roof sail recalls the planted rooftop in the references.
 const anchors=[new THREE.Vector3(-3.05,ry+2.05,-2.19),new THREE.Vector3(.20,ry+1.68,-2.13),new THREE.Vector3(-2.85,ry+1.83,.70)];
 for(const p of anchors)rod([p.x,ry,p.z],[p.x,p.y+.09,p.z],.024,C.ink,house);
 const vertices=[],faces=[],rows=12;
 const rowStart=i=>i*(rows+1)-i*(i-1)/2;
 for(let i=0;i<=rows;i++)for(let j=0;j<=rows-i;j++){
  const a=i/rows,b=j/rows,c=1-a-b,p=anchors[0].clone().multiplyScalar(c).addScaledVector(anchors[1],a).addScaledVector(anchors[2],b);p.y-=.32*Math.sin(Math.PI*a)*Math.sin(Math.PI*b)*Math.sin(Math.PI*c);vertices.push(p.x,p.y,p.z);
 }
 for(let i=0;i<rows;i++)for(let j=0;j<rows-i;j++){
  const a=rowStart(i)+j,b=rowStart(i+1)+j;faces.push(a,b,a+1);if(j<rows-i-1)faces.push(a+1,b,b+1);
 }
 const sailGeo=new THREE.BufferGeometry();sailGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));sailGeo.setIndex(faces);sailGeo.computeVertexNormals();
 const sail=new THREE.Mesh(sailGeo,finishMaterial(new THREE.MeshStandardMaterial({color:0xd3d0b4,roughness:1,side:THREE.DoubleSide}),'cloth'));sail.castShadow=sail.receiveShadow=true;house.add(sail);
 // One instanced foliage draw keeps hundreds of façade plants affordable to orbit.
 const ivyMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.93});
 const byParent=new Map(),dummy=new THREE.Object3D();
 for(const l of leaves){if(!byParent.has(l.parent))byParent.set(l.parent,[]);byParent.get(l.parent).push(l);}
 for(const [parent,list] of byParent){
  const ivy=new THREE.InstancedMesh(leafGeometry,ivyMat,list.length);
  for(let i=0;i<list.length;i++){
   const l=list[i];dummy.position.set(l.x,l.y,l.z);dummy.rotation.set(rand(-1,1),l.a,rand(-1,1));dummy.scale.set(l.s,.40*l.s,l.s*1.75);dummy.updateMatrix();ivy.setMatrixAt(i,dummy.matrix);ivy.setColorAt(i,new THREE.Color(l.color));
  }
  ivy.castShadow=ivy.receiveShadow=true;ivy.computeBoundingSphere();parent.add(ivy);
 }
 return {awning,plantCount:leaves.length};
}
