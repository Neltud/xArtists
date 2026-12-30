import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildings,districts,roads,bounds,gardenShops,exhibitionSites} from '../public/game/city-map.mjs'
import {shoppingSites} from '../public/game/city-shopping.mjs'
import {civicLandmarks} from '../public/game/city-civic-landmarks.mjs'
import {outdoorArtWorks} from '../public/game/city-outdoor-art.mjs'
import {stadiumGates,gateDirection} from '../public/game/city-stadium-gates.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'
import {stationPoints} from '../public/game/city-life.mjs'
import {atlasFeatures,localAtlasModel,atlasResidents,trackAtlasResident,atlasTransform,atlasHit,mountCityAtlas} from '../public/game/city-atlas.mjs'
const extent=[bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ],gates=stadiumGates(buildings.find(b=>b.id==='venues')).map(g=>({id:'gate:venues:'+gateDirection(g),name:gateDirection(g),door:g.door}))
const features=atlasFeatures({buildings,shoppingSites,gardenShops,landmarks:civicLandmarks,works:outdoorArtWorks,exhibitions:exhibitionSites,gates})
test('actual 48 canonical building footprints and physical door positions, 16 shops, 4 stadium gates',()=>{
 assert.equal(features.filter(f=>f.kind==='building').length,48)
 assert.equal(features.filter(f=>f.kind==='shop').length,16)
 assert.equal(features.filter(f=>f.kind==='gate').length,4)
 assert.equal(features.filter(f=>f.kind==='art').length,7)
 assert.equal(features.filter(f=>f.kind==='landmark').length,civicLandmarks.length)
 assert.equal(new Set(features.map(f=>f.id)).size,features.length)
 for(const b of buildings){const f=features.find(x=>x.id===b.id);assert.equal(f.source,b);assert.equal(f.x,b.x);assert.equal(f.z,b.z);assert.deepEqual(f.door,b.door);assert.deepEqual(f.rect,[b.x-b.w/2,b.z-b.depth/2,b.x+b.w/2,b.z+b.depth/2]);assert.equal(f.route,true)}
 for(const s of gardenShops){const f=features.find(x=>x.id===s.shopId);assert.deepEqual({x:f.x,z:f.z},s.kiosk);assert.deepEqual(f.door,s.approach)}
 for(const g of gates){const f=features.find(x=>x.id===g.id);assert.deepEqual({x:f.x,z:f.z},g.door)}
 assert.equal(districts.length,6);assert(roads.every(r=>r.path.length>=2))
})
test('north-up projection roundtrips actual coordinates and zoom, select exact building footprint',()=>{
 for(const size of [[390,150],[960,220]])for(const zoom of [1,3,8]){
  const t=atlasTransform(extent,...size,{zoom,center:{x:0,z:0}})
  for(const f of features){const p=t.point(f),q=t.world(p.x,p.y);assert(Math.abs(q.x-f.x)<1e-8&&Math.abs(q.z-f.z)<1e-8)}
  const b=features.find(f=>f.id==='market'),p=t.point(b);assert.equal(atlasHit(features,p,t)?.id,b.id)
 }
 assert.equal(atlasTransform([1,0,0,1],10,10),null)
})
test('NPC snapshots keep exact accepted positions, no invented roster or outside/scope coordinates',()=>{
 const rows=atlasResidents([{id:'a',name:'A',x:3,z:-2,moving:true},{id:'a',x:5,z:5},{id:'b',x:NaN,z:1},{id:'c',x:1000,z:0},{id:'d',x:-3,z:2,walking:false,mystery:true}],extent)
 assert.deepEqual(rows.map(p=>[p.id,p.x,p.z,p.moving,p.important]),[['a',3,-2,true,false],['d',-3,2,false,true]])
 const a=trackAtlasResident(null,{scope:'street',id:'a',rows,time:0})
 const b=trackAtlasResident(a,{scope:'street',id:'a',rows:[{...rows[0],x:4,z:-1}],time:250})
 assert.deepEqual(b.points.map(p=>[p.x,p.z]),[[3,-2],[4,-1]])
 assert.equal(trackAtlasResident(b,{scope:'street',id:'a',rows:[],time:500}),null)
 const c=trackAtlasResident(b,{scope:'room:academy:upper',id:'a',rows:[{...rows[0],x:0,z:0}],time:500})
 assert.deepEqual(c.points.map(p=>[p.x,p.z]),[[0,0]])
 let state=b
 for(let i=2;i<100;i++)state=trackAtlasResident(state,{scope:'street',id:'a',rows:[{...rows[0],x:i}],time:i*250})
 assert(state.points.length<=24);assert(state.points.every(p=>state.time-p.time<=6000))
})
test('current floor uses actual room width, fixture footprints, stations and doorway coordinates',()=>{
 const room=roomFor(buildings.find(b=>b.id==='editions'),'hall'),stations=stationPoints(room),m=localAtlasModel(room,stations)
 assert.deepEqual(m.extent,[-room.width/2,-room.depth/2,room.width/2,room.depth/2])
 for(const s of stations)assert(m.features.some(f=>f.id===s.id&&f.x===s.x&&f.z===s.z))
 assert(m.features.some(f=>f.kind==='terminal'&&f.x===room.terminal.x&&f.z===room.terminal.z))
 assert.equal(m.obstacles.length,[...room.objects,...room.fixtures].length)
 const stairs=localAtlasModel(null,[],{rects:[[0,1,3,4],[3,1,4,5]]})
 assert.deepEqual(stairs.extent,[0,1,4,5]);assert.deepEqual(stairs.features,[])
})
test('nonmodal atlas mounts, tracks selected real samples, clears disappearance and preserves existing route callback',()=>{
 const element=()=>({hidden:false,value:'',checked:false,disabled:false,textContent:'',style:{},children:[],dataset:{},replaceChildren(...a){this.children=a},setAttribute(){},addEventListener(){},focus(){},click(){this.onclick?.()},getBoundingClientRect(){return {left:0,top:0,width:390,height:150}}})
 const previous=globalThis.document;globalThis.document={createElement:()=>element()}
 try{
  const panel=element();panel.hidden=true;const trigger=element(),close=element(),canvas=element();canvas.clientWidth=390;canvas.clientHeight=150;canvas.width=390;canvas.height=150
  let draws=0;const ctx=new Proxy({canvas,measureText:t=>({width:t.length*6})},{get(o,k){return k in o?o[k]:(...a)=>{if(k==='arc')draws++}},set(o,k,v){o[k]=v;return true}});canvas.getContext=()=>ctx
  const place=element(),resident=element(),follow=element(),people=element();people.checked=true;const routeButton=element(),summary=element(),status=element(),detail=element(),legend=element()
  let selected=null
  const atlas=mountCityAtlas({panel,trigger,close,canvas,place,resident,follow,people,zoomIn:element(),zoomOut:element(),recenter:element(),panButtons:[],routeButton,summary,status,detail,legend,onRoute:b=>{selected=b}})
  assert(atlas);trigger.click();assert(atlas.open())
  const model={scope:'street',title:'Culture City',extent,features,districts,roads,residents:[{id:'p',name:'Nila',x:0,z:0,moving:true}],player:{x:1,z:2},heading:0,live:true,routeEnabled:true}
  atlas.update(model,0,true);assert.match(summary.textContent,/48 bâtiments · 1 PNJ/);assert(draws>0)
  resident.value='p';resident.onchange();follow.checked=true;follow.onchange();assert.match(detail.textContent,/Nila : X 0.0 \/ Z 0.0/)
  assert.equal(detail.dataset.residentId,'p');assert.equal(detail.dataset.observedX,'0');assert.equal(detail.dataset.observedMoving,'true')
  atlas.update({...model,residents:[{id:'p',name:'Nila',x:4,z:2,moving:true}]},250,true);assert.match(detail.textContent,/Nila : X 4.0 \/ Z 2.0/)
  assert.equal(detail.dataset.observedAt,'250');assert.equal(detail.dataset.observedX,'4');assert.equal(detail.dataset.observedZ,'2')
  atlas.update({...model,residents:[{id:'p',name:'Nila',x:4,z:2,moving:false}]},500,true)
  assert.equal(detail.dataset.observedAt,'500');assert.equal(detail.dataset.observedMoving,'false');assert.match(detail.textContent,/immobile/)
  atlas.update({...model,residents:[]},750,true);assert.equal(resident.value,'');assert(!follow.checked);assert.match(status.textContent,/ne fait plus partie/)
  assert.deepEqual(detail.dataset,{})
  place.value='market';place.onchange();assert(!routeButton.disabled);routeButton.click();assert.equal(selected,buildings.find(b=>b.id==='market'));assert(!atlas.open());assert.deepEqual(detail.dataset,{})
 }finally{globalThis.document=previous}
})
test('runtime uses actual engine snapshot without invoking extra street crowd and atlas is in flow',()=>{
 const city=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../public/game/city-atlas.css',import.meta.url),'utf8')
 const start=city.indexOf('function detailedAtlasSnapshot'),end=city.indexOf('function releaseControlInput(){',start)
 assert(start>=0&&end>start,'atlas snapshot and update block must have exact source boundaries')
 const snapshot=city.slice(start,end)
 assert.match(snapshot,/crowdTime===elapsed\?crowdPose\.map/);assert.doesNotMatch(snapshot,/streetCitizens\(/)
 assert.match(snapshot,/interiorResidents\(\)/);assert.match(snapshot,/now-cityAtlasAt<250/)
 assert.match(html,/id="cityAtlasPanel" hidden/);assert.match(html,/id="cityAtlasResident"/)
 assert.match(css,/#cityAtlasPanel\{flex:none/);assert.doesNotMatch(css,/#cityAtlasPanel\{[^}]*position:(?:absolute|fixed)/)
})

test('actual crowd simulation produces stable moving PNJ samples and a bounded observed trail',async()=>{
 const {streetPopulation}=await import('../public/game/city-life.mjs')
 const {createStreetCrowd}=await import('../public/game/city-crowd.mjs')
 const {blocked}=await import('../public/game/city-map.mjs')
 const crowd=createStreetCrowd(),samples=[]
 for(let i=0;i<20;i++){const time=30+i*.25,poses=crowd.sample(time,streetPopulation(time),{blocked});samples.push(atlasResidents(poses,extent))}
 const actor=samples[0].find(a=>samples.every(s=>s.some(b=>b.id===a.id))&&samples.some(s=>s.some(b=>b.id===a.id&&Math.hypot(b.x-a.x,b.z-a.z)>.1)))
 assert(actor,'actual simulation must have a stable moving resident')
 let track
 for(const [i,rows] of samples.entries())track=trackAtlasResident(track,{scope:'street',id:actor.id,rows,time:i*250})
 assert(track.points.length>1&&track.points.length<=24)
 for(const point of track.points){const actual=samples[point.time/250].find(a=>a.id===actor.id);assert.deepEqual([point.x,point.z],[actual.x,actual.z])}
 assert.equal(trackAtlasResident(track,{scope:'street',id:actor.id,rows:[],time:5000}),null)
})
