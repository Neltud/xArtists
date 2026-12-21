// Fictional local recovery; no game progress, token or account state is changed.
export const clinicExit=Object.freeze({x:-17,z:67.4});
export const clinicBuilding=Object.freeze({id:'recovery-clinic',name:'Hôpital de quartier',group:'community',color:[.54,.72,.69]});
export const clinicRoom=Object.freeze({
 id:clinicBuilding.id,title:'Salle de réveil',role:'Soins',desk:'Rejoins la ville quand tu es prêt',
 width:10,depth:9,height:3.65,entry:Object.freeze({x:0,z:2.55}),terminal:Object.freeze({x:0,z:-2.95}),
 objects:Object.freeze([]),
});
export function impactRecovery(time,contactSpeed){
 if(!Number.isFinite(time)||!Number.isFinite(contactSpeed)||contactSpeed<1.6)return null;
 return {at:time,wakeAt:time+1.55};
}
export function hospitalDue(recovery,time){return !!recovery&&time>=recovery.wakeAt}
export function addRecoveryRoom(mesh){
 mesh.box(0,-.12,0,10,.12,9,[.36,.41,.42]);
 mesh.box(0,0,-4.47,10,3.65,.10,[.69,.75,.70]);
 for(const x of [-4.94,4.94])mesh.box(x,0,0,.12,.65,9,[.32,.42,.45]);
 for(const x of [-2.75,2.75]){
  mesh.box(x,.12,-.55,1.34,.46,2.49,[.23,.29,.34]);
  mesh.box(x,.58,-.55,1.27,.20,2.40,[.84,.85,.82]);
  mesh.box(x,.78,-1.34,1.02,.16,.51,[.87,.90,.86]);
  mesh.box(x,.79,-.08,1.26,.04,1.53,[.31,.53,.52]);
  mesh.box(x,2.75,-4.37,1.67,.075,.09,[.96,.97,.86]);
 }
 mesh.box(0,.01,3.35,2.12,.025,.10,[.43,.67,.59]);
 mesh.box(0,2.37,-4.395,.50,.13,.06,[.75,.29,.28]);
 mesh.box(0,2.18,-4.39,.13,.52,.06,[.75,.29,.28]);
 return mesh;
}
