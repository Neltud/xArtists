// Original local room plans. The hall retains legacy station keys and quests.
// Portals switch bounded scenes; upper rooms are not continuous staircase geometry.
import {interiorFor,insideBlocked} from './city-life.mjs';
export const roomNames=Object.freeze({
 "world-rights": [
  "Cabinet de provenance",
  "Archives des licences"
 ],
 "app": [
  "Salon des visiteurs",
  "Bureau des services"
 ],
 "maison": [
  "Salon des artistes",
  "Cabinet de collection"
 ],
 "daily": [
  "Salle des correspondants",
  "Archives éditoriales"
 ],
 "museum": [
  "Aile des civilisations",
  "Galerie contemporaine"
 ],
 "auction": [
  "Salon des enchérisseurs",
  "Cabinet des expertises"
 ],
 "rwa": [
  "Cabinet des objets",
  "Archives des certificats"
 ],
 "market": [
  "Galerie des créateurs",
  "Salon des collectionneurs"
 ],
 "tours": [
  "Salle des destinations",
  "Observatoire des itinéraires"
 ],
 "analytics": [
  "Salle des indicateurs",
  "Observatoire méthodologique"
 ],
 "editions": [
  "Atelier des tirages",
  "Bibliothèque des éditions"
 ],
 "venues": [
  "Foyer des spectacles",
  "Salon de programmation"
 ],
 "studio": [
  "Atelier des matières",
  "Salon des projets"
 ],
 "gallery-builder": [
  "Atelier des maquettes",
  "Bureau des plans"
 ],
 "nft-factory": [
  "Atelier des collections",
  "Archives des métadonnées"
 ],
 "twin": [
  "Atelier de capture",
  "Laboratoire des modèles"
 ],
 "academy": [
  "Salle des travaux pratiques",
  "Bibliothèque des savoirs"
 ],
 "ads": [
  "Atelier des campagnes",
  "Cabinet des droits publicitaires"
 ],
 "lia": [
  "Salle des observations",
  "Cabinet des preuves"
 ],
 "agents": [
  "Atelier de coordination",
  "Salle des permissions"
 ],
 "command": [
  "Salle de supervision",
  "Archives des décisions"
 ],
 "lightning": [
  "Atelier réseau",
  "Observatoire technique"
 ],
 "lab": [
  "Atelier expérimental",
  "Bibliothèque des résultats"
 ],
 "simulation": [
  "Salle des scénarios",
  "Cabinet des hypothèses"
 ],
 "entities": [
  "Salle des relations",
  "Archives des entités"
 ],
 "trading": [
  "Salle des marchés",
  "Observatoire des risques"
 ],
 "tro": [
  "Cabinet du protocole",
  "Archives documentaires"
 ],
 "tro-crosschain": [
  "Salle des réseaux",
  "Cabinet de compatibilité"
 ],
 "staking": [
  "Salle des validateurs",
  "Cabinet des conditions"
 ],
 "liquidity": [
  "Salle des réserves",
  "Cabinet des risques"
 ],
 "hatom": [
  "Salle du protocole",
  "Cabinet des garanties"
 ],
 "burnify": [
  "Atelier des mécanismes",
  "Archives des preuves"
 ],
 "dao": [
  "Salle de délibération",
  "Archives de gouvernance"
 ],
 "sale": [
  "Salon des offres",
  "Cabinet des conditions"
 ],
 "tip": [
  "Salon des projets",
  "Cabinet du mécénat"
 ],
 "wallet": [
  "Salle de consultation",
  "Cabinet de sécurité"
 ],
 "portfolio": [
  "Galerie personnelle",
  "Cabinet d’inventaire"
 ],
 "packs": [
  "Salon des agents",
  "Cabinet des services"
 ],
 "account": [
  "Bureau des habitants",
  "Cabinet des préférences"
 ],
 "identity": [
  "Salle des attestations",
  "Archives documentaires"
 ],
 "payments": [
  "Salle des reçus",
  "Cabinet des conditions"
 ],
 "history": [
  "Salle des références",
  "Archives d’activité"
 ],
 "status": [
  "Salle de supervision",
  "Observatoire de disponibilité"
 ],
 "legal": [
  "Salle de consultation",
  "Bibliothèque juridique"
 ],
 "guide": [
  "Salle des destinations",
  "Observatoire de la ville"
 ],
 "civic-hall": [
  "Salle de concertation",
  "Salon des associations"
 ],
 "collective-gallery": [
  "Aile des expositions",
  "Salon de médiation"
 ],
 "makers-house": [
  "Atelier des prototypes",
  "Cabinet des parcelles"
 ]
});
export const roomZones=Object.freeze(['hall','wing','upper']);
export function normalizeRoomZone(zone){return roomZones.includes(zone)?zone:'hall'}
export function roomFor(b,requested='hall'){
 const base=interiorFor(b),zone=normalizeRoomZone(requested),labels=roomNames[b.id];
 if(!labels)throw new Error('Missing room plan: '+b.id);
 if(zone==='hall'){
  const z=base.entry.z,x=base.width/2-1.6;
  return {...base,zone,floor:0,title:'Accueil',portals:[{to:'wing',label:labels[0],x:-x,z},{to:'upper',label:'Étage 1 · '+labels[1],x,z}]};
 }
 const n=zone==='wing'?1:2,width=base.width+(n===1?2:0),depth=base.depth+(n===2?2:0);
 const order=n===1?[1,2,0]:[2,0,1];
 const positions=[[-width/2+3.1,-2.0],[width/2-3.1,-2.5],[0,-depth/2+2.6]];
 const objects=order.map((i,j)=>({...base.objects[i],x:positions[j][0],z:positions[j][1]}));
 const title=labels[n-1],entry={x:0,z:depth/2-2.3};
 return {...base,zone,floor:n===2?1:0,title,width,depth,height:base.height+(n===2?.35:0),desk:title,objects,entry,quest:null,stationOrder:order,portals:[{to:'hall',label:'Retour à l’accueil',...entry}]};
}
export function nearbyRoomPortal(room,p){
 if(!p||![p.x,p.z].every(Number.isFinite))return null;
 return (room.portals||[]).find(q=>Math.hypot(p.x-q.x,p.z-q.z)<=1.15)||null;
}
export function roomTransition(b,room,p){
 const portal=nearbyRoomPortal(room,p);if(!portal)return null;
 const next=roomFor(b,portal.to),arrival=portal.to==='hall'?next.portals.find(q=>q.to===room.zone):next.entry;
 const spawn={x:arrival.x,z:arrival.z};
 if(insideBlocked(next,spawn.x,spawn.z))return null;
 return {room:next,spawn};
}


