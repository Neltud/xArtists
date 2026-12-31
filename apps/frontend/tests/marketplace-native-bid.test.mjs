import {assertArtMarketCopy} from './helpers/locale-display-contract.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {addressHex,decodeMarketplaceBid,readVerifiedMarketplaceBid,VERIFIED_MARKET_SALE} from '../src/lib/verifiedMarketplaceBuy.mjs'
import {nativeBidPermissions,normalizeNativeBidAmount,prepareNativeBidIntent} from '../src/lib/marketplaceNativeBid.mjs'

const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
const u16=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n);return b}
const u64=n=>{const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(n));return b}
const bigint=n=>{
 if(n===0n)return u32(0)
 const v=n.toString(16),b=Buffer.from(v.padStart(Math.ceil(v.length/2)*2,'0'),'hex')
 return Buffer.concat([u32(b.length),b])
}
const sellerAddress='erd1'+'p'.repeat(58),buyer='erd1'+'z'.repeat(58),other='erd1'+'r'.repeat(58)
const sellerHex=addressHex(sellerAddress),buyerHex=addressHex(buyer),otherHex=addressHex(other)
const TOKEN='ART-abcdef',ID=3,price=10_000_000_000_000_000_000n
const bidWire=(who,amount)=>Buffer.concat([who?Buffer.from(addressHex(who),'hex'):Buffer.alloc(32),bigint(amount)]).toString('base64')
const listingWire=({active=true,token=TOKEN,seller=sellerHex,priceAtomic=price}={})=>{
 const t=Buffer.from(token)
 return Buffer.concat([Buffer.from(seller,'hex'),u32(t.length),t,u64(1),bigint(priceAtomic),u16(700),Buffer.alloc(32,2),Buffer.from([Number(active)])]).toString('base64')
}
const good=(d)=>({ok:true,json:async()=>d})
function fixture({wire=bidWire(buyer,1_000_000_000_000_000_000n),active=true,escrow=true,paused=false,hash=VERIFIED_MARKET_SALE.codeHash,payable=true,fee=300,token=TOKEN}={}){
 const calls=[]
 const request=async(url,opts)=>{
  calls.push({url,opts})
  if(url.endsWith('/accounts/'+VERIFIED_MARKET_SALE.marketplace))return good({address:VERIFIED_MARKET_SALE.marketplace,codeHash:hash,isPayable:payable,code:'0061736d'})
  if(url.endsWith('/nfts?size=100'))return good(escrow?[{identifier:token+'-01',collection:token,nonce:1,balance:'1',name:'Fixture only'}]:[])
  // The only POST is the existing contract **view** endpoint, never a transaction.
  assert.match(url,/\/vm-values\/query$|\/query$/)
  const {funcName,args,scAddress}=JSON.parse(opts.body)
  assert.equal(scAddress,VERIFIED_MARKET_SALE.marketplace)
  if(['getListing','getBid'].includes(funcName))assert.deepEqual(args,['03'])
  const data=funcName==='getListing'?[listingWire({active,token})]:
    funcName==='getBid'?[wire]:funcName==='getFeeBps'?[u16(fee).toString('base64')]:
    funcName==='isPaused'?[paused?'AQ==':'']:null
  assert.ok(data)
  return good({code:'successful',data:{data:{ReturnCode:'ok',ReturnMessage:'',ReturnData:data}}})
 }
 return {request,calls}
}
const now=1_000_000
const q={listingId:ID,identifier:TOKEN+'-01',receiver:VERIFIED_MARKET_SALE.marketplace,sellerHex,
 priceAtomic:price.toString(),priceEgld:'10',royaltyBps:700,feeBps:300,checkedAt:now-50}
const b={bidderHex:buyerHex,amountAtomic:'1000000000000000000',amountEgld:'1'}
const snap=(patch={})=>({quote:{...q,checkedAt:now-20},bid:b,checkedAt:now-20,...patch})
const wallet={connected:true,address:buyer,method:'defi_wallet',canAttemptSign:true,isLiaAddress:false}
const args=(patch={})=>({quote:q,snapshot:snap(),wallet,gate:true,now,...patch})
const intent=(patch={})=>({action:'place',quote:q,shown:snap(),freshSnapshot:snap(),wallet,gate:true,amountText:'1.01',now,...patch})

