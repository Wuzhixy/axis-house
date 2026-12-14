import * as THREE from 'three';

export function buildNeighborhood({scene,group,box,cyl,rod,plant,bicycle,ac,glass,C,house,levels,H}){
 function sign(text,w,h,x,y,z,parent,color='#eee5d0',background='#304f50'){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,1024,256);
  ctx.fillStyle=color;ctx.font='500 104px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,132,930);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map:texture,roughness:.7});
  box(w+.12,h+.10,.12,x,y,z-.035,C.darkwood,parent);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);face.position.set(x,y,z+.035);parent.add(face);face.name=text;return face;
 }
 // A continuous cedar surround and a recessed upper screen give the main house a clear silhouette.
 const studio=levels[1];
 for(const x of [-3.43,3.43])box(.16,2.64,.45,x,H+1.35,2.62,C.darkwood,studio);
 box(7.02,.15,.60,0,H+2.63,2.65,C.darkwood,studio);
 for(let i=0;i<9;i++)box(.065,1.71,.20,2.84,H+.43+.855,-2.28+i*.18,C.darkwood,studio);
 // A vertical timber veil wraps the upper side, balancing the horizontal balcony.
 for(let i=0;i<12;i++)box(.13,2.16,.065,3.49,H*2+1.36,-2.35+i*.17,C.wood,levels[2]);
 box(.28,.14,2.22,3.49,H*2+2.49,-1.40,C.wood,levels[2]);
 sign('AXIS  BOOKS & CAFÉ',3.5,.43,.45,2.72,3.06,levels[0]);
 rod([-3.27,2.19,2.80],[-3.27,2.19,3.40],.025,C.ink,levels[0]);
 sign('BOOKS',.86,.32,-3.27,1.93,3.37,levels[0]);
 // Low village buildings leave the three-storey house as the tallest landmark.
 const shop=group(6.50,.44,-1.55);shop.name='Seaside convenience store';
 box(4.50,.16,3.45,0,.08,0,C.concrete,shop);
 box(4.22,2.05,.20,0,1.18,-1.46,0xe2ded0,shop);
 for(const x of [-2.02,2.02])box(.19,2.05,2.95,x,1.18,0,0xe2ded0,shop);
 box(4.36,.19,3.37,0,2.26,0,0xd4d4c7,shop);
 box(4.08,.36,.12,0,.34,1.47,0x556e6a,shop);
 box(4.08,1.38,.018,0,1.22,1.47,glass,shop);
 for(const x of [-2,-.65,.65,2])box(.065,1.64,.10,x,1.16,1.52,C.ink,shop);
 box(4.37,.42,.22,0,2.00,1.60,0x336c71,shop);
 sign('UMI  MART',3.45,.32,0,2.00,1.735,shop,'#fff4d7','#336c71');
 box(4.6,.09,.67,0,2.30,1.54,0x536d6b,shop);
 for(const x of [-1.3,1.25]){
  for(let k=0;k<3;k++){
   box(.94,.065,.38,x,.58+k*.44,-.55,C.wood,shop);
   for(let j=0;j<6;j++)box(.105,.23,.17,x-.36+j*.14,.72+k*.44,-.51,[0xb77251,0xd8c28b,0x769e98][j%3],shop);
  }
 }
 box(.66,.78,.58,1.32,.58,.95,C.wood,shop);
 box(.18,.14,.16,1.32,1.03,.94,C.ink,shop);
 for(const x of [-1.35,-.68]){box(.49,.37,.46,x,.35,1.97,C.wood,shop);for(let j=0;j<3;j++)cyl(.065,.065,.09,x-.14+j*.14,.58,1.97,0xbfc47a,shop);}
 plant(2.08,.17,1.92,.85,shop);ac(7.1,1.05,-3.23);
 bicycle(8.94,.46,-.10,Math.PI/2);
 // A compact plaster-and-timber home, with a pitched metal roof and small front porch.
 const home=group(6.38,.44,-6.24);home.name='Neighbor house and porch';
 box(3.88,.18,3.30,0,.09,0,C.concrete,home);
 box(3.55,2.62,2.92,0,1.48,0,0xd8cdb6,home);
 for(const x of [-.97,.97]){
  box(.99,1.03,.06,x,1.73,1.49,C.darkwood,home);
  box(.86,.9,.02,x,1.73,1.529,0x859b9b,home);
  box(.035,.9,.03,x,1.73,1.55,C.cream,home);
 }
 box(.78,1.73,.08,-.36,1.05,1.49,C.darkwood,home);
 for(let i=0;i<6;i++)box(.046,1.5,.035,-.66+i*.12,1.08,1.55,C.wood,home);
 for(const direction of [-1,1]){
  const roof=box(2.21,.12,3.50,direction*.93,3.02,0,0x586f76,home);roof.rotation.z=-direction*.36;
  for(let j=0;j<14;j++){const seam=box(2.22,.022,.02,direction*.93,3.09,-1.62+j*.25,C.ink,home);seam.rotation.z=-direction*.36;}
 }
 const gableShape=new THREE.Shape();gableShape.moveTo(-1.78,2.79);gableShape.lineTo(1.78,2.79);gableShape.lineTo(0,3.40);gableShape.closePath();
 for(const z of [-1.46,1.46]){const gable=new THREE.Mesh(new THREE.ShapeGeometry(gableShape),new THREE.MeshStandardMaterial({color:0xd8cdb6,side:THREE.DoubleSide}));gable.position.z=z;home.add(gable);}
 box(.14,.12,3.57,0,3.46,0,C.ink,home);
 box(2.02,.12,.82,-.36,2.19,1.73,C.wood,home);
 for(const x of [-1.22,.5])box(.065,1.96,.065,x,1.15,2.03,C.darkwood,home);
 box(2.02,.17,.82,-.36,.26,1.73,C.wood,home);
 plant(1.31,.18,1.89,.9,home);
 ac(8.25,1.0,-6.8);
 // A paved lane reaches both shop doors and the station's open southern end.
 box(1.05,.035,7.6,9.37,.46,-3.0,0xbcbdaa);
 box(6.4,.04,.88,6.38,.46,-3.76,0xc9c6b3);
 sign('UMI STATION',1.95,.37,10.51,2.11,-4.25,scene);
 for(const x of [9.5,11.3])rod([x,.45,-4.26],[x,2.40,-4.26],.03,C.ink,scene);
 for(const x of [9.70,10.08,10.46])box(.07,.035,.55,x,.49,-.17,0xdac781);
}
