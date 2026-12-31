import {createVendorRegistry,createVendorVisit,vendorActorPosition,insideFootprint,VIRTUAL_ONLY_NOTICE} from './vendor-registry.mjs';
import {attachVendor} from './vendor-model.mjs';
export const overlaps=(a,b)=>Math.abs(a.x-b.x)<a.w+b.w&&Math.abs(a.z-b.z)<a.d+b.d;
export const isValidBounds=b=>b&&[b.x,b.z,b.w,b.d].every(Number.isFinite)&&b.w>0&&b.d>0;
export function placementClear(v,existing){const b={...v.position,...v.collision},actor=vendorActorPosition(v);return Array.isArray(existing)&&existing.every(p=>isValidBounds(p)&&!overlaps(b,p)&&(Math.abs(actor.x-p.x)>=p.w+.5||Math.abs(actor.z-p.z)>=p.d+.5))&&!insideFootprint(v,actor)}
// Call from an actual reviewed scene route using the application's existing
// collision list. No new teleport, movement or commerce functionality.
export function mountGizaVendor({scene,ground,collisions,mobile=true,verifiedPlayablePortals=[]}={}){
  const registry=createVendorRegistry({verifiedPlayablePortals}),v=registry.get('giza');
  if(!v)return Object.freeze({active:false,reason:'portal-not-verified'});
  if(!placementClear(v,collisions))return Object.freeze({active:false,reason:'placement-blocked'});
  const rendered=attachVendor(scene,ground,v,{mobile});
  collisions.push(rendered.collision);
  const visits=createVendorVisit({registry,ground});let disposed=false;
  return Object.freeze({active:true,vendor:v,rendered,visits,dispose(){if(disposed)return;disposed=true;visits.close();rendered.dispose();const i=collisions.indexOf(rendered.collision);if(i>=0)collisions.splice(i,1)}});
}
// DOM bridge for a small accessible visitor panel. No external URLs, forms,
// prices, payment, stock or order controls. The app supplies actual player state.
export function mountVendorPanel({host,document:doc=globalThis.document,adapter,translate=x=>x,onInteraction=()=>{}}={}){
  if(!host||!doc||!adapter?.active)throw new TypeError('adaptateur actif requis');
  const root=doc.createElement('section');root.className='xa-souvenir-panel';root.setAttribute('aria-label',translate('Atelier virtuel'));root.hidden=true;
  const h=doc.createElement('strong');h.textContent=translate('Atelier de souvenirs virtuels');
  const status=doc.createElement('p');status.className='xa-souvenir-status';
  const openButton=doc.createElement('button');openButton.type='button';openButton.textContent=translate('Parler / Examiner');openButton.hidden=true;
  const dialog=doc.createElement('div');dialog.className='xa-souvenir-dialog';dialog.hidden=true;
  const intro=doc.createElement('p');const list=doc.createElement('div');list.className='xa-souvenir-list';
  const detail=doc.createElement('p');detail.className='xa-souvenir-detail';detail.setAttribute('aria-live','polite');
  const notice=doc.createElement('small');notice.textContent=translate(VIRTUAL_ONLY_NOTICE);
  const close=doc.createElement('button');close.type='button';close.textContent=translate('Reprendre la visite');
  dialog.append(intro,list,detail,notice,close);root.append(h,status,openButton,dialog);host.append(root);
  let latest=null,shownOpen=false,shownStatus='',disposed=false;
  function clear(){dialog.hidden=true;shownOpen=false;detail.textContent='';list.replaceChildren();intro.textContent=''}
  function update(state){if(disposed)return;latest=state;const s=adapter.visits.status(state);root.hidden=state?.walking!==true||state?.ascent===true||state?.site!==adapter.vendor.site;openButton.hidden=!s.available||s.open;dialog.hidden=!s.open;if(!s.open&&shownOpen)clear();if(root.hidden)return;let text=translate('Approche de l’atelier fictif pour découvrir trois créations.');const p=state?.position;if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)){const a=adapter.rendered.actorPosition,d=Math.hypot(p.x-a.x,p.z-a.z);const direction=Math.abs(a.x-p.x)>Math.abs(a.z-p.z)?(a.x>p.x?'est':'ouest'):(a.z>p.z?'sud':'nord');text=s.available?translate('Tu es devant l’atelier.'):`${translate('Atelier fictif')} : ${Math.round(d)} m · ${translate(direction)}`;}if(text!==shownStatus){shownStatus=text;status.textContent=text}}
  function open(){if(!latest||disposed)return false;const r=adapter.visits.begin(latest);if(!r.ok)return false;shownOpen=true;intro.textContent=r.lines.map(translate).join(' ');list.replaceChildren();for(const item of r.wares){const button=doc.createElement('button');button.type='button';button.textContent=translate(item.title);button.addEventListener('click',()=>{let x=adapter.visits.examine(latest,item.id);if(!x.ok){update(latest);return}detail.textContent=translate(x.item.description);onInteraction({kind:'examine',item:x.item.id,saleEnabled:false})});list.append(button)}detail.textContent=translate('Choisis une création virtuelle pour l’observer.');onInteraction({kind:'greet',saleEnabled:false});update(latest);return true}
  openButton.addEventListener('click',open);close.addEventListener('click',()=>{adapter.visits.close();clear();onInteraction({kind:'close',saleEnabled:false});update(latest);openButton.focus()});
  return Object.freeze({root,update,open,dispose(){if(disposed)return;disposed=true;adapter.visits.close();root.remove()}})
}
