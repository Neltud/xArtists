import {BUCEGI_RELEASE_RECEIPT,BUCEGI_PUBLIC_ALLOWLIST} from './bucegi-release-proof.mjs';
export const BUCEGI_SITE=Object.freeze({id:'bucegi',catalogueIndex:22,label:'Bucegi · Babele et Sfinxul',lat:45.40658,lon:25.47158,plannedPath:'../bucegi/?mode=story'});
// Source-controlled release allowlist: exact verified artifact only, no
// browser parameters, local state, external service, or arbitrary route.
const BUNDLE='c610a314b34cea8b5fa481826e7a6c40b1ffc68f740ae296c8434bf4fa346193';
const MOBILE_FRESH='281c6a420efb44b0c2d1e3b62f826e41bc00ad3128462b21b71a11bcdf1e88ca';
const MOBILE_RESUME='f6b015f2981f0d41143b9c1a383c7383da3e361eaddcc91cfd67f6551f260d4b';
const DESKTOP='3ffd8fcec56743a7d3693ea62c35b7a9d42056d7af73603992f7178ce5f166fd';
const INTEGRATION='b4b460a8bb620487a2ff7f1685028f41f03831e47c4374b3e128e71f9109e45d';
const SOURCE_MANIFEST='6228b17fa908736e58fcc9f2f42381ecbad247b7e5e38d893d298b20fce9471f';
export function bucegiLaunchURL(){
 const p=BUCEGI_RELEASE_RECEIPT;
 if(p?.schema!=='xartists-bucegi-release-receipt/v1'||p?.integrationManifestSHA256!==INTEGRATION||p?.sourceManifestSHA256!==SOURCE_MANIFEST||BUCEGI_PUBLIC_ALLOWLIST.length!==1||BUCEGI_PUBLIC_ALLOWLIST[0]!==BUCEGI_SITE.id||p?.site!==BUCEGI_SITE.id||p.bundleSHA256!==BUNDLE||p.publicRoute!==BUCEGI_SITE.plannedPath||p.mobile?.width!==390||p.mobile?.language!=='fr'||p.mobile?.localeSource!=='default'||p.mobile?.count!==14||p.mobile?.continuity!=='7 fresh + 7 ordinary saved resume, not continuous'||p.mobile?.freshSHA256!==MOBILE_FRESH||p.mobile?.resumeSHA256!==MOBILE_RESUME||p.desktop?.width!==960||p.desktop?.language!=='en'||p.desktop?.localeSource!=='atlas-referrer'||p.desktop?.count!==14||p.desktop?.continuity!=='14 fresh continuous'||p.desktop?.receiptSHA256!==DESKTOP||p.integrated?.length!==2||!p.integrated.every((r,i)=>r.width===[390,960][i]&&r.language===['fr','en'][i]&&r.firstObjective===1&&r.returnedAtlas===true&&r.receiptSHA256===[MOBILE_RESUME,DESKTOP][i])||p.integrated[0].freshSHA256!==MOBILE_FRESH)return null;
 return BUCEGI_SITE.plannedPath;
}
export function isBucegiIndex(i){return i===BUCEGI_SITE.catalogueIndex;}
export function renderBucegiPortal(root,t=x=>x){const doc=root.ownerDocument,p=doc.createElement('p');p.className='bucegi-status';const href=bucegiLaunchURL();p.textContent=t(href?'Parcours virtuel autonome · formations naturelles interprétées, relief régional Copernicus. Les passages scénarisés sont pédagogiques puis fictifs. Sans vente, transaction ni trajet réel.':'Expédition Bucegi en préparation · portail non disponible.');root.append(p);if(href){const a=doc.createElement('a');a.className='bucegi-public-link';a.href=href;a.textContent=t('Explorer les Bucegi →');root.append(a);}return href;}
