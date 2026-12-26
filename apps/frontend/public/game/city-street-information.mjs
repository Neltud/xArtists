import {parseLibraryCatalogue,libraryInformationContent} from './city-library-information.mjs';
import {parseAcademyCurriculum,academyInformationContent} from './city-academy-information.mjs';

// Street information is read-only. Consume only the site's published artifacts:
// an attributable MultiversX economics observation and original editorial/catalog metadata.
// Never activate the legacy direct market collector or repeat third-party RSS headlines.
export const STREET_PRICE_MAX_AGE=4*60*60*1000;
const CATALOG_MAX_AGE=48*60*60*1000;
const TIME=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/;
const observationTime=s=>typeof s==='string'&&TIME.test(s)?Date.parse(s):NaN;
const validTime=(at,now)=>Number.isFinite(at)&&Number.isFinite(now)&&at<=now&&at>0;
const shortText=(s,max=160)=>{
 if(typeof s!=='string'||s.length>max||/[<>]/.test(s)||/[\u0000-\u001f\u007f]/.test(s))return '';
 return s.trim();
};
const utc=at=>new Date(at).toISOString().slice(0,16).replace('T',' ')+' UTC';
const date=at=>new Date(at).toISOString().slice(0,10);

// The cron writes this narrowly defined first-party item from MultiversX API /economics.
// The item ID is its collection epoch; never refresh its timestamp using updatedAt.
export function parseStreetEgld(raw,now=Date.now()){
 const updated=observationTime(raw?.updatedAt);
 if(raw?.version!==2||!validTime(updated,now)||!Array.isArray(raw.items)||raw.items.length>200)return null;
 const candidates=[];
 for(const item of raw.items){
  if(item?.source!=='EGLD'||item.link!=='https://explorer.multiversx.com/'||typeof item.id!=='string'||typeof item.title!=='string')continue;
  const id=/^egld-(\d{13})$/.exec(item.id),title=/^Cotation publique · \$(\d{1,8}\.\d{2}) \(API MultiversX economics\)$/.exec(item.title);
  if(!id||!title)continue;
  const at=Number(id[1]),price=Number(title[1]);
  if(!Number.isSafeInteger(at)||!validTime(at,now)||at>updated||!Number.isFinite(price)||price<=0)continue;
  if(item.timestamp!==new Date(at).toISOString().slice(11,16))continue;
  candidates.push({price,at});
 }
 candidates.sort((a,b)=>b.at-a.at);
 if(candidates.length>1&&candidates[0].at===candidates[1].at&&candidates[0].price!==candidates[1].price)return null;
 return candidates[0]??null;
}

