import test from 'node:test'
import assert from 'node:assert/strict'
import {PAIRS,parseMarket,parseHourly,marketStatus,collectMarkets,marketSymbol,drawMarketPanel} from '../public/game/city-market.mjs'
import {facadeScreen,interiorScreen,screenVertices} from '../public/game/city-market-screen.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {interiorFor} from '../public/game/city-life.mjs'
const now=1796832000000
const pair=PAIRS[0]
const fixture={baseId:pair[0],quoteId:pair[1],exchange:'xexchange',state:'active',basePrice:2,basePrevious24hPrice:1}
test('pair identity, missing values and expiration are strict',()=>{
 const row=parseMarket(fixture,pair,now)
 assert.equal(row.change,100)
 assert.equal(row.source,'https://api.multiversx.com/mex/pairs/MEX-455c57/WEGLD-bd4d79');assert.equal(row.sourcePublishedAt,null)
 assert.equal(marketStatus(row,now+360001),'unavailable')
 assert.equal(marketStatus(row,now-1),'unavailable')
 assert.equal(parseMarket({...fixture,basePrevious24hPrice:0},pair,now).change,null)
 for(const bad of [{...fixture,baseId:'other'},{...fixture,basePrice:0},{...fixture,state:'inactive'}])assert.throws(()=>parseMarket(bad,pair,now))
})
test('real hourly schema does not invent observations or accept duplicates',()=>{
 const t=now/1000,points=[{timestamp:t-7200,value:1},{timestamp:t,value:2}]
 assert.deepEqual(parseHourly(points,now),points)
 assert.deepEqual(parseHourly([...points,points[0]],now),[])
 assert.deepEqual(parseHourly([{timestamp:t-100,value:1},{timestamp:t+1,value:2}],now),[])
 assert.deepEqual(parseHourly(points,now+7200001),[])
})
test('only requested markets are fetched and unavailable data is not substituted',async()=>{
 const calls=[]
 const rows=await collectMarkets(async(url,opts)=>{
  calls.push(url);assert.equal(opts.credentials,'omit');assert.equal(opts.cache,'no-store')
  return {ok:true,json:async()=>url.includes('/hourly/')?[]:fixture}
 },['MEX'])
 assert.equal(calls.length,2)
 assert.deepEqual(Object.keys(rows),['MEX'])
 assert.equal(rows.MEX.price,2)
 assert.deepEqual(rows.MEX.history,[])
 assert.deepEqual(await collectMarkets(async()=>{throw Error('offline')},['TRO']),{TRO:null})
})
test('market surfaces are bounded, depth-testable rectangles for matching modules only',()=>{
 let count=0
 for(const b of buildings){
  const symbol=marketSymbol(b),outside=facadeScreen(b),room=interiorFor(b),inside=interiorScreen(b,room)
  if(!symbol){assert.equal(outside,null);assert.equal(inside,null);continue}
  count++
  assert(PAIRS.some(p=>p[2]===symbol))
  assert(outside.w<=b.w&&outside.y>=3&&outside.y+outside.h<=b.height)
  assert(inside.y>=0&&inside.y+inside.h<room.height&&inside.w<room.width)
  for(const rect of [inside,outside]){const v=screenVertices(rect);assert.equal(v.length,30);assert(v.every(Number.isFinite))}
 }
 assert(count>=10)
 assert.equal(marketSymbol({id:'tro'}),'TRO')
})
test('unavailable chart draws a label, not fake price or line',()=>{
 const text=[]
 const ctx={save(){},restore(){},translate(){},fillRect(){},strokeRect(){},fillText(s){text.push(s)}}
 drawMarketPanel(ctx,null,'TRO',0,0,512,256,now)
 assert(text.includes('Données indisponibles'))
 assert(!text.some(s=>s.includes('$')))
})

test('Hatom indicative screen occupies only the central blind bay, not the door or upper windows',()=>{
 const b=buildings.find(b=>b.id==='hatom'),r=facadeScreen(b);
 assert.equal(marketSymbol(b),'HTM');assert.equal(r.x,b.x);assert.equal(r.z,b.z+b.depth/2+.035);
 assert(r.y>4.04&&r.y+r.h<6.12&&r.w/2<1.50);assert.equal(r.w/r.h,2);
});