// Secret links are local scene transitions, not continuous tunnels.
// Never cross an embedded module boundary or authorize a service.
export const secretLinks=Object.freeze([
 Object.freeze({id:'mosaic',a:'museum',b:'maison',name:'Passage des mosaïques',clue:'Un motif de mosaïque se répète dans les deux collections.'}),
 Object.freeze({id:'atelier',a:'studio',b:'gallery-builder',name:'Passage des bâtisseurs',clue:'Les plans de l’atelier portent la même marque que la galerie.'}),
 Object.freeze({id:'knowledge',a:'academy',b:'lab',name:'Passage des savoirs',clue:'Une inscription relie la bibliothèque au laboratoire.'}),
 Object.freeze({id:'chronicle',a:'daily',b:'guide',name:'Passage des chroniques',clue:'Les archives dissimulent une ancienne carte de la cité.'})
]);
export function secretPortal(room,keys=[],embedded=false){
 if(embedded||room?.zone!=='upper'||!Array.isArray(keys))return null;
 const link=secretLinks.find(l=>l.a===room.id||l.b===room.id);if(!link)return null;
 return {id:link.id,label:link.name,clue:link.clue,to:link.a===room.id?link.b:link.a,x:room.width/2-1.6,z:room.entry.z,unlocked:keys.includes(link.a)||keys.includes(link.b)};
}
export function nearbySecretPortal(room,p,keys=[],embedded=false){
 const door=secretPortal(room,keys,embedded);
 return door&&p&&[p.x,p.z].every(Number.isFinite)&&Math.hypot(p.x-door.x,p.z-door.z)<=1.15?door:null;
}
export function secretTransition(buildings,b,room,p,keys=[],embedded=false){
 if(!b||room?.id!==b.id)return null;
 const door=nearbySecretPortal(room,p,keys,embedded);if(!door?.unlocked)return null;
 const dest=buildings.find(item=>item.id===door.to);if(!dest)return null;
 const next=roomFor(dest,'upper'),arrival=secretPortal(next,keys,embedded);
 if(!arrival?.unlocked||arrival.to!==b.id||insideBlocked(next,arrival.x,arrival.z))return null;
 return {building:dest,room:next,spawn:{x:arrival.x,z:arrival.z},linkId:door.id};
}
