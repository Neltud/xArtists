/**
 * Read-only receipt verifier for one explicitly approved Marketplace mainnet sale.
 * Never signs, sends, stores keys or equates a wallet prompt with settlement.
 */
import {VERIFIED_MARKET_SALE,addressHex,listingIdHex,listingIdsFromEvents,readVerifiedListing,withMarketplaceAbort} from './verifiedMarketplaceBuy.mjs'

const API='https://api.multiversx.com'
const TX_HASH=/^[a-f0-9]{64}$/i
/** Display only: a structurally valid hash is a lookup candidate, never proof. */
export function marketplaceReceiptExplorerUrl(hash){
 return typeof hash==='string'&&TX_HASH.test(hash)
  ? 'https://explorer.multiversx.com/transactions/'+hash.toLowerCase() : null
}
/** Distinguish an unavailable proof from an actual rejected transaction. */
export function marketplaceReceiptMessage(status,fr){
 const messages={
  invalid:['Hash ou compte MultiversX invalide.','Invalid MultiversX hash or account.'],
  unavailable:['Lecture MultiversX indisponible. Réessaie plus tard.','MultiversX lookup unavailable. Try again later.'],
  pending:['Transaction correspondante non finalisée ou statut indéterminé. Aucun achat confirmé.','Matching transaction not finalized or status undetermined. No purchase confirmed.'],
  failed:['Transaction correspondante échouée. Vérifie Explorer avant de réessayer.','Matching transaction failed. Check Explorer before retrying.'],
  mismatch:['Impossible de rattacher ce hash à cet achat et à ce wallet mainnet. Vérifie Explorer avant de répéter.','Could not match this hash to this purchase and mainnet wallet. Check Explorer before retrying.'],
  delivery_unverified:['Transfert NFT et possession actuelle non confirmés. Ne réessaie pas le paiement sur ce seul résultat.','NFT transfer and current holding unconfirmed. Do not retry payment based on this result alone.'],
  verified:['Achat, transfert NFT et possession actuelle vérifiés sur MultiversX.','Purchase, NFT transfer and current holding verified on MultiversX.'],
 }
 const message=Object.prototype.hasOwnProperty.call(messages,status)?messages[status]:messages.unavailable
 return message[fr?0:1]
}
const RAW_BUY='buyNft@02'
const ENCODED_BUY='YnV5TmZ0QDAy'

async function getJson(request,url) {
  try {
    return await withMarketplaceAbort(async signal=>{
      const r=await request(url,{method:'GET',redirect:'error',cache:'no-store',signal})
      if (!r?.ok) return null
      const d=await r.json()
      if(!d||typeof d!=='object'||Array.isArray(d))return null
      return d
    },{timeoutMs:10000})
  } catch { return null }
}

/**
 * Verified requires a successful buyNft transaction matching sender,
 * contract receiver, amount AND independently observed buyer NFT inventory.
 * Unknown, missing, delayed or malformed results never produce proof.
 */
export async function verifyMarketplacePurchaseReceipt({
  hash,address,request=fetch,
}={}) {
  if(typeof hash!=='string'||!TX_HASH.test(hash)||
      typeof address!=='string'||!addressHex(address))return {status:'invalid'}
  const normalized=hash.toLowerCase()
  const tx=await getJson(request,API+'/transactions/'+normalized+'?withResults=true')
  if(!tx)return {status:'unavailable',hash:normalized}
  const s=String(tx.status||'').toLowerCase()
  if(s!=='success') {
    if(['failed','invalid','rejected'].includes(s))return {status:'failed',hash:normalized}
    return {status:'pending',hash:normalized}
  }
  if(tx.sender!==address||tx.receiver!==VERIFIED_MARKET_SALE.marketplace||
      String(tx.value)!==VERIFIED_MARKET_SALE.maxPriceAtomic||
      (tx.data!==RAW_BUY&&tx.data!==ENCODED_BUY)||
      (tx.chainID!==undefined&&String(tx.chainID)!=='1')) {
    return {status:'mismatch',hash:normalized}
  }
  const nft=await getJson(request,API+'/accounts/'+encodeURIComponent(address)+
    '/nfts/'+VERIFIED_MARKET_SALE.identifier)
  if(!nft||nft.identifier!==VERIFIED_MARKET_SALE.identifier||
      nft.collection!==VERIFIED_MARKET_SALE.token||
      (nft.nonce!==undefined&&Number(nft.nonce)!==VERIFIED_MARKET_SALE.nonce)||
      !/^[1-9]\d*$/.test(String(nft.balance))||
      BigInt(nft.balance)<1n) return {status:'delivery_unverified',hash:normalized}
  return {status:'verified',hash:normalized}
}

