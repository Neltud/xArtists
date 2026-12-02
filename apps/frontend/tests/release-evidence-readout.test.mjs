import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {interpretReleaseEvidence,fetchPublicReleaseEvidence} from '../src/lib/releaseEvidence.mjs'
const sha='a'.repeat(40),other='b'.repeat(40)
const base={
  site:{source_sha:sha},
  api:{source_sha:sha,ok:true,service:'access-api'},
  health:{ok:true,service:'access-api',walletless_account_session_enabled:false,
    paybox_checkout_enabled:false,mint_live_enabled:false,lia_live_trading:'0'},
  catalog:{ok:true,schema:'xartists_public_commercial_catalog/v1',
    walletless_account_session_enabled:false,billing_checkout_enabled:false,
    mint_enabled:false},
  studio:{ok:false,table_ready:false},
  xorus:{ok:true,report:{schema:'xorus_analysis/v2'}},
}
const row=(result,key)=>result.rows.find(x=>x.key===key)
test('observed API and matching SHA never become commercial go-live',()=>{
  const r=interpretReleaseEvidence(base)
  assert.equal(r.matchingBuilds,true)
  assert.equal(row(r,'site').state,'observed')
  assert.equal(row(r,'xorus').state,'observed')
  for(const key of ['mail','xportal','market','fiat','chains','factory','gallery','physical','art_id','trailer']){
    assert.equal(row(r,key).state,'blocked')
  }
  assert.equal(row(r,'accounts').state,'blocked')
  assert.equal(row(r,'studio').state,'blocked')
  assert.equal(r.unsafeFlagReported,false)
})
test('configured account and PG Studio probe count only as partial',()=>{
  const r=interpretReleaseEvidence({
    ...base,health:{...base.health,walletless_account_session_enabled:true},
    catalog:{...base.catalog,walletless_account_session_enabled:true},
    studio:{ok:true,table_ready:true},
  })
  assert.equal(row(r,'accounts').state,'partial')
  assert.equal(row(r,'studio').state,'partial')
  assert.equal(row(r,'fiat').state,'blocked')
})
test('mismatched stamps and suspicious financial flags are never accepted as live proof',()=>{
  const r=interpretReleaseEvidence({
    ...base,site:{source_sha:other},health:{...base.health,mint_live_enabled:true},
  })
  assert.equal(r.matchingBuilds,false)
  assert.equal(r.unsafeFlagReported,true)
  assert.equal(row(r,'deployment').state,'unknown')
  assert.equal(row(r,'fiat').state,'blocked')
})
test('execution flags in boolean, numeric or environment form raise a safety alert',()=>{
  const scenarios=[
    {health:{lia_live_trading:1}},
    {health:{lia_live_trading:true}},
    {health:{lia_live_trading:'true'}},
    {health:{paybox_checkout_enabled:1}},
    {health:{mint_live_enabled:'1'}},
    {health:{mint_dry_run:false}},
    {health:{auction_enabled:true}},
    {catalog:{billing_checkout_enabled:1}},
    {catalog:{contract_purchase_enabled:true}},
    {catalog:{mint_enabled:'true'}},
    {catalog:{sale_open:'1'}},
  ]
  for(const scenario of scenarios){
    const r=interpretReleaseEvidence({
      ...base,
      health:{...base.health,...scenario.health},
      catalog:{...base.catalog,...scenario.catalog},
    })
    assert.equal(r.unsafeFlagReported,true,JSON.stringify(scenario))
    assert.equal(row(r,'fiat').state,'blocked')
    assert.equal(row(r,'market').state,'blocked')
  }
  const nonLive=interpretReleaseEvidence({
    ...base,health:{...base.health,lia_live_trading:0,mint_dry_run:true},
    catalog:{...base.catalog,sale_open:false},
  })
  assert.equal(nonLive.unsafeFlagReported,false)
  // A broken health endpoint or an invalid catalog schema must not hide
  // an explicit sale/checkout announcement; this is an alert only.
  const missingHealth=interpretReleaseEvidence({
    ...base,health:null,catalog:{sale_open:true},
  })
  assert.equal(missingHealth.unsafeFlagReported,true)
  const malformedCatalog=interpretReleaseEvidence({
    ...base,catalog:{schema:'unrecognized',mint_enabled:'1'},
  })
  assert.equal(malformedCatalog.unsafeFlagReported,true)
})
test('creator, gallery, physical art, forensics and trailer gates never claim live delivery',()=>{
  const r=interpretReleaseEvidence({
    ...base,
    studio:{ok:true,table_ready:true},
    health:{...base.health,walletless_account_session_enabled:true},
    catalog:{...base.catalog,walletless_account_session_enabled:true},
  })
  for(const key of ['factory','gallery','physical','art_id','trailer']){
    assert.equal(row(r,key).state,'blocked',key)
    assert.ok(row(r,key).detail.length>35,key)
  }
  assert.equal(row(r,'studio').state,'partial')
  assert.equal(row(r,'mail').state,'blocked')
})
test('network failures, invalid payloads and missing data remain unknown or blocked',()=>{
  const r=interpretReleaseEvidence({site:{source_sha:'not-sha'},health:{ok:true},catalog:{sale_open:true}})
  assert.equal(row(r,'site').state,'unknown')
  assert.equal(row(r,'backend').state,'unknown')
  assert.equal(row(r,'accounts').state,'blocked')
  assert.equal(row(r,'xorus').state,'unknown')
})
test('fetch uses only public fixed GET requests and refuses foreign API origins',async()=>{
  const calls=[]
  const urls=[
    'https://xartists.art/build-info.json',
    'https://api.xartists.art/v1/ops/build-info',
    'https://api.xartists.art/health',
    'https://api.xartists.art/v1/commercial/catalog',
    'https://api.xartists.art/v1/ops/studio-store/status',
    'https://api.xartists.art/v1/xorus/analysis',
    'https://br-sparkling-breeze-bh8gp2jl-studio.compute.c-10.eu-central-1.aws.neon.tech/health',
    'https://br-sparkling-breeze-bh8gp2jl-studio.compute.c-10.eu-central-1.aws.neon.tech/v1/studio/media/config',
    'https://br-steep-sun-bab7l93p-xorushub.compute.c-8.eu-central-1.aws.neon.tech/v1/xorus/network-status',
    'https://xartists.art/data/daily/editions.json',
  ]
  const fetchImpl=async(url,init)=>{
    calls.push({url,init})
    const i=urls.indexOf(url)
    assert.ok(i>=0,'unexpected endpoint '+url)
    assert.equal(init.method,'GET')
    assert.equal(init.credentials,'omit')
    assert.equal(init.cache,'no-store')
    return {ok:true,json:async()=>[base.site,base.api,base.health,base.catalog,base.studio,base.xorus][i]}
  }
  const result=await fetchPublicReleaseEvidence({
    siteBase:'https://xartists.art/',apiBase:'https://api.xartists.art/',
    fetchImpl,
  })
  assert.equal(calls.length,10)
  assert.deepEqual(calls.map(x=>x.url),urls)
  assert.equal(result.matchingBuilds,true)
  assert.match(result.observedAt,/^\d{4}-\d{2}-\d{2}T/)
  await assert.rejects(fetchPublicReleaseEvidence({
    siteBase:'https://xartists.art/',apiBase:'https://evil.example/',fetchImpl,
  }),/invalid_release_probe_origin/)
  await assert.rejects(fetchPublicReleaseEvidence({
    siteBase:'http://xartists.art/',apiBase:'https://api.xartists.art/',fetchImpl,
  }),/invalid_release_probe_origin/)
})
test('503 or malformed xOrus never relabels as real analysis',async()=>{
  const result=await fetchPublicReleaseEvidence({
    siteBase:'https://xartists.art/',apiBase:'https://api.xartists.art/',
    fetchImpl:async(url)=>url.endsWith('/v1/xorus/analysis')?{ok:false,status:503}:
      {ok:true,json:async()=>({})},
  })
  assert.equal(row(result,'xorus').state,'unknown')
  assert.equal(row(result,'studio').state,'blocked')
  assert.equal(row(result,'xportal').state,'blocked')
})
test('status page embeds evidence without public financial switch',()=>{
  const code=readFileSync(new URL('../src/pages/GoLivePage.tsx',import.meta.url),'utf8')
  const panel=readFileSync(new URL('../src/components/PublicReleaseEvidence.tsx',import.meta.url),'utf8')
  assert.match(code,/<PublicReleaseEvidence \/>/)
  assert.match(panel,/data-testid="public-release-evidence"/)
  assert.match(panel,/fetchPublicReleaseEvidence/)
  assert.doesNotMatch(panel,/sendTransactions|signAndSend|createCheckout|mintDispatch|placeTrade/)
})

