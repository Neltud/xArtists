// First-party GLB 2.0 models. Deterministic, no external files or runtime fetch.
// This intentionally supports only the closed, generated asset profile below.
export const cityAssetIds=Object.freeze(['orbit','globe','spire','scanner','press'])
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const violet=[.64,.35,.92],gold=[.92,.68,.32],cyan=[.24,.79,.91],dark=[.16,.19,.28],silver=[.70,.76,.82]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const sub=(a,b)=>a.map((x,i)=>x-b[i])
function surface(g,fn,uCount,vCount,color){
 const base=g.p.length/3,eps=.0001
 for(let j=0;j<=vCount;j++)for(let i=0;i<=uCount;i++){
  const u=i/uCount,v=j/vCount,p=fn(u,v),n=cross(sub(fn(u+eps,v),fn(u-eps,v)),sub(fn(u,v+eps),fn(u,v-eps))),l=Math.hypot(...n)||1
  g.p.push(...p);g.n.push(...n.map(x=>x/l));g.c.push(...color)
 }
 for(let j=0;j<vCount;j++)for(let i=0;i<uCount;i++){
  const a=base+j*(uCount+1)+i,b=a+1,c=a+uCount+1,d=c+1
  g.i.push(a,b,d,a,d,c)
 }
}
function torus(g,{y=.5,R=.32,r=.055,tilt=0,turn=0,color=gold,segments=40}={}){
 const ct=Math.cos(tilt),st=Math.sin(tilt),co=Math.cos(turn),si=Math.sin(turn)
 surface(g,(u,v)=>{const a=u*TAU,b=v*TAU,x=(R+r*Math.cos(b))*Math.cos(a),z=(R+r*Math.cos(b))*Math.sin(a),yy=-r*Math.sin(b),Y=yy*ct-z*st,Z=yy*st+z*ct;return [x*co+Z*si,y+Y,Z*co-x*si]},segments,12,color)
}
function lathe(g,profile,color,n=40){
 for(let k=1;k<profile.length;k++){
  const [r0,y0]=profile[k-1],[r1,y1]=profile[k]
  surface(g,(u,v)=>{const a=u*TAU,r=r0+(r1-r0)*v;return [r*Math.cos(a),y0+(y1-y0)*v,-r*Math.sin(a)]},n,1,color)
 }
}
function sphere(g,y,r,color){
 surface(g,(u,v)=>{const a=u*TAU,b=.001+(Math.PI-.002)*v;return [r*Math.sin(b)*Math.cos(a),y+r*Math.cos(b),r*Math.sin(b)*Math.sin(a)]},40,24,color)
}
function geometry(id){
 const g={p:[],n:[],c:[],i:[]}
 const plinth=()=>lathe(g,[[.001,.005],[.30,.005],[.34,.04],[.34,.09],[.29,.12],[.001,.12]],dark)
 plinth()
 if(id==='orbit'){
  for(let i=0;i<3;i++)torus(g,{y:.51,R:.33,r:.045,tilt:Math.PI/2,turn:i*Math.PI/3,color:[violet,gold,cyan][i]})
  sphere(g,.51,.105,silver)
 }else if(id==='globe'){
  sphere(g,.51,.30,cyan);for(let i=0;i<3;i++)torus(g,{y:.51,R:.32,r:.013,tilt:Math.PI/2,turn:i*Math.PI/3,color:silver})
  torus(g,{y:.51,R:.33,r:.018,color:gold})
 }else if(id==='spire'){
  lathe(g,[[.26,.12],[.24,.21],[.16,.43],[.19,.58],[.09,.86],[.015,.96]],silver,48)
  for(let i=0;i<4;i++)torus(g,{y:.2+i*.15,R:.25-i*.036,r:.025,color:i%2?gold:violet})
 }else if(id==='scanner'){
  torus(g,{y:.50,R:.33,r:.075,tilt:Math.PI/2,color:silver})
  torus(g,{y:.50,R:.325,r:.025,tilt:Math.PI/2,turn:.24,color:cyan})
  lathe(g,[[.19,.13],[.15,.22],[.19,.27],[.001,.27]],dark)
  sphere(g,.50,.085,violet)
 }else if(id==='press'){
  lathe(g,[[.22,.12],[.24,.15],[.24,.26],[.18,.28],[.18,.70],[.25,.72],[.25,.83],[.001,.85]],silver,32)
  for(let i=0;i<5;i++)torus(g,{y:.32+i*.08,R:.18,r:.023,color:i%2?cyan:dark})
  torus(g,{y:.84,R:.20,r:.035,color:gold})
 }else throw Error('Unknown city asset')
 return g
}
function bounds(a){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++){const j=i%3;min[j]=Math.min(min[j],a[i]);max[j]=Math.max(max[j],a[i])}return {min,max}}
const align=n=>(n+3)&~3
export function buildCityAsset(id){
 const g=geometry(id),p=new Float32Array(g.p),n=new Float32Array(g.n),c=new Float32Array(g.c),i=new Uint16Array(g.i)
 if(p.length/3>=65536)throw Error('Asset exceeds index limit')
 const arrays=[p,n,c,i],views=[];let total=0
 for(const [k,a] of arrays.entries()){views.push({buffer:0,byteOffset:total,byteLength:a.byteLength,target:k===3?34963:34962});total+=align(a.byteLength)}
 const json={asset:{version:'2.0',generator:'xArtists ART HUNTER original parametric assets',copyright:'Original xArtists project geometry; no third-party media'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:id,mesh:0}],meshes:[{name:id,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0,mode:4}]}],materials:[{name:'Brushed ceramic and alloy',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:.35,roughnessFactor:.48}}],buffers:[{byteLength:total}],bufferViews:views,accessors:[{bufferView:0,componentType:5126,count:p.length/3,type:'VEC3',...bounds(p)},{bufferView:1,componentType:5126,count:p.length/3,type:'VEC3'},{bufferView:2,componentType:5126,count:p.length/3,type:'VEC3'},{bufferView:3,componentType:5123,count:i.length,type:'SCALAR'}]}
 const encoded=new TextEncoder().encode(JSON.stringify(json)),size=align(encoded.length),bytes=new Uint8Array(12+8+size+8+total),dv=new DataView(bytes.buffer)
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,bytes.length,true);dv.setUint32(12,size,true);dv.setUint32(16,0x4e4f534a,true)
 bytes.fill(32,20,20+size);bytes.set(encoded,20)
 const bin=20+size;dv.setUint32(bin,total,true);dv.setUint32(bin+4,0x004e4942,true)
 arrays.forEach((a,k)=>bytes.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),bin+8+views[k].byteOffset))
 return bytes
}
export function decodeCityAsset(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<32||bytes.length>2*1024*1024)throw Error('Invalid GLB size')
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u=o=>d.getUint32(o,true)
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==bytes.length||u(16)!==0x4e4f534a)throw Error('Invalid GLB header')
 const end=20+u(12);if(end+8>bytes.length||end%4||u(end+4)!==0x004e4942||end+8+u(end)!==bytes.length)throw Error('Invalid GLB chunks')
 const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,end))),pr=j.meshes?.[0]?.primitives?.[0]
 if(j.asset?.version!=='2.0'||j.buffers?.length!==1||j.buffers[0].uri||j.buffers[0].byteLength!==u(end)||pr?.mode!==4||j.meshes.length!==1||j.nodes?.length!==1||j.skins||j.animations)throw Error('Unsupported asset profile')
 function read(index,component,type,components){
  const a=j.accessors?.[index],v=j.bufferViews?.[a?.bufferView],width=component===5126?4:2
  if(!a||!v||a.componentType!==component||a.type!==type||a.sparse||a.byteOffset||v.byteStride||v.buffer!==0||!Number.isInteger(a.count)||a.count<=0||!Number.isInteger(v.byteOffset)||v.byteOffset<0||v.byteOffset%width||v.byteLength!==a.count*components*width||v.byteOffset+v.byteLength>u(end))throw Error('Invalid accessor')
  const arr=new (component===5126?Float32Array:Uint16Array)(a.count*components)
  const offset=end+8+v.byteOffset
  for(let i=0;i<arr.length;i++)arr[i]=component===5126?d.getFloat32(offset+i*width,true):d.getUint16(offset+i*width,true)
  return arr
 }
 const p=read(pr.attributes.POSITION,5126,'VEC3',3),n=read(pr.attributes.NORMAL,5126,'VEC3',3),c=read(pr.attributes.COLOR_0,5126,'VEC3',3),i=read(pr.indices,5123,'SCALAR',1)
 if(p.length!==n.length||p.length!==c.length||i.length%3||i.some(x=>x>=p.length/3)||p.some(x=>!Number.isFinite(x)||Math.abs(x)>1)||n.some(x=>!Number.isFinite(x)||Math.abs(x)>1.00001)||c.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('Invalid geometry')
 return {p,n,c,i}
}
const cache=new Map()
export function appendCityAsset(mesh,id,x,y,z,scale){
 if(![x,y,z,scale].every(Number.isFinite)||scale<=0||scale>3)throw Error('Invalid asset placement')
 if(!cache.has(id))cache.set(id,decodeCityAsset(buildCityAsset(id)))
 const g=cache.get(id),start=mesh.p.length,normals=new Float32Array(g.i.length*3)
 for(let k=0;k<g.i.length;k++){const a=g.i[k]*3;mesh.p.push(x+g.p[a]*scale,y+g.p[a+1]*scale,z+g.p[a+2]*scale);mesh.c.push(g.c[a],g.c[a+1],g.c[a+2]);normals.set(g.n.subarray(a,a+3),k*3)}
 ;(mesh.normalOverrides??=[]).push({start,normals})
 return g.i.length/3
}

const objectAssets=Object.freeze({sculpture:'orbit',vitrine:'orbit',globe:'globe',model:'spire',scanner:'scanner',press:'press'})
export const cityAssetForKind=kind=>Object.hasOwn(objectAssets,kind)?objectAssets[kind]:null
export const cityAssetScale=object=>Math.min(object.w,object.d,1.25)*.85
