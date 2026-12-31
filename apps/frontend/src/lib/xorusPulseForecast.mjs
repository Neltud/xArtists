// Local research only. No I/O, no source attestation, no financial execution.
export function evaluatePulse(input, now = Date.now()) {
  const fail = reason => ({ok:false,reason,verdict:'ABSTAIN',commercialEnabled:false,executable:false});
  if (!Number.isFinite(now) || !input || !['EGLD','BTC','ETH','SOL'].includes(input.asset) || !['USD','USDT'].includes(input.quote) || !Array.isArray(input.sources) || input.sources.length!==2) return fail('invalid_schema');
  const [a,b]=input.sources;
  if (!a || !b || typeof a.id!=='string' || typeof b.id!=='string' || !a.id.trim() || !b.id.trim() || a.id.trim().toLowerCase()===b.id.trim().toLowerCase() || a.id.length>80 || b.id.length>80) return fail('distinct_declared_sources_required');
  if (![a,b].every(s=>Array.isArray(s.candles)&&s.candles.length>=90&&s.candles.length<=730) || a.candles.length!==b.candles.length) return fail('aligned_90_to_730_days_required');
  const prices=[], volumes=[];
  let prev=0,maxGap=0;
  for(let i=0;i<a.candles.length;i++){
    const x=a.candles[i],y=b.candles[i];
    if(!x||!y||typeof x.date!=='string'||x.date!==y.date||!/^\d{4}-\d{2}-\d{2}$/.test(x.date))return fail('date_mismatch');
    const t=Date.parse(x.date+'T00:00:00Z');
    if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==x.date||t+86400000>now||(i>0&&t-prev!==86400000))return fail('unclosed_future_or_missing_day');
    if(![x.close,y.close,x.quoteVolume,y.quoteVolume].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<1e15))return fail('invalid_numeric_observation');
    const gap=Math.abs(x.close-y.close)/Math.min(x.close,y.close);
    if(gap>0.02)return fail('cross_market_gap_above_2_percent');
    maxGap=Math.max(maxGap,gap);
    prices.push(Math.exp((Math.log(x.close)+Math.log(y.close))/2));
    volumes.push(x.quoteVolume+y.quoteVolume);
    prev=t;
  }
  const mean=v=>v.reduce((s,x)=>s+x,0)/v.length;
  const positiveFinite=n=>Number.isFinite(n)&&n>0;
  const model=(p,v,h)=>{
    const rets=p.slice(1).map((x,i)=>Math.log(x)-Math.log(p[i]));
    const avg=mean(rets), sigma=Math.sqrt(mean(rets.map(x=>(x-avg)**2))*rets.length/(rets.length-1));
    const momentum=mean(rets.slice(-7)), activity=mean(v.slice(-7))/mean(v.slice(0,-7));
    const drift=Math.max(-sigma/2,Math.min(sigma/2,momentum*0.25*Math.min(1.5,Math.max(0.5,activity))));
    const last=p.at(-1), center=last*Math.exp(drift*h), width=sigma*Math.sqrt(h);
    const low=center*Math.exp(-width), high=center*Math.exp(width);
    if (![low,center,high,activity].every(positiveFinite)||!Number.isFinite(sigma)||!Number.isFinite(momentum)||low>center||center>high) return null;
    return {center,low,high,sigma,momentum,activity};
  };
  const last=prices.at(-1);
  const horizons=[];
  for(const h of [1,3,7,30]){
    const f=model(prices.slice(-31),volumes.slice(-31),h);
    if(!f)return fail('non_finite_model_output');
    let error=0,naive=0,covered=0,n=0;
    for(let i=30;i+h<prices.length;i++){
      const m=model(prices.slice(i-30,i+1),volumes.slice(i-30,i+1),h);
      if(!m)return fail('non_finite_model_output');
      const actual=prices[i+h];
      error+=Math.abs(m.center/actual-1);
      naive+=Math.abs(prices[i]/actual-1);
      covered+=Number(actual>=m.low&&actual<=m.high);n++;
    }
    if(!n||![error,naive,covered].every(Number.isFinite))return fail('non_finite_model_output');
    horizons.push({days:h,low:f.low,center:f.center,high:f.high,backtest:{n,mape:error/n,naiveMape:naive/n,coverage:covered/n}});
  }
  const f=model(prices.slice(-31),volumes.slice(-31),1);
  const momentum7=prices.at(-1)/prices.at(-8)-1;
  if(!f||!positiveFinite(last)||!Number.isFinite(momentum7))return fail('non_finite_model_output');
  const stale=now-(prev+86400000)>2*86400000;
  return {ok:true,asset:input.asset,quote:input.quote,asOf:a.candles.at(-1).date,stale,observations:prices.length,last,maxGap,sigma:f.sigma,momentum7,volumeRatio:f.activity,horizons,verdict:'ABSTAIN',commercialEnabled:false,executable:false,independenceVerified:false};
}
