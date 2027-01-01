import {BUCEGI_RELEASE_RECEIPT,BUCEGI_PUBLIC_ALLOWLIST} from './bucegi-release-proof.mjs';
export const BUCEGI_SITE=Object.freeze({id:'bucegi',catalogueIndex:22,label:'Bucegi · Babele et Sfinxul',lat:45.40658,lon:25.47158,plannedPath:'../bucegi/?mode=story'});
// Source-controlled release allowlist: exact verified artifact only, no
// browser parameters, local state, external service, or arbitrary route.
const BUNDLE='7447021384ea4c8e00baf9d295e91c6d0c9aa2d0768eadb5d4eb498f069f8976';
const SOURCE_MANIFEST='d9950cfd13bfa52edaa184173ac4e667005d3c0bd8e98bf8ca1209d90801dbaf';
const INTEGRATION='7b8d4219e5375006d6a3a75d924344b3461d22e73bd0d1951c6c0704a832a88c';
const MOBILE=Object.freeze({"width":390,"height":844,"language":"fr","localeSource":"query","receiptSHA256":"43b4384fb8f2d87cb814506d6e0d1180da985c7e7eedfc0ca39bdd244f6d89a5","assertions":122,"count":14,"continuity":"14 fresh continuous"});
const DESKTOP=Object.freeze({"width":1280,"height":720,"language":"fr","localeSource":"query","receiptSHA256":"3885f563c9bdad61ef8a222311ed3fc5a7462b990e7117f6894e51a0050d0a2b","assertions":122,"count":14,"continuity":"14 fresh continuous"});
const INTEGRATED_MOBILE=Object.freeze({"width":390,"height":844,"language":"fr","localeSource":"atlas-referrer","receiptSHA256":"673bc11c25c0392bb4e3ad278ff12e015e0ff5e5ef0f5cbd61a2fa7149bad416","assertions":22,"firstObjective":1,"returnedAtlas":true,"atlasDestinations":24});
const INTEGRATED_DESKTOP=Object.freeze({"width":960,"height":720,"language":"en","localeSource":"atlas-referrer","receiptSHA256":"fdbb107c81c532d251c5ff0de1cabfcb929440097c9893c5dce474d232b12272","assertions":22,"firstObjective":1,"returnedAtlas":true,"atlasDestinations":24});
const exactReceipt=(actual,expected)=>actual&&Object.keys(actual).length===Object.keys(expected).length&&Object.entries(expected).every(([key,value])=>actual[key]===value);
export function bucegiLaunchURL(){
 const p=BUCEGI_RELEASE_RECEIPT;
 if(p?.schema!=='xartists-bucegi-release-receipt/v2'||p.site!==BUCEGI_SITE.id||p.bundleSHA256!==BUNDLE||p.sourceManifestSHA256!==SOURCE_MANIFEST||p.integrationManifestSHA256!==INTEGRATION||BUCEGI_PUBLIC_ALLOWLIST.length!==1||BUCEGI_PUBLIC_ALLOWLIST[0]!==BUCEGI_SITE.id||p.publicRoute!==BUCEGI_SITE.plannedPath||!exactReceipt(p.mobile,MOBILE)||!exactReceipt(p.desktop,DESKTOP)||p.integrated?.length!==2||!exactReceipt(p.integrated[0],INTEGRATED_MOBILE)||!exactReceipt(p.integrated[1],INTEGRATED_DESKTOP))return null;
 return BUCEGI_SITE.plannedPath;
}
export function isBucegiIndex(i){return i===BUCEGI_SITE.catalogueIndex;}
export function renderBucegiPortal(root,t=x=>x){const doc=root.ownerDocument,p=doc.createElement('p');p.className='bucegi-status';const href=bucegiLaunchURL();p.textContent=t(href?'Parcours virtuel autonome · formations naturelles interprétées, relief régional Copernicus. Les passages scénarisés sont pédagogiques puis fictifs. Sans vente, transaction ni trajet réel.':'Expédition Bucegi en préparation · portail non disponible.');root.append(p);if(href){const a=doc.createElement('a');a.className='bucegi-public-link';a.href=href;a.textContent=t('Explorer les Bucegi →');root.append(a);}return href;}
