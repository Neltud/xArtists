// Four independent vestibules of the same stadium; cardinal local coordinates
// share the existing physical doorway profile. No new building or parcel IDs.
const cache=new WeakMap();
const sides=[['S','Sud',0,1],['N','Nord',0,-1],['E','Est',1,0],['O','Ouest',-1,0]];
export function stadiumGates(b){
 if(b?.id!=='venues')return [];
 if(cache.has(b))return cache.get(b);
 const gates=sides.map(([dir,label,nx,nz])=>{
  if(dir==='S')return b;
  const x=b.x+nx*b.w/2,z=b.z+nz*b.depth/2,door=Object.freeze({x:x+2.4*nx,z:z+2.4*nz});
  return Object.freeze({...b,door,gate:Object.freeze({dir,label,nx,nz,x,z,local:Object.freeze({...b,door:Object.freeze({x:0,z:2.4})})})});
 });
 cache.set(b,Object.freeze(gates));return gates;
}
export const gateDirection=b=>b?.gate?.dir||'S';
export const gateLabel=b=>b?.gate?.label||'Sud';
// GPS labels must retain the actual canonical entry gate; never invent a
// direction for missing, copied or unrelated access data.
export function stadiumExitLabel(stadium,access,lang='fr'){
 const prefix=lang==='en'?'Exit':'Sortie';
 if(stadium?.id!=='venues'||!stadiumGates(stadium).includes(access))return prefix;
 const direction=gateDirection(access),label=lang==='en'?({S:'South',N:'North',E:'East',O:'West'})[direction]:gateLabel(access);
 return label?prefix+' · '+label:prefix;
}
export const gateKey=b=>b.gate?b.id+':'+b.gate.dir:b.id;
export const gateYaw=b=>b.gate?Math.atan2(b.gate.nx,b.gate.nz):0;
export const gateLocal=(b,p)=>{const a=b.gate;if(!a)return p;const x=p.x-a.x,z=p.z-a.z;return {x:x*a.nz-z*a.nx,z:x*a.nx+z*a.nz}};
export const gateWorld=(b,p)=>{const a=b.gate;if(!a)return p;return {x:a.x+p.x*a.nz+p.z*a.nx,z:a.z-p.x*a.nx+p.z*a.nz}};
export const gateVector=(b,x,z)=>{const a=b.gate;return a?{x:x*a.nz+z*a.nx,z:-x*a.nx+z*a.nz}:{x,z}};
export const gateVectorLocal=(b,x,z)=>{const a=b.gate;return a?{x:x*a.nz-z*a.nx,z:x*a.nx+z*a.nz}:{x,z}};
export function allEntrances(buildings){return buildings.flatMap(b=>b.id==='venues'?stadiumGates(b):[b]);}
export function gateMesh(m,b){
 if(!b.gate)return m;
 const {nx,nz}=b.gate,P=p=>{const q=gateWorld(b,{x:p[0],z:p[2]});return [q.x,p[1],q.z]};
 return {box(x,y,z,w,h,d,c){const p=gateWorld(b,{x,z});m.box(p.x,y,p.z,nx?d:w,h,nx?w:d,c)},quad(a,c,d,e,t){m.quad(P(a),P(c),P(d),P(e),t)},tri(a,c,d,t){m.tri(P(a),P(c),P(d),t)}};
}
