import {merchRouteFor} from './city-merch-module-routes.mjs';
import {coverageForPlace,currentWorldCoverage,hasPlaceCoverage} from './city-world-coverage.mjs';
import {localizedPlaceInfo,moduleLocaleLabels} from './city-module-locales.mjs';
import {addAdvertisingMounts} from './city-exterior-signage.mjs';
// Read-only editorial catalogue shared by the standalone city and the dApp.
// Dated, original factual paraphrases, not a feed or a rights transfer.
const catalogueURL=new URL('./place-information.json',import.meta.url);
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const nonempty=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
export function validatePlaceCatalog(data){
 if(data?.version!==1||data.basis!=='original-factual-paraphrase'||!/^\d{4}-\d{2}-\d{2}$/.test(data.reviewedOn)||!record(data.sources)||!record(data.places))return null;
 if(!Object.keys(data.places).length||!Object.keys(data.sources).length)return null;
 for(const [id,s] of Object.entries(data.sources)){
  if(!/^[a-z0-9-]+$/.test(id)||!nonempty(s?.name,80)||!nonempty(s?.url,500))return null;
  try{const u=new URL(s.url);if(u.protocol!=='https:'||u.username||u.password)return null}catch{return null}
 }
 for(const [id,p] of Object.entries(data.places)){
  if(!/^[a-z0-9-]+$/.test(id)||!p||!Object.hasOwn(data.sources,p.source)||
   !nonempty(p.titleFr,70)||!nonempty(p.titleEn,70)||!nonempty(p.fr,300)||!nonempty(p.en,300))return null;
 }
 return data;
}
let pending=null;
export async function loadPlaceCatalog(fetchImpl=globalThis.fetch){
 async function read(){
  try{
   const response=await fetchImpl(catalogueURL,{credentials:'omit'});
   if(!response.ok)return null;
   const body=await response.text();
   return body.length<=96_000?validatePlaceCatalog(JSON.parse(body)):null;
  }catch{return null}
 }
 if(fetchImpl!==globalThis.fetch)return read();
 if(!pending)pending=read().then(data=>{if(!data)pending=null;return data});
 return pending;
}
export function placeInformation(catalog,id){
 if(!record(catalog?.places)||!record(catalog?.sources)||typeof id!=='string'||!Object.hasOwn(catalog.places,id))return null;
 const place=catalog.places[id],source=catalog.sources[place?.source];
 if(!place||!source)return null;
 return {...place,source,reviewedOn:catalog.reviewedOn};
}
export function setPlaceInfoCard(card,catalog,id,name='',locale='fr'){
 if(!card)return;
 const original=placeInformation(catalog,id),info=localizedPlaceInfo(original,id,locale),labels=moduleLocaleLabels(locale),key=info?JSON.stringify([id,name,locale,info.title,info.text,info.source.name,info.source.url,info.reviewedOn]):'';
 // Refresh live context independently of the static plaque's cache key.
 const liveBox=card.querySelector('[data-info-live]');
 if(liveBox){
  const feed=info&&hasPlaceCoverage(id)?currentWorldCoverage():null;
  const liveKey=feed?JSON.stringify([id,locale,feed.at,feed.items]):'';
  if(card.dataset.liveInfoKey!==liveKey){
   card.dataset.liveInfoKey=liveKey;
   const live=coverageForPlace(id,feed,Date.now(),locale==='fr');
   liveBox.lang=locale==='fr'?'fr':'en';liveBox.dir='ltr';
   liveBox.hidden=!live;
   if(live){
    card.querySelector('[data-info-live-title]').textContent=live.title;
    card.querySelector('[data-info-live-text]').textContent=live.text;
    card.querySelector('[data-info-live-note]').textContent=live.note;
    const link=card.querySelector('[data-info-live-source]');link.href=live.source.url;link.textContent=(locale==='fr'?'Source : ':'Source: ')+live.source.name;
   }
  }
 }
 if(card.dataset.infoKey===key){card.hidden=!info;return}
 card.dataset.infoKey=key;card.hidden=!info;
 if(!info)return;
 const title=card.querySelector('[data-info-title]'),body=card.querySelector('[data-info-text]');
 title.textContent=(name?name+' · ':'')+info.title;body.textContent=info.text;
 for(const el of [title,body]){el.lang=info.locale;el.dir=info.locale==='ar'?'rtl':'ltr';}
 const a=card.querySelector('[data-info-source]');a.textContent=labels.source+info.source.name;a.href=info.source.url;a.lang=locale;a.dir=locale==='ar'?'rtl':'ltr';
 const note=card.querySelector('[data-info-note]');note.textContent=labels.note+' · '+info.reviewedOn;const merch=merchRouteFor(id);if(merch&&merch.supplierFamilies.length&&['fr','en'].includes(locale))note.textContent+=locale==='fr'?' · Collection xArtists : fournisseurs à qualifier, aucune vente active.':' · xArtists collection: suppliers pending qualification, no active sale.';note.lang=locale;note.dir=locale==='ar'?'rtl':'ltr';
 card.setAttribute('aria-label',labels.context);
}
// Concise wayfinding names are attached to a canonical address, not invented services.
const names=Object.freeze({maison:'MAISON',daily:'DAILY',museum:'MUSEE',auction:'ENCHERES',rwa:'ART RWA',market:'MARCHE',tours:'VOYAGES',analytics:'ANALYSES',editions:'EDITIONS',venues:'STADE',guide:'ACCUEIL','world-rights':'DROITS',studio:'STUDIO','gallery-builder':'GALERIES','nft-factory':'NFT LAB',twin:'JUMEAUX',academy:'ACADEMIE',ads:'AFFICHES',lia:'XORUS',agents:'AGENTS',command:'VEILLE',lightning:'ECLAIRS',lab:'LABO',simulation:'SIMULER',entities:'RESEAUX',trading:'PAPER',tro:'TRO','tro-crosschain':'TRO INFO',staking:'STAKING',liquidity:'RESERVES',hatom:'HATOM',burnify:'BURNIFY',dao:'DAO',sale:'OFFRES',tip:'MECENAT',app:'SERVICES',wallet:'WALLET',portfolio:'ACTIFS',packs:'PACKS',account:'COMPTE',identity:'IDENTITE',payments:'JOURNAL',history:'ARCHIVES',status:'ETAT',legal:'JUSTICE','civic-hall':'FORUM','collective-gallery':'GALERIE','makers-house':'CREATEUR'});
export function placePlaqueLabel(b){return names[b.id]||String(b.signText||'INFO').toUpperCase().replace(/[^A-Z ]/g,'').slice(0,8)||'INFO'}
// Shallow enamel plaque: clear name and separate INFO cue, no blank billboard,
// no change to collisions or availability of financial/commerce features.
export function addPlacePlaque(m,b,materialColor,signPixels){
 const x=b.x-b.w*.27,z=b.z+b.depth/2+.11,y=1.77,W=Math.min(2.40,b.w*.30),H=.92;
 const dark=materialColor([.065,.095,.105],'metal'),glow=materialColor([.92,.84,.62],'light'),info=materialColor([.44,.95,.87],'light');
 m.box(x,y-.07,z,W,H,.11,dark);m.box(x,y-.07,z+.075,W,.036,.055,glow);
 m.box(x,y+H-.11,z+.075,W,.036,.055,glow);
 const write=(text,py,limit,color)=>{const {width,pixels}=signPixels(text),unit=Math.min(limit,(W-.22)/width);
  for(const [col,row] of pixels){const px=x+(col-(width-1)/2)*unit,Y=py+(2-row)*unit,pz=z+.067,r=unit*.41;
   m.quad([px-r,Y-r,pz],[px+r,Y-r,pz],[px+r,Y+r,pz],[px-r,Y+r,pz],color)}
 };
 write(placePlaqueLabel(b),y+.52,.075,glow);write('INFO',y+.14,.042,info);
 addAdvertisingMounts(m,b,materialColor,signPixels);
}

