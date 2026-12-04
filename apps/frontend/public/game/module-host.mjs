// The canonical dApp is the only service implementation. No payment or signing bridge.
export function moduleTarget(buildings,id){
 const b=buildings.find(item=>item.id===id);
 if(!b||!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(b.path))return null;
 return {id:b.id,title:b.name,classic:b.path+'/',immersive:b.path+'/?view=immersive'};
}
export function createModuleHost({dialog,frame,title,status,classic,close,onPause,onResume}){
 let active=null;
 const finish=()=>{frame.removeAttribute('src');active=null;status.textContent='';onResume()};
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',finish);
 frame.addEventListener('load',()=>{if(active)status.textContent='Interface chargée dans le terminal. Pour une signature ou une navigation externe, utilise la page complète si nécessaire.'});
 return {get active(){return active!==null},open(target){
  if(!target||active)return false;
  active=target;onPause();title.textContent=target.title;classic.href=target.classic;
  status.textContent='Chargement du module xArtists…';
  frame.title=target.title+' — interface xArtists';dialog.showModal();frame.src=target.immersive;close.focus();return true;
 }};
}
