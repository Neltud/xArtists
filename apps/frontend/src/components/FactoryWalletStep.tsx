import {useEffect,useRef,useState} from 'react'
import {useWallet} from '../context/WalletContext'
import {useI18n} from '../i18n/I18nContext'
import {useSendTransaction} from '../hooks/useSendTransaction'
import {getXPortalSession} from '../lib/xportalWc'
import {fetchArtistCollectionProof,loadStudioMintReceipt,verifyArtistTransaction} from '../lib/studioOnChainMint'
import {verifyPublishedStudioEdition} from '../lib/studioPublishedEdition.mjs'
import {attachLocalFactoryHash,openFactoryJournal,reconcileLocalFactoryEdition,reserveLocalFactoryEdition,type FactoryJournalSnapshot} from '../lib/factoryJournalStore'
import {submitFactoryEdition} from '../lib/factoryWalletExecution'
import type {FactoryMintPlan} from '../lib/factoryMintPlan'
import type {ArchiveManifest} from '../lib/collectionArchive.mjs'

export default function FactoryWalletStep({plan,manifest,snapshot,onSnapshot}:{plan:FactoryMintPlan;manifest:ArchiveManifest;snapshot:FactoryJournalSnapshot;onSnapshot:(next:FactoryJournalSnapshot)=>void}){
 const {lang}=useI18n(),fr=lang==='fr',t=(a:string,b:string)=>fr?a:b
 const {address,connected,method,canAttemptSign,isLiaAddress}=useWallet(),{send}=useSendTransaction()
 const eligible=connected&&canAttemptSign&&!isLiaAddress&&method==='xportal'&&address.toLowerCase()===plan.wallet
 const key=JSON.stringify([address,connected,method,canAttemptSign,isLiaAddress])
 const live=useRef({key,active:true})
 if(live.current.key!==key)live.current={key,active:true}
 const session=live.current
 const lock=useRef(false),request=useRef<AbortController|null>(null)
 const [busy,setBusy]=useState(false),[consent,setConsent]=useState(false),[hash,setHash]=useState(''),[message,setMessage]=useState('')
 useEffect(()=>{session.active=true;return()=>{session.active=false;request.current?.abort()}},[session])
 const next=snapshot.journal.entries.find(row=>row.attempts[row.attempts.length-1]?.status!=='transaction_confirmed')
 const pending=next?.attempts.slice(-1)[0]?.status==='pending'?next.attempts[next.attempts.length-1]:undefined
 const current=()=>live.current===session&&session.active&&eligible&&getXPortalSession()?.address?.toLowerCase()===plan.wallet
 const visible=()=>live.current===session&&session.active
 const start=async()=>{
  if(lock.current||!current()||!consent||!next||pending)return
  lock.current=true;setBusy(true);setMessage('');setHash('')
  const controller=new AbortController();request.current=controller
  try{
   const studio=loadStudioMintReceipt(plan.wallet)
   if(studio?.status==='pending'||studio?.data===next.data)throw Error('studio_receipt_pending_or_duplicate')
   const result=await submitFactoryEdition(plan,snapshot,manifest,consent,{
    current:()=>current()&&!controller.signal.aborted,
    verifyEdition:(m,e)=>verifyPublishedStudioEdition(m,e,{signal:controller.signal}),
    role:fetchArtistCollectionProof,reserve:reserveLocalFactoryEdition,
    onReserved:value=>{if(visible()){onSnapshot(value);setConsent(false)}},
    submit:draft=>send([draft],{processingMessage:'NFT Factory · '+next.edition,successMessage:'Wallet request submitted — verify on-chain',errorMessage:'Wallet request not confirmed'}),
   })
   if(visible()){if(result.candidate)setHash(result.candidate);setMessage(t('Demande consignée. Vérifiez le hash avant toute nouvelle édition, même si le wallet a refusé ou fermé la demande.','Request recorded. Verify the transaction hash before any next edition, even if the wallet refused or closed the request.'))}
  }catch{if(visible())setMessage(t('Signature non ouverte ou résultat incertain. Vérifiez le rôle, les médias, le journal et la session xPortal.','Signature not opened or result uncertain. Check the role, media, journal and xPortal session.'))}
  finally{lock.current=false;if(request.current===controller)request.current=null;if(live.current.active)setBusy(false)}
 }
 const check=async()=>{
  if(lock.current||!next||!pending)return
  const candidate=(pending.hash||hash).trim().toLowerCase()
  if(!/^[a-f0-9]{64}$/.test(candidate))return
  lock.current=true;setBusy(true);setMessage('')
  try{
   // Do not permanently attach a mistyped or unrelated hash to the reservation.
   const status=await verifyArtistTransaction(candidate,plan.wallet,1,{data:next.data,at:pending.at})
   if(status==='pending'){if(visible())setMessage(t('Transaction non confirmée ou non correspondante. Aucun nouvel envoi.','Transaction unconfirmed or mismatched. No new submission.'));return}
   let updated=snapshot
   if(!pending.hash){updated=await attachLocalFactoryHash(plan,updated.revision,next.edition,candidate);if(visible())onSnapshot(updated)}
   updated=await reconcileLocalFactoryEdition(plan,updated.revision,next.edition)
   if(visible()){onSnapshot(updated);setHash('');setConsent(false);const final=updated.journal.entries[next.edition-1].attempts.slice(-1)[0]?.status;setMessage(final==='transaction_confirmed'?t('Transaction correspondante confirmée. L’identifiant NFT et la propriété restent à vérifier.','Matching transaction confirmed. NFT identifier and ownership remain to be verified.'):final==='transaction_failed'?t('Échec confirmé. Une nouvelle tentative sur cette édition est possible.','Confirmed failure. You may retry this edition.'):t('Reçu encore en attente.','Receipt still pending.'))}
  }catch{if(visible())setMessage(t('Journal ou reçu indisponible. Actualisez le journal avant de réessayer.','Journal or receipt unavailable. Refresh the journal before retrying.'))}
  finally{lock.current=false;if(live.current.active)setBusy(false)}
 }
 const refresh=async()=>{
  if(lock.current)return
  lock.current=true;setBusy(true);setMessage('')
  try{const updated=await openFactoryJournal(plan);if(visible()){onSnapshot(updated);setConsent(false);setHash('')}}catch{if(visible())setMessage(t('Journal indisponible.','Journal unavailable.'))}finally{lock.current=false;if(live.current.active)setBusy(false)}
 }
 return <section className="space-y-3 rounded-xl border border-[color:var(--xa-border)] p-3" data-testid="factory-wallet-step">
  <h3 className="font-semibold">{t('Signer et vérifier une édition','Sign and verify one edition')}</h3>
  <p className="text-sm">{t('MultiversX Mainnet · xPortal · une signature à la fois. Frais réseau affichés dans le wallet. Le journal est local à cet appareil, pas une preuve de livraison NFT ni une protection entre appareils.','MultiversX Mainnet · xPortal · one signature at a time. Network fees shown in the wallet. The journal is local to this device, not proof of NFT delivery or protection across devices.')}</p>
  {!next?<p role="status">{t('Toutes les transactions du lot sont consignées comme confirmées. Vérifiez les NFT reçus sur Explorer.','All lot transactions are recorded as confirmed. Verify received NFTs on Explorer.')}</p>:<>
   <p>{t('Édition suivante','Next edition')} {next.edition} / {plan.drafts.length} · {manifest.editions[next.edition-1].name}</p>
   {pending?<div className="space-y-2">
    <p role="status">{t('Une tentative est en attente. Ne signez pas de nouveau avant vérification.','An attempt is pending. Do not sign again before reconciliation.')}</p>
    <label className="block text-sm">{t('Hash de transaction (Explorer ou xPortal)','Transaction hash (Explorer or xPortal)')}
     <input className="block w-full min-w-0 rounded-lg border p-2" value={pending.hash||hash} disabled={busy||!!pending.hash} maxLength={64} onChange={event=>setHash(event.target.value)} />
    </label>
    <button type="button" className="btn-secondary min-h-[44px]" disabled={busy||!(/^[a-f0-9]{64}$/i.test((pending.hash||hash).trim()))} onClick={()=>void check()}>{t('Vérifier la transaction','Verify transaction')}</button>
   </div>:<>
    {!eligible&&<p role="status">{t('Connectez le wallet xPortal correspondant au plan pour signer.','Connect the xPortal wallet matching this plan to sign.')}</p>}
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} disabled={busy||!eligible} onChange={event=>setConsent(event.target.checked)}/>{t('Je détiens les droits et souhaite demander la signature de cette seule édition.','I hold the rights and wish to request a signature for this edition only.')}</label>
    <button type="button" className="btn-primary min-h-[44px]" disabled={busy||!eligible||!consent} onClick={()=>void start()}>{t('Vérifier puis ouvrir xPortal','Verify then open xPortal')}</button>
   </>}
  </>}
  <button type="button" className="btn-secondary min-h-[44px]" disabled={busy} onClick={()=>void refresh()}>{t('Actualiser le journal','Refresh journal')}</button>
  {busy&&<p role="status">{t('Vérification en cours…','Checking…')}</p>}{message&&<p role="status" className="break-words">{message}</p>}
 </section>
}
