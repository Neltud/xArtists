// Local game catalogue only. No token, listing, price, wallet ownership,
// trade, payment, contract call or transferable right is created here.
export const equipmentKey='xa.city.equipment.local.v1';
export const equipmentCatalogue=Object.freeze([
 Object.freeze({id:'eagle-r01',name:'Harnais Aigle R-01',kind:'Mobilité',description:'Enfile le harnais, puis H ou Aigle pour décoller et atterrir. Espace relance la montée ; surveille ton énergie.',access:'local-free',nft:null}),
 Object.freeze({id:'culture-compass',name:'Boussole des cultures',kind:'Exploration',description:'Désigne un lieu culturel réel de la ville à découvrir. Un itinéraire est affiché sur la carte, sans téléportation.',access:'local-free',nft:null})
]);
const defaults=()=>({eagleEquipped:false});
export function readLocalEquipment(raw){
 try{const value=JSON.parse(raw);return {eagleEquipped:value?.eagleEquipped===true}}catch{return defaults()}
}
export function saveLocalEquipment(storage,value){
 try{storage.setItem(equipmentKey,JSON.stringify({eagleEquipped:value===true}));return true}catch{return false}
}
const culturePlaces=new Set(['museum','academy','editions','studio','maison','collective-gallery','guide','market']);
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function compassDestination(buildings,visited,origin,currentPlace=null){
 if(!finitePoint(origin)||!Array.isArray(buildings))return null;
 const known=new Set(Array.isArray(visited)?visited:[]);
 const candidates=buildings.filter(b=>culturePlaces.has(b.id)&&b.id!==currentPlace&&finitePoint(b.door));
 candidates.sort((a,b)=>Number(known.has(a.id))-Number(known.has(b.id))||Math.hypot(a.door.x-origin.x,a.door.z-origin.z)-Math.hypot(b.door.x-origin.x,b.door.z-origin.z)||a.id.localeCompare(b.id));
 return candidates[0]??null;
}
// Controlled view: application state supplies the actual equipment and
// route. A button can only call a local action, never an NFT purchase.
export function mountEquipmentCatalogue(root,{onEagle,onCompass}){
 const doc=root.ownerDocument,controls=new Map();
 for(const item of equipmentCatalogue){
  const card=doc.createElement('article');card.className='equipment-card';card.dataset.equipment=item.id;
  const title=doc.createElement('h4');title.textContent=item.name;
  const category=doc.createElement('span');category.className='equipment-type';category.textContent=item.kind+' · Démo libre';
  const description=doc.createElement('p');description.textContent=item.description;
  const status=doc.createElement('small');status.textContent='Équipement local · aucun NFT associé ni en vente.';
  const button=doc.createElement('button');button.type='button';button.id=item.id==='eagle-r01'?'equipmentEagle':'equipmentCompass';
  button.onclick=item.id==='eagle-r01'?onEagle:onCompass;
  card.append(category,title,description,status,button);root.append(card);controls.set(item.id,button);
 }
 return {eagleControl:controls.get('eagle-r01'),update({equipped=false,canEquip=false,canCompass=false,compassName=''}={}){
  const eagle=controls.get('eagle-r01'),compass=controls.get('culture-compass');
  eagle.textContent=equipped?'Retirer le harnais':'Équiper gratuitement';
  eagle.setAttribute('aria-pressed',String(equipped));eagle.disabled=!canEquip;
  compass.textContent=compassName?'Tracer vers '+compassName:'Choisir une destination';
  compass.disabled=!canCompass||!compassName;
 }};
}
