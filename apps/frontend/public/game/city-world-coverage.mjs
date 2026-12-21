const sourceUrl='https://www.gdeltproject.org/';
const apiUrl='https://xartists-access-api.onrender.com/v1/public/world-coverage';
export const maxCoverageAge=45*60*1000;
const labels=Object.freeze({
 all:'événements recensés dans les médias',
 statement:'déclarations recensées',
 cooperation:'événements de coopération recensés',
 conflict:'événements de conflit recensés'
});
export function validatedCoverage(payload,now=Date.now()){
 if(payload?.status!=='live'||payload?.source?.name!=='GDELT'||payload.source.url!==sourceUrl||
    typeof payload.observedAt!=='string'||!Number.isFinite(now))return null;
 const at=Date.parse(payload.observedAt);
 if(!Number.isFinite(at)||at>now+90_000||now-at>maxCoverageAge)return null;
 if(!Array.isArray(payload.items)||payload.items.length!==4)return null;
 const seen=new Set(),normal=[];
 for(const item of payload.items){
  if(!Object.hasOwn(labels,item?.code)||seen.has(item.code)||!Number.isSafeInteger(item.count)||item.count<0||item.count>200000)return null;
  seen.add(item.code);normal.push({code:item.code,count:item.count});
 }
 const total=normal.find(x=>x.code==='all')?.count;
 if(!total||normal.filter(x=>x.code!=='all').reduce((n,x)=>n+x.count,0)>total)return null;
 const clock=new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:'UTC'}).format(at);
 return {at,clock,text:normal.map(({code,count})=>new Intl.NumberFormat('fr-FR').format(count)+' '+labels[code])};
}
export function attachWorldCoverage(doc,{fetchImpl=fetch,now=Date.now,reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')}={}){
 const row=doc.getElementById('worldCoverage'),line=doc.getElementById('worldCoverageLine'),
  pause=doc.getElementById('worldCoveragePause'),next=doc.getElementById('worldCoverageNext');
 if(!row||!line||!pause||!next)return ()=>{};
 let active=true,inflight=null,feed=null,position=0,stopped=!!reduce?.matches;
 function show(){
  if(feed&&(now()-feed.at>maxCoverageAge||feed.at>now()+90_000)){feed=null;position=0;}
  row.hidden=!feed;
  pause.hidden=!!reduce?.matches;
  pause.setAttribute('aria-pressed',String(stopped));
  pause.textContent=stopped?'Reprendre':'Pause';
  if(feed)line.textContent=feed.text[position%feed.text.length]+' à '+feed.clock+' UTC · veille médiatique';
 }
 async function refresh(){
  if(doc.hidden||inflight||!active)return;
  inflight=new AbortController();
  const watchdog=setTimeout(()=>inflight?.abort(),6000);
  try{
   const r=await fetchImpl(apiUrl,{signal:inflight.signal,redirect:'error',credentials:'omit',cache:'no-store'});
   const length=Number(r.headers?.get('content-length')||0);
   if(!r.ok||length>4096)throw Error('World coverage unavailable');
   const raw=await r.text();
   feed=raw.length<=4096?validatedCoverage(JSON.parse(raw),now()):null;
   position=0;
  }catch{feed=null;position=0;}
  finally{clearTimeout(watchdog);inflight=null;if(active)show();}
 }
 next.onclick=()=>{position++;show();};
 pause.onclick=()=>{stopped=!stopped;show();};
 const onMotion=()=>{stopped=!!reduce?.matches;show();};
 const onVisible=()=>{if(doc.hidden)inflight?.abort();else void refresh();show();};
 const clock=setInterval(()=>{if(!stopped&&!doc.hidden)position++;show()},9000);
 const poll=setInterval(refresh,120000);
 reduce?.addEventListener?.('change',onMotion);
 doc.addEventListener('visibilitychange',onVisible);
 show();void refresh();
 return ()=>{active=false;inflight?.abort();clearInterval(clock);clearInterval(poll);
  reduce?.removeEventListener?.('change',onMotion);doc.removeEventListener('visibilitychange',onVisible);next.onclick=pause.onclick=null};
}
if(typeof document!=='undefined'){
 const detach=attachWorldCoverage(document);
 window.addEventListener('pagehide',event=>{if(!event.persisted)detach();});
}
