import {useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {useWallet} from '../../context/WalletContext'
import {useUserAccount} from '../../hooks/useUserAccount'
import {requestOpenConnect} from '../../lib/walletEvents'
import {VENUE_WALL_CATALOG,getWallSlots,maxSlotsPerWall,toggleNftOnWall,wallLabel,loadOwnedWalls} from '../../lib/venueWallSlots'
import RentalEligibilityCard from '../RentalEligibilityCard'

/** Historical device-only wall arrangements are retained, never treated as a lease. */
export default function VenueWallAssign({onChanged}:{onChanged?:()=>void}){
  const {connected,address}=useWallet()
  const [wallId,setWallId]=useState(VENUE_WALL_CATALOG[0]?.wallId||'wall-1')
  const [revision,setRevision]=useState(0)
  const legacy=useMemo(()=>loadOwnedWalls(),[revision])
  const account=useUserAccount(connected&&legacy.length?address:null)
  const hasLegacyDraft=legacy.some(w=>w.wallId===wallId)
  const slots=getWallSlots(wallId),max=maxSlotsPerWall()
  const catalog=VENUE_WALL_CATALOG.find(w=>w.wallId===wallId)
  const nfts=useMemo(()=>(account.nfts||[]).filter(n=>n?.identifier).slice(0,48),[account.nfts])
  return <section className="card space-y-4">
    <RentalEligibilityCard placement="gallery_wall"/>
    <header className="space-y-1">
      <h2 className="text-lg font-semibold">Accrochages locaux existants</h2>
      <p className="text-sm opacity-80">Les anciens brouillons restent sur cet appareil. Ils ne prouvent aucun droit de location, même si une ancienne transaction est mémorisée.</p>
      <Link to="/create/gallery" className="xa-button secondary">Créer une exposition libre</Link>
    </header>
    {legacy.length>0&&<>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Anciens brouillons de murs">
        {VENUE_WALL_CATALOG.map(w=><button type="button" key={w.wallId}
          className={'xa-button '+(wallId===w.wallId?'primary':'secondary')} aria-pressed={wallId===w.wallId}
          onClick={()=>setWallId(w.wallId)}>{w.label}{legacy.some(o=>o.wallId===w.wallId)?' · brouillon':''}</button>)}
      </div>
      <p className="text-sm">{wallLabel(wallId)} · {catalog?.museumHint} · {hasLegacyDraft?'Brouillon local ancien':'Aucun brouillon local'} · {slots.length}/{max} œuvres</p>
      {!connected?<button type="button" className="xa-button secondary" onClick={requestOpenConnect}>Connecter le wallet pour voir ses NFT</button>
       :account.loading?<p role="status" className="text-sm">Chargement des NFT…</p>
       :nfts.length===0?<p className="text-sm">Aucun NFT dans le wallet.</p>
       :<ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">{nfts.map(n=>{
         const id=n.identifier as string,on=slots.includes(id)
         const thumb=[n.url,n.media?.[0]?.url].find(url=>typeof url==='string'&&/^https:\/\//i.test(url))||''
         return <li key={id}><button type="button" disabled={!hasLegacyDraft}
           className={'w-full rounded-xl border p-1.5 text-left disabled:opacity-40 '+(on?'border-cyan-400/50':'border-white/10')}
           aria-pressed={on} onClick={()=>{if(!hasLegacyDraft)return;toggleNftOnWall(wallId,id);setRevision(v=>v+1);onChanged?.()}}>
           {thumb?<img src={thumb} alt="" className="w-full aspect-square object-cover rounded" loading="lazy"/>:<div className="w-full aspect-square rounded bg-zinc-900"/>}
           <p className="text-xs truncate">{n.name||id}</p>{on&&<p className="text-xs">Dans le brouillon local</p>}
         </button></li>
       })}</ul>}
    </>}
  </section>
}
