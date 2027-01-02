import test from 'node:test'
import assert from 'node:assert/strict'
import {readDiscoveryInventory} from '../src/lib/marketplaceDiscoveryInventory.mjs'
import {readFileSync} from 'node:fs'
const nft={identifier:'ART-abcdef-01',name:'Original',balance:1}
const reply=rows=>({ok:true,json:async()=>rows})
test('safe inventory filtering remains browse-only and capped at 24',async()=>{
 let seen;const rows=await readDiscoveryInventory('erd+test',{request:async(url,opts)=>{seen=[url,opts];return reply([null,{identifier:'XMEX-abcdef-01'}, {...nft,balance:0},{...nft,balance:undefined},{...nft,balance:'0.1'},{...nft,balance:true},{identifier:'bad'},...Array(30).fill(nft)])}})
 assert.equal(rows.length,24);assert.equal(seen[0],'https://api.multiversx.com/accounts/erd%2Btest/nfts?size=60');assert.equal(seen[1].cache,'no-store');assert.equal(rows[0],nft)
})
test('only explicit positive integer balances count as browse observations; no missing balance inferred',async()=>{
 const candidates=[undefined,null,0,'0',-1,'-1','1e3','1.5',Infinity,true,' 1 ',{},'1',1,'1000000000000000000000000001']
 const rows=await readDiscoveryInventory('escrow',{request:async()=>reply(candidates.map(balance=>({...nft,balance})))})
 assert.deepEqual(rows.map(row=>row.balance),['1',1,'1000000000000000000000000001'])
})
test('deadline bounds transport and JSON; other request succeeds independently',async()=>{
 const never=()=>new Promise(()=>{})
 const stalled=readDiscoveryInventory('a',{request:never,timeoutMs:30})
 const slowBody=readDiscoveryInventory('b',{request:async()=>({ok:true,json:never}),timeoutMs:30})
 assert.deepEqual(await readDiscoveryInventory('c',{request:async()=>reply([nft]),timeoutMs:100}),[nft])
 assert.deepEqual((await Promise.allSettled([stalled,slowBody])).map(r=>r.status),['rejected','rejected'])
})
test('abort invalidates late result, even if request ignores cancellation',async()=>{
 const ac=new AbortController();let resolve;const read=readDiscoveryInventory('a',{request:()=>new Promise(r=>resolve=r),signal:ac.signal,timeoutMs:1000})
 await Promise.resolve();ac.abort();resolve(reply([nft]));await assert.rejects(read)
})
test('malformed transport or index schema is rejected',async()=>{
 await assert.rejects(readDiscoveryInventory('a',{request:async()=>({ok:false})}));await assert.rejects(readDiscoveryInventory('b',{request:async()=>reply({listings:[nft]})}))
})
test('grid refresh triggers both backend and chain inventory; independent state and abort',()=>{
 const s=readFileSync(new URL('../src/components/market/MarketplaceDiscoveryGrid.tsx',import.meta.url),'utf8')
 assert.match(s,/setInventoryRevision\(n=>n\+1\);onRefresh\(\)/);assert.match(s,/\[inventoryRevision\]/);assert.match(s,/read\(LIA_OPS,setOwned\)/);assert.match(s,/read\(MAINNET_ADDRESSES.nft_marketplace,setEscrow\)/);assert.match(s,/if\(!controller.signal.aborted\)apply\(rows\)/);assert.match(s,/return\(\)=>controller.abort\(\)/);assert.doesNotMatch(s,/Promise.allSettled/)
})
