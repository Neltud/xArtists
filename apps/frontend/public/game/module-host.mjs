// The canonical dApp is the only service implementation. No payment or signing bridge.
export function moduleTarget(buildings,id){
 const b=buildings.find(item=>item.id===id);
 if(!b||!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(b.path))return null;
 const service=b.serviceId?buildings.find(item=>item.id===b.serviceId&&!item.community):b;
 if(!service||service.path!==b.path)return null;
 const place=b.community?'&place='+encodeURIComponent(b.id):'';
 return {id:service.id,title:b.name,classic:service.path+'/?view=page'+place,immersive:service.path+'/?view=immersive'+place};
}
const galleryPlaces=new Set(['gallery-builder','makers-house','collective-gallery','museum']);
export const hasGalleryWorkshop=placeId=>galleryPlaces.has(placeId);
export function galleryWorkshopTarget(buildings,placeId){
 if(!hasGalleryWorkshop(placeId))return null;
 const target=moduleTarget(buildings,'gallery-builder');
 return target?{...target,title:'Atelier d’exposition',compact:true}:null;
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
export function createModuleHost({dialog,frame,title,status,classic,close,onPause,onResume,eventTarget=globalThis,origin=globalThis.location?.origin}){
 let active=null,ready=false;
 const finish=()=>{const previous=active;frame.removeAttribute('src');active=null;ready=false;status.textContent='';onResume(previous)};
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',finish);
 frame.addEventListener('load',()=>{if(active?.localReader){status.textContent='';return}if(active&&!ready)status.textContent='Page reçue. Si le module ne s’affiche pas, utilise la page complète.'});
 eventTarget.addEventListener?.('message',event=>{if(!active||event.origin!==origin||event.source!==frame.contentWindow||event.data?.type!=='xa:immersive-ready'||event.data?.id!==active.id)return;ready=true;status.textContent=active.compact?'':'Module xArtists prêt. Pour une signature ou une navigation externe, utilise la page complète si nécessaire.'});
 return {get active(){return active!==null},open(target){
  if(!target||active)return false;
  active=target;onPause();title.textContent=target.title;classic.href=target.classic;classic.hidden=!!target.compact;
  status.textContent='Chargement du module xArtists…';
  frame.title=target.title+' — interface xArtists';dialog.showModal();frame.src=target.immersive;close.focus();return true;
 }};
}
