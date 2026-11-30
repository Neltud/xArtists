/** One explicit artist-authorized Mainnet mint; never batch or retry automatically. */
import {validateFactoryJournal,type FactoryMintPlan} from './factoryMintPlan'
import {buildEsdtNftCreateTx,type ArtistCollectionProof} from './studioOnChainMint'
import type {FactoryJournalSnapshot} from './factoryJournalStore'
import type {ArchiveManifest} from './collectionArchive.mjs'
import type {PublishedStudioEdition} from './studioPublishedEdition.mjs'

type SubmitDeps = {
  current:()=>boolean
  verifyEdition:(manifest:ArchiveManifest,edition:number)=>Promise<PublishedStudioEdition>
  role:(collection:string,wallet:string)=>Promise<ArtistCollectionProof>
  reserve:(plan:FactoryMintPlan,revision:number,edition:number)=>Promise<FactoryJournalSnapshot>
  submit:(draft:FactoryMintPlan['drafts'][number]['transaction'])=>Promise<{sessionId:string|null;error:string|null}>
  onReserved:(snapshot:FactoryJournalSnapshot)=>void
}
export async function submitFactoryEdition(plan:FactoryMintPlan,snapshot:FactoryJournalSnapshot,manifest:ArchiveManifest,consent:boolean,deps:SubmitDeps){
  const guard=()=>{if(!consent||!deps.current())throw Error('factory_wallet_or_consent_changed')}
  guard()
  validateFactoryJournal(plan,snapshot.journal)
  const next=snapshot.journal.entries.find(row=>row.attempts[row.attempts.length-1]?.status!=='transaction_confirmed')
  if(!next||next.attempts[next.attempts.length-1]?.status==='pending')throw Error('factory_reconciliation_required')
  const draft=plan.drafts[next.edition-1]
  if(manifest.archive_root!==plan.root||manifest.quantity!==plan.drafts.length||manifest.rights_declared!==true)throw Error('factory_manifest_mismatch')
  const proof=await deps.verifyEdition(manifest,next.edition)
  guard()
  const fresh={...buildEsdtNftCreateTx({tokenIdentifier:plan.collection,name:proof.title,royaltiesPct:plan.royaltiesPct,attributes:proof.attributes,uris:[proof.mediaUri,proof.metadataUri]}),receiver:plan.wallet}
  if(fresh.data!==draft.transaction.data||fresh.receiver!==draft.transaction.receiver||fresh.value!==draft.transaction.value||fresh.chainID!==draft.transaction.chainID||fresh.gasLimit!==draft.transaction.gasLimit)throw Error('factory_manifest_mismatch')
  const role=await deps.role(plan.collection,plan.wallet)
  guard()
  if(!role.hasCreateRole||role.collection!==plan.collection||role.owner.toLowerCase()!==plan.wallet.toLowerCase())throw Error('factory_role_not_verified')
  // IDB compare-and-set: no wallet request until the reservation is committed.
  const reserved=await deps.reserve(plan,snapshot.revision,next.edition)
  deps.onReserved(reserved)
  // From this point, even refusal or session loss is uncertain; preserve the reservation.
  try{
    guard()
    const result=await deps.submit(fresh)
    const candidate=result.sessionId&&/^[a-f0-9]{64}$/i.test(result.sessionId)?result.sessionId.toLowerCase():null
    return {snapshot:reserved,candidate,submitted:!result.error}
  }catch{return {snapshot:reserved,candidate:null,submitted:false}}
}
