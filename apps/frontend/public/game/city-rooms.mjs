import {withWallTerminal} from './city-wall-terminal.mjs';
import {marketplaceMountFixtures} from './city-marketplace-hall.mjs';
import {libraryRoom} from './city-library.mjs';
import {parliamentBenches} from './city-parliament-plan.mjs';
// Original local room plans. The hall retains legacy station keys and quests.
// Museum and selected civic modules use a shared continuous floor plan.
import {interiorFor,insideBlocked} from './city-life.mjs';
import {roomForm} from './city-room-forms.mjs';
import {archiveRoom} from './city-archives-plan.mjs';
import {materialGalleryRoom} from './city-material-gallery.mjs';
import {labReliefoscopeRoom} from './city-lab-reliefoscope.mjs';
import {eagleMaquetteRoom} from './city-lab-eagle-maquette.mjs';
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
  "Atelier des éditions",
  "Salon éditorial"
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
  "Grand amphithéâtre des délibérations",
  "Galerie des archives et salons d’apparat"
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
// The pilot intentionally excludes Studio, whose existing portal rotation remains supported.
export const continuousModules=Object.freeze(['academy','dao','twin','maison']);
const moduleDesigns=Object.freeze({
 academy:{style:'library',wing:[2,2],upper:[0,4],palette:[.38,.54,.42]},
 dao:{style:'civic',wing:[8,4],upper:[2,0],palette:[.72,.51,.27]},
 twin:{style:'laboratory',wing:[0,2],upper:[4,0],palette:[.23,.56,.63]},
 maison:{style:'salon',wing:[2,0],upper:[0,6],palette:[.55,.31,.50]}
});
export const continuousModule=b=>continuousModules.includes(b?.id);
export const roomZones=Object.freeze(['hall','wing','upper']);
export function normalizeRoomZone(zone){return roomZones.includes(zone)?zone:'hall'}
// The museum is the first building with a legible ground-floor corridor.
const galleryDoors=Object.freeze([
 {to:'wing',label:'Aile des civilisations',number:'01',side:-1,z:5.2},
 {to:'modern',label:'Salle des matières',number:'02',side:1,z:5.2},
 {to:'cabinet',label:'Cabinet des œuvres',number:'03',side:-1,z:-4.3},
 {to:'upper',label:'Étage 1 · Galerie contemporaine',number:'04',side:1,z:-4.3},
].map(Object.freeze));
export const roomZonesFor=b=>b?.id==='museum'?[...roomZones,'modern','cabinet']:roomZones;
export const museumDoors=()=>galleryDoors;
export function museumLocation(room,player){
 if(room?.id!=='museum')return '';
 if(room.zone!=='hall')return (room.number?room.number+' · ':'')+room.title;
 if(player.z>7.5)return 'Entrée';
 if(player.z<-6.8)return 'Fond du couloir';
 return 'Couloir';
}
export function nearMuseumExit(room,player){
 return Boolean(room?.exit&&Math.hypot(room.exit.x-player.x,room.exit.z-player.z)<=1.05);
}
function museumHall(base){
 const width=13,depth=25,height=4.8;
 const objects=base.objects.map((o,i)=>({...o,x:[-3.85,3.8,3.75][i],z:[8.25,.25,-2.5][i]}));
 return {...base,zone:'hall',floor:0,title:'Couloir des galeries',role:'Entrée et orientation',
  architecture:'museum-corridor',width,depth,height,objects,entry:{x:0,z:9.3},
  terminal:{x:0,z:-7.9},exit:{x:0,z:11.2,label:'Rue'},
  portals:galleryDoors.map(door=>({...door,x:door.side*(width/2-1.6)}))};
}
function rawRoomFor(b,requested='hall'){
 let base=interiorFor(b);const zone=roomZonesFor(b).includes(requested)?requested:'hall',labels=roomNames[b.id];
 if(b.id==='dao'){const width=24,depth=30,height=6.8;const objects=base.objects.map((o,i)=>({...o,x:[-9,9,0][i],z:[-6,-6,-12][i]}));base={...base,width,depth,height,objects,entry:{x:0,z:12.7},terminal:{x:0,z:1.6}}}
 if(b.id==='venues'&&zone==='hall'){
  // Full municipal concourse, not a tiny theatre reception. The actual
  // service button is available at entry and the exit stays just behind it.
  const width=34,depth=30,height=9.2;
  const objects=base.objects.map((o,i)=>({...o,x:[-12,12,0][i],z:[-3,-3,-11][i]}));
  base={...base,width,depth,height,objects,entry:{x:0,z:12.7},terminal:{x:0,z:1.6},role:'Grande concourse · accès aux tribunes',desk:'Arène des Trois Lunes'};
 }
 if(!labels)throw new Error('Missing room plan: '+b.id);
 if(zone==='hall'&&b.id==='museum')return museumHall(base);
 if(zone==='hall'){
  const z=base.entry.z,x=base.width/2-1.6;
  if(continuousModule(b)){
   const design=moduleDesigns[b.id];
   return {...base,zone,floor:0,title:b.id==='dao'?'Galerie d’honneur du Parlement':'Accueil',architecture:'module-hall',design,exit:{x:0,z:base.depth/2-1,label:'Rue'},
    portals:[{to:'wing',label:labels[0],x:-x,z,side:-1,number:'01'},{to:'upper',label:'Étage 1 · '+labels[1],x,z,side:1,number:'02'}]};
  }
  return {...base,zone,floor:0,title:b.id==='venues'?'Grand foyer des tribunes':'Accueil',exit:{x:0,z:base.depth/2-1,label:'Rue'},portals:[{to:'wing',label:labels[0],x:-x,z},{to:'upper',label:'Étage 1 · '+labels[1],x,z}]};
 }
 const extra=zone==='modern'||zone==='cabinet', n=zone==='upper'?2:1;
 const design=moduleDesigns[b.id],extension=design?.[zone];
 const width=extra?14:base.width+(extension?.[0]??(n===1?2:0)),depth=extra?16:base.depth+(extension?.[1]??(n===2?2:0));
 const order=extra?(zone==='modern'?[1,0,2]:[2,1,0]):n===1?[1,2,0]:[2,0,1];
 const positions=b.id==='dao'&&zone==='wing'?[[0,-10.4],[width/2-3.1,-10],[-width/2+3.1,-10]]:[[-width/2+3.1,-2.0],[width/2-3.1,-2.5],[0,-depth/2+2.6]];
 const objects=order.map((i,j)=>({...base.objects[i],x:positions[j][0],z:positions[j][1]}));
 const door=b.id==='museum'?galleryDoors.find(d=>d.to===zone):null;
 const title=extra?door.label:labels[n-1],entry={x:0,z:depth/2-2.3};
 const assembly=b.id==='dao'&&zone==='wing',fixtures=assembly?parliamentBenches():[];
 return {...base,zone,floor:n===2?1:0,title,fixtures,...(assembly?{assemblyDome:true,terminal:{x:0,z:-12}}:{}),
  ...(door?{architecture:'museum-gallery',number:door.number}:design?{architecture:'module-floor',design,number:zone==='upper'?'02':'01'}:{}),width,depth,height:b.id==='dao'?(zone==='wing'?9.6:6.5):base.height+(n===2?.35:0),desk:title,objects,entry,quest:null,stationOrder:order,portals:[{to:'hall',label:door?'Retour au couloir':'Retour à l’accueil',...entry}]};
}
export function roomFor(b,requested='hall'){
 let result=rawRoomFor(b,requested);if(b.id==='academy'&&result.zone==='upper')result=archiveRoom(result);if(b.id==='museum'&&result.zone==='modern')result=materialGalleryRoom(result);if(b.id==='editions'&&result.zone==='hall')result=libraryRoom(result);if(b.id==='lab'&&result.zone==='wing')result=labReliefoscopeRoom(result);if(b.id==='lab'&&result.zone==='upper')result=eagleMaquetteRoom(result);const form=roomForm(result);if(!form)return withWallTerminal(result);result={...result,form};
 const mounts=marketplaceMountFixtures(result);return withWallTerminal(mounts.length?{...result,fixtures:[...(result.fixtures||[]),...mounts]}:result);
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
