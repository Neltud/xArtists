import {SACsay_PIN,SACsay_RECEIPT} from './sacsay-release-proof.mjs';
export const SITE=Object.freeze({
 id:'sacsayhuaman',catalogueIndex:23,label:'Sacsayhuamán',
 lat:-13.509375,lon:-71.982007,
 source:'https://repositorio.unsaac.edu.pe/server/api/core/bitstreams/fae97669-f285-4c20-a9bd-2639628861fe/content#page=46',
 sourceCoordinates:'13°30′33.75″ S, 71°58′55.2252″ W',
 authority:'https://www.culturacusco.gob.pe/parques/saqsaywaman/',
 route:'../sacsayhuaman/?mode=story', publicOrigin:'https://xartists.art', canonicalPath:'/game/heritage/sacsayhuaman/',
 previousEntrySHA256:'1ada5274d1f51e0e21d44ced669312dc3dbfb5380719b80634ce8d9ddee10ce3',
 sourceManifestSHA256:'16a33efb5218cfeeec1051907e0274477ca34e4a6f9b7afe508c7c1c6bc5dedc',
 bundleSHA256:'569195b5c4dbe6223c1e650b7f55b1c8d3e512d58e9832a0b81e2d1b75f22cfa',
 localeBundleSHA256:'3d4e9fe3a7d7ddc60bb56c36b62879e40fcd867fa955f754a9c2a3d0303616c1'
});
export const missionForIndex=i=>i===SITE.catalogueIndex?SITE:null;
export const missionForId=id=>id===SITE.id?SITE:null;
export const documentedMissionGroups=()=>[{name:SITE.label,lat:SITE.lat,lon:SITE.lon,ids:[SITE.catalogueIndex]}];
const hash=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
const clean=proof=>proof?.trustedControls===true&&proof.collisionAndRay===true&&proof.injection===false&&proof.browserErrors===0&&proof.httpErrors===0&&proof.glErrors===0&&proof.externalRequests===0&&proof.externalWrites===0;
// Full route can be a genuine V1 native local preview, because the mission
// engine hash is unchanged. The V2 entry/atlas proof is a distinct mandatory
// observation; do not imply that the old full route entered via the map.
export function validateSacsayFullRoute(proof,w,l){
 if(!proof||proof.scope!=='native-local-full-route'||proof.width!==w||proof.lang!==l||proof.count!==9||
  proof.bundleSHA256!==SITE.bundleSHA256||![SITE.previousEntrySHA256,SITE.localeBundleSHA256].includes(proof.entrySHA256)||
  proof.entryMethod!=='direct-local-preview'||proof.atlasReturned!==true||proof.virtualReward!==true||proof.fictionGate!==true||proof.wrongCodeRejected!==true||!clean(proof)||!Array.isArray(proof.segments)||!proof.segments.length)return false;
 let next=1,previous=null;const seen=new Set();
 for(const s of proof.segments){if(s.first!==next||!Number.isInteger(s.last)||s.last<s.first||s.last>9||s.previousSHA256!==previous||s.ordinaryResume!==Boolean(previous)||!hash(s.receiptSHA256)||!hash(s.screenshotSHA256)||seen.has(s.receiptSHA256))return false;seen.add(s.receiptSHA256);previous=s.receiptSHA256;next=s.last+1;}
 return next===10&&proof.continuity===(proof.segments.length===1?'continuous':'ordinary-saved-resume');
}
export function validateSacsayIntegratedRoute(proof,w,l,pin){
 return !!proof&&['fixtureManifestSHA256','atlasFixtureSHA256','atlasSourceSHA256','atlasPortalModuleSHA256'].every(k=>hash(pin?.[k]))&&proof.scope==='native-loopback-atlas-integration'&&proof.width===w&&proof.lang===l&&proof.bundleSHA256===SITE.bundleSHA256&&proof.entrySHA256===SITE.localeBundleSHA256&&proof.sourceManifestSHA256===SITE.sourceManifestSHA256&&
 proof.fixtureManifestSHA256===pin?.fixtureManifestSHA256&&proof.atlasFixtureSHA256===pin?.atlasFixtureSHA256&&proof.atlasSourceSHA256===pin?.atlasSourceSHA256&&proof.atlasPortalModuleSHA256===pin?.atlasPortalModuleSHA256&&
 proof.localPreviewOnly===true&&proof.markerSelected===true&&proof.atlasEntered===true&&proof.firstObjective==='joint-a'&&proof.firstObjectiveCount===1&&proof.atlasReturned===true&&proof.existing23Preserved===true&&
 Array.isArray(proof.firstSavePrefix)&&proof.firstSavePrefix.length===1&&proof.firstSavePrefix[0]==='joint-a'&&Array.isArray(proof.postReturnSavePrefix)&&proof.postReturnSavePrefix.length===1&&proof.postReturnSavePrefix[0]==='joint-a'&&
 hash(proof.receiptSHA256)&&hash(proof.screenshotSHA256)&&clean(proof);
}
// Canonical body hash excludes receiptSHA256 itself, avoiding a self-referential
// hash. Build authenticates this body and exact emitted inventory, not merely
// the browser-visible shape. Only the independently reviewed static pin may open it.
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));return value}
export function canonicalSacsayReceiptJSON(p){const {receiptSHA256,...body}=p;return JSON.stringify(stable(body))}
export function validateSacsayInventoryBinding(pin,receipt,actual){return hash(actual)&&pin?.artifactInventorySHA256===actual&&receipt?.artifactInventorySHA256===actual}
export function validateSacsayCertificate(pin,p,kind='production'){
 if(!pin||!p||kind!==pin.kind||kind!==p.kind||!['production','synthetic-fixture'].includes(kind))return false;
 const identityFields=['artifactInventorySHA256','fixtureManifestSHA256','atlasFixtureSHA256','atlasSourceSHA256','atlasPortalModuleSHA256'];
 if(!hash(pin.receiptSHA256)||p.receiptSHA256!==pin.receiptSHA256||
  p.schema!=='xartists-sacsay-release/v2'||p.site!==SITE.id||p.route!==SITE.route||p.publicOrigin!==SITE.publicOrigin||p.canonicalPath!==SITE.canonicalPath||pin.publicOrigin!==SITE.publicOrigin||pin.canonicalPath!==SITE.canonicalPath||
  p.sourceManifestSHA256!==SITE.sourceManifestSHA256||p.bundleSHA256!==SITE.bundleSHA256||p.localeBundleSHA256!==SITE.localeBundleSHA256||
  pin.sourceManifestSHA256!==SITE.sourceManifestSHA256||pin.bundleSHA256!==SITE.bundleSHA256||pin.localeBundleSHA256!==SITE.localeBundleSHA256||
  !identityFields.every(k=>hash(pin[k])&&p[k]===pin[k])||p.reviewed!==true||p.licensedAssets!==true||p.commerce!==false||p.worldTravel!==false||
  p.synthetic!==(kind==='synthetic-fixture')||p.nativeReal!==(kind==='production')||
  !validateSacsayFullRoute(p.mobile?.fullRoute,390,'fr')||!validateSacsayFullRoute(p.desktop?.fullRoute,960,'en')||
  !validateSacsayIntegratedRoute(p.mobile?.integration,390,'fr',pin)||!validateSacsayIntegratedRoute(p.desktop?.integration,960,'en',pin))return false;
 return true;
}
export function missionLaunchURL(id){
 return id===SITE.id&&validateSacsayCertificate(SACsay_PIN,SACsay_RECEIPT,'production')?SITE.route:null;
}
export function renderDocumentedMission(root,index,t=x=>x,lang='fr'){
 return renderSacsayCard(root,index,t,lang,missionLaunchURL(SITE.id));
}
export function renderSacsayCard(root,index,t,lang,href){
 if(!missionForIndex(index))return null;
 const doc=root.ownerDocument,section=doc.createElement('section');section.className='archaeology-reference';root.append(section);
 const status=doc.createElement('p');status.className='archaeology-status';status.textContent=t('Repère documentaire · enquête en préparation. Aucun portail, déplacement PNJ, commerce ou crédit actif.');section.append(status);
 const line=doc.createElement('p');line.textContent=SITE.label+' · '+SITE.lat.toFixed(5)+', '+SITE.lon.toFixed(5)+' — '+(lang==='en'?'Park reference, datum/accuracy unspecified; not a surveyed wall point.':'Référence du parc, datum/précision non indiqués ; pas un point levé sur un mur.');section.append(line);
 const src=doc.createElement('a');src.textContent='UNSAAC · '+(lang==='en'?'Geographic reference':'Référence géographique');src.href=SITE.source;src.target='_blank';src.rel='noopener';section.append(src);
 if(href===SITE.route){const a=doc.createElement('a');a.className='archaeology-live-link';a.href=SITE.route;a.textContent=t('Explorer le parcours virtuel →');section.append(a);status.textContent=t('Parcours virtuel autonome validé · sans commerce ni déplacement PNJ.');return SITE.route;}
 return null;
}
