// Pick a single street sign: the doorway you can use, or a nearby guided
// destination. Keep it anchored to the front of the building, not its roof.
export function entrySign(buildings,target,player,eye,blocked){
 if(!player||![player.x,player.z,eye?.[0],eye?.[2]].every(Number.isFinite))return null;
 const near=buildings.reduce((best,b)=>{
  const distance=Math.hypot(player.x-b.door.x,player.z-b.door.z);
  return distance<=4&&(!best||distance<best.distance)?{b,distance}:best;
 },null);
 const guided=target&&buildings.find(b=>b.id===target.id);
 const b=near?.b||guided;
 if(!b)return null;
 const z=b.z+b.depth/2+.24;
 const distance=near?.distance??Math.hypot(player.x-b.door.x,player.z-b.door.z);
 if(distance>24||eye[2]<=z)return null;
 const dx=b.door.x-eye[0],dz=z-eye[2];
 const steps=Math.ceil(Math.hypot(dx,dz)/1.4);
 for(let i=1;i<steps;i++){
  const t=i/steps;
  if(blocked(eye[0]+dx*t,eye[2]+dz*t,0))return null;
 }
 return {id:b.id,anchor:[b.door.x,3.04,z],name:b.name,near:!!near,distance:Math.round(distance)};
}