test('verified native Bid ABI handles exact 18-decimal positive amounts and canonical no-bid default',()=>{
 assert.deepEqual(decodeMarketplaceBid(bidWire(buyer,1_000_000_000_000_000_001n)),{bidderHex:buyerHex,amountAtomic:'1000000000000000001',amountEgld:'1.000000000000000001'})
 assert.deepEqual(decodeMarketplaceBid(bidWire(null,0n)),{bidderHex:null,amountAtomic:'0',amountEgld:'0'})
 for(const invalid of ['','','!!!!',bidWire(null,1n),bidWire(buyer,0n),
  Buffer.concat([Buffer.from(buyerHex,'hex'),u32(2),Buffer.from([0,1])]).toString('base64'),
  Buffer.concat([Buffer.from(buyerHex,'hex'),u32(33),Buffer.alloc(33,1)]).toString('base64'),
  Buffer.concat([Buffer.from(buyerHex,'hex'),u32(2),Buffer.from([1])]).toString('base64')])assert.equal(decodeMarketplaceBid(invalid),null)
})
test('real reader contract/escrow/active listing/getBid are all required; never submit a transaction',async()=>{
 const goodFixture=fixture(),state=await readVerifiedMarketplaceBid(ID,goodFixture)
 assert.equal(state.quote.identifier,TOKEN+'-01')
 assert.equal(state.quote.priceAtomic,price.toString())
 assert.deepEqual(state.bid,b)
 assert.ok(goodFixture.calls.some(c=>c.opts?.body?.includes('getBid')))
 assert.ok(goodFixture.calls.every(c=>!c.url.includes('/transactions')))
 const empty=await readVerifiedMarketplaceBid(ID,fixture({wire:bidWire(null,0n)}))
 assert.equal(empty.bid.bidderHex,null)
 for(const bad of [{active:false},{escrow:false},{paused:true},{hash:'wrong'},{payable:false},{fee:301},
  {wire:'invalid'},{token:'XAIPLS-abcdef'}])await assert.rejects(readVerifiedMarketplaceBid(ID,fixture(bad)),/marketplace_live_listing_unavailable/)
 const pre=new AbortController();pre.abort();const cancelled=fixture()
 await assert.rejects(readVerifiedMarketplaceBid(ID,{...cancelled,signal:pre.signal}),/marketplace_live_listing_unavailable/)
 assert.equal(cancelled.calls.length,0)
})
test('walletless, read-only, wrong xPortal session, wrong seller, LIA and closed gate never authorize signing',()=>{
 for(const patch of [
  {gate:false},{wallet:{...wallet,connected:false}},{wallet:{...wallet,canAttemptSign:false}},
  {wallet:{...wallet,method:'paste_readonly'}},{wallet:{...wallet,method:'pem'}},{wallet:{...wallet,isLiaAddress:true}},
  {wallet:{...wallet,address:'not-an-address'}},{wallet:{...wallet,address:sellerAddress}},
  {wallet:{...wallet,method:'xportal',xportalAddress:other}},{snapshot:{...snap(),checkedAt:now+1}},
  {snapshot:{...snap(),checkedAt:now-60_001}},{snapshot:{...snap(),bid:{...b,amountEgld:'2'}}},
  {snapshot:{...snap(),quote:{...q,listingId:9}}},{quote:{...q,receiver:'wrong'}},
  {quote:{...q,priceEgld:'90'}},
 ]){const p=nativeBidPermissions(args(patch));assert(!p.canPlace&&!p.canWithdraw&&!p.canAccept)}
 const buyerRole=nativeBidPermissions(args());assert(buyerRole.canPlace&&buyerRole.canWithdraw&&!buyerRole.canAccept)
 assert(nat().canPlace)
 function nat(){return nativeBidPermissions(args({wallet:{...wallet,method:'xportal',xportalAddress:buyer}}))}
 const role=nativeBidPermissions(args({wallet:{...wallet,address:other}}));assert(role.canPlace&&!role.canWithdraw&&!role.canAccept)
 const seller=nativeBidPermissions(args({wallet:{...wallet,address:sellerAddress}}));assert.equal(seller.reason,'seller')
})
test('decimal input is exact; stale/changed/private listing and changed top bidder cannot produce intent',()=>{
 for(const raw of ['','0','-1','1e2','1.0000000000000000001','1,2.3','Infinity','NaN'])assert.equal(normalizeNativeBidAmount(raw),null)
 assert.deepEqual(normalizeNativeBidAmount(' 1,000000000000000001 '),{decimal:'1.000000000000000001',amountAtomic:'1000000000000000001'})
 assert.deepEqual(prepareNativeBidIntent(intent()),{ok:true,action:'place',listingId:ID,decimal:'1.01',amountAtomic:'1010000000000000000'})
 assert.deepEqual(prepareNativeBidIntent(intent({action:'withdraw'})),{ok:true,action:'withdraw',listingId:ID})
 for(const patch of [
  {action:'accept'},{action:'cancel'},{action:'withdraw',wallet:{...wallet,address:other}},
  {wallet:{...wallet,address:sellerAddress}},{wallet:{...wallet,connected:false}},{gate:false},
  {amountText:'1'},{amountText:'0.99'},{amountText:'0'},
  {freshSnapshot:snap({bid:{...b,bidderHex:otherHex}})},
  {freshSnapshot:snap({bid:{...b,amountEgld:'2',amountAtomic:'2000000000000000000'}})},
  {freshSnapshot:snap({quote:{...q,priceAtomic:'11000000000000000000',priceEgld:'11'}})},
  {shown:snap({checkedAt:now-60_001})},{freshSnapshot:snap({checkedAt:now+1})},
 ])assert.equal(prepareNativeBidIntent(intent(patch)).ok,false)
})
test('verified shelf UI wires only native place/own withdraw and leaves existing buy/list controls intact',()=>{
 const shelf=readFileSync(new URL('../src/components/market/MarketplaceLiveShelf.tsx',import.meta.url),'utf8')
 const panel=readFileSync(new URL('../src/components/market/MarketplaceNativeBid.tsx',import.meta.url),'utf8')
 assert.match(shelf,/MarketplaceNativeBid key=\{row.listingId\} quote=\{row\}/)
 assert.match(shelf,/readVerifiedListing\(quote.listingId\)/)
 assert.match(shelf,/buyNft@/)
 assertArtMarketCopy(shelf,'sell',/Mettre un NFT en vente/)
 assert.match(shelf,/onClick=\{onList\}/)
 assert.match(panel,/readVerifiedMarketplaceBid\(quote.listingId,\{signal:ctl.signal\}\)/)
 assert.match(panel,/gate:canListBuyNft\(\)/)
 assert.match(panel,/if\(!currentAttempt\(\)\)return/)
 assert.match(panel,/placeBid\(\{listingId:intent.listingId,amountEgld:intent.decimal\}\)/)
 assert.match(panel,/withdrawBid\(intent.listingId\)/)
 assert.doesNotMatch(panel,/acceptBid\(|cancelListing\(|NFTDetailModal|useSendTransaction|fetch\(|chainID|PayBox|Stripe|setMarketplaceLive/)
})
