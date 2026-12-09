import test from 'node:test'
import assert from 'node:assert/strict'
import {MEX,HUB,normalizePairs,routeFor,replay24h} from '../src/lib/esdtPaperReplay.mjs'
const USDC='USDC-c76f1f'
const pair=(id,baseId,quoteId,extra={})=>({id,address:'erd1'+'q'.repeat(58),baseId,quoteId,exchange:'xexchange',state:'active',basePrice:2,quotePrice:2,basePrevious24hPrice:2,quotePrevious24hPrice:2,totalValue:100,volume24h:10,...extra})
const a=pair('EGLDMEX-0be9e5',MEX,HUB),b=pair('EGLDUSDC-594e5e',HUB,USDC)
test('route via WEGLD and four swap costs',()=>{
 const rows=normalizePairs([a,b])
 const route=routeFor(rows,USDC)
 assert.equal(route.length,2)
 const r=replay24h(route,USDC,100,30,10,1)
 assert.equal(r.swaps,4)
 assert.ok(Math.abs(r.netUsd-(200*(.997*.999)**4-1))<1e-9)
 assert.equal(r.holdUsd,200)
 assert.ok(r.deltaVsHoldUsd<0)
})
test('invalid or inactive markets excluded and missing path blocks',()=>{
 assert.equal(normalizePairs([a,{...b,state:'inactive'},{...b,volume24h:0},{...b,basePrice:null},a]).length,1)
 assert.equal(routeFor([a],USDC),null)
 assert.throws(()=>replay24h([a],USDC,100,30,10,1))
 assert.throws(()=>replay24h([a,b],USDC,100,30,10,-1))
 assert.throws(()=>replay24h([a,b],USDC,0,30,10,0))
 assert.equal(replay24h([a,b],USDC,100,0,0,201).gasExceedsValue,true)
})
test('direct pair and comparison with MEX hold',()=>{
 const direct=pair('MEXUSDC-abcdef',MEX,USDC,{quotePrice:3})
 const route=routeFor(normalizePairs([a,b,direct]),USDC)
 assert.equal(route.length,1)
 const r=replay24h(route,USDC,100,0,0,0)
 assert.equal(r.netUsd,300)
 assert.equal(r.netMex,150)
 assert.equal(r.deltaVsHoldUsd,100)
})
