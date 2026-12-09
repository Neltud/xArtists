import test from 'node:test'
import assert from 'node:assert/strict'
import {newVault,transition,appendScenario,restoreVault} from '../src/lib/paperVault.mjs'
const route=[{id:'EGLDMEX-0be9e5',address:'erd1'+'q'.repeat(58),baseId:'MEX-455c57',quoteId:'WEGLD-bd4d79',basePrice:2,quotePrice:2,basePrevious24hPrice:2,quotePrevious24hPrice:2,totalValue:100,volume24h:10}]
const sample={asset:'WEGLD-bd4d79',capital:100,fee:30,slippage:10,gas:0.01,collected:'2026-12-09T12:00:00.000Z',route}
test('paper session transitions and cap',()=>{
 const idle=newVault('100')
 assert.throws(()=>appendScenario(idle,sample))
 const running=transition(idle,'start')
 assert.throws(()=>appendScenario(running,{...sample,capital:101}))
 const saved=appendScenario(running,sample)
 assert.equal(saved.entries.length,1)
 assert.equal(saved.entries[0].result.swaps,2)
 assert.throws(()=>appendScenario(saved,sample))
 const paused=transition(saved,'pause')
 assert.throws(()=>appendScenario(paused,{...sample,capital:99}))
 assert.equal(transition(paused,'start').status,'running')
 assert.throws(()=>transition(transition(paused,'stop'),'start'))
})
test('restoration recomputes results and never auto resumes',()=>{
 const saved=appendScenario(transition(newVault('100'),'start'),sample)
 const raw=JSON.stringify({...saved,entries:[{...saved.entries[0],result:{netUsd:99999}}]})
 const restored=restoreVault(raw)
 assert.equal(restored.status,'paused')
 assert.equal(restored.entries[0].result.netUsd,saved.entries[0].result.netUsd)
 assert.throws(()=>restoreVault(JSON.stringify({...saved,capitalAtomic:'1'})))
 assert.throws(()=>restoreVault(JSON.stringify({...saved,mode:'live'})))
 assert.throws(()=>newVault('0'))
 assert.throws(()=>restoreVault('not json'))
})
