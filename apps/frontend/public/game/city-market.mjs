// Public indicative index data, not quotes or a trading connection.
const API='https://api.multiversx.com/mex/pairs/';
const HISTORY='https://api.multiversx.com/mex/tokens/prices/hourly/';
export const PAIRS=[
 ['MEX-455c57','WEGLD-bd4d79','MEX'],
 ['WEGLD-bd4d79','USDC-c76f1f','WEGLD'],
 ['HTM-f51d55','WEGLD-bd4d79','HTM'],
 ['WBTC-5349b3','WEGLD-bd4d79','WBTC'],
 ['WETH-b4ca29','WEGLD-bd4d79','WETH'],
 ['TRO-94c925','WEGLD-bd4d79','TRO']
];
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
export function parseMarket(raw,pair,now=Date.now()){
 if(!raw||raw.baseId!==pair[0]||raw.quoteId!==pair[1]||raw.exchange!=='xexchange'||raw.state!=='active'||!positive(raw.basePrice))throw Error('invalid pair');
 const prior=positive(raw.basePrevious24hPrice)?raw.basePrevious24hPrice:null;
 return {symbol:pair[2],price:raw.basePrice,change:prior===null?null:(raw.basePrice/prior-1)*100,prior,observedAt:now,source:API+pair[0]+'/'+pair[1],sourcePublishedAt:null};
}
export function marketStatus(row,now=Date.now()){
 return !row||now-row.observedAt>360000||now<row.observedAt?'unavailable':'observed';
}
export function parseHourly(raw,now=Date.now()){
 if(!Array.isArray(raw)||raw.length>500)return [];
 const seen=new Set(),out=[];
 for(const point of raw){
  if(!Number.isSafeInteger(point?.timestamp)||point.timestamp<=0||point.timestamp*1000>now||!positive(point.value)||seen.has(point.timestamp))return [];
  seen.add(point.timestamp);out.push({timestamp:point.timestamp,value:point.value});
 }
 out.sort((a,b)=>a.timestamp-b.timestamp);
 const recent=out.filter(p=>p.timestamp*1000>=now-26*3600000).slice(-25);
 return recent.length>=2&&now-recent.at(-1).timestamp*1000<=7200000?recent:[];
}
export async function collectMarkets(request=fetch,symbols=PAIRS.map(p=>p[2])){
 const entries=await Promise.all(PAIRS.filter(p=>symbols.includes(p[2])).map(async pair=>{
  try{
   const response=await request(API+pair[0]+'/'+pair[1],{signal:AbortSignal.timeout(8000),cache:'no-store',credentials:'omit',redirect:'error'});
   if(!response.ok)throw Error('http');
   const row=parseMarket(await response.json(),pair);
   let history=[];
   try{
    const chart=await request(HISTORY+pair[0],{signal:AbortSignal.timeout(8000),cache:'no-store',credentials:'omit',redirect:'error'});
    if(chart.ok)history=parseHourly(await chart.json());
   }catch{/* no fabricated chart */}
   return [pair[2],{...row,history}];
  }catch{return [pair[2],null]}
 }));
 return Object.fromEntries(entries);
}
export function marketSymbol(building){
 return ({trading:'MEX',tro:'TRO',liquidity:'WEGLD',hatom:'HTM',lia:'LIA',analytics:'WBTC',command:'WEGLD','tro-crosschain':'WETH',staking:'WEGLD',dao:'MEX',portfolio:'WBTC'})[building.id]||null;
}
export function displayPrice(n){return positive(n)?'$'+(n<.001?n.toPrecision(4):n.toFixed(4)):'—'}
export function drawMarketPanel(ctx,row,symbol,x,y,width,height,now=Date.now()){
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#160f29';ctx.fillRect(0,0,width,height);
 ctx.strokeStyle='#bba1f0';ctx.lineWidth=3;ctx.strokeRect(2,2,width-4,height-4);
 ctx.textAlign='left';ctx.textBaseline='top';ctx.font='600 25px system-ui';ctx.fillStyle='#d9c8ff';
 if(symbol==='LIA'){
  ctx.fillText('LIA · INTELLIGENCE TOWER',18,12,width-36);
  ctx.font='600 25px system-ui';ctx.fillStyle='#fff';
  ctx.fillText('SOLANA  /  MULTIVERSX',18,55,width-36);
  ctx.font='20px system-ui';ctx.fillStyle='#d9c8ff';
  ctx.fillText('Radar · Liquidité · Risques',18,100,width-36);
  ctx.fillText('Flux privé non connecté',18,137,width-36);
  ctx.fillStyle='#84e8b3';ctx.fillText('RESEARCH / PAPER · LIVE OFF',18,190,width-36);
  ctx.restore();return;
 }
 ctx.fillText(symbol+' · INDEX USD',18,12,width-36);
 if(marketStatus(row,now)!=='observed'){
  ctx.fillStyle='#e7d8f6';ctx.font='24px system-ui';ctx.fillText('Données indisponibles',18,62,width-36);ctx.restore();return;
 }
 ctx.fillStyle='#fff';ctx.font='bold 34px system-ui';ctx.fillText(displayPrice(row.price),18,45,width-36);
 const change=row.change!==null&&Number.isFinite(row.change);
 ctx.fillStyle=change?(row.change>=0?'#84e8b3':'#ffb3bc'):'#cbbbe3';ctx.font='21px system-ui';
 ctx.fillText(change?(row.change>=0?'+':'')+row.change.toFixed(2)+' % / 24h':'Variation 24h indisponible',18,87,width-36);
 const points=row.history||[];
 if(points.length>=2&&now-points.at(-1).timestamp*1000<=7200000){
  const min=Math.min(...points.map(p=>p.value)),max=Math.max(...points.map(p=>p.value)),t0=points[0].timestamp,t1=points.at(-1).timestamp;
  const X=t=>18+(t-t0)/(t1-t0)*(width-36),Y=v=>max===min?166:210-(v-min)/(max-min)*87;
  ctx.strokeStyle='#45365b';ctx.lineWidth=1;
  for(const yy of [123,166,210]){ctx.beginPath();ctx.moveTo(18,yy);ctx.lineTo(width-18,yy);ctx.stroke()}
  ctx.strokeStyle=points.at(-1).value>=points[0].value?'#84e8b3':'#ffb3bc';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=3;ctx.beginPath();
  points.forEach((p,i)=>{if(!i||p.timestamp-points[i-1].timestamp>3600)ctx.moveTo(X(p.timestamp),Y(p.value));else ctx.lineTo(X(p.timestamp),Y(p.value))});ctx.stroke();
  for(const p of points){ctx.beginPath();ctx.arc(X(p.timestamp),Y(p.value),2.1,0,Math.PI*2);ctx.fill()}
 }else{ctx.fillStyle='#cbbbe3';ctx.font='19px system-ui';ctx.fillText('Historique horaire indisponible',18,155,width-36)}
 ctx.fillStyle='#cbbbe3';ctx.font='16px system-ui';ctx.fillText('MultiversX · collecte '+new Date(row.observedAt).toISOString().slice(11,16)+' UTC · indicatif',18,height-27,width-36);
 ctx.restore();
}
