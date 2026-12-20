import test from 'node:test'
import assert from 'node:assert/strict'
import {arcadeGear,collectArcadeGear} from '../public/game/city-arcade-gear.mjs'
const quests={museum:{},market:{},venues:{},studio:{},lia:{},wallet:{}}
const solved=(...ids)=>({solved:ids})
test('only unique completed missions unlock levels and earn game credits',()=>{
 const current=arcadeGear(solved('museum','museum','unlisted','__proto__',null),quests)
 assert.equal(current.level,1);assert.equal(current.earned,30)
 assert.equal(collectArcadeGear('echo',solved('museum','market'),quests),null)
 assert.equal(arcadeGear(solved(...Object.keys(quests)),quests).level,3)
})
test('buy, reload, duplicate and unaffordable cases never spend cash or create real entitlements',()=>{
 const p=solved('museum','market','venues')
 const first=collectArcadeGear('prisme',p,quests)
 assert.deepEqual(first,{version:1,owned:['prisme']})
 assert.equal(collectArcadeGear('prisme',p,quests,first),null)
 const second=collectArcadeGear('echo',p,quests,first)
 const result=arcadeGear(p,quests,JSON.parse(JSON.stringify(second)))
 assert.deepEqual(result,{level:2,earned:90,balance:0,owned:['prisme','echo']})
 assert.equal(collectArcadeGear('lune',p,quests,second),null)
 assert.deepEqual(arcadeGear(solved(),quests,{version:1,owned:['lune','junk']}).owned,[])
})
