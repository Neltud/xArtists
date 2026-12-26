import {useCallback,useEffect,useRef,useState} from 'react'
import {useWallet} from '../../context/WalletContext'
import {useMarketplaceTx} from '../../hooks/useMarketplaceTx'
import {useMarketplaceReadiness} from '../../hooks/useMarketplaceReadiness'
import {canListBuyNft} from '../../config/scStatus'
import {getXPortalSession} from '../../lib/xportalWc'
import {requestOpenConnect} from '../../lib/walletEvents'
import {addressHex,readVerifiedMarketplaceBid,type VerifiedMarketplaceQuote,type VerifiedMarketplaceBidSnapshot} from '../../lib/verifiedMarketplaceBuy.mjs'
import {nativeBidPermissions,normalizeNativeBidAmount,prepareNativeBidIntent,sameNativeListing,type NativeBidWallet} from '../../lib/marketplaceNativeBid.mjs'

type Props={quote:VerifiedMarketplaceQuote;fr:boolean;blocked:boolean;onBusyChange:(value:boolean)=>void}
function reasonText(reason:string|null,fr:boolean){
 const m:Record<string,[string,string]>={
  unverified:['Enchères non vérifiables ou expirées. Actualise le rayon.','Bids unavailable or expired. Refresh the shelf.'],
  market_closed:['Vérification du contrat non disponible. Signature fermée.','Contract verification unavailable. Signing closed.'],
  wallet_required:['Connecte un wallet MultiversX pour enchérir.','Connect a MultiversX wallet to make a bid.'],
  signer_required:['Wallet signataire MultiversX actif requis.','An active MultiversX signing wallet is required.'],
  seller:['Tu es le vendeur de cette annonce : aucune offre sur ta propre œuvre.','You are the seller: no bid on your own listing.'],
  changed:['L’annonce ou l’offre a changé. Vérifie le nouvel état avant de réessayer.','The listing or bid changed. Review the new state before trying again.'],
  invalid_amount:['Saisis un montant EGLD positif, avec 18 décimales au maximum.','Enter a positive EGLD amount with at most 18 decimal places.'],
  bid_too_low:['Le montant doit dépasser la dernière offre.','Your amount must exceed the current bid.'],
  not_authorized:['Cette action n’est pas autorisée par la vérification actuelle.','This action is not authorized by the current verification.'],
 }
 return reason?(m[reason]??m.unverified)[fr?0:1]:null
}
/** The modern verified-listing shelf never opens the old editable-ID detail
 * modal. Only the matching native listing and freshly verified bid are used.
 * Wallet submission remains an explicit human action via the existing hook.
 */