// The latest published original journal is the source of truth; an old edition is an archive,
// never today's news. Read only the title and timestamp, not third-party source data.
export function parseStreetDaily(html,now=Date.now()){
 if(typeof html!=='string'||html.length>65000||!html.includes('xORUS DAILY / xARTISTS PRESS'))return null;
 const times=Array.from(html.matchAll(/<time\s+datetime="([^"]+)">[^<]*<\/time>/g));
 const headings=Array.from(html.matchAll(/<h1>([^<]*)<\/h1>/g));
 if(times.length!==1||headings.length!==1)return null;
 const at=observationTime(times[0][1]),title=shortText(headings[0][1].replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"'),150);
 return validTime(at,now)&&title?{at,title}:null;
}

// The artistic DAILY archive is separate from the xOrus press journal. Its canonical
// reviewed-publication validator is emitted byte-for-byte by the Vite build.
export function parseStreetArchive(raw,now=Date.now(),validateArchive){
 if(!Array.isArray(raw)||raw.length>1000||typeof validateArchive!=='function')return null;
 try{
  const verified=validateArchive(raw);
  if(!Array.isArray(verified)||verified.some(e=>!validTime(observationTime(e.publishedAt),now)))return null;
  if(!verified.length)return {empty:true};
  const edition=verified[0],title=shortText(edition.titleFr,200),at=observationTime(edition.publishedAt);
  return title?{title,at}:null;
 }catch{return null;}
}

// The museum's own published catalogue labels admitted Met Open Access/public-domain works.
// Display only metadata (no network image request or new art publication).
export function parseStreetCulture(raw,now=Date.now()){
 const at=observationTime(raw?.generatedAt);
 if(raw?.source!=='collectionapi.metmuseum.org'||!validTime(at,now)||!Array.isArray(raw.works)||raw.works.length>100)return null;
 const work=raw.works.find(w=>w?.license==='Met Open Access / Public Domain'&&w.source==='met-api'&&
  Number.isSafeInteger(w.metId)&&w.metId>0&&w.id==='met-'+w.metId&&shortText(w.title,200)&&shortText(w.artist,150)&&shortText(w.year,80));
 if(!work)return null;
 return {at,title:shortText(work.title,200),artist:shortText(work.artist,150),year:shortText(work.year,80),metId:work.metId};
}

const kinds=Object.freeze({
 trading:'prices',wallet:'prices',status:'prices',liquidity:'prices',
 daily:'editorial',editions:'editorial',guide:'journal',ads:'journal',lia:'journal',
 museum:'culture','collective-gallery':'culture',academy:'academy'
});
export function streetInformationKind(b){return Object.hasOwn(kinds,b?.id)?kinds[b.id]:null;}
function streetPanelRectangles(b){
 const kind=streetInformationKind(b);
 if(!kind)return [];
 // Opposite façade signs at reading height, beside (not over) the door and above
 // wall art. Mounts extend past ornamental façade reliefs, not into traffic.
 const w=Math.min(4.2,b.w/2-1.6),h=w/2,y=2.72;
 if(w<1.6||y+h>b.height-.4)return [];
 return [-1,1].map(facing=>({symbol:'street-'+kind,street:kind,rect:{x:b.x+facing*(1.55+w/2),y,z:b.z+facing*(b.depth/2+(facing===1?2.05:.42)),w,h,facing}}));
}
export function streetInformationPanels(buildings,player){
 if(!player||![player.x,player.z].every(Number.isFinite))return [];
 return buildings.flatMap(b=>Math.hypot(b.x-player.x,b.z-player.z)<=46?streetPanelRectangles(b):[]);
}
export function addStreetInformationMounts(mesh,b,materialColor){
 for(const {rect:r} of streetPanelRectangles(b)){
  const metal=materialColor([.20,.24,.25],'metal'),dark=materialColor([.07,.10,.12],'metal');
  const wallZ=b.z+r.facing*b.depth/2;
  for(const side of [-1,1])mesh.box(r.x+side*r.w*.32,r.y+r.h*.35,(wallZ+r.z)/2,.12,.16,Math.abs(wallZ-r.z),metal);
  mesh.box(r.x,r.y-.035,r.z-r.facing*.10,r.w+.07,r.h+.07,.18,dark);
 }
}

export function streetInformationContent(kind,data,now=Date.now()){
 if(kind==='library')return libraryInformationContent(data?.library);
 if(kind==='academy')return academyInformationContent(data?.academy);
 if(kind==='prices'){
  const row=data?.egld,fresh=validTime(row?.at,now)&&Number.isFinite(row.price)&&row.price>0&&now-row.at<=STREET_PRICE_MAX_AGE;
  const quote=fresh?'EGLD · '+row.price.toFixed(2).replace('.',',')+' USD':'EGLD · indisponible';
  const dateLine=row&&validTime(row.at,now)?(fresh?'Relevé indicatif · ':'Relevé expiré · ')+utc(row.at):'Aucun relevé validé';
  return {heading:'MARCHÉS / REPÈRES',lines:[quote,'TRO / MEX / HTM · indisponibles','Autres jetons · sans relevé validé'],caption:dateLine,source:'MultiversX economics · pas en temps réel',tone:'#79dbcf'};
 }
 if(kind==='editorial'){
  const row=data?.archive;
  if(row?.empty===true)return {heading:'xARTISTS DAILY / ÉDITIONS',lines:['Aucune édition vérifiée publiée'],caption:'Archive éditoriale vide',source:'xArtists DAILY · publication contrôlée',tone:'#e8c782'};
  if(!validTime(row?.at,now))return {heading:'xARTISTS DAILY / ÉDITIONS',lines:['Archive indisponible'],caption:'Aucun bulletin publié vérifié',source:'xArtists DAILY · publication contrôlée',tone:'#e8c782'};
  return {heading:'xARTISTS DAILY / ÉDITIONS',lines:[row.title],caption:(date(row.at)===date(now)?'Édition publiée · ':'Édition archivée · ')+utc(row.at),source:'xArtists DAILY · édition éditoriale vérifiée',tone:'#e8c782'};
 }
 if(kind==='journal'){
  const row=data?.daily;
  if(!validTime(row?.at,now))return {heading:'xORUS DAILY / PRESSE',lines:['Édition indisponible'],caption:'Aucun bulletin publié vérifié',source:'xOrus DAILY · archives',tone:'#e8c782'};
  return {heading:'xORUS DAILY / PRESSE',lines:[row.title],caption:(date(row.at)===date(now)?'Édition publiée · ':'Édition archivée · ')+utc(row.at),source:'xOrus DAILY · journal en lecture seule',tone:'#e8c782'};
 }
 const row=data?.culture;
 if(!validTime(row?.at,now))return {heading:'CULTURE / COLLECTIONS',lines:['Catalogue indisponible'],caption:'Aucun inventaire validé',source:'Met Open Access · domaine public',tone:'#d6c9ff'};
 return {heading:'CULTURE / COLLECTIONS',lines:[row.title,row.artist+' · '+row.year],caption:(now-row.at>CATALOG_MAX_AGE?'Catalogue archivé · ':'Catalogue daté · ')+date(row.at),source:'The Metropolitan Museum of Art · domaine public',tone:'#d6c9ff'};
}
export function streetInformationText(content){return [content.heading,...content.lines,content.caption,content.source].join(' · ');}

const SOURCES=Object.freeze([
 ['egld','../data/live_news.json',128000,(text,now)=>parseStreetEgld(JSON.parse(text),now)],
 ['daily','./journal/index.html',65000,parseStreetDaily],
 ['archive','../data/daily/editions.json',256000,null],
 ['culture','../data/museum_catalog_daily.json',256000,(text,now)=>parseStreetCulture(JSON.parse(text),now)],
 ['academy','../data/tca/module_01_sfumato.json',16000,text=>parseAcademyCurriculum(JSON.parse(text))]
]);
export function createStreetInformation({request=fetch,now=Date.now,hidden=()=>false,libraryReader=async()=>{const {libraryBooks}=await import('./verified-library-editorial.mjs');return libraryBooks;},archiveValidator=async()=>{const {validateArchive}=await import('./verified-daily-archive.mjs');return validateArchive;}}={}){
 let state={},last=-Infinity,pending=null,library=null;
 async function readLibrary(){
  try{library??=parseLibraryCatalogue(await libraryReader());}catch{}
  return ['library',library];
 }
 async function read([key,url,max,parse]){
  try{
   const r=await request(url,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!r.ok||Number(r.headers?.get('content-length')||0)>max)throw Error('street information unavailable');
   const text=await r.text();
   if(text.length>max)return [key,null];
   if(key==='archive')return [key,parseStreetArchive(JSON.parse(text),now(),await archiveValidator())];
   return [key,parse(text,now())];
  }catch{return [key,null];}
 }
 return {
  get state(){return state;},
  // Called from rendering only near a façade; bounded, same-origin and no provider requests.
  refresh(){
   if(hidden()||pending||now()-last<60000)return pending;
   last=now();
   pending=Promise.all([...SOURCES.map(read),readLibrary()]).then(rows=>{state=Object.fromEntries(rows);return state;}).finally(()=>{pending=null;});
   return pending;
  }
 };
}

function wordLines(ctx,text,maxWidth,limit){
 const words=text.split(/\s+/),lines=[];let line='';
 for(const word of words){
  const next=line?line+' '+word:word;
  if(ctx.measureText(next).width<=maxWidth){line=next;continue;}
  if(line)lines.push(line);
  line=word;
 }
 if(line)lines.push(line);
 if(lines.length>limit){lines.length=limit;lines[limit-1]=lines[limit-1].replace(/\S+$/,'').trimEnd()+'…';}
 return lines;
}
export function drawStreetInformationPanel(ctx,content,w=512,h=256){
 ctx.save();
 ctx.fillStyle='#11181d';ctx.fillRect(0,0,w,h);
 ctx.fillStyle=content.tone;ctx.fillRect(0,0,9,h);
 ctx.strokeStyle='#526064';ctx.lineWidth=2;ctx.strokeRect(10,2,w-12,h-4);
 ctx.textAlign='left';ctx.textBaseline='top';ctx.font='700 21px system-ui';ctx.fillStyle=content.tone;
 ctx.fillText(content.heading,24,16,w-48);
 ctx.fillStyle='#f6f2e7';let y=53;
 for(let i=0;i<content.lines.length;i++){
  ctx.font=i===0?((content.price||content.heading.startsWith('MARCHÉS'))?'700 38px system-ui':'700 29px system-ui'):'600 23px system-ui';
  const max=i===0?(content.lines.length===1?4:2):1;
  for(const line of wordLines(ctx,content.lines[i],w-48,max)){ctx.fillText(line,24,y,w-48);y+=i===0?((content.price||content.heading.startsWith('MARCHÉS'))?43:32):27;}
 }
 ctx.fillStyle='#c2d0d0';ctx.font='600 15px system-ui';ctx.fillText(content.caption,24,h-51,w-48);
 ctx.fillStyle=content.tone;ctx.font='15px system-ui';ctx.fillText(content.source,24,h-29,w-48);
 ctx.restore();
}
