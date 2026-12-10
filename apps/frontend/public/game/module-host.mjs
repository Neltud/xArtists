// The canonical dApp is the only service implementation. No payment or signing bridge.
export function moduleTarget(buildings,id){
 const b=buildings.find(item=>item.id===id);
 if(!b||!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(b.path))return null;
 const service=b.serviceId?buildings.find(item=>item.id===b.serviceId&&!item.community):b;
 if(!service||service.path!==b.path)return null;
 return {id:service.id,title:b.name,classic:service.path+'/?view=page',immersive:service.path+'/?view=immersive'};
}
export function createModuleHost({dialog,frame,title,status,classic,close,onPause,onResume,eventTarget=globalThis,origin=globalThis.location?.origin}){
 let active=null,ready=false;
 const finish=()=>{frame.removeAttribute('src');active=null;ready=false;status.textContent='';onResume()};
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',finish);
 frame.addEventListener('load',()=>{if(active&&!ready)status.textContent='Page reçue. Si le module ne s’affiche pas, utilise la page complète.'});
 eventTarget.addEventListener?.('message',event=>{if(!active||event.origin!==origin||event.source!==frame.contentWindow||event.data?.type!=='xa:immersive-ready'||event.data?.id!==active.id)return;ready=true;status.textContent='Module xArtists prêt. Pour une signature ou une navigation externe, utilise la page complète si nécessaire.'});
 return {get active(){return active!==null},open(target){
  if(!target||active)return false;
  active=target;onPause();title.textContent=target.title;classic.href=target.classic;
  status.textContent='Chargement du module xArtists…';
  frame.title=target.title+' — interface xArtists';dialog.showModal();frame.src=target.immersive;close.focus();return true;
 }};
}
