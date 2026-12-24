export const introScenes=Object.freeze([
 {id:'city',place:'museum',exterior:true,title:'Bienvenue à Culture City',copy:'Arts, techniques et civilisations. Le carnet et la mini-carte guident votre exploration.'},
 {id:'museum',place:'museum',title:'Arts · Musée xArtists',copy:'Découvrez les collections et approchez les œuvres pour les observer.'},
 {id:'academy',place:'academy',title:'Techniques · Académie',copy:'Explorez les savoirs, les matériaux et les missions de connaissance.'},
 {id:'trading',place:'trading',title:'Finance · Simulation paper',copy:'Lire un signal, vérifier sa source et son risque. Aucun ordre réel.'},
 {id:'staking',place:'staking',title:'MultiversX · Comprendre le staking',copy:'Observer les conditions et les risques. Aucun dépôt, aucun rendement promis.'},
 {id:'dao',place:'dao',title:'Civilisations · Parlement DAO',copy:'Comprendre une proposition et le vote. Aucun vote émis, aucune signature.'}
].map(Object.freeze));
export const INTRO_SECONDS=7;
export function introIndex(index,delta){return Math.max(0,Math.min(introScenes.length-1,index+delta))}
export function introPose(scene,b,room,phase,aspect=1.5){
 const t=Math.max(0,Math.min(1,phase)),s=t*t*(3-2*t);
 if(scene.exterior){
  const door=b.door,dx=door.x-b.x,dz=door.z-b.z,n=Math.hypot(dx,dz)||1;
  return {player:{x:door.x+dx/n*10,z:door.z+dz/n*10},eye:[door.x+dx/n*(20-4*s)+dz/n*(6-5*s),10-3*s,door.z+dz/n*(20-4*s)-dx/n*(6-5*s)],center:[b.x,5,b.z],fov:Math.PI/(aspect<1?2.45:2.9)};
 }
 const z=room.entry.z-.4,depth=Math.min(3,room.depth*.16),y=Math.min(room.height-.45,2.4);
 return {player:{x:room.entry.x,z:room.entry.z},eye:[(s-.5)*.8,y,z-depth*s],center:[0,Math.min(room.height-.6,1.9),Math.max(-room.depth/2+1,room.terminal.z)],fov:Math.PI/(aspect<1?2.25:2.65)};
}