test('independent service probes distinguish active code, uploads and editorial content',()=>{
 const now=Date.parse('2026-11-30T20:30:00Z')
 const studioHealth={ok:true,service:'xartists-studio-neon',source_sha:sha,studio_upload_enabled:false,mint_requires_artist_signature:true,commerce_enabled:false}
 const studioConfig={ok:true,enabled:false,provider:'disabled',pilot_images_only:true,maxImageMiB:2,maxVideoMiB:0,maxAudioMiB:0,maxModelMiB:0,modelEnabled:false,mint_requires_artist_signature:true}
 const network={ok:true,schema:'xorus_network_status/v1',mode:'read_only',execution_authorized:false,executable:false,signing_authorized:false,trading_enabled:false,payment_authorized:false,custody_enabled:false,independently_verified_market_signals:0,receipt_source_sha:sha,checked_at:'2026-11-30T20:15:00Z',agents:[{network:'multiversx',status:'observed',finalized_height:1,source_data_at:'2026-11-30T20:14:59Z'},{network:'solana',status:'unavailable'}]}
 const input={site:base.site,studioHealth,studioConfig,network,daily:[]}
 const r=interpretReleaseEvidence(input,now)
 assert.equal(row(r,'backend').state,'unknown')
 assert.equal(row(r,'studio').state,'partial')
 assert.match(row(r,'studio').detail,/upload désactivé/)
 assert.equal(row(r,'network').state,'observed')
 assert.match(row(r,'network').detail,/1\/2 réseaux observés/)
 assert.equal(row(r,'xorus').state,'unknown')
 assert.equal(row(r,'daily').state,'partial')
 assert.equal(row(r,'fiat').state,'blocked')
 const invalid=interpretReleaseEvidence({...input,studioConfig:{...studioConfig,enabled:true},network:{...network,execution_authorized:true},daily:[{}]},now)
 assert.equal(row(invalid,'studio').state,'blocked')
 assert.equal(row(invalid,'network').state,'unknown')
 assert.equal(row(invalid,'daily').state,'unknown')
 assert.equal(row(interpretReleaseEvidence(input,now+31*60000),'network').state,'unknown')
})

