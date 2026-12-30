import {buildings as cityBuildings} from './city-map.mjs';
// The canonical dApp is the only service implementation. No payment or signing bridge.
export function moduleTarget(buildings,id){
 const b=buildings.find(item=>item.id===id);
 if(!b||!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(b.path))return null;
 const service=b.serviceId?buildings.find(item=>item.id===b.serviceId&&!item.community):b;
 if(!service||service.path!==b.path)return null;
 const place=b.community?'&place='+encodeURIComponent(b.id):'';
 return {id:service.id,title:['ads','gallery-builder'].includes(service.id)?b.name+' · Black Art Pass':b.name,classic:service.path+'/?view=page'+place,immersive:service.path+'/?view=immersive'+place};
}
// Navigation only. The canonical MultiversX module re-verifies offers and owns signing.
export function cityCommerceTarget(buildings,action,row=null,now=Date.now()){
 if(!['wallet','buy','sell','recover'].includes(action)||action!=='buy'&&row!==null)return null;
 const target=moduleTarget(buildings,action==='wallet'?'wallet':'market');
 if(!target)return null;
 let selection='';
 if(row!==null){
  if(!Number.isSafeInteger(row?.listingId)||row.listingId<=0||typeof row.identifier!=='string'||!/^[A-Za-z0-9]{3,20}-[a-f0-9]{6}-[a-f0-9]+$/.test(row.identifier)||!Number.isFinite(now)||!Number.isFinite(row.checkedAt)||row.checkedAt>now||now-row.checkedAt>60000)return null;
  selection='&cityListing='+encodeURIComponent(row.listingId+'.'+row.identifier);
 }
 const anchor=action==='buy'?'#xa-market-live-shelf':action==='sell'?'#xa-market-sell':action==='recover'?'#city-purchase':'';
 const suffix='&network=multiversx'+selection+anchor;
 return {...target,title:action==='wallet'?'Mon wallet · MultiversX':action==='buy'?'Acheter une œuvre NFT':action==='recover'?'Retrouver un achat NFT':'Mettre une œuvre NFT en vente',classic:target.classic+suffix,immersive:target.immersive+suffix};
}
const galleryPlaces=new Set(['gallery-builder','makers-house','collective-gallery','museum']);
export const hasGalleryWorkshop=placeId=>galleryPlaces.has(placeId);
export function galleryWorkshopTarget(buildings,placeId){
 if(!hasGalleryWorkshop(placeId))return null;
 const target=moduleTarget(buildings,'gallery-builder');
 return target?{...target,title:'Atelier d’exposition · Black Art Pass',compact:true}:null;
}
const cityActivities=Object.freeze({
 architecture:{id:'city-architecture',place:'makers-house',title:'Atelier d’architecture',path:'/game/studio.html'},
 offerPlanner:{id:'city-offer-planner',place:'makers-house',title:'Atelier des offres',path:'/atelier/'},
 casino:{id:'city-casino',place:'venues',title:'Salon des machines',path:'/game/casino-room.html'},
 arena:{id:'city-arena',place:'venues',title:'Arène des Trois Lunes',path:'/game/arena.html'},
 arcade:{id:'city-arcade',place:'venues',title:'Arcade culturelle',path:'/game/arcade.html'},
});
export function localActivityTarget(kind,visited,parcel=null){
 if(!Object.hasOwn(cityActivities,kind))return null;
 const activity=cityActivities[kind];
 // A parcel at the avatar’s feet substitutes for a visit to the workshop.
 if(parcel!==null&&(kind!=='architecture'||!/^parcel-free-[1-9]\d*$/.test(parcel)))return null;
 if(!parcel&&!visited.includes(activity.place))return null;
 const path=activity.path+(parcel?'?parcel='+encodeURIComponent(parcel):'');
 return {id:activity.id,title:activity.title,classic:path,immersive:path,localReader:true,compact:true};
}
export function createModuleHost({dialog,frame,title,status,classic,close,onPause,onResume,eventTarget=globalThis,origin=globalThis.location?.origin,localizeTarget=target=>target}){
 let active=null,ready=false,displayed=null;
 const display=target=>{
  displayed=target.id;
  title.textContent=target.title;
  classic.href=target.classic;
  classic.hidden=!!target.compact;
  frame.title=target.title+' — interface xArtists';
 };
 const finish=()=>{const previous=active;frame.removeAttribute('src');active=null;ready=false;status.textContent='';onResume(previous)};
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',finish);
 frame.addEventListener('load',()=>{if(active?.localReader){status.textContent='';return}if(active&&!ready)status.textContent='Page reçue. Si le module ne s’affiche pas, utilise la page complète.'});
 eventTarget.addEventListener?.('message',event=>{if(!active||event.origin!==origin||event.source!==frame.contentWindow||event.data?.type!=='xa:immersive-ready'||active.localReader)return;
  // Resolve only registered services. Never take a URL from a frame message.
  // Keep active as the original return point even after several page changes.
  if(event.data.id!==displayed){
   const next=moduleTarget(cityBuildings,event.data.id);
   if(!next||next.id!==event.data.id)return;
   const target=next.id===active.id?active:localizeTarget(next);
   if(!target)return;
   display(target);
  }
  ready=true;status.textContent=active.compact?'':'Module xArtists prêt. Pour une signature ou une navigation externe, utilise la page complète si nécessaire.'});
 return {get active(){return active!==null},open(target){
  if(!target||active)return false;
  target=localizeTarget(target);if(!target)return false;
  active=target;onPause();display(target);
  status.textContent='Chargement du module xArtists…';
  dialog.showModal();frame.src=target.immersive;close.focus();return true;
 }};
}
