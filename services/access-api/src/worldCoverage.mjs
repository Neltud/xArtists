import {inflateRawSync} from 'node:zlib';

const origin='https://data.gdeltproject.org/gdeltv2/';
const source=Object.freeze({name:'GDELT',url:'https://www.gdeltproject.org/'});
const maxAge=45*60_000,batch=15*60_000,maxZip=512*1024,maxText=3*1024*1024;
const unavailable=()=>({status:'unavailable',observedAt:null,source,items:[]});

function timestamp(stamp){
 if(!/^\d{14}$/.test(stamp))return NaN;
 const t=Date.parse(stamp.replace(/^(....)(..)(..)(..)(..)(..)$/, '$1-$2-$3T$4:$5:$6Z'));
 return Number.isFinite(t)&&stampFor(t)===stamp&&t%batch===0?t:NaN;
}
const stampFor=t=>new Date(t).toISOString().slice(0,19).replace(/\D/g,'');
async function bytes(fetchImpl,url,cap){
 const res=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(4500)});
 if(!res.ok||!res.body)throw Error('fetch');
 if(Number(res.headers.get('content-length'))>cap){await res.body.cancel();throw Error('length')}
 const reader=res.body.getReader(), chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;
  total+=value.byteLength;if(total>cap)throw Error('limit');chunks.push(Buffer.from(value));
 }}finally{await reader.cancel();reader.releaseLock()}
 return Buffer.concat(chunks,total);
}
function decode(zip,stamp){
 if(zip.length<48||zip.readUInt32LE(0)!==0x04034b50)throw Error('zip');
 const flags=zip.readUInt16LE(6),method=zip.readUInt16LE(8),compressed=zip.readUInt32LE(18),length=zip.readUInt32LE(22);
 const name=zip.readUInt16LE(26),extra=zip.readUInt16LE(28),start=30+name+extra;
 if(flags&9||method!==8||length>maxText||!length||!compressed||start+compressed>zip.length||zip.subarray(30,30+name).toString()!==stamp+'.export.CSV')throw Error('zip field');
 const text=inflateRawSync(zip.subarray(start,start+compressed),{maxOutputLength:maxText});
 if(text.length!==length)throw Error('zip size');
 return text.toString('utf8');
}
export function summarizeWorldCoverage(tsv,stamp){
 const counts={all:0,statement:0,cooperation:0,conflict:0},seen=new Set();
 for(const line of tsv.split('\n')){
  const col=line.split('\t');
  if(col.length!==61||col[59]!==stamp||!/^\d{5,18}$/.test(col[0])||!(/^[1-4]$/.test(col[29]))||seen.has(col[0]))continue;
  seen.add(col[0]);counts.all++;
  if(col[28]==='01')counts.statement++;
  else if(Number(col[29])<=2)counts.cooperation++;
  else counts.conflict++;
 }
 if(!counts.all)throw Error('empty');
 return Object.entries(counts).map(([code,count])=>({code,count}));
}
export async function readWorldCoverage({fetchImpl=fetch,now=()=>Date.now()}={}){
 try{
  const fresh=t=>Number.isFinite(t)&&t<=now()+60_000&&now()-t<maxAge;
  const index=(await bytes(fetchImpl,origin+'lastupdate.txt',4096)).toString();
  const stamp=/^\d+ [a-f\d]{32} https?:\/\/data\.gdeltproject\.org\/gdeltv2\/(\d{14})\.export\.CSV\.zip\r?$/m.exec(index)?.[1];
  const newest=timestamp(stamp||'');
  // The index can announce the next quarter-hour slightly before its timestamp.
  // Never publish that batch early: only try its immediately preceding fresh batch.
  const current=now();
  if(!Number.isFinite(newest)||newest>current+batch||current-newest>=maxAge)return unavailable();
  for(const time of [newest,newest-batch]){
   if(!fresh(time))continue;
   try{
    const id=stampFor(time),zip=await bytes(fetchImpl,origin+id+'.export.CSV.zip',maxZip);
    const items=summarizeWorldCoverage(decode(zip,id),id);
    if(fresh(time))return {status:'live',observedAt:new Date(time).toISOString(),source,items};
   }catch{/* the immediately prior release may still be fresh */}
  }
 }catch{/* closed when upstream/data limits fail */}
 return unavailable();
}

// Share one bounded upstream refresh across all visitors on this process.
export function createWorldCoverageCache({read=readWorldCoverage,now=()=>Date.now()}={}){
 let cached=null,pending=null,recheckAt=0;
 return async function snapshot({enabled=false}={}){
  if(!enabled)return unavailable();
  const time=now(),fresh=x=>x?.status==='live'&&Date.parse(x.observedAt)+maxAge>time;
  if(time<recheckAt)return fresh(cached)?cached:unavailable();
  if(pending)return pending;
  pending=Promise.resolve().then(()=>read()).catch(()=>unavailable()).then(value=>{
   cached=fresh(value)?value:unavailable();
   recheckAt=now()+(cached.status==='live'?120_000:60_000);
   return cached;
  }).finally(()=>{pending=null});
  return pending;
 };
}
