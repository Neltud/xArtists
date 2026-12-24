// Original fictional city monuments, not additional canonical services, real
// institutions, military facilities or cadastral assets. No transactions.
export const civicLandmarks=Object.freeze([
 {id:'orthodox-church',name:'Église des Lumières · architecture orthodoxe',short:'EGLISE DES LUMIERES',x:-94,z:52,w:10,depth:12,front:1,height:14,color:[.86,.76,.55]},
 {id:'heritage-barracks',name:'Caserne du patrimoine · monument historique fictif',short:'CASERNE DU PATRIMOINE',x:-76,z:87,w:16,depth:10,front:-1,height:9.5,color:[.62,.65,.53]}
].map(a=>Object.freeze({...a,openAir:true,door:Object.freeze({x:a.x,z:a.z+a.front*(a.depth/2+3.1)})})));
export function civicLandmarkBlocked(x,z,r=0){
 return civicLandmarks.some(a=>Math.abs(x-a.x)<a.w/2+r&&Math.abs(z-a.z)<a.depth/2+r);
}
export function civicLandmarkNear(p){return civicLandmarks.find(a=>Math.hypot(p.x-a.door.x,p.z-a.door.z)<5);}
