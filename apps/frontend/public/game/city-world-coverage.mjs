export const coverageSourceUrl='https://www.gdeltproject.org/';
const apiUrl='https://xartists-access-api.onrender.com/v1/public/world-coverage';
export const maxCoverageAge=45*60*1000;
const labels=Object.freeze({
 all:'événements recensés dans les médias',
 statement:'déclarations recensées',
 cooperation:'événements de coopération recensés',
 conflict:'événements de conflit recensés'
});
const enLabels=Object.freeze({all:'events recorded in media',statement:'recorded statements',cooperation:'recorded cooperation events',conflict:'recorded conflict events'});
const places=Object.freeze({daily:['all'],ads:['all','statement'],lia:['all','cooperation'],command:['all','statement']});
const fresh=(at,now)=>Number.isFinite(at)&&Number.isFinite(now)&&at<=now+90_000&&now-at<=maxCoverageAge;
const format=(count,fr)=>new Intl.NumberFormat(fr?'fr-FR':'en-GB').format(count);
export const hasPlaceCoverage=id=>typeof id==='string'&&Object.hasOwn(places,id);
export function validatedCoverage(payload,now=Date.now()){
 if(payload?.status!=='live'||payload?.source?.name!=='GDELT'||payload.source.url!==coverageSourceUrl||
    typeof payload.observedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(payload.observedAt))return null;
 const at=Date.parse(payload.observedAt);
 if(!fresh(at,now))return null;
 if(!Array.isArray(payload.items)||payload.items.length!==4)return null;
 const seen=new Set(),normal=[];
 for(const item of payload.items){
  if(!Object.hasOwn(labels,item?.code)||seen.has(item.code)||!Number.isSafeInteger(item.count)||item.count<0||item.count>200000)return null;
  seen.add(item.code);normal.push({code:item.code,count:item.count});
 }
 const total=normal.find(x=>x.code==='all')?.count;
 if(!total||normal.filter(x=>x.code!=='all').reduce((n,x)=>n+x.count,0)>total)return null;
 normal.sort((a,b)=>Object.keys(labels).indexOf(a.code)-Object.keys(labels).indexOf(b.code));
 const clock=new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:'UTC'}).format(at);
 return {at,clock,items:normal,text:normal.map(({code,count})=>format(count,true)+' '+labels[code])};
}
// Only the four relevant media/analysis places receive the aggregate. Neither
// a verified news edition, financial signal, nor unique real-world event count.
export function coverageForPlace(id,feed,now=Date.now(),fr=true){
 if(!hasPlaceCoverage(id)||!fresh(feed?.at,now)||!Array.isArray(feed.items))return null;
 const rows=places[id].map(code=>feed.items.find(item=>item.code===code));
 if(rows.some(item=>!Number.isSafeInteger(item?.count)||item.count<0||item.count>200000))return null;
 const measured=new Date(feed.at).toISOString().slice(0,16).replace('T',' ')+' UTC';
 return {title:fr?'Veille médiatique · GDELT':'Media monitoring · GDELT',
  text:rows.map(({code,count})=>format(count,fr)+' '+(fr?labels:enLabels)[code]).join(' · '),
  note:measured+' · '+(fr?'lot recensé, pas des faits vérifiés':'reported batch, not verified facts'),
  source:{name:'GDELT',url:coverageSourceUrl}};
}
// One bounded read-only stream per document; the city ticker and contextual
// cards reuse it. Route views opt in only when the pedagogical panel is opened.
export function createWorldCoverageStore({fetchImpl=globalThis.fetch,now=Date.now,doc=globalThis.document}={}){
 const listeners=new Set();
 let feed=null,inflight=null,poll=null,expiry=null;
 const current=()=>fresh(feed?.at,now())?feed:null;
 const notify=()=>{const value=current();for(const fn of listeners){try{fn(value)}catch{}}};
 function setFeed(value){
  feed=value;clearTimeout(expiry);expiry=null;notify();
  if(value&&listeners.size)expiry=setTimeout(()=>{feed=null;expiry=null;notify();},Math.max(1,value.at+maxCoverageAge-now()+1));
 }
 function refresh(){
  if(!listeners.size||doc?.hidden||inflight)return inflight?.task??Promise.resolve(current());
  const controller=new AbortController(),entry={controller,task:null};inflight=entry;
  const watchdog=setTimeout(()=>controller.abort(),6000);
  entry.task=(async()=>{
   let next=null;
   try{
    const r=await fetchImpl(apiUrl,{method:'GET',signal:controller.signal,redirect:'error',credentials:'omit',cache:'no-store'});
    const length=Number(r.headers?.get('content-length')||0);
    if(!r.ok||length>4096)throw Error('World coverage unavailable');
    const raw=await r.text();
    next=raw.length<=4096?validatedCoverage(JSON.parse(raw),now()):null;
   }catch{}
   finally{
    clearTimeout(watchdog);
    if(inflight===entry){inflight=null;if(listeners.size)setFeed(controller.signal.aborted?null:next)}
   }
   return current();
  })();
  return entry.task;
 }
 const visibility=()=>{if(doc?.hidden){inflight?.controller.abort();inflight=null;}else void refresh();notify();};
 return {current,refresh,subscribe(fn){
  if(typeof fn!=='function')return ()=>{};
  const start=!listeners.size;listeners.add(fn);fn(current());
  if(start){doc?.addEventListener('visibilitychange',visibility);poll=setInterval(refresh,120000);void refresh();}
  return ()=>{listeners.delete(fn);if(listeners.size)return;
   inflight?.controller.abort();inflight=null;clearInterval(poll);clearTimeout(expiry);poll=expiry=null;feed=null;
   doc?.removeEventListener('visibilitychange',visibility);
  };
 }};
}
let shared=null;
export const worldCoverageStore=()=>shared??=createWorldCoverageStore();
export const currentWorldCoverage=()=>shared?.current()??null;
export function attachWorldCoverage(doc,{fetchImpl=globalThis.fetch,now=Date.now,reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'),store}={}){
 const row=doc.getElementById('worldCoverage'),line=doc.getElementById('worldCoverageLine'),
  pause=doc.getElementById('worldCoveragePause'),next=doc.getElementById('worldCoverageNext');
 if(!row||!line||!pause||!next)return ()=>{};
 const reader=store??(doc===globalThis.document&&fetchImpl===globalThis.fetch&&now===Date.now?worldCoverageStore():createWorldCoverageStore({doc,fetchImpl,now}));
 let feed=null,position=0,stopped=!!reduce?.matches;
 function show(){
  if(!fresh(feed?.at,now())){feed=null;position=0;}
  row.hidden=!feed;
  pause.hidden=!!reduce?.matches;
  pause.setAttribute('aria-pressed',String(stopped));
  pause.textContent=stopped?'Reprendre':'Pause';
  if(feed)line.textContent=feed.text[position%feed.text.length]+' à '+feed.clock+' UTC · veille médiatique';
 }
 const unsubscribe=reader.subscribe(value=>{feed=value;position=0;show()});
 next.onclick=()=>{position++;show();};
 pause.onclick=()=>{stopped=!stopped;show();};
 const onMotion=()=>{stopped=!!reduce?.matches;show();};
 const clock=setInterval(()=>{if(!stopped&&!doc.hidden)position++;show()},9000);
 reduce?.addEventListener?.('change',onMotion);
 return ()=>{unsubscribe();clearInterval(clock);reduce?.removeEventListener?.('change',onMotion);next.onclick=pause.onclick=null};
}
if(typeof document!=='undefined'){
 const detach=attachWorldCoverage(document);
 globalThis.window?.addEventListener('pagehide',event=>{if(!event.persisted)detach();});
}
