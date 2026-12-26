import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rentalEligibilityBase,rentalEligibilityResponse,requestRentalEligibility} from '../src/lib/rentalEligibility.mjs'
import {moduleTarget,galleryWorkshopTarget} from '../public/game/module-host.mjs'
const now=Date.now(),placement='gallery_wall'
const lock={rental_active:false,reservation_created:false,payment_enabled:false,executable:false,signing_required:false}
const ready={ok:true,eligible:true,placement,plan:'request_only',entitlement:'black_art_pass_holder',
 ownership_checked_at:new Date(now).toISOString(),recheck_required:true,draft:{placement,status:'not_reserved'},...lock}
test('only first-party access APIs (or explicitly enabled loopback dev) can receive the bearer',()=>{
 assert.equal(rentalEligibilityBase('https://api.xartists.art/'),'https://api.xartists.art')
 assert.equal(rentalEligibilityBase('https://xartists-access-api.onrender.com'),'https://xartists-access-api.onrender.com')
 for(const v of ['https://evil.example','https://api.xartists.art.evil.example','https://api.xartists.art/other',
 'https://name@api.xartists.art','https://api.xartists.art?next=x','http://api.xartists.art','http://127.0.0.1:8000',''])assert.equal(rentalEligibilityBase(v),null)
 assert.equal(rentalEligibilityBase('http://127.0.0.1:8000',true),'http://127.0.0.1:8000')
})
test('real server statuses distinguish closed, auth, not-holder, unavailable; only strict fresh request-only result is eligible',()=>{
 assert.equal(rentalEligibilityResponse(503,{error:'rental_eligibility_disabled'},placement,now).status,'closed')
 assert.equal(rentalEligibilityResponse(401,{error:'verified_wallet_required'},placement,now).status,'auth_required')
 assert.equal(rentalEligibilityResponse(403,{error:'black_art_pass_required',eligible:false,...lock},placement,now).status,'not_holder')
 assert.equal(rentalEligibilityResponse(403,{error:'origin_not_allowed'},placement,now).status,'unavailable')
 assert.deepEqual(rentalEligibilityResponse(200,ready,placement,now),{status:'eligible',checkedAt:now,draft:{placement,status:'not_reserved'}})
 for(const delta of [{eligible:false},{placement:'advertising'},{rental_active:true},{reservation_created:true},
 {payment_enabled:true},{executable:true},{signing_required:true},{draft:{placement,status:'reserved'}},
 {recheck_required:false},{ownership_checked_at:new Date(now-61000).toISOString()},{ownership_checked_at:'garbage'}])
  assert.equal(rentalEligibilityResponse(200,{...ready,...delta},placement,now).status,'unavailable')
})
test('POST sends only canonical placement and bearer; no wallet identifier, price, storage, redirect or reservation',async()=>{
 const requests=[],token='fixture-not-a-real-jwt'
 const req=async(url,options)=>{requests.push({url,options});return {status:200,json:async()=>ready}}
 const out=await requestRentalEligibility({base:'https://api.xartists.art',placement,token,request:req})
 assert.equal(out.status,'eligible');assert.equal(requests.length,1);const {url,options}=requests[0]
 assert.equal(url,'https://api.xartists.art/v1/rental/eligibility')
 assert.deepEqual(JSON.parse(options.body),{placement});assert.equal(options.headers.Authorization,'Bearer '+token)
 assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store')
 for(const opts of [{base:'https://evil.example',placement,token},{base:'https://api.xartists.art',placement:'room-pay',token},{base:'https://api.xartists.art',placement,token:''}])
  await requestRentalEligibility({...opts,request:req})
 assert.equal(requests.length,1)
 const abort=new AbortController();abort.abort()
 assert.equal((await requestRentalEligibility({base:'https://api.xartists.art',placement,token,request:req,signal:abort.signal})).status,'unavailable')
 assert.equal(requests.length,1)
 assert.equal((await requestRentalEligibility({base:'https://api.xartists.art',placement,token,request:async()=>{throw Error('offline')}})).status,'unavailable')
})
test('canonical immersive routes still lead to the same module, and eligibility is discoverable in gallery/media services',()=>{
 const buildings=[{id:'gallery-builder',name:'Galerie 3D',path:'/create/gallery'},{id:'museum',name:'Musée',path:'/explore/museum'},{id:'ads',name:'Maison des médias',path:'/create/visibility'}]
 const g=galleryWorkshopTarget(buildings,'museum'),a=moduleTarget(buildings,'ads')
 assert.match(g.title,/Black Art Pass/);assert.equal(g.immersive,'/create/gallery/?view=immersive')
 assert.match(a.title,/Black Art Pass/);assert.equal(a.immersive,'/create/visibility/?view=immersive')
 assert.equal(galleryWorkshopTarget(buildings,'ads'),null)
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 for(const path of ['src/pages/CreatorGalleryPage.tsx','src/pages/VenuePage.tsx','src/components/museum/VenueWallAssign.tsx'])
  assert.match(read(path),/RentalEligibilityCard placement="gallery_wall"/)
 assert.match(read('src/pages/AdsPage.tsx'),/RentalEligibilityCard placement="advertising"/)
 const card=read('src/components/RentalEligibilityCard.tsx')
 assert.match(card,/ensureSimplePaperToken\(address\)/);assert.match(card,/requestRentalEligibility\(/)
 assert.match(card,/current\.current===key/);assert.match(card,/controller\.signal\.aborted/)
 assert(!/localStorage|sessionStorage|rentPay|markWallOwned|sendTransaction/.test(card))
})
