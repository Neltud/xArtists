// Deterministic, free procedural preview; no wallet, GPU lease, or AI generation.
export function roomSpec(input={}) {
  const num=(v,d,min,max)=>{v=Number(v);return Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):d};
  return {width:num(input.width??10,10,6,24),depth:num(input.depth??12,12,6,24),height:num(input.height??4,4,3,7),theme:["violet","ivory","industrial"].includes(input.theme)?input.theme:"violet",slots:num(input.slots??6,6,2,12)};
}
const palettes={violet:{wall:[.24,.19,.34],floor:[.17,.16,.23],art:[.64,.32,.94],trim:[.8,.72,1]},ivory:{wall:[.85,.82,.76],floor:[.48,.41,.35],art:[.23,.38,.55],trim:[.94,.85,.66]},industrial:{wall:[.31,.35,.37],floor:[.17,.2,.22],art:[.8,.44,.17],trim:[.78,.82,.84]}};
export function buildRoom(input){
 const spec=roomSpec(input),{width:w,depth:d,height:h,slots}=spec,p=palettes[spec.theme],positions=[],colors=[];
 function box(x,y,z,a,b,c,rgb){
  const v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
  const shade=[.78,.93,.72,.84,.55,1];
  faces.forEach((face,i)=>{for(const n of [0,1,2,0,2,3]){const q=v[face[n]];positions.push(x+q[0]*a/2,y+q[1]*b/2,z+q[2]*c/2);colors.push(...rgb.map(v=>v*shade[i]))}})
 }
 box(0,-.12,0,w,.24,d,p.floor);box(0,h/2,-d/2,w,h,.2,p.wall);box(-w/2,h/2,0,.2,h,d,p.wall);
 box(0,.12,-d/2+.15,w,.23,.1,p.trim);box(-w/2+.15,.12,0,.1,.23,d,p.trim);
 const back=Math.ceil(slots/2),side=slots-back;
 for(let i=0;i<back;i++){let x=-w/2+(i+.5)*w/back,aw=Math.min(w/back*.65,2.1);box(x,h*.55,-d/2+.19,aw,1.55,.14,p.trim);box(x,h*.55,-d/2+.28,aw*.88,1.36,.06,p.art.map((v,k)=>Math.min(1,v*(.8+i%3*.15)+(k===i%3?.07:0))))}
 for(let i=0;i<side;i++){let z=-d/2+(i+.5)*d/side,aw=Math.min(d/side*.65,2.1);box(-w/2+.19,h*.55,z,.14,1.55,aw,p.trim);box(-w/2+.28,h*.55,z,.06,1.36,aw*.88,p.art.map((v,k)=>Math.min(1,v*(.85+i%3*.13)+(k===i%3?.09:0))))}
 box(w*.12,.34,-d*.05,1.6,.68,1.2,p.trim);box(w*.12,.93,-d*.05,.65,.5,.65,p.art);
 return {spec,positions:new Float32Array(positions),colors:new Float32Array(colors)};
}
export function toGltf(room){
 const a=room.positions,b=room.colors,bytes=new Uint8Array(a.byteLength+b.byteLength),dv=new DataView(bytes.buffer);
 for(let i=0;i<a.length;i++){dv.setFloat32(i*4,a[i],true);dv.setFloat32(a.byteLength+i*4,b[i],true)}
 let s="";for(let i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++){min[i%3]=Math.min(min[i%3],a[i]);max[i%3]=Math.max(max[i%3],a[i])}
 return {asset:{version:"2.0",generator:"xArtists procedural room preview"},extensionsUsed:["KHR_materials_unlit"],scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,COLOR_0:1},material:0}]}],materials:[{doubleSided:true,extensions:{KHR_materials_unlit:{}}}],buffers:[{byteLength:bytes.length,uri:"data:application/octet-stream;base64,"+btoa(s)}],bufferViews:[{buffer:0,byteOffset:0,byteLength:a.byteLength,target:34962},{buffer:0,byteOffset:a.byteLength,byteLength:b.byteLength,target:34962}],accessors:[{bufferView:0,componentType:5126,count:a.length/3,type:"VEC3",min,max},{bufferView:1,componentType:5126,count:b.length/3,type:"VEC3"}],extras:{room:room.spec,provenance:"Original procedural geometry; no AI compute billed",artwork:"Abstract placeholders, not minted NFTs"}};
}
