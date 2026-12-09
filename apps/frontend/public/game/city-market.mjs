// Public indicative index data, not quotes or a trading connection.
const API='https://api.multiversx.com/mex/pairs/';
export const PAIRS=[
 ['MEX-455c57','WEGLD-bd4d79','MEX'],
 ['WEGLD-bd4d79','USDC-c76f1f','WEGLD'],
 ['HTM-f51d55','WEGLD-bd4d79','HTM']
];
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
export function parseMarket(raw,pair,now=Date.now()){
 if(!raw||raw.baseId!==pair[0]||raw.quoteId!==pair[1]||raw.exchange!=='xexchange'||raw.state!=='active'||!positive(raw.basePrice))throw Error('invalid pair');
 const prior=positive(raw.basePrevious24hPrice)?raw.basePrevious24hPrice:null;
 return {symbol:pair[2],price:raw.basePrice,change:prior===null?null:(raw.basePrice/prior-1)*100,prior,observedAt:now};
}
export function marketStatus(row,now=Date.now()){
 return !row||now-row.observedAt>180000||now<row.observedAt?'unavailable':'observed';
}
export async function collectMarkets(request=fetch){
 const entries=await Promise.all(PAIRS.map(async pair=>{
  try{
   const response=await request(API+pair[0]+'/'+pair[1],{signal:AbortSignal.timeout(8000),cache:'no-store',credentials:'omit',redirect:'error'});
   if(!response.ok)throw Error('http');
   return [pair[2],parseMarket(await response.json(),pair)];
  }catch{return [pair[2],null]}
 }));
 return Object.fromEntries(entries);
}
export function marketSymbol(building){
 return ({trading:'MEX',tro:'MEX',liquidity:'WEGLD',hatom:'HTM',lia:'MEX',analytics:'WEGLD',command:'WEGLD'})[building.id]||null;
}
export function displayPrice(n){return positive(n)?'$'+(n<.001?n.toPrecision(4):n.toFixed(4)):'—'}
export function drawMarketPanel(ctx,row,symbol,x,y,width,height,now=Date.now()){
 if(width<110||height<62)return;
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#160f29';ctx.fillRect(0,0,width,height);
 ctx.strokeStyle='#bba1f0';ctx.strokeRect(.5,.5,width-1,height-1);
 const font=Math.max(9,Math.min(16,width/13));
 ctx.textAlign='left';ctx.textBaseline='top';ctx.font='600 '+font+'px system-ui';ctx.fillStyle='#d9c8ff';
 ctx.fillText(symbol+' · INDEX USD',6,5,width-12);
 if(marketStatus(row,now)!=='observed'){
  ctx.fillStyle='#e7d8f6';ctx.fillText('Indisponible',6,font+10,width-12);ctx.restore();return;
 }
 ctx.fillStyle='#fff';ctx.fillText(displayPrice(row.price),6,font+10,width-12);
 if(row.change!==null&&Number.isFinite(row.change)){
  ctx.fillStyle=row.change>=0?'#84e8b3':'#ffb3bc';ctx.fillText((row.change>=0?'+':'')+row.change.toFixed(2)+' % / 24h',6,font*2+14,width-12);
  // Two actual observations only, never fabricate intermediate candles.
  if(height>100&&row.prior!==null){
   const top=font*3+18,bottom=height-18;
   if(bottom>top){const min=Math.min(row.prior,row.price),max=Math.max(row.prior,row.price),Y=v=>max===min?(top+bottom)/2:bottom-(v-min)/(max-min)*(bottom-top);
    ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(8,Y(row.prior));ctx.lineTo(width-8,Y(row.price));ctx.stroke();
   }
  }
 }
 ctx.fillStyle='#cbbbe3';ctx.font='9px system-ui';ctx.fillText('MultiversX · collecte '+new Date(row.observedAt).toISOString().slice(11,16)+' UTC',6,height-12,width-12);
 ctx.restore();
}
