const assets=Object.freeze({BTC:1,ETH:1027,EGLD:6892});
const providerURL='https://pro-api.coinmarketcap.com/v3/cryptocurrency/quotes/latest?id=1%2C1027%2C6892&convert=EUR';
export const allowedPriceOrigins=Object.freeze(['https://xartists.art','https://www.xartists.art']);
export const REFRESH_MS=4*60_000, AGE_MS=6*60_000;
const absent=()=>({status:404});
export const isPriceAsset=symbol=>Object.hasOwn(assets,symbol);
const timestamp=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)?Date.parse(value):NaN;
const valid=(date,now)=>Number.isFinite(date)&&date<=now&&now-date<AGE_MS;

export function parseCoinMarketCapQuotes(payload,now){
 const found=new Map(),seen=new Set();
 if(!Number.isFinite(now)||payload?.status?.error_code!==0||!Array.isArray(payload.data)||payload.data.length>3)return found;
 for(const asset of payload.data){
  if(!asset||!isPriceAsset(asset.symbol)||asset.id!==assets[asset.symbol]||seen.has(asset.symbol))return new Map();
  seen.add(asset.symbol);
  if(!Array.isArray(asset.quote)||asset.quote.length!==1)continue;
  const quote=asset.quote[0],observedAt=timestamp(quote?.last_updated);
  if(quote?.symbol!=='EUR'||!Number.isFinite(quote.price)||quote.price<=0||quote.price>=1e8||!valid(observedAt,now))continue;
  found.set(asset.symbol,{symbol:asset.symbol,price:quote.price,observedAt});
 }
 return found;
}
async function smallJson(response){
 if(!response.ok||!response.body||Number(response.headers.get('content-length'))>65536)throw Error('response');
 const reader=response.body.getReader(),blocks=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;
  if(n>65536)throw Error('limit');blocks.push(Buffer.from(value));
 }}finally{await reader.cancel();reader.releaseLock()}
 return JSON.parse(Buffer.concat(blocks,n).toString('utf8'));
}

export function createCmcPricePilot({fetchImpl=fetch,now=Date.now,env=process.env,render}={}){
 let request=null,earliest=0,images=new Map(),identity=null;
 function approved(){return env.CMC_DISPLAY_ENABLED==='1'&&env.CMC_DISPLAY_PRODUCT==='xartists.art'&&
  typeof env.CMC_PRO_API_KEY==='string'&&/^[a-zA-Z0-9_-]{16,100}$/.test(env.CMC_PRO_API_KEY);}
 async function refresh(key){
  try{
   const response=await fetchImpl(providerURL,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000),
    headers:{Accept:'application/json','X-CMC_PRO_API_KEY':key}});
   const rows=parseCoinMarketCapQuotes(await smallJson(response),now()),built=new Map();
   if(identity!==key||!approved())return;
   for(const [symbol,row] of rows){
    const body=render(row);
    if(!Buffer.isBuffer(body)||body.length>200000||body.length<64)continue;
    built.set(symbol,{body,observedAt:row.observedAt,expiresAt:row.observedAt+AGE_MS});
   }
   images=built;
  }catch{if(identity===key)images=new Map();}
 }
 return async ({symbol,origin}={})=>{
  if(!isPriceAsset(symbol)||!allowedPriceOrigins.includes(origin)||!approved()||typeof render!=='function')return absent();
  const key=env.CMC_PRO_API_KEY,t=now();
  if(identity!==key){identity=key;images=new Map();}
  if(!request&&t>=earliest){
   earliest=t+REFRESH_MS;
   request=refresh(key).finally(()=>{request=null});
  }
  if(request)await request;
  if(!approved()||identity!==env.CMC_PRO_API_KEY)return absent();
  const board=images.get(symbol);
  return board&&valid(board.observedAt,now())?{status:200,...board}:absent();
 };
}
