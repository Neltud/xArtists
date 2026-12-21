// Original, self-contained glTF 2.0 authoring. No imported artwork or network.
import {materialColor,luxuryProfile} from './city-luxury.mjs';
export const signatureFamilies=Object.freeze({
 explore:'Mediterranean arcade',create:'East Asian inspired eaves',intelligence:'Geometric observatory',
 finance:'Stepped civic palace',workspace:'Neo-classical civic hall',community:'Garden pavilion'
});
const TAU=Math.PI*2;
const palette=[
 ['Limestone','stone',.78,0],['Polished stone','marble',.28,.05],
 ['Brushed alloy','metal',.30,.82],['Reflective glazing','glass',.14,.12],
 ['Warm timber','wood',.61,0],['Lantern','light',.55,0]
];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export function geometryBuilder(materials){
 const parts=materials.map(()=>({p:[],n:[],i:[]}));
 function face(id,vertices,normal){
  const g=parts[id],base=g.p.length/3,raw=normal||cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])),l=Math.hypot(...raw)||1,n=raw.map(x=>x/l);
  for(const p of vertices){g.p.push(...p);g.n.push(...n)}
  for(let i=1;i<vertices.length-1;i++)g.i.push(base,base+i,base+i+1);
 }
 function box(id,x,y,z,w,h,d){
  if(Math.min(w,h,d)<=0)return;
  const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],top=p=>[p[0],p[1]+h,p[2]],A=top(a),B=top(b),C=top(c),E=top(e);
  for(const v of [[b,a,A,B],[c,b,B,C],[e,c,C,E],[a,e,E,A],[E,C,B,A],[a,b,c,e]])face(id,v);
 }
 function chamfer(id,x,y,z,w,h,d,bevel=Math.min(w,d)*.13,taper=1){
  const a=w/2,b=d/2,r=Math.min(bevel,a*.8,b*.8);
  const corners=[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]];
  const path=(scale,Y)=>corners.map(([u,v])=>[x+u*scale,Y,z+v*scale]);
  const low=path(1,y),high=path(taper,y+h);
  for(let i=0;i<8;i++){const j=(i+1)%8;face(id,[low[j],low[i],high[i],high[j]])}
  face(id,[...high].reverse());face(id,low);
 }
 function frustum(id,x,y,z,r,h,topR=r,n=16,rz=r,topZ=topR){
  for(let i=0;i<n;i++){
   const a=TAU*i/n,b=TAU*(i+1)/n,P=(t,R,Z,Y)=>[x+R*Math.cos(t),Y,z+Z*Math.sin(t)];
   const a0=P(a,r,rz,y),b0=P(b,r,rz,y),a1=P(a,topR,topZ,y+h),b1=P(b,topR,topZ,y+h);
   face(id,[b0,a0,a1,b1]);if(topR>0&&topZ>0)face(id,[[x,y+h,z],b1,a1]);
  }
 }
 function arch(id,x,y,z,r,thick,depth,segments=16){
  for(let i=0;i<segments;i++){
   const a=i*Math.PI/segments,b=(i+1)*Math.PI/segments;
   const P=(R,t,D)=>[x+R*Math.cos(t),y+R*Math.sin(t),z+D];
   const q=[P(r,a,depth/2),P(r,b,depth/2),P(r-thick,b,depth/2),P(r-thick,a,depth/2)],v=[P(r,a,-depth/2),P(r,b,-depth/2),P(r-thick,b,-depth/2),P(r-thick,a,-depth/2)];
   face(id,q);face(id,[...v].reverse());face(id,[q[0],v[0],v[1],q[1]]);face(id,[q[3],q[2],v[2],v[3]]);
  }
 }
 return {parts,materials,face,box,frustum,arch,chamfer};
}
export function roofStyle(shape){
 if(['arena','globe','observatory','fountain','parliament'].includes(shape))return 'dome';
 if(['spire','tower','network'].includes(shape))return 'spire';
 if(['villa','press','campus'].includes(shape))return 'gable';
 if(['bank','exchange','vault','archives'].includes(shape))return 'terraces';
 if(['factory','atelier','billboard'].includes(shape))return 'sawtooth';
 if(shape==='twin')return 'twin';
 if(['market','portal','museum'].includes(shape))return 'canopy';
 return 'penthouse';
}
function museumPavilion(g,w,d,h){
 const {box,chamfer}=g,front=d*.49,inner=d*.36,top=h*.81;
 // A recessed, double-height glazed foyer and stone wings below a single continuous canopy.
 box(0,0,.03,0,w,.27,d);
 for(const side of [-1,1]){
  chamfer(0,side*w*.318,.30,-d*.04,w*.34,top-.30,d*.84,w*.057);
  box(3,side*w*.312,.42,front-.45,w*.095,4.76,.18);
  for(let i=0;i<5;i++){
   const Y=5.1+i*.94;
   box(2,side*w*.323,Y,front-.21,w*.294,.044,.18);
  }
  box(0,side*w*.294,4.79,front-.26,w*.331,.43,.45);
  box(2,side*w*.204,.42,front-.26,.115,3.98,.17);
  box(5,side*w*.198,4.50,front-.14,.13,.115,.11);
 }
 // The interaction span remains empty from ground to head height.
 for(const side of [-1,1])box(3,side*w*.195,3.20,inner,w*.175,top-3.63,.24);
 box(3,0,3.20,inner,w*.205,top-3.63,.24);
 for(let i=-3;i<=3;i++)box(2,i*w*.070,3.16,inner+.14,.053,top-3.51,.10);
 box(2,0,5.75,inner+.17,w*.55,.11,.21);
 box(5,0,3.08,front-.19,w*.41,.05,.058);
 chamfer(0,0,top-.41,-d*.012,w*.982,.65,d*.965,w*.043);
 box(2,0,top+.24,-d*.012,w*.86,.11,d*.86);
 chamfer(3,0,top+.35,-d*.12,w*.48,h-top-.75,d*.47,w*.05);
 box(2,0,h-.40,-d*.12,w*.51,.20,d*.49);
 return g;
}
export function signatureBuilding(b){
 if(!b||typeof b.id!=='string'||![b.w,b.depth,b.height].every(v=>Number.isFinite(v)&&v>=6&&v<=35))throw Error('Invalid building');
 const p=luxuryProfile(b.group),colors=[p.stone,p.floor,p.trim,p.glass,[.38,.26,.17],[.95,.80,.52]],materials=palette.map(([name,kind,roughness,metallic],i)=>({name,kind,color:colors[i],roughness,metallic}));
 if(b.id==='museum') materials[0]={name:'Honed limestone',kind:'limestone',color:[.78,.72,.62],roughness:.76,metallic:0};
 const g=geometryBuilder(materials),{box,frustum,arch,chamfer}=g,w=b.w,d=b.depth,h=b.height,front=d/2-.17,seed=[...b.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7),round=['arena','globe','observatory','fountain','parliament'].includes(b.shape),tower=['spire','tower','network','exchange','command'].includes(b.shape),top=h*(tower?.78:.72),family=b.group;
 if(b.id==='museum')return museumPavilion(g,w,d,h);
 // Preserve original walkable footprint and canonical interaction door.
 box(0,0,.12,0,w,.22,d);
 if(round){frustum(0,0,.34,0,w*.45,top-.34,w*.45,20,d*.45,d*.45)}
 else if(b.shape==='twin'){for(const side of [-1,1])chamfer(0,side*w*.24,.34,0,w*.43,top*(side===1?1:.86)-.34,d*.90);box(2,0,top*.57,0,w*.60,.45,d*.58)}
 else {
  // Articulated footprints: deep setbacks, side wings, stepped towers and
  // offset volumes. The conservative collision envelope and front door stay stable.
  const side=seed%2?1:-1;
  box(0,0,.34,0,w*.92,Math.min(top-.34,3.05),d*.92);
  if(tower){
   chamfer(3,-side*w*.11,3.39,-d*.04,w*.58,top-3.39,d*.80,w*.072);
   box(0,side*w*.27,3.39,-d*.16,w*.33,(top-3.39)*.55,d*.60);
   box(2,-side*w*.38,3.39,0,w*.055,top-3.39,d*.76);
  }else if(['villa','atelier','factory','press','billboard'].includes(b.shape)){
   chamfer(0,-side*w*.18,3.39,0,w*.55,top-3.39,d*.90,w*.075);
   box(0,side*w*.25,3.39,-d*.22,w*.38,(top-3.39)*.70,d*.47);
   box(3,side*w*.23,3.39,d*.19,w*.35,(top-3.39)*.40,d*.32);
  }else{
   chamfer(0,0,3.39,-d*.09,w*.72,top-3.39,d*.74,w*.055);
   for(const s of [-1,1])box(0,s*w*.35,3.39,-d*.18,w*.22,(top-3.39)*.66,d*.56);
   box(1,0,3.39,d*.33,w*.56,(top-3.39)*.44,d*.24);
  }
 }
 // Roof identity follows the building's function, not its district.
 const rise=h-top;
 const roofKind=roofStyle(b.shape);
 if(roofKind==='dome'){
  frustum(1,0,top,0,w*.43,rise*.14,w*.43,20,d*.43,d*.43);
  frustum(0,0,top+rise*.14,0,w*.43,rise*.34,w*.34,20,d*.43,d*.34);
  frustum(2,0,top+rise*.48,0,w*.34,rise*.40,w*.08,20,d*.34,d*.08);
 }else if(roofKind==='spire'){
  frustum(3,0,top,0,w*.34,rise*.58,w*.25,12,d*.34,d*.25);
  frustum(2,0,top+rise*.58,0,w*.25,rise*.42,.035,8,d*.25,.035);
 }else if(roofKind==='gable'){
  const a=[-w*.45,top,-d*.43],b0=[w*.45,top,-d*.43],c=[w*.45,top,d*.43],e=[-w*.45,top,d*.43];
  const r=[-w*.45,top+rise*.80,0],s=[w*.45,top+rise*.80,0];
  g.face(4,[a,r,s,b0]);g.face(4,[e,c,s,r]);g.face(0,[a,e,r]);g.face(0,[b0,s,c]);
 }else if(roofKind==='terraces'){
  for(let i=0;i<3;i++){const scale=1-i*.20;box(i===1?1:0,w*.035*i,top+i*rise/3,0,w*.86*scale,rise/3-.04,d*.80*scale)}
 }else if(roofKind==='sawtooth'){
  for(let i=0;i<3;i++){
   const x=-w*.42+i*w*.28,x1=x+w*.27,z=d*.40,y=top+rise*(.42+i*.18);
   g.face(3,[[x,top,-z],[x,y,-z],[x,y,z],[x,top,z]]);
   g.face(2,[[x,y,-z],[x1,top,-z],[x1,top,z],[x,y,z]]);
   g.face(0,[[x,top,-z],[x1,top,-z],[x,y,-z]]);
   g.face(0,[[x,top,z],[x,y,z],[x1,top,z]]);
  }
 }else if(roofKind==='twin'){
  for(const side of [-1,1]){const y=side===1?top:top*.86;frustum(2,side*w*.24,y,0,w*.18,(h-y)*.77,w*.08,8,d*.34,d*.10)}
 }else if(roofKind==='canopy'){
  box(1,0,top,0,w*.92,.18,d*.90);
  frustum(4,0,top+.18,0,w*.43,rise*.38,w*.29,8,d*.43,d*.29);
  frustum(2,0,top+.18+rise*.38,0,w*.29,rise*.30,w*.17,8,d*.29,d*.17);
 }else{
  box(1,0,top,0,w*.91,.20,d*.88);
  box(3,-w*.12,top+.20,-d*.08,w*.48,rise*.65,d*.54);
  box(2,-w*.12,top+.20+rise*.65,-d*.08,w*.53,.13,d*.58);
 }
 // Facade orders, side glazing, stone bases and light rails. No invented services.
 const columnCount=family==='explore'||family==='workspace'?6:4;
 for(let i=0;i<columnCount;i++){
  const x=(i-(columnCount-1)/2)*w*.82/(columnCount-1);
  if(Math.abs(x)<1.50)continue;
  box(1,x,.34,front,.45,.27,.25);
  frustum(family==='intelligence'?2:1,x,.61,front-.04,.135,Math.min(top-1.0,5.3),.105,10,.135,.105);
  box(2,x,Math.min(top-.39,5.91),front,.39,.14,.26);
 }
 // The decorative glazing is located on the real front plane of each mass.
 if(round){
  for(let y=4.15;y+.72<top;y+=2.22)for(let j=0;j<20;j+=2){
   const a=(j+.16)*TAU/20,b=(j+.84)*TAU/20;
   const q=(t,Y)=>[w*.453*Math.cos(t),Y,d*.453*Math.sin(t)];
   g.face(3,[q(b,y),q(a,y),q(a,y+.68),q(b,y+.68)]);
  }
 }else{
  const side=seed%2?1:-1;
  const villa=['villa','atelier','factory','press','billboard'].includes(b.shape);
  const wings=b.shape==='twin'?[[-w*.24,w*.33,d*.451,top*.86],[w*.24,w*.33,d*.451,top]]:
   tower?[[-side*w*.11,w*.43,d*.361,top]]:
   villa?[[-side*w*.18,w*.39,d*.451,top]]:[[0,w*.61,d*.281,top]];
  for(const [x,span,z,ceiling] of wings){
   for(let y=4.03;y+1.12<ceiling;y+=2.12){
    const cladding= !tower&&!villa&&b.shape!=='twin'&&y<3.39+(top-3.39)*.44 ? d*.451 : z;
    const activeSpan=cladding>z?span*.84:span,bays=span>5?5:3,step=activeSpan/bays;
    box(1,x,y-.12,cladding,activeSpan+.13,.12,.17);
    for(let i=0;i<bays;i++){
     const px=x+(i-(bays-1)/2)*step;
     box(2,px,y,cladding,step*.91,1.10,.07);
     box(3,px,y+.08,cladding+.04,step*.77,.92,.026);
     box(2,px,y+.08,cladding+.06,.048,.92,.025);
    }
    if(tower)box(2,x,y+1.10,cladding+.012,activeSpan+.19,.075,.09);
    // The street sees adjacent elevations too: two recessed bays on each exposed flank.
    const twin=b.shape==='twin',coreW=w*(twin?.215:tower?.29:villa?.275:.36);
    for(const flank of [-1,1]){
     if(twin&&Math.sign(x)!==flank)continue;
     const secondary=!twin&&!tower&&!villa&&y+1<3.39+(top-3.39)*.66;
     const edge=secondary?flank*w*.46:x+flank*coreW;
     const z0=secondary?-d*.18:z-d*(twin||villa?.43:tower?.39:.35);
     for(const offset of [-.11,.12]){
      box(2,edge+flank*.012,y,z0+d*offset,.046,.99,d*.14);
      box(3,edge+flank*.038,y+.07,z0+d*offset,.018,.82,d*.11);
     }
    }
   }
  }
 }
 for(const side of [-1,1]){
  box(2,side*w*.46,.34,front,.17,Math.max(3,top-.65),.23);
  box(5,side*w*.39,3.55,front,.30,.13,.20);
  box(1,side*1.14,.35,front,.28,2.50,.26);
 }
 if(family==='explore'||family==='finance'||family==='workspace')arch(2,0,2.83,front,1.30,.17,.26);
 else box(2,0,2.88,front,2.74,.19,.27);
 box(3,0,.35,front-.05,1.94,2.45,.12);
 box(2,0,2.79,front,.06, .08,.18);
 return g;
}
export function appendSignatureBuilding(mesh,b){
 const g=signatureBuilding(b),start=mesh.p.length,normals=[];
 for(let j=0;j<g.parts.length;j++){
  const part=g.parts[j],mat=g.materials[j],color=materialColor(mat.color,mat.kind);
  for(let k=0;k<part.i.length;k+=3){
   const ids=part.i.slice(k,k+3).map(i=>i*3);
   const v=ids.map(i=>[part.p[i]+b.x,part.p[i+1],part.p[i+2]+b.z]);
   mesh.tri(v[0],v[1],v[2],color);
   for(const i of ids)normals.push(...part.n.slice(i,i+3));
  }
 }
 (mesh.normalOverrides??=[]).push({start,normals:new Float32Array(normals)});
 return normals.length/9;
}
const align=n=>(n+3)&~3;
export function glbWriter(){
 const json={asset:{version:'2.0',generator:'xArtists Signature Collection',copyright:'Original project geometry, no third-party media'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 const arrays=[];let total=0;
 function accessor(array,type,componentType,target,minmax=false){
  const components={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type],index=json.bufferViews.length;
  const view={buffer:0,byteOffset:total,byteLength:array.byteLength};if(target)view.target=target;
  json.bufferViews.push(view);arrays.push(array);total+=align(array.byteLength);
  const a={bufferView:index,componentType,count:array.length/components,type};
  if(minmax){a.min=Array(components).fill(Infinity);a.max=Array(components).fill(-Infinity);for(let i=0;i<array.length;i++){const j=i%components;a.min[j]=Math.min(a.min[j],array[i]);a.max[j]=Math.max(a.max[j],array[i])}}
  json.accessors.push(a);return json.accessors.length-1;
 }
 function finish(){
  json.buffers[0].byteLength=total;
  const ascii=JSON.stringify(json).replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
  const j=Uint8Array.from(ascii,c=>c.charCodeAt(0)),size=align(j.length),bytes=new Uint8Array(28+size+total),d=new DataView(bytes.buffer),bin=20+size;
  for(const [offset,value] of [[0,0x46546c67],[4,2],[8,bytes.length],[12,size],[16,0x4e4f534a],[bin,total],[bin+4,0x004e4942]])d.setUint32(offset,value,true);
  bytes.fill(32,20,bin);bytes.set(j,20);
  arrays.forEach((a,i)=>bytes.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),bin+8+json.bufferViews[i].byteOffset));
  return bytes;
 }
 return {json,accessor,finish};
}
export function exportSignatureBuilding(b){
 const g=signatureBuilding(b),{json,accessor,finish}=glbWriter();
 json.materials=g.materials.map(m=>({name:m.name,pbrMetallicRoughness:{baseColorFactor:[...m.color,1],metallicFactor:m.metallic,roughnessFactor:m.roughness},...(m.kind==='light'?{emissiveFactor:m.color.map(v=>v*.65)}:{})}));
 const primitives=[];
 for(let i=0;i<g.parts.length;i++){
  const part=g.parts[i];if(!part.i.length)continue;if(part.p.length/3>=65536)throw Error('Index budget');
  primitives.push({attributes:{POSITION:accessor(new Float32Array(part.p),'VEC3',5126,34962,true),NORMAL:accessor(new Float32Array(part.n),'VEC3',5126,34962)},indices:accessor(new Uint16Array(part.i),'SCALAR',5123,34963),material:i,mode:4});
 }
 json.meshes.push({name:b.id,primitives});json.nodes.push({name:b.id,mesh:0});json.scenes[0].nodes.push(0);
 return finish();
}
