import { useState } from 'react'
import { prepareFactoryMintPlan, type FactoryMintPlan } from '../lib/factoryMintPlan'
import { openFactoryJournal, type FactoryJournalSnapshot } from '../lib/factoryJournalStore'
import { downloadBlob } from '../lib/downloadBlob'
import type { ArchiveManifest } from '../lib/collectionArchive.mjs'

type Saved = { plan: FactoryMintPlan; snapshot: FactoryJournalSnapshot }
const exportJson = (name:string, value:unknown) =>
  downloadBlob(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),name)

export default function FactoryProductionDraft({ suggestedWallet }: { suggestedWallet: string }) {
  const [file,setFile]=useState<File|null>(null)
  const [wallet,setWallet]=useState(suggestedWallet)
  const [collection,setCollection]=useState('')
  const [royalties,setRoyalties]=useState('5')
  const [busy,setBusy]=useState(false)
  const [saved,setSaved]=useState<Saved|null>(null)
  const [error,setError]=useState('')
  const clear=()=>{setSaved(null);setError('')}
  const prepare=async()=>{
    if(!file || busy)return
    setBusy(true);clear()
    try {
      if(file.size<2 || file.size>16*1024*1024)throw new Error('Manifeste JSON : 16 Mio maximum.')
      if(!royalties.trim())throw new Error('Indiquez les royalties, y compris 0 %.')
      const manifest:ArchiveManifest=JSON.parse(await file.text())
      const plan=prepareFactoryMintPlan(manifest,wallet.trim(),collection.trim(),Number(royalties))
      const snapshot=await openFactoryJournal(plan)
      setSaved({plan,snapshot})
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
    <p className="text-sm text-[color:var(--xa-muted)]">Importez le manifeste exporté par la Factory (1 à 10 000 éditions). Le plan et son journal sont locaux. Aucun NFT créé, aucun paiement, aucune signature.</p>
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
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-[44px]" onClick={()=>exportJson('xartists-plan-non-signe.json',saved.plan)}>Exporter le plan non signé</button>
        <button type="button" className="btn-secondary min-h-[44px]" onClick={()=>exportJson('xartists-journal-local.json',saved.snapshot)}>Exporter le journal local</button>
      </div>
    </div>}
  </section>
}
