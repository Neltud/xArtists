import test from 'node:test'
import assert from 'node:assert/strict'
import sdk from '@multiversx/sdk-core'
import { signJwt } from '../src/verifyAccess.mjs'
import { BLACK_ART_PASS, checkBlackArtPassRental } from '../src/blackArtPassRental.mjs'

const { Address } = sdk
const owner = new Address(Buffer.alloc(32,1)).toBech32()
const other = new Address(Buffer.alloc(32,2)).toBech32()
const secret = 'offline-test-only-not-a-real-secret'
const session = (overrides = {}) => 'Bearer '+signJwt({
  sub:owner, iss:'xartists-access-api', wallet_proof_verified:true,
  iat:Math.floor(Date.now()/1000), exp:Math.floor(Date.now()/1000)+60, ...overrides,
},secret)
const validRow = {
  identifier:BLACK_ART_PASS.identifier,collection:BLACK_ART_PASS.collection,
  nonce:1,balance:'1',type:'SemiFungibleESDT',
}
const response = row => ({ok:true,status:200,headers:{get:()=>null},json:async()=>row})
const base = {
  enabled:true,siwxRequired:true,jwtSecret:secret,authorization:session(),
  body:{placement:'gallery_wall'},
}
function locked(out) {
  assert.equal(out.body.rental_active,false)
  assert.equal(out.body.reservation_created,false)
  assert.equal(out.body.payment_enabled,false)
  assert.equal(out.body.executable,false)
  assert.equal(out.body.signing_required,false)
}
test('wallet-bound mainnet exact Black Art Pass positive balance allows only request-only draft for both placement classes',async()=>{
 for(const placement of ['gallery_wall','advertising']){
  const calls=[]
  const out=await checkBlackArtPassRental({...base,body:{placement},request:async(url,options)=>{
   calls.push({url,options});return response(validRow)
  }})
  assert.equal(out.status,200);assert.equal(out.body.eligible,true);locked(out)
  assert.equal(out.body.placement,placement);assert.deepEqual(out.body.draft,{placement,status:'not_reserved'})
  assert.equal(out.body.recheck_required,true);assert(Number.isFinite(Date.parse(out.body.ownership_checked_at)))
  assert.equal(calls.length,1);assert.equal(calls[0].url,'https://api.multiversx.com/accounts/'+owner+'/nfts/ASFT-a6273a-01')
  assert.equal(calls[0].options.method,'GET');assert.equal(calls[0].options.redirect,'error');assert.equal(calls[0].options.cache,'no-store')
  assert(!JSON.stringify(out).includes(owner))
 }
})
test('disabled, missing verified session, weak legacy JWT or user supplied proof/price never touches chain',async()=>{
 let count=0;const request=async()=>{count++;throw Error('must not fetch')}
 for(const [delta,status] of [
  [{enabled:false},503],[{siwxRequired:false},503],[{jwtSecret:'short'},503],
  [{authorization:null},401],[{authorization:session({wallet_proof_verified:false})},401],
  [{authorization:session({wallet_proof_verified:undefined})},401],
  [{authorization:session({iss:'other'})},401],[{authorization:session({sub:'erd1'+'x'.repeat(58)})},401],
  [{authorization:session({exp:Math.floor(Date.now()/1000)-1})},401],
  [{authorization:session({iat:Math.floor(Date.now()/1000)+80})},401],
  [{body:{placement:'gallery_wall',owner:other}},400],
  [{body:{placement:'advertising',holdsPass:true}},400],
  [{body:{placement:'advertising',amount:0}},400],
  [{body:{placement:'invalid'}},400],
  [{body:{placement:['gallery_wall']}},400],[{body:null},400],
 ]){
  const out=await checkBlackArtPassRental({...base,...delta,request});assert.equal(out.status,status,JSON.stringify(delta));assert.equal(out.body.eligible,false);locked(out)
 }
 assert.equal(count,0)
})
test('foreign token, nonce, owner, chain, type, zero or malformed balance are never admitted',async()=>{
 for(const [delta,status] of [
  [{identifier:'ASFT-a6273a-02'},503],[{collection:'DIFF-ab1234'},503],
  [{nonce:2},503],[{owner:other},503],[{chainId:'D'},503],[{chainID:'T'},503],
  [{type:'NonFungibleESDT'},503],[{balance:'0'},403],[{balance:'-1'},503],
  [{balance:'1.0'},503],[{balance:1},503],[{balance:undefined},503],[{balance:'01'},503],
 ]) {
  const out=await checkBlackArtPassRental({...base,request:async()=>response({...validRow,...delta})})
  assert.equal(out.status,status,JSON.stringify(delta));assert.equal(out.body.eligible,false);locked(out)
 }
})
test('missing, unreachable, throttled or malformed account inventory fails closed; no stale positive cache',async()=>{
 const requests=[
  async()=>({ok:false,status:404}),
  async()=>({ok:false,status:429}),
  async()=>({ok:false,status:503}),
  async()=>{throw Error('offline')},
  async()=>({ok:true,status:200,json:async()=>{throw Error('bad json')}}),
  async()=>response([]),
  async()=>({ok:true,status:200,headers:{get:()=>999999},json:async()=>validRow}),
 ]
 for(const [i,request] of requests.entries()){
  const out=await checkBlackArtPassRental({...base,request})
  assert.equal(out.status,i===0?403:503);assert.equal(out.body.eligible,false);locked(out)
 }
 let reads=0
 const request=async()=>response({...validRow,balance:++reads===1?'1':'0'})
 assert.equal((await checkBlackArtPassRental({...base,request})).status,200)
 assert.equal((await checkBlackArtPassRental({...base,request})).status,403)
 assert.equal(reads,2)
})

test('HTTP route is default-off, rejects unverified sessions and refuses owner fields before any network read',async()=>{
 const { startServer, post } = await import('./server-fixture.mjs')
 const common = {DATABASE_URL:'',ACCESS_JWT_SECRET:secret,REQUIRE_SIWX:'1'}
 let server=await startServer({...common,BLACK_ART_PASS_RENTAL_ELIGIBILITY_ENABLED:'0'})
 try {
  const r=await post(server.base+'/v1/rental/eligibility',{placement:'gallery_wall'},{Authorization:session()})
  assert.equal(r.status,503);assert.equal((await r.json()).error,'rental_eligibility_disabled')
 } finally {await server.close()}
 server=await startServer({...common,BLACK_ART_PASS_RENTAL_ELIGIBILITY_ENABLED:'1'})
 try {
  const url=server.base+'/v1/rental/eligibility'
  assert.equal((await fetch(url)).status,405)
  assert.equal((await post(url+'?owner='+owner,{placement:'advertising'})).status,400)
  assert.equal((await post(url,{placement:'advertising'},{Origin:'https://example.invalid'})).status,403)
  assert.equal((await post(url,{placement:'advertising'})).status,401)
  const r=await post(url,{placement:'gallery_wall',owner:other},{Authorization:session()})
  assert.equal(r.status,400);assert.equal((await r.json()).error,'invalid_placement_request')
 } finally {await server.close()}
})
