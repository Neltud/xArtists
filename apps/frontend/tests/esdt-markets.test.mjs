import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeMarkets,rankMarkets,dataStatus} from '../src/lib/esdtMarkets.mjs'
const token=(id,extra={})=>({identifier:id,type:'FungibleESDT',isPaused:false,price:1,marketCap:100,totalLiquidity:10,totalVolume24h:2,...extra})
test('market sample keeps missing separate from zero and ranks all metrics',()=>{
 const rows=normalizeMarkets([token('MEX-455c57',{marketCap:10,totalLiquidity:100}),token('USDC-c76f1f',{marketCap:200,totalVolume24h:0}),token('HTM-f51d55',{totalLiquidity:undefined,totalVolume24h:100})])
 assert.equal(rankMarkets(rows,'marketCap')[0].ticker,'USDC')
 assert.equal(rankMarkets(rows,'liquidity')[0].ticker,'MEX')
 assert.equal(rankMarkets(rows,'volume')[0].ticker,'HTM')
 assert.equal(rows[1].volume,0)
 assert.equal(rows[2].liquidity,null)
 assert.equal(dataStatus(rows[1]),'no-activity')
 assert.equal(dataStatus(rows[2]),'incomplete')
 assert.equal(dataStatus(rows[0]),'observed')
 assert.equal(rows[0].ticker,'MEX')
})
test('rejects invalid input and excludes NFTs and duplicate IDs',()=>{
 assert.throws(()=>normalizeMarkets({}))
 assert.throws(()=>normalizeMarkets([token('MEX-455c57',{type:'NonFungibleESDT'})]))
 const rows=normalizeMarkets([token('MEX-455c57',{price:NaN,isPaused:undefined}),token('MEX-455c57'),token('invalid')])
 assert.equal(rows.length,1)
 assert.equal(rows[0].price,null)
 assert.equal(dataStatus(rows[0]),'pause-unknown')
 assert.throws(()=>rankMarkets(rows,'bad'))
})