test('canonical API failure falls back to pinned Render without opening commerce',async()=>{
  const calls=[]
  const fetchImpl=async(url,init)=>{
    calls.push(url)
    assert.equal(init.method,'GET')
    assert.equal(init.credentials,'omit')
    if(url.startsWith('https://api.xartists.art/'))throw new Error('dns')
    if(url==='https://xartists.art/build-info.json')return {ok:true,json:async()=>({source_sha:sha})}
    if(url==='https://xartists-access-api.onrender.com/v1/ops/build-info')
      return {ok:true,json:async()=>({ok:true,service:'access-api',source_sha:other})}
    if(url==='https://xartists-access-api.onrender.com/health')
      return {ok:true,json:async()=>({ok:true,service:'access-api',paybox_checkout_enabled:false,mint_live_enabled:false,lia_live_trading:'0',mint_dry_run:true,auction_enabled:false,walletless_account_session_enabled:false})}
    if(url==='https://xartists-access-api.onrender.com/v1/commercial/catalog')
      return {ok:true,json:async()=>({ok:true,schema:'xartists_public_commercial_catalog/v1',sale_open:false,billing_checkout_enabled:false,contract_purchase_enabled:false,mint_enabled:false,walletless_account_session_enabled:false})}
    return {ok:false,status:503}
  }
  const result=await fetchPublicReleaseEvidence({siteBase:'https://xartists.art/',fetchImpl})
  assert.equal(result.canonicalApiReachable,false)
  assert.equal(result.apiHost,'xartists-access-api.onrender.com')
  assert.equal(result.matchingBuilds,false)
  assert.equal(result.unsafeFlagReported,false)
  assert.equal(row(result,'backend').state,'observed')
  assert.equal(row(result,'deployment').state,'unknown')
  assert.equal(row(result,'cutover').state,'blocked')
  assert.match(row(result,'cutover').detail,/Render/)
  assert.equal(row(result,'fiat').state,'blocked')
  assert.equal(row(result,'market').state,'blocked')
  assert.ok(calls.some(url=>url.startsWith('https://api.xartists.art/')))
  assert.ok(calls.includes('https://xartists-access-api.onrender.com/health'))
})

test('explicit Render origin stays a read-only runtime and is not a DNS cutover',async()=>{
  const calls=[]
  const fetchImpl=async url=>{
    calls.push(url)
    if(url.startsWith('https://api.xartists.art/'))throw new Error('canonical must stay untouched')
    if(url.endsWith('/health'))return {ok:true,json:async()=>({ok:true,service:'access-api',paybox_checkout_enabled:false,mint_live_enabled:false,lia_live_trading:'0'})}
    if(url.endsWith('/v1/ops/build-info'))return {ok:true,json:async()=>({ok:true,service:'access-api',source_sha:sha})}
    return {ok:true,json:async()=>({})}
  }
  const result=await fetchPublicReleaseEvidence({
    siteBase:'https://xartists.art/',
    apiBase:'https://xartists-access-api.onrender.com/',
    fetchImpl,
  })
  assert.equal(result.apiHost,'xartists-access-api.onrender.com')
  assert.equal(result.canonicalApiReachable,false)
  assert.equal(row(result,'cutover').state,'blocked')
  assert.equal(row(result,'fiat').state,'blocked')
  assert.equal(row(result,'market').state,'blocked')
  assert.ok(calls.every(url=>!url.startsWith('https://api.xartists.art/')))
  await assert.rejects(fetchPublicReleaseEvidence({
    siteBase:'https://xartists.art/',
    apiBase:'https://xartists-access-api.onrender.com.evil.test/',
    fetchImpl,
  }),/invalid_release_probe_origin/)
})

test('a reachable canonical name is partial evidence and never a checkout',()=>{
  const r=interpretReleaseEvidence({...base,apiReachability:{canonical:true,runtime:false}})
  assert.equal(r.canonicalApiReachable,true)
  assert.equal(r.apiHost,'api.xartists.art')
  assert.equal(row(r,'cutover').state,'partial')
  assert.equal(row(r,'fiat').state,'blocked')
  assert.equal(r.unsafeFlagReported,false)
})
