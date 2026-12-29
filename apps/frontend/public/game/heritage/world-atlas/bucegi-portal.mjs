import {BUCEGI_RELEASE_RECEIPT,BUCEGI_PUBLIC_ALLOWLIST} from './bucegi-release-proof.mjs';
export const BUCEGI_SITE=Object.freeze({id:'bucegi',catalogueIndex:22,label:'Bucegi · Babele et Sfinxul',lat:45.40658,lon:25.47158,plannedPath:'../bucegi/?mode=story'});
// Source-controlled release allowlist: exact verified artifact only, no
// browser parameters, local state, external service, or arbitrary route.
const BUNDLE='c4b98606f28134c5150449666a66bd2b241c16c50680d46ff91ac833b3aecc0b';
const MOBILE='65a6b8c68afe4990ccc7421ca9eb9babddb423a4584621a3c33d0221a5861984';
const DESKTOP_FRESH='69765133b6a2d686fc7eaa11ef000ab72708d8031349eb987e144df78cb40ae1';
const DESKTOP_RESUME='4b7dea09afbc414312751afee3ac043690c2fa6b66a3720d342d647e25422b63';
const LINKS=Object.freeze(['f06020e89c29210d59fb796a4888be679cff1b6d2aaac4cc51bca1fcb8efdfac','e250954e8b82b610b35f4ad1d180ba3d56df49fa495f7718bf87caf55bf1a8a2']);
export function bucegiLaunchURL(){
 const p=BUCEGI_RELEASE_RECEIPT;
 if(p?.schema!=='xartists-bucegi-release-receipt/v1'||p?.integrationManifestSHA256!=='0bdc0e91764b8ad46c18d083c128dbab471434abf319d6e49a9014f11f381795'||p?.desktop?.summarySHA256!=='01aae9a6437d9f04945a5ff55e847aae98b68b9231fa608658c2ed4d4b570ce9'||p?.desktop?.continuity!=='13 fresh + 1 ordinary saved resume, not continuous'||BUCEGI_PUBLIC_ALLOWLIST.length!==1||BUCEGI_PUBLIC_ALLOWLIST[0]!==BUCEGI_SITE.id||p?.site!==BUCEGI_SITE.id||p.bundleSHA256!==BUNDLE||p.publicRoute!==BUCEGI_SITE.plannedPath||p.mobile?.width!==390||p.mobile?.count!==14||p.mobile?.fresh!==true||p.mobile?.receiptSHA256!==MOBILE||p.desktop?.width!==960||p.desktop?.count!==14||p.desktop?.freshSHA256!==DESKTOP_FRESH||p.desktop?.resumeSHA256!==DESKTOP_RESUME||p.integrated?.length!==2||!p.integrated.every((r,i)=>r.width===[390,960][i]&&r.firstObjective===1&&r.returnedAtlas===true&&r.receiptSHA256===LINKS[i]))return null;
 return BUCEGI_SITE.plannedPath;
}
export function isBucegiIndex(i){return i===BUCEGI_SITE.catalogueIndex;}
export function renderBucegiPortal(root,t=x=>x){const doc=root.ownerDocument,p=doc.createElement('p');p.className='bucegi-status';const href=bucegiLaunchURL();p.textContent=t(href?'Parcours virtuel autonome · formations naturelles interprétées, relief régional Copernicus. Les passages scénarisés sont pédagogiques puis fictifs. Sans vente, transaction ni trajet réel.':'Expédition Bucegi en préparation · portail non disponible.');root.append(p);if(href){const a=doc.createElement('a');a.className='bucegi-public-link';a.href=href;a.textContent=t('Explorer les Bucegi →');root.append(a);}return href;}
