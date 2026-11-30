import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { useCopy } from '../experience/state'
import { parseStudioCollectionManifest, verifyPublishedStudioEdition } from '../lib/studioPublishedEdition.mjs'
import { prepareFactoryMintPlan, type FactoryMintPlan } from '../lib/factoryMintPlan'
import { openFactoryJournal, type FactoryJournalSnapshot } from '../lib/factoryJournalStore'
import { downloadBlob } from '../lib/downloadBlob'
import FactoryWalletStep from './FactoryWalletStep'
import FactoryDeliveryCheck from './FactoryDeliveryCheck'
import type { ArchiveManifest } from '../lib/collectionArchive.mjs'

type Saved = { plan: FactoryMintPlan; snapshot: FactoryJournalSnapshot; manifest: ArchiveManifest }
const exportJson = (name:string, value:unknown) =>
  downloadBlob(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),name)

export default function FactoryProductionDraft({ suggestedWallet }: { suggestedWallet: string }) {
  const {lang}=useI18n(),fr=lang==='fr',c=useCopy()
  const [file,setFile]=useState<File|null>(null)
  const [wallet,setWallet]=useState(suggestedWallet)
  const [collection,setCollection]=useState('')
  const [royalties,setRoyalties]=useState('5')
  const [busy,setBusy]=useState(false)
  const [saved,setSaved]=useState<Saved|null>(null)
  const [error,setError]=useState('')
  const [edition,setEdition]=useState('1')
  const [proof,setProof]=useState<'idle'|'checking'|'verified'|'failed'>('idle')
  const proofRequest=useRef<AbortController|null>(null)
  const invalidateProof=()=>{proofRequest.current?.abort();proofRequest.current=null;setProof('idle')}
  useEffect(()=>()=>{proofRequest.current?.abort();proofRequest.current=null},[])
  const clear=()=>{invalidateProof();setEdition('1');setSaved(null);setError('')}
  const serial=Number(edition)
  const selected=Number.isSafeInteger(serial)?saved?.manifest.editions[serial-1]:undefined
  const verifyEdition=async()=>{
    if(!saved||!selected||proofRequest.current)return
    const controller=new AbortController();proofRequest.current=controller;setProof('checking')
    try{
      await verifyPublishedStudioEdition(saved.manifest,serial,{signal:controller.signal})
      if(proofRequest.current===controller&&!controller.signal.aborted)setProof('verified')
    }catch{if(proofRequest.current===controller&&!controller.signal.aborted)setProof('failed')}
    finally{if(proofRequest.current===controller)proofRequest.current=null}
  }
  const prepare=async()=>{
    if(!file || busy)return
    setBusy(true);clear()
    try {
      if(file.size<2 || file.size>16*1024*1024)throw new Error('Manifeste JSON : 16 Mio maximum.')
      if(!royalties.trim())throw new Error('Indiquez les royalties, y compris 0 %.')
      const manifest=await parseStudioCollectionManifest(await file.text())
      const plan=prepareFactoryMintPlan(manifest,wallet.trim(),collection.trim(),Number(royalties))
      const snapshot=await openFactoryJournal(plan)
      setSaved({plan,snapshot,manifest})
    }catch(e){setError(e instanceof Error?e.message:'Journal indisponible.')}
    finally{setBusy(false)}
  }
  const counts=saved?.snapshot.journal.entries.reduce((acc,row)=>{
    const status=row.attempts[row.attempts.length-1]?.status
    if(status==='transaction_confirmed')acc.confirmed++
    else if(status==='pending')acc.pending++
    else if(status==='transaction_failed')acc.failed++
    return acc
  },{confirmed:0,pending:0,failed:0})
  return <section className="card space-y-4" aria-labelledby="factory-production-draft-heading" data-testid="factory-production-draft">
    <h2 id="factory-production-draft-heading" className="text-xl font-semibold">Préparer et retrouver mon lot NFT</h2>
    <p className="text-sm text-[color:var(--xa-muted)]">Importez le manifeste exporté par la Factory (1 à 10 000 éditions). Le plan et son journal sont locaux. La préparation ne crée aucun NFT et ne demande ni paiement ni signature.</p>
    <form className="space-y-3" onSubmit={event=>{event.preventDefault();void prepare()}}>
      <fieldset disabled={busy} className="space-y-3 min-w-0">
        <label className="block space-y-1 text-sm">Manifeste de collection (JSON)
          <input type="file" accept=".json,application/json" required className="block w-full min-w-0 min-h-[44px]" onChange={event=>{setFile(event.target.files?.[0]||null);clear()}} />
        </label>
        <label className="block space-y-1 text-sm">Adresse publique MultiversX de l’artiste
          <input value={wallet} onChange={e=>{setWallet(e.target.value);clear()}} required maxLength={62} autoComplete="off" className="block w-full rounded-lg border border-[color:var(--xa-border)] bg-transparent p-3 font-mono text-xs"/>
        </label>
        <label className="block space-y-1 text-sm">Identifiant de collection MultiversX
          <input value={collection} onChange={e=>{setCollection(e.target.value);clear()}} required maxLength={17} placeholder="ART-abcdef" className="block w-full rounded-lg border border-[color:var(--xa-border)] bg-transparent p-3"/>
        </label>
        <label className="block space-y-1 text-sm">Royalties (%)
          <input type="number" min={0} max={10} step="0.01" value={royalties} onChange={e=>{setRoyalties(e.target.value);clear()}} required className="block w-full rounded-lg border border-[color:var(--xa-border)] bg-transparent p-3"/>
        </label>
        <button type="submit" className="btn-primary min-h-[44px]" disabled={!file||busy}>{busy?'Préparation…':'Préparer / retrouver le lot'}</button>
      </fieldset>
    </form>
    {error&&<p role="alert" className="text-sm break-words">{error}</p>}
    {saved&&counts&&<div className="space-y-3" role="status">
      <p className="font-semibold">{saved.plan.drafts.length} transactions non signées préparées · journal local, révision {saved.snapshot.revision}</p>
      <p className="text-sm break-all">Racine : {saved.plan.root}</p>
      <p className="text-sm">Reçus locaux non revérifiés : {counts.confirmed} confirmés, {counts.pending} en attente, {counts.failed} échoués.</p>
      <p className="text-sm">Conservez le manifeste et une copie du journal. Pour retrouver le lot sur cet appareil, utilisez le même manifeste, la même adresse, la même collection et les mêmes royalties. Effacer les données du navigateur peut supprimer le journal. Ce stockage ne prouve ni identité, ni propriété, ni publication IPFS.</p>
      <section className="space-y-3 rounded-xl border border-[color:var(--xa-border)] p-3" aria-label={fr?'Vérification IPFS par édition':'Per-edition IPFS verification'}>
        <p>{fr?'Vérifier une édition déjà publiée : lecture publique de l’image et des métadonnées, sans envoi de fichier ni signature.':'Check a previously published edition: public readback of image and metadata, no file upload or signature.'}</p>
        <label className="block space-y-1 text-sm">{c('studioManifestEdition')} · 1–{saved.manifest.quantity}
          <input type="number" min={1} max={saved.manifest.quantity} step={1} value={edition} className="block w-full rounded-lg border border-[color:var(--xa-border)] bg-transparent p-3" onChange={event=>{invalidateProof();setEdition(event.target.value)}} />
        </label>
        {selected&&<p className="text-sm break-words">{selected.name}</p>}
        <button type="button" className="btn-secondary min-h-[44px]" disabled={!selected||proof==='checking'} onClick={()=>void verifyEdition()}>{c('studioManifestVerify')}</button>
        {proof==='checking'&&<p role="status">{c('studioManifestChecking')}</p>}
        {proof==='verified'&&<p role="status">{fr?'Édition vérifiée : image, métadonnées et empreintes concordantes. Cette preuve ne couvre pas les autres éditions, les droits ou la conservation future.':'Edition verified: image, metadata and hashes match. This check does not cover other editions, rights or future retention.'}</p>}
        {proof==='failed'&&<p role="alert">{fr?'Vérification non concluante : média inaccessible ou contenu différent.':'Verification inconclusive: media unavailable or content mismatch.'}</p>}
      </section>
      <FactoryWalletStep key={JSON.stringify([saved.plan.wallet,saved.plan.collection,saved.plan.root,saved.plan.royaltiesPct])} plan={saved.plan} manifest={saved.manifest} snapshot={saved.snapshot} onSnapshot={next=>setSaved(previous=>previous?.plan===saved.plan?{...previous,snapshot:next}:previous)}/>
      <FactoryDeliveryCheck key={JSON.stringify([saved.plan.wallet,saved.plan.collection,saved.plan.root,saved.plan.royaltiesPct])} plan={saved.plan} snapshot={saved.snapshot}/>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={()=>exportJson('xartists-plan-non-signe.json',saved.plan)}>Exporter le plan non signé</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={()=>exportJson('xartists-journal-local.json',saved.snapshot)}>Exporter le journal local</button>
      </div>
    </div>}
  </section>
}