export default function MarketplaceNativeBid({quote,fr,blocked,onBusyChange}:Props){
 const {connected,address,method,canAttemptSign,isLiaAddress}=useWallet()
 const gate=useMarketplaceReadiness()
 const {placeBid,withdrawBid,pending}=useMarketplaceTx()
 const [snapshot,setSnapshot]=useState<VerifiedMarketplaceBidSnapshot|null>(null)
 const [amount,setAmount]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true)
 const [now,setNow]=useState(Date.now)
 const attempt=useRef<symbol|null>(null),controller=useRef<AbortController|null>(null)
 const session=useRef({connected,address,method,canAttemptSign,isLiaAddress,generation:0,mounted:false})
 const current=session.current
 if(current.connected!==connected||current.address!==address||current.method!==method||
    current.canAttemptSign!==canAttemptSign||current.isLiaAddress!==isLiaAddress){
  session.current={connected,address,method,canAttemptSign,isLiaAddress,generation:current.generation+1,mounted:current.mounted}
 }
 const wallet=():NativeBidWallet=>{
  const w=session.current
  return {connected:w.connected,address:w.address,method:w.method,canAttemptSign:w.canAttemptSign,isLiaAddress:w.isLiaAddress,
    xportalAddress:w.method==='xportal'?getXPortalSession()?.address:null}
 }
 const refresh=useCallback(async()=>{
  controller.current?.abort()
  const ctl=new AbortController();controller.current=ctl
  setSnapshot(null);setLoading(true);setStatus('')
  try{
   const next=await readVerifiedMarketplaceBid(quote.listingId,{signal:ctl.signal})
   if(!ctl.signal.aborted&&session.current.mounted){
    setNow(Date.now())
    if(sameNativeListing(quote,next.quote))setSnapshot(next)
    else setStatus(reasonText('changed',fr)!)
   }
  }catch{if(!ctl.signal.aborted&&session.current.mounted)setStatus(reasonText('unverified',fr)!)}
  finally{if(!ctl.signal.aborted&&session.current.mounted)setLoading(false)}
 },[quote,fr])
 useEffect(()=>{
  session.current.mounted=true;void refresh()
  const timer=window.setInterval(()=>setNow(Date.now()),5000)
  return ()=>{
   session.current.mounted=false;session.current.generation++;controller.current?.abort();window.clearInterval(timer)
   // Keep the shelf lock until an in-flight wallet request returns, even if a
   // quote expires and this row unmounts while the user is in the wallet.
   if(!attempt.current)onBusyChange(false)
  }
 },[refresh,onBusyChange])
 useEffect(()=>{setAmount('');setStatus('')},[address,method,connected])
 const permissions=nativeBidPermissions({quote,snapshot,wallet:wallet(),gate,now})
 const parsed=normalizeNativeBidAmount(amount)
 const amountOk=!!parsed&&!!snapshot&&BigInt(parsed.amountAtomic)>BigInt(snapshot.bid.amountAtomic)
 const seller=!!snapshot&&addressHex(address)===snapshot.quote.sellerHex
 const run=async(action:'place'|'withdraw')=>{
  if(attempt.current||blocked||loading||pending||!snapshot||
     (action==='place'&&(!permissions.canPlace||!amountOk))||
     (action==='withdraw'&&!permissions.canWithdraw))return
  const token=Symbol(),generation=session.current.generation,shown=snapshot
  attempt.current=token;setBusy(true);onBusyChange(true);setStatus('')
  const ctl=new AbortController();controller.current?.abort();controller.current=ctl
  const currentAttempt=()=>session.current.mounted&&session.current.generation===generation&&attempt.current===token&&!ctl.signal.aborted
  let submitted=false
  try{
   const freshSnapshot=await readVerifiedMarketplaceBid(quote.listingId,{signal:ctl.signal})
   if(!currentAttempt())return
   const intent=prepareNativeBidIntent({action,quote,shown,freshSnapshot,wallet:wallet(),
     gate:canListBuyNft(),amountText:amount,now:Date.now()})
   setNow(Date.now())
   if(!intent.ok){setSnapshot(sameNativeListing(quote,freshSnapshot.quote)?freshSnapshot:null);setStatus(reasonText(intent.reason,fr)!);return}
   // The existing hook checks the fresh build/runtime contract gate and the
   // live signing session again. A verified quote is not itself permission.
   if(!currentAttempt())return
   if(intent.action==='place')await placeBid({listingId:intent.listingId,amountEgld:intent.decimal})
   else await withdrawBid(intent.listingId)
   submitted=true
   if(currentAttempt()){
    setSnapshot(null);setAmount('')
    setStatus(fr?'Demande soumise au wallet. Aucun dépôt, remboursement ni règlement n’est confirmé ici. Vérifie le résultat sur Explorer puis actualise.':'Request submitted to the wallet. No deposit, refund or settlement is confirmed here. Check Explorer, then refresh.')
   }
  }catch{if(session.current.mounted&&attempt.current===token){setSnapshot(null);setStatus(fr?'Opération non confirmée. Vérifie Explorer et le wallet avant de répéter.':'Operation not confirmed. Check Explorer and the wallet before repeating.')}}
  finally{
   if(attempt.current===token){
    const changedSession=!currentAttempt()
    attempt.current=null;onBusyChange(false)
    if(session.current.mounted){
     setBusy(false)
     if(changedSession){setSnapshot(null);if(submitted)setStatus(fr?'Session modifiée : vérifie Explorer avant de répéter.':'Session changed: check Explorer before repeating.')}
    }
   }
  }
 }
 const disabled=blocked||busy||loading||pending
 const headingId='xa-bid-title-'+quote.listingId
 const inputId='xa-native-bid-'+quote.listingId
 return <section id={'xa-native-bid-panel-'+quote.listingId} aria-labelledby={headingId} data-testid="market-native-bid" className="space-y-2 rounded-xl border border-[var(--xa-border)] bg-[var(--xa-panel)] p-3 text-sm">
  <h4 id={headingId}>{fr?'Enchères NFT · MultiversX mainnet':'NFT bids · MultiversX mainnet'}</h4>
  <p>{quote.identifier} · #{quote.listingId}</p>
  <p>{fr?'Prix d’achat direct : ':'Direct purchase price: '}{quote.priceEgld} EGLD</p>
  <p role="status">{loading?(fr?'Vérification de l’offre actuelle…':'Checking the current bid…'):
   snapshot?(snapshot.bid.bidderHex?(fr?'Offre actuelle vérifiée : ':'Current verified bid: ')+snapshot.bid.amountEgld+' EGLD':
    fr?'Aucune offre enregistrée lors de la lecture.':'No bid was recorded when checked.'):
    fr?'Offre actuelle non vérifiable.':'Current bid is not verified.'}</p>
  <p className="text-xs">{fr?'Un dépôt EGLD n’est pas un achat. Une offre peut être acceptée par le vendeur ; frais réseau en sus.':'An EGLD deposit is not a purchase. The seller may accept a bid; network fees are extra.'}</p>
  {permissions.reason&&<p role="note" className="text-xs">{reasonText(permissions.reason,fr)}</p>}
  {!connected&&<button type="button" className="xa-button secondary" onClick={requestOpenConnect} disabled={disabled}>{fr?'Connecter pour enchérir':'Connect to bid'}</button>}
  {!seller&&<>
   <label htmlFor={inputId}>{fr?'Ton offre en EGLD':'Your bid in EGLD'}</label>
   <input id={inputId} type="text" inputMode="decimal" autoComplete="off" value={amount} maxLength={37}
     onChange={event=>setAmount(event.target.value)} placeholder="0.25" disabled={disabled||!permissions.canPlace}
     className="w-full rounded-lg border border-[var(--xa-border)] bg-[var(--xa-panel2)] px-3 py-2"/>
   <button type="button" className="xa-button secondary" disabled={disabled||!permissions.canPlace||!amountOk}
     onClick={()=>void run('place')}>{fr?'Vérifier et signer l’offre':'Verify and sign bid'}</button>
   {permissions.canWithdraw&&<button type="button" className="xa-button secondary" disabled={disabled}
     onClick={()=>void run('withdraw')}>{fr?'Retirer ma propre offre':'Withdraw my own bid'}</button>}
  </>}
  {seller&&snapshot?.bid.bidderHex&&<p className="text-xs">{fr?'L’acceptation depuis cette interface reste fermée : le contrat ne fixe pas le montant de l’offre à la signature.':'Acceptance in this interface remains closed: the contract cannot bind the bid amount at signing.'}</p>}
  <button type="button" className="xa-button secondary" disabled={disabled} onClick={()=>void refresh()}>{fr?'Relire les enchères':'Refresh bids'}</button>
  {status&&<p role="alert" className="text-xs">{status}</p>}
 </section>
}
