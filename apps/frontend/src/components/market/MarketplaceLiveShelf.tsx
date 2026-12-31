import CityPurchase from './CityPurchase'
import MarketplaceNativeBid from './MarketplaceNativeBid'
import {useCallback,useEffect,useRef,useState} from 'react'
import {useSearchParams} from 'react-router-dom'
import {useWallet} from '../../context/WalletContext'
import {useI18n} from '../../i18n/I18nContext'
import {artMarketCopy} from '../../experience/artMarketCopy'
import {useSendTransaction} from '../../hooks/useSendTransaction'
import {getXPortalSession} from '../../lib/xportalWc'
import {requestOpenConnect} from '../../lib/walletEvents'
import {addressHex,listingIdHex,readLiveMarketplaceListings,readVerifiedListing,type VerifiedMarketplaceQuote} from '../../lib/verifiedMarketplaceBuy.mjs'
import {verifyLiveListingReceipt,marketplaceReceiptExplorerUrl,marketplaceReceiptMessage} from '../../lib/marketplacePurchaseReceipt.mjs'
import {DISPLAY_QUOTE_AGE_MS} from '../../lib/marketplaceDisplayQuotes.mjs'

/** One explicit wallet-signed purchase at a time; no automatic orders or custody. */
export default function MarketplaceLiveShelf({onList,onQuotes}:{onList:()=>void;onQuotes?:(rows:VerifiedMarketplaceQuote[])=>void}){
 const {lang}=useI18n(),fr=lang==='fr'
 const {address,connected,method,canAttemptSign,isLiaAddress}=useWallet(),{send}=useSendTransaction()
 const [rows,setRows]=useState<VerifiedMarketplaceQuote[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false),[limited,setLimited]=useState(false)
 const [quoteNow,setQuoteNow]=useState(Date.now)
 const [params,setParams]=useSearchParams()
 const selection=params.get('cityListing')
 const allFreshRows=rows.filter(row=>row.checkedAt<=quoteNow&&quoteNow-row.checkedAt<=DISPLAY_QUOTE_AGE_MS)
 const freshRows=selection===null?allFreshRows:allFreshRows.filter(row=>selection===row.listingId+'.'+row.identifier)
 function clearSelection(){
   const next=new URLSearchParams(params)
   next.delete('cityListing')
   setParams(next,{replace:true,preventScrollReset:true})
 }
 useEffect(()=>{const timer=window.setInterval(()=>setQuoteNow(Date.now()),5000);return()=>window.clearInterval(timer)},[])
 const [nextFrom,setNextFrom]=useState<number|null>(null)
 const [pending,setPending]=useState<number|null>(null),[status,setStatus]=useState(''),[receipt,setReceipt]=useState<{quote:VerifiedMarketplaceQuote;address:string;hash:string}|null>(null)
 const [bidListing,setBidListing]=useState<number|null>(null),[bidBusy,setBidBusy]=useState(false)
 useEffect(()=>{if(bidListing!==null&&!loading&&!freshRows.some(row=>row.listingId===bidListing)){setBidListing(null)}},[bidListing,loading,freshRows])
 const [hash,setHash]=useState(''),[checking,setChecking]=useState(false)
 const current=useRef({address,connected,method,canAttemptSign,isLiaAddress,generation:0,mounted:false})
 const now=current.current
 if(now.address!==address||now.connected!==connected||now.method!==method||now.canAttemptSign!==canAttemptSign||now.isLiaAddress!==isLiaAddress)
   current.current={address,connected,method,canAttemptSign,isLiaAddress,generation:now.generation+1,mounted:now.mounted}
 const attempt=useRef<symbol|null>(null),readSequence=useRef(0),receiptSequence=useRef(0)
 const controller=useRef<AbortController|null>(null)
 const refresh=useCallback(async(from=0)=>{
   const seq=++readSequence.current
   controller.current?.abort()
   const ctl=new AbortController();controller.current=ctl
   setLoading(true);setError(false);if(from===0){setRows([]);setLimited(false);setNextFrom(null)}
   try{const result=await readLiveMarketplaceListings({signal:ctl.signal,from});if(!ctl.signal.aborted&&seq===readSequence.current){setQuoteNow(Date.now());setRows(previous=>from===0?result.listings:[...new Map([...previous,...result.listings].map(row=>[row.listingId,row])).values()]);setLimited(result.limited);setNextFrom(result.nextFrom)}}
   catch{if(!ctl.signal.aborted&&seq===readSequence.current)setError(true)}
   finally{if(!ctl.signal.aborted&&seq===readSequence.current)setLoading(false)}
 },[])
 useEffect(()=>{current.current.mounted=true;void refresh();return()=>{current.current.mounted=false;controller.current?.abort();readSequence.current++;receiptSequence.current++;current.current.generation++;attempt.current=null}},[refresh])
 useEffect(()=>{receiptSequence.current++;setReceipt(null);setHash('');setChecking(false);setStatus('')},[address,connected,method,canAttemptSign])
 useEffect(()=>{const onConfirmed=()=>{if(!attempt.current)void refresh()};window.addEventListener('xa-market-listing-confirmed',onConfirmed);return()=>window.removeEventListener('xa-market-listing-confirmed',onConfirmed)},[refresh])
 useEffect(()=>{onQuotes?.(!loading&&!error?rows:[]);return()=>onQuotes?.([])},[rows,loading,error,onQuotes])
 const walletHex=addressHex(address)
 const buy=async(quote:VerifiedMarketplaceQuote)=>{
   if(Date.now()-quote.checkedAt>DISPLAY_QUOTE_AGE_MS||quote.checkedAt>Date.now()){void refresh();return}
   if(attempt.current||bidListing!==null||bidBusy||!connected||!canAttemptSign||isLiaAddress||!walletHex||quote.sellerHex===walletHex)return
   const token=Symbol(),generation=current.current.generation
   attempt.current=token;setPending(quote.listingId);setStatus('');setReceipt(null);setHash('')
   const stillCurrent=()=>current.current.mounted&&current.current.generation===generation&&attempt.current===token
   try{
     const fresh=await readVerifiedListing(quote.listingId)
     if(!stillCurrent())throw Error('wallet_changed')
     if(fresh.identifier!==quote.identifier||fresh.receiver!==quote.receiver||fresh.priceAtomic!==quote.priceAtomic||
       fresh.sellerHex!==quote.sellerHex||fresh.feeBps!==quote.feeBps||fresh.royaltyBps!==quote.royaltyBps||fresh.sellerHex===walletHex)
       throw Error('quote_changed')
     if(method==='xportal'&&getXPortalSession()?.address?.toLowerCase()!==address.toLowerCase())throw Error('wallet_changed')
     if(!stillCurrent())throw Error('wallet_changed')
     const result=await send([{receiver:fresh.receiver,value:fresh.priceAtomic,gasLimit:25_000_000,data:'buyNft@'+listingIdHex(fresh.listingId),chainID:'1'}],{
       processingMessage:'NFT · wallet signature',successMessage:'Transaction submitted — confirmation required',errorMessage:'Transaction refused'})
     if(result.error||!stillCurrent())throw Error('purchase_unconfirmed')
     const txHash=result.sessionId&&/^[a-f0-9]{64}$/i.test(result.sessionId)?result.sessionId:''
     setReceipt({quote:fresh,address,hash:txHash});setHash(txHash)
     setRows(previous=>previous.filter(row=>row.listingId!==fresh.listingId))
     setStatus(artMarketCopy(lang,'submitted'))
   }catch{
     if(stillCurrent()){setStatus(artMarketCopy(lang,'notConfirmed'));void refresh()}
   }finally{if(attempt.current===token){attempt.current=null;if(current.current.mounted)setPending(null)}}
 }
 const check=async()=>{
   if(!receipt||receipt.address!==address||!marketplaceReceiptExplorerUrl(hash)||checking)return
   const seq=++receiptSequence.current;setChecking(true);setStatus('')
   try{const result=await verifyLiveListingReceipt({hash,address,quote:receipt.quote})
     if(seq!==receiptSequence.current)return
     setStatus(marketplaceReceiptMessage(result.status,fr))
   }catch{if(seq===receiptSequence.current)setStatus(artMarketCopy(lang,'receiptUnavailable'))}
   finally{if(seq===receiptSequence.current)setChecking(false)}
 }
 return <section className="xa-market-live-shelf" aria-label={artMarketCopy(lang,'verifiedAria')} id="xa-market-live-shelf" data-testid="market-live-shelf">
   <div className="xa-market-live-heading"><div><p>MultiversX · Mainnet</p><h2>{artMarketCopy(lang,'verified')}</h2></div><button type="button" className="xa-button secondary" disabled={loading||pending!==null||bidBusy} onClick={()=>void refresh()}>{artMarketCopy(lang,'refresh')}</button></div>
   <p role="note">{artMarketCopy(lang,'shelfNote')}</p>
   {selection!==null&&<div>
     <p role="status">{!loading&&!error&&!freshRows.length
       ?(artMarketCopy(lang,'cityUnavailable'))
       :(artMarketCopy(lang,'citySelected'))}</p>
     <button type="button" className="xa-button secondary" disabled={pending!==null||bidBusy} onClick={clearSelection}>{artMarketCopy(lang,'allListings')}</button>
   </div>}
   {loading?<p role="status">{artMarketCopy(lang,'checkingEscrow')}</p>:error?<p role="status">{artMarketCopy(lang,'unavailable')}</p>:selection!==null&&!freshRows.length?null:freshRows.length===0?<p role="status">{rows.length>0?(artMarketCopy(lang,'expired')):(artMarketCopy(lang,'none'))}</p>:
   <div className="xa-market-live-items">{freshRows.map(row=><article key={row.listingId}>{row.image&&<img src={row.image} alt={row.title||row.identifier} loading="lazy" onError={e=>{e.currentTarget.hidden=true}}/>}<h3>{row.title||row.identifier}</h3><a target="_blank" rel="noopener noreferrer" href={'https://explorer.multiversx.com/nfts/'+row.identifier}>{row.identifier} ↗</a><strong>{row.priceEgld} EGLD</strong><small>#{row.listingId} · {artMarketCopy(lang,'fees')}</small>
   {!connected?<button type="button" className="xa-button primary" onClick={requestOpenConnect}>{artMarketCopy(lang,'connectBuy')}</button>:<button type="button" className="xa-button primary" disabled={pending!==null||bidListing!==null||bidBusy||!canAttemptSign||isLiaAddress||!walletHex||row.sellerHex===walletHex} onClick={()=>void buy(row)}>{pending===row.listingId?(artMarketCopy(lang,'checking')):row.sellerHex===walletHex?(artMarketCopy(lang,'yourListing')):(artMarketCopy(lang,'buy'))+row.priceEgld+' EGLD'}</button>}
   <button type="button" className="xa-button secondary" aria-expanded={bidListing===row.listingId}
     aria-controls={'xa-native-bid-panel-'+row.listingId} disabled={pending!==null||bidBusy}
     onClick={()=>setBidListing(current=>current===row.listingId?null:row.listingId)}>{artMarketCopy(lang,'bids')}</button>
   {bidListing===row.listingId&&<MarketplaceNativeBid key={row.listingId} quote={row} fr={fr} blocked={pending!==null} onBusyChange={setBidBusy}/>}</article>)}</div>}
   {limited&&<small>{artMarketCopy(lang,'partialInv')}</small>}
   {nextFrom!==null&&<button type="button" className="xa-button secondary" disabled={loading||pending!==null||bidBusy} onClick={()=>void refresh(nextFrom)}>{artMarketCopy(lang,'earlier')}</button>}
   {status&&<p role="status">{status}</p>}
   {bidBusy&&<p role="status">{artMarketCopy(lang,'bidBusy')}</p>}
   {receipt&&receipt.address===address&&<div className="xa-market-live-receipt"><label htmlFor="xa-live-sale-hash">{artMarketCopy(lang,'txHash')}</label><input id="xa-live-sale-hash" value={hash} maxLength={64} onChange={e=>{receiptSequence.current++;setChecking(false);setStatus('');setHash(e.target.value.trim())}}/><button type="button" className="xa-button secondary" disabled={!marketplaceReceiptExplorerUrl(hash)||checking} onClick={()=>void check()}>{artMarketCopy(lang,'verifyReceipt')}</button>{marketplaceReceiptExplorerUrl(hash)&&<a href={marketplaceReceiptExplorerUrl(hash)!} target="_blank" rel="noopener noreferrer">{artMarketCopy(lang,'viewHash')} ↗</a>}</div>}
   <div id="city-purchase">
    {connected&&address&&walletHex&&!isLiaAddress?<CityPurchase key={address} address={address} fr={fr}/>:
      !connected&&<button type="button" className="xa-button secondary" onClick={requestOpenConnect}>{artMarketCopy(lang,'recover')}</button>}
   </div>
   <button type="button" onClick={onList} disabled={bidBusy||pending!==null} className="xa-button primary">{artMarketCopy(lang,'sell')} →</button>
 </section>
}
