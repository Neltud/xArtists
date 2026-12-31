import {createVendorRegistry,createVendorVisit,vendorActorPosition,insideFootprint,VIRTUAL_ONLY_NOTICE} from './vendor-registry.mjs';
import {createLocalSelection} from './vendor-ray.mjs';
import {vendorRayCopy} from './vendor-ray-copy.mjs';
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
export function mountVendorPanel({host,document:doc=globalThis.document,adapter,translate=x=>x,lang='fr',onInteraction=()=>{}}={}){
  if(!host||!doc||!adapter?.active)throw new TypeError('adaptateur actif requis');
  const copy=vendorRayCopy(lang),selection=createLocalSelection();
  const root=doc.createElement('section');root.className='xa-souvenir-panel';root.setAttribute('aria-label',translate('Atelier virtuel'));root.hidden=true;
  const h=doc.createElement('strong');h.textContent=translate('Atelier de souvenirs virtuels');
  const status=doc.createElement('p');status.className='xa-souvenir-status';
  const openButton=doc.createElement('button');openButton.type='button';openButton.textContent=copy.speak;openButton.hidden=true;
  const dialog=doc.createElement('div');dialog.className='xa-souvenir-dialog';dialog.hidden=true;
  const intro=doc.createElement('p');const list=doc.createElement('div');list.className='xa-souvenir-list';
  const detail=doc.createElement('p');detail.className='xa-souvenir-detail';detail.setAttribute('aria-live','polite');
  const notice=doc.createElement('small');notice.textContent=translate(VIRTUAL_ONLY_NOTICE);
  const close=doc.createElement('button');close.type='button';close.textContent=translate('Reprendre la visite');
  const retain=doc.createElement('button');retain.type='button';retain.textContent=copy.retain;retain.hidden=true;
  const clearSelection=doc.createElement('button');clearSelection.type='button';clearSelection.textContent=copy.clear;clearSelection.hidden=true;
  const selectionLabel=doc.createElement('small');selectionLabel.setAttribute('aria-live','polite');
  // Canvas-adjacent readout outside the compact menu. No modal, no navigation.
  const readout=doc.createElement('section');readout.id='vendorReadout';readout.hidden=true;readout.setAttribute('aria-label',translate('Atelier virtuel'));
  const roTitle=doc.createElement('strong');roTitle.setAttribute('aria-live','polite');
  const roDetail=doc.createElement('p');roDetail.setAttribute('aria-live','polite');
  const roActions=doc.createElement('div');roActions.className='vendor-readout-actions';
  const roRetain=doc.createElement('button');roRetain.type='button';roRetain.textContent=copy.retain;
  const roClose=doc.createElement('button');roClose.type='button';roClose.textContent=translate('Reprendre la visite');
  const roCount=doc.createElement('small');roCount.setAttribute('aria-live','polite');
  roActions.append(roRetain,roClose);readout.append(roTitle,roDetail,roActions,roCount);doc.body.append(readout);
  function renderSelection(){const q=selection.snapshot();selectionLabel.textContent=q.retained.length?copy.selection+' · '+q.retained.length:'';clearSelection.hidden=!q.retained.length;retain.hidden=!q.item||q.retained.includes(q.item);roRetain.hidden=retain.hidden;roCount.textContent=q.retained.length?copy.selection+' · '+q.retained.length:''}
  retain.onclick=roRetain.onclick=()=>{if(adapter.visits.status(latest).open){selection.retain();renderSelection()}};
  clearSelection.onclick=()=>{selection.clear();renderSelection()};
  dialog.append(intro,list,detail,retain,clearSelection,selectionLabel,notice,close);root.append(h,status,openButton,dialog);host.append(root);
  let latest=null,shownOpen=false,shownStatus='',disposed=false;
  function clear(){dialog.hidden=true;shownOpen=false;detail.textContent='';list.replaceChildren();intro.textContent='';readout.hidden=true;roTitle.textContent='';roDetail.textContent='';selection.clear();renderSelection()}
  function update(state){if(disposed)return;latest=state;const s=adapter.visits.status(state);root.hidden=state?.walking!==true||state?.ascent===true||state?.site!==adapter.vendor.site;openButton.hidden=!s.available||s.open;dialog.hidden=!s.open;if(!s.open&&shownOpen)clear();if(root.hidden)return;let text=translate('Approche de l’atelier fictif pour découvrir trois créations.');const p=state?.position;if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)){const a=adapter.rendered.actorPosition,d=Math.hypot(p.x-a.x,p.z-a.z);const direction=Math.abs(a.x-p.x)>Math.abs(a.z-p.z)?(a.x>p.x?'est':'ouest'):(a.z>p.z?'sud':'nord');text=s.available?translate('Tu es devant l’atelier.'):`${translate('Atelier fictif')} : ${Math.round(d)} m · ${translate(direction)}`;}if(text!==shownStatus){shownStatus=text;status.textContent=text}}
  function open(greet=true){if(!latest||disposed)return false;const r=adapter.visits.begin(latest);if(!r.ok)return false;shownOpen=true;intro.textContent=r.lines.map(translate).join(' ');list.replaceChildren();detail.textContent=copy.hint;if(greet)onInteraction({kind:'greet',saleEnabled:false});update(latest);return true}
  function examineHit(id,state){if(!state||disposed)return false;latest=state;if(!adapter.visits.status(state).open&&!open(false))return false;const x=adapter.visits.examine(state,id);if(!x.ok){update(state);return false}if(!selection.inspect(id))return false;detail.textContent=translate(x.item.title)+' — '+translate(x.item.description);roTitle.textContent=translate(x.item.title);roDetail.textContent=translate(x.item.description);readout.hidden=false;renderSelection();onInteraction({kind:'examine',item:x.item.id,saleEnabled:false});update(state);return true}
  openButton.addEventListener('click',open);function shut(){adapter.visits.close();clear();onInteraction({kind:'close',saleEnabled:false});update(latest);if(openButton.getClientRects().length)openButton.focus()}close.addEventListener('click',shut);roClose.addEventListener('click',shut);
  return Object.freeze({root,update,open,examineHit,dispose(){if(disposed)return;disposed=true;adapter.visits.close();root.remove();readout.remove()}})
}
