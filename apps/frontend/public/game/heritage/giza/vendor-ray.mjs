// Private native shop candidate. No network, order, payment or mission mutation.
const ITEMS=Object.freeze({'stone-study':'stone-study','picture-card':'embroidered-card','boat-study':'alabaster-boat-study'});
export const PRODUCT_IDS=Object.freeze(Object.values(ITEMS));
export function productForPart(name){return ITEMS[name]??null;}
function visibleHierarchy(object){for(let o=object;o;o=o.parent)if(o.visible===false)return false;return true;}
function opaqueHit(hit){const o=hit?.object;if(!o?.isMesh||!visibleHierarchy(o)||!Number.isFinite(hit.distance)||hit.distance<0)return false;const m=Array.isArray(o.material)?o.material[hit.face?.materialIndex??0]:o.material;return !!m&&m.visible!==false&&!(m.transparent===true&&m.opacity<.15);}
function under(o,ancestor){if(!ancestor)return false;for(;o;o=o.parent)if(o===ancestor)return true;return false;}
export function firstVendorTarget(hits,{root,actor,maxDistance=4.5,enabled=false}={}){
 if(!enabled||!root||!Array.isArray(hits)||!Number.isFinite(maxDistance)||maxDistance<=0)return null;
 const hit=hits.filter(opaqueHit).sort((a,b)=>a.distance-b.distance)[0];
 if(!hit||hit.distance>maxDistance)return null;
 if(under(hit.object,actor))return hit.distance<=3.35?{kind:'actor'}:null;
 if(!under(hit.object,root))return null;
 const item=hit.object.userData?.vendorProductId;
 return PRODUCT_IDS.includes(item)?{kind:'item',item,hitDistance:hit.distance}:null;
}
// Preserve the base terrain/monument closest result; only block when an actual
// visible vendor/actor mesh is closer or tied. No click-through and no new credit.
export function educationRayBlocked(baseHit,vendorHits){return !!baseHit&&Number.isFinite(baseHit.distance)&&Array.isArray(vendorHits)&&vendorHits.some(h=>opaqueHit(h)&&h.distance<=baseHit.distance)}
export function trustedTap(start,end,blocked){return !!start&&!blocked&&end?.isTrusted===true&&start.id===end.pointerId&&Math.hypot(end.clientX-start.x,end.clientY-start.y)<=6;}
export function createLocalSelection(){
 let item=null;const retained=new Set();
 return Object.freeze({inspect(id){if(!PRODUCT_IDS.includes(id))return false;item=id;return true},retain(){if(!item)return false;retained.add(item);return true},clear(){item=null;retained.clear()},snapshot(){return Object.freeze({item,retained:Object.freeze([...retained]),saleEnabled:false,missionCredit:false})}});
}