/** Verify this exact purchase and its actual NFT transfer, not just a wallet balance. */
export async function verifyLiveListingReceipt({hash,address,quote,request=fetch}={}){
 if(typeof hash!=='string'||!TX_HASH.test(hash)||!addressHex(address)||
    !quote||quote.receiver!==VERIFIED_MARKET_SALE.marketplace||
    !Number.isSafeInteger(quote.listingId)||quote.listingId<1||
    typeof quote.identifier!=='string'||!/^([A-Za-z0-9]{3,20}-[a-f0-9]{6})-[a-f0-9]{2,16}$/.test(quote.identifier)||
    !/^[1-9][0-9]*$/.test(quote.priceAtomic))return {status:'invalid'}
 const normalized=hash.toLowerCase(),raw='buyNft@'+listingIdHex(quote.listingId)
 const tx=await getJson(request,API+'/transactions/'+normalized+'?withResults=true&withOperations=true')
 if(!tx)return {status:'unavailable',hash:normalized}
 if(tx.txHash!==normalized||tx.sender!==address||tx.receiver!==quote.receiver||String(tx.value)!==quote.priceAtomic||
    (tx.data!==raw&&tx.data!==btoa(raw))||(tx.chainID!==undefined&&String(tx.chainID)!=='1'))
   return {status:'mismatch',hash:normalized}
 if(tx.status!=='success')return {status:['fail','failed','invalid','rejected'].includes(tx.status)?'failed':'pending',hash:normalized}
 const delivered=Array.isArray(tx.operations)&&tx.operations.some(op=>op?.type==='nft'&&op.action==='transfer'&&
   op.sender===quote.receiver&&op.receiver===address&&op.identifier===quote.identifier&&String(op.value)==='1')
 if(!delivered)return {status:'delivery_unverified',hash:normalized}
 const nft=await getJson(request,API+'/accounts/'+encodeURIComponent(address)+'/nfts/'+encodeURIComponent(quote.identifier))
 if(!nft||nft.identifier!==quote.identifier||!/^[1-9][0-9]*$/.test(String(nft.balance)))return {status:'delivery_unverified',hash:normalized}
 return {status:'verified',hash:normalized}
}

/** A successful deposit alone is not proof of an active public listing. */
export async function verifySellerListingReceipt({hash,address,identifier,priceAtomic,request=fetch}={}){
 const seller=addressHex(address)
 if(typeof hash!=='string'||!TX_HASH.test(hash)||!seller||
    typeof identifier!=='string'||!/^([A-Za-z0-9]{3,20}-[a-f0-9]{6})-[a-f0-9]{2,16}$/.test(identifier)||
    typeof priceAtomic!=='string'||! /^[1-9][0-9]*$/.test(priceAtomic))return {status:'invalid'}
 const normalized=hash.toLowerCase(),tx=await getJson(request,API+'/transactions/'+normalized+'?withLogs=true&withResults=true')
 if(!tx)return {status:'unavailable',hash:normalized}
 if(tx.status!=='success')return {status:['fail','failed','invalid','rejected'].includes(tx.status)?'failed':'pending',hash:normalized}
 const action=tx.action?.arguments
 if(tx.txHash!==normalized||tx.sender!==address||tx.receiver!==address||String(tx.value)!=='0'||
    tx.function!=='listNft'||action?.receiver!==VERIFIED_MARKET_SALE.marketplace||
    action.functionName!=='listNft'||!Array.isArray(action.transfers)||action.transfers.length!==1||
    action.transfers[0]?.identifier!==identifier||String(action.transfers[0]?.value)!=='1')
   return {status:'mismatch',hash:normalized}
 const ids=listingIdsFromEvents([tx])
 if(ids.length!==1)return {status:'delivery_unverified',hash:normalized}
 try{
   const quote=await readVerifiedListing(ids[0],{request})
   if(quote.identifier!==identifier||quote.sellerHex!==seller||quote.priceAtomic!==priceAtomic)
     return {status:'mismatch',hash:normalized}
   return {status:'verified',hash:normalized,listingId:ids[0]}
 }catch{return {status:'delivery_unverified',hash:normalized}}
}

// Reconstruct a historical purchase after a reload. No active listing required.
// Only accept a single unambiguous NFT delivery from the mainnet marketplace.
export async function recoverCityPurchase({hash,address,request=fetch}={}){
 if(typeof hash!=='string'||!TX_HASH.test(hash)||!addressHex(address))return {status:'invalid'}
 const normalized=hash.toLowerCase(),receiver=VERIFIED_MARKET_SALE.marketplace
 const tx=await getJson(request,API+'/transactions/'+normalized+'?withResults=true&withOperations=true')
 if(!tx)return {status:'unavailable'}
 if(tx.txHash!==normalized||tx.sender!==address||tx.receiver!==receiver||
   (tx.chainID!==undefined&&String(tx.chainID)!=='1'))return {status:'mismatch'}
 if(typeof tx.value!=='string'||!/^[1-9][0-9]{0,77}$/.test(tx.value)||
    typeof tx.data!=='string'||tx.data.length>64)return {status:'mismatch'}
 let raw=tx.data
 if(!raw.startsWith('buyNft@')){
  try{raw=atob(raw)}catch{return {status:'mismatch'}}
  if(btoa(raw)!==tx.data)return {status:'mismatch'}
 }
 const match=/^buyNft@([a-f0-9]{2,14})$/.exec(raw)
 const id=match?Number.parseInt(match[1],16):0
 if(!Number.isSafeInteger(id)||id<1||raw!=='buyNft@'+listingIdHex(id))return {status:'mismatch'}
 if(tx.status!=='success')return {status:['fail','failed','invalid','rejected'].includes(tx.status)?'failed':'pending'}
 const transfers=Array.isArray(tx.operations)?tx.operations.filter(op=>op?.type==='nft'&&
  op.action==='transfer'&&op.sender===receiver&&op.receiver===address):[]
 const identifier=transfers[0]?.identifier
 if(transfers.length!==1||String(transfers[0].value)!=='1'||typeof identifier!=='string'||
   !/^[A-Za-z0-9]{3,20}-[a-f0-9]{6}-(?:[a-f0-9]{2}){1,8}$/.test(identifier)||
   /^(?:XMEX|XAIPLS|XAIYLD|XAISNT)-/i.test(identifier))return {status:'delivery_unverified'}
 const nft=await getJson(request,API+'/accounts/'+encodeURIComponent(address)+'/nfts/'+encodeURIComponent(identifier))
 if(!nft||nft.identifier!==identifier||!/^[1-9][0-9]*$/.test(String(nft.balance)))return {status:'delivery_unverified'}
 return {status:'verified',identifier,listingId:id,hash:normalized}
}
