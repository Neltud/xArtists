import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings} from '../public/game/city-map.mjs'
import {relics,playTurn,startDuel} from '../public/game/city-relics.mjs'

test('one distinct relic per Culture City place',()=>{
 assert.deepEqual(relics.map(r=>r.id).sort(),buildings.map(b=>b.id).sort())
 assert.equal(new Set(relics.map(r=>r.name)).size,48)
})
test('unvisited places and wrong slots grant no bonus',()=>{
 const gear=['maison','wallet','museum']
 const base=playTurn(startDuel(),false,[],[])
 assert.deepEqual(playTurn(startDuel(),false,gear,[]),base)
 assert.deepEqual(playTurn(startDuel(),false,[...gear].reverse().slice(0,1),gear),base)
 const hit=playTurn(startDuel(),false,gear,gear)
 assert.deepEqual(hit,{hp:10,guardian:16,turn:1})
 assert.deepEqual(playTurn(hit,true,gear,gear),{hp:12,guardian:15,turn:2})
})
test('duel ends on victory or defeat, including without equipment',()=>{
 for(const win of [true,false]){
  let s=startDuel()
  for(let i=0;i<12;i++)s=playTurn(s,win&&i%3===1,[],[])
  assert.equal(win?s.guardian:s.hp,0)
  assert.equal(playTurn(s,false,[],[]),s)
 }
})
