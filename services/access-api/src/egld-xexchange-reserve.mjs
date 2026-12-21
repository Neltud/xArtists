import {TOKENS,XEXCHANGE_POOL} from './egld-observation-oracle.mjs';

const endpoint='https://gateway.multiversx.com/vm-values/query';
const u64Tuple=value=>typeof value==='string'&&value.length<=36&&/^[A-Za-z0-9+/]+={0,2}$/.test(value);
function uint(bytes){
 if(!bytes.length||bytes.length>16)throw Error('reserve');
 const v=BigInt('0x'+bytes.toString('hex'));if(v<=0n)throw Error('reserve');
 return v.toString();
}
async function view(fetchImpl,funcName,expected){
 const r=await fetchImpl(endpoint,{
  method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
  body:JSON.stringify({scAddress:XEXCHANGE_POOL.address,funcName,args:[]}),signal:AbortSignal.timeout(6000),
 });
 if(!r.ok||!r.body)throw Error('gateway');
 const reader=r.body.getReader(),blocks=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>32768)throw Error('response');blocks.push(Buffer.from(value));}}
 finally{await reader.cancel();reader.releaseLock()}
 const res=JSON.parse(Buffer.concat(blocks,n).toString('utf8')),v=res?.data?.data;
 if(res.code!=='successful'||v?.returnCode!=='ok'||!Array.isArray(v.returnData)||v.returnData.length!==expected||!v.returnData.every(u64Tuple))throw Error('view');
 return v.returnData.map(x=>Buffer.from(x,'base64'));
}
// Read-only diagnostic. Public VM views do not prove which finalized block was observed;
// this method deliberately never returns an eligible finalized oracle sample.
export async function inspectXExchangePool({fetchImpl=fetch,now=Date.now}={}){
 try{
  const time=now();
  const [[first],[second],reserves]=await Promise.all([
   view(fetchImpl,'getFirstTokenId',1),view(fetchImpl,'getSecondTokenId',1),view(fetchImpl,'getReservesAndTotalSupply',3),
  ]);
  if(now()-time>6500)throw Error('time_skew');
  const ids=[first.toString(),second.toString()],bi=ids.indexOf(TOKENS.base.id),qi=ids.indexOf(TOKENS.quote.id);
  if(bi<0||qi<0||bi===qi)throw Error('pair');
  return {status:'diagnostic',chainId:'1',kind:'gateway_vm_view_unattested',pool:XEXCHANGE_POOL.address,finalized:false,observedAt:time,
   base:{...TOKENS.base,reserveAtomic:uint(reserves[bi])},
   quote:{...TOKENS.quote,reserveAtomic:uint(reserves[qi])}};
 }catch{return {status:'unavailable',reason:'unverified_public_vm_view'}}
}
