/** Pure UI/preflight policy for the existing verified art contract.
 * It cannot grant wallet permission, call a chain, hold funds or submit a transaction.
 */
import {VERIFIED_MARKET_SALE,addressHex} from './verifiedMarketplaceBuy.mjs'
import {DISPLAY_QUOTE_AGE_MS} from './marketplaceDisplayQuotes.mjs'
import {egldTextToWei} from './egldExactAmount.mjs'

const atomic=/^[1-9][0-9]{0,77}$/
const hex=/^[a-f0-9]{64}$/
const nft=/^[A-Za-z0-9]{3,20}-[a-f0-9]{6}-(?:[a-f0-9]{2}){1,8}$/
const excluded=/^(?:XMEX|XAIPLS|XAIYLD|XAISNT)-/i
const exactAmount=(x,y)=>{try{return egldTextToWei(x)===y}catch{return false}}
const fresh=(stamp,now)=>Number.isFinite(stamp)&&stamp<=now&&now-stamp<=DISPLAY_QUOTE_AGE_MS
const validQuote=q=>!!q&&Number.isSafeInteger(q.listingId)&&q.listingId>0&&
 q.receiver===VERIFIED_MARKET_SALE.marketplace&&typeof q.identifier==='string'&&nft.test(q.identifier)&&!excluded.test(q.identifier)&&
 typeof q.sellerHex==='string'&&hex.test(q.sellerHex)&&!/^0{64}$/.test(q.sellerHex)&&
 typeof q.priceAtomic==='string'&&atomic.test(q.priceAtomic)&&exactAmount(q.priceEgld,q.priceAtomic)&&
 Number.isInteger(q.feeBps)&&q.feeBps>=0&&Number.isInteger(q.royaltyBps)&&q.royaltyBps>=0&&q.feeBps+q.royaltyBps<=1000
const validBid=b=>!!b&&((b.bidderHex===null&&b.amountAtomic==='0'&&b.amountEgld==='0')||
 (typeof b.bidderHex==='string'&&hex.test(b.bidderHex)&&!/^0{64}$/.test(b.bidderHex)&&
 typeof b.amountAtomic==='string'&&atomic.test(b.amountAtomic)&&exactAmount(b.amountEgld,b.amountAtomic)))
const quoteKeys=['listingId','identifier','receiver','sellerHex','priceAtomic','feeBps','royaltyBps']
export function sameNativeListing(a,b){
 return validQuote(a)&&validQuote(b)&&quoteKeys.every(key=>a[key]===b[key])
}
export function sameNativeBid(a,b){
 return validBid(a)&&validBid(b)&&a.bidderHex===b.bidderHex&&a.amountAtomic===b.amountAtomic
}
export function nativeBidPermissions({quote,snapshot,wallet={},gate=false,now=Date.now()}={}){
 const deny=reason=>({canPlace:false,canWithdraw:false,canAccept:false,reason})
 if(!Number.isFinite(now)||!snapshot||!sameNativeListing(quote,snapshot.quote)||!validBid(snapshot.bid)||
    !fresh(quote.checkedAt,now)||!fresh(snapshot.quote.checkedAt,now)||!fresh(snapshot.checkedAt,now))return deny('unverified')
 if(gate!==true)return deny('market_closed')
 if(wallet.connected!==true)return deny('wallet_required')
 const signer=addressHex(wallet.address)
 if(wallet.canAttemptSign!==true||wallet.isLiaAddress!==false||!signer||/^0{64}$/.test(signer)||
    !['xportal','defi_wallet','web_wallet','wallet_connect'].includes(wallet.method)||
    (wallet.method==='xportal'&&wallet.xportalAddress?.toLowerCase()!==wallet.address?.toLowerCase()))return deny('signer_required')
 if(signer===snapshot.quote.sellerHex)return deny('seller')
 // acceptBid(id) has no expected amount/bidder argument. A later withdraw/new
 // bid may change what would settle, so do not expose an unsafe approval.
 return {canPlace:true,canWithdraw:snapshot.bid.bidderHex===signer,canAccept:false,reason:null}
}
export function normalizeNativeBidAmount(text){
 if(typeof text!=='string')return null
 const decimal=text.trim().replace(',','.')
 try{const amountAtomic=egldTextToWei(decimal);return {decimal,amountAtomic}}catch{return null}
}
export function prepareNativeBidIntent({action,quote,shown,freshSnapshot,wallet,gate,amountText,now=Date.now()}={}){
 if(!shown||!freshSnapshot||!sameNativeListing(quote,shown.quote)||!sameNativeListing(shown.quote,freshSnapshot.quote)||
    !sameNativeBid(shown.bid,freshSnapshot.bid))return {ok:false,reason:'changed'}
 const before=nativeBidPermissions({quote,snapshot:shown,wallet,gate,now})
 const current=nativeBidPermissions({quote,snapshot:freshSnapshot,wallet,gate,now})
 if(action==='place'){
  if(!before.canPlace||!current.canPlace)return {ok:false,reason:current.reason||before.reason||'unverified'}
  const parsed=normalizeNativeBidAmount(amountText)
  if(!parsed)return {ok:false,reason:'invalid_amount'}
  if(BigInt(parsed.amountAtomic)<=BigInt(freshSnapshot.bid.amountAtomic))return {ok:false,reason:'bid_too_low'}
  return {ok:true,action,listingId:quote.listingId,...parsed}
 }
 if(action==='withdraw'&&before.canWithdraw&&current.canWithdraw)return {ok:true,action,listingId:quote.listingId}
 // No fallback, automatic signature, accept/cancel path or API payment flag.
 return {ok:false,reason:current.reason||before.reason||'not_authorized'}
}
