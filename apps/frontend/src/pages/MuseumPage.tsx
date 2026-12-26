import {localizeChild as xaLocalize, renderChild as xaRender, usePhraseLocale as xaUsePhraseLocale} from '../i18n/phraseRuntime'
/**
 * Galerie — salles 3D + grille · venue wallId → slots NFT.
 * Capacité : max 4 œuvres/mur · 24 public · pack room 4×4.
 * Shell tokens for chrome; immersive canvas unchanged.
 * Louvre M1 : aile multi-salles + frames ALISTOR/BGG/XAUS.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  framesFromUserNfts,
  type FrameItem,
} from '../components/museum/MuseumCorridor'
import MuseumHall from '../components/museum/MuseumHall'
import DriveNftDistributor from '../experience/DriveNftDistributor'
import {useCopy} from '../experience/state'
import Icon from '../experience/Icon'
import HolderPulseTab from '../components/museum/HolderPulseTab'
import GuidedWorldTour from '../components/museum/GuidedWorldTour'
import VenueWallAssign from '../components/museum/VenueWallAssign'
import { useWallet } from '../context/WalletContext'
import { MUSEUM_CAPACITY, formatWallOccupancy } from '../lib/museumCapacity'
import { useUserAccount } from '../hooks/useUserAccount'
import { nftImageUrl, type NFT } from '../types/nft'
import { requestOpenConnect } from '../lib/walletEvents'
import { consumeTravelDestination } from '../lib/travelBridge'
import {
  loadMuseumNetwork,
  museumIdForCity,
  VIRTUAL_MUSEUMS,
  type VirtualMuseum,
} from '../lib/museumWorldCatalog'
import { preloadImages } from '../lib/imagePreload'
import { loadBlueprint } from '../lib/loadBlueprint'
import LouvreWingNav from '../components/museum/LouvreWingNav'
import {
  louvreRoomById,
  loadLouvreFrames,
  type LouvreRoomId,
} from '../lib/louvreM1'
import { ART_WORLD_SPACES, artWorldBlueprint, builtinBlueprintForMuseum } from '../lib/builtinBlueprints'
import type { RoomBlueprint } from '../lib/roomBlueprint'
import { TUDURI_WORKS } from '../config/tuduriAtelier'
import { loadFullCatalog } from '../lib/loadFullCatalog'
import { loadDailyMuseumCatalog, dailyWorksToFrames } from '../lib/loadDailyMuseumCatalog'
import { mergeVenueFrames } from '../lib/venueWallSlots'
import {enterSpace,inspectArt,normalizeProgress,readProgress,saveProgress} from '../lib/artWorldProgress.mjs'
import {useI18n} from '../i18n/I18nContext'

type Mode = 'explore' | 'mine' | 'map' | 'pulse' | 'venue'

const PRIORITY_COLLECTIONS = ['NFTUDURI-2990b6', 'TRO-652d6d', 'XTR-e5072b', 'XAR-cee2e0']

function preferImage(n: NFT): string | undefined {
  const thumb = n.media?.[0]?.thumbnailUrl as string | undefined
  const full = n.url || n.media?.[0]?.url
  if (thumb && /^https?:\/\//i.test(thumb)) return thumb
  if (full && /^https?:\/\//i.test(full)) return full
  return nftImageUrl(n)
}

function framesFromNfts(nfts: NFT[]): FrameItem[] {
  return nfts.map(n => ({
    id: n.identifier,
    title: n.name || n.identifier,
    subtitle: n.collection_name || n.collection,
    collection: n.collection,
    description: n.metadata?.description,
    type: n.type,
    image: preferImage(n),
    href: `https://explorer.multiversx.com/nfts/${n.identifier}`,
  }))
}

function tuduriFallbackFrames(): FrameItem[] {
  return TUDURI_WORKS.map(w => ({
    id: w.id,
    title: w.name,
    subtitle: `Atelier Tuduri · ${w.year}`,
    collection: 'NFTUDURI-2990b6',
    description: 'Huile 1/1 · NFTUDURI',
    type: 'NonFungibleESDT',
    image: w.thumb,
    href: `https://explorer.multiversx.com/nfts/${w.id}`,
  }))
}

function prioritizeNfts(nfts: NFT[]): NFT[] {
  const rank = (c: string) => {
    const i = PRIORITY_COLLECTIONS.indexOf(c)
    return i >= 0 ? i : 100
  }
  return [...nfts].sort((a, b) => rank(a.collection) - rank(b.collection))
}

function ArtworkGrid({
  frames,
  title,
  wallCount,
}: {
  frames: FrameItem[]
  title: string
  wallCount?: number
}) {
  if (!frames.length) return null
  const cap =
    wallCount != null && wallCount > 0
      ? formatWallOccupancy(frames.length, wallCount)
      : `${frames.length} œuvre${frames.length > 1 ? 's' : ''} · max ${MUSEUM_CAPACITY.maxArtworksPublic}`
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[color:var(--xa-text)]">{xaRender(title)}</h3>
        <p className="text-[13px] text-[color:var(--xa-text-secondary)] tabular-nums">{xaRender(cap)}</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {xaRender(frames.map(f => (
          <a
            key={f.id}
            href={f.href || undefined}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-[color:var(--xa-border)] overflow-hidden bg-[color:var(--xa-panel)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300"
          >
            {xaRender(f.image ? (
              <img src={f.image} alt={f.title} className="w-full aspect-square object-contain bg-zinc-950" loading="lazy" decoding="async" />
            ) : (
              <div className="w-full aspect-square bg-zinc-900" />
            ))}
            <p className="text-[13px] leading-snug text-[color:var(--xa-text)] px-2 py-2 break-words">{xaRender(f.title)}</p>
          </a>
        )))}
      </div>
    </section>
  )
}

export default function MuseumPage() {
  xaUsePhraseLocale()

  const c=useCopy(), {lang}=useI18n(),fr=lang==='fr'
  const [progress,setProgress]=useState(()=>{try{const p=readProgress(window.localStorage);return enterSpace(p,p.space)}catch{return enterSpace(normalizeProgress(null),'museum')}})
  const [saved,setSaved]=useState(false)
  useEffect(()=>{try{setSaved(saveProgress(window.localStorage,progress))}catch{setSaved(false)}},[progress])
  const inspectWorld=useCallback((frame:FrameItem)=>setProgress(p=>inspectArt(p,frame.id)),[])
  const [params,setParams] = useSearchParams()
  const { connected, address } = useWallet()
  const account = useUserAccount(connected ? address : null)
  const [mode, setMode] = useState<Mode>('explore')
  const [venueRevision, setVenueRevision] = useState(0)
  const [museumId, setMuseumId] = useState('xartists')
  const [louvreRoomId, setLouvreRoomId] = useState<LouvreRoomId>('denon-gal')
  const [louvreFrames, setLouvreFrames] = useState<FrameItem[]>([])
  const [museums, setMuseums] = useState<VirtualMuseum[]>(() => VIRTUAL_MUSEUMS)
  const [blueprint, setBlueprint] = useState<RoomBlueprint>(() =>
    builtinBlueprintForMuseum('xartists'),
  )
  const [allNfts, setAllNfts] = useState<NFT[]>([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [travelBanner, setTravelBanner] = useState<string | null>(null)

  const museum = museums.find(m => m.id === museumId) || museums[0] || VIRTUAL_MUSEUMS[0]
  const wallCount = blueprint?.walls?.length ?? 0

  useEffect(() => {
    let cxl = false
    ;(async () => {
      const list = await loadMuseumNetwork(import.meta.env.BASE_URL || '/')
      if (cxl) return
      if (list.length) setMuseums(list)
      const daily = await loadDailyMuseumCatalog()
      if (cxl || !daily?.works?.length) return
      const frames = dailyWorksToFrames(daily.works)
      setMuseums(prev =>
        prev.map(m => {
          if (m.id !== 'xartists') return m
          const sc = (m.works || []).filter(f => f.kind === 'sculpture')
          const existing = frames
          const rest = (m.works || []).filter(f => f.kind !== 'sculpture')
          return {
            ...m,
            works: [...sc, ...existing, ...rest].slice(0, 28),
          }
        }),
      )
    })()
    return () => {
      cxl = true
    }
  }, [])

  useEffect(() => {
    let c = false
    ;(async () => {
      setCatalogLoading(true)
      const { nfts } = await loadFullCatalog()
      if (c) return
      setAllNfts(nfts)
      setCatalogLoading(false)
    })()
    return () => {
      c = true
    }
  }, [])

  useEffect(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash : ''
    const q = hash.includes('?') ? hash.split('?')[1] : ''
    const sp = new URLSearchParams(
      q || (typeof window !== 'undefined' ? window.location.search : ''),
    )
    const cityQ = sp.get('city') || params.get('city')
    const museumQ = sp.get('museum') || params.get('museum')
    const travel = consumeTravelDestination()
    const city = travel?.city || cityQ || ''
    const mid =
      travel?.museumId || museumQ || (city ? museumIdForCity(city) : null) || null
    if (city || mid) {
      setTravelBanner(
        city
          ? mid
            ? `Direction ${city} · ${mid}`
            : `Direction ${city}`
          : mid
            ? `Salle ${mid}`
            : null,
      )
      setMuseumId(mid || 'xartists')
      setMode('explore')
    }
  }, [params])

  useEffect(() => {
    let c = false
    if (museumId === 'louvre') {
      setBlueprint(louvreRoomById(louvreRoomId).blueprint)
    } else {
      setBlueprint(builtinBlueprintForMuseum(museumId))
      loadBlueprint(museumId).then(bp => {
        if (!c && bp?.walls?.length) setBlueprint(bp)
      })
    }
    return () => {
      c = true
    }
  }, [museumId, louvreRoomId])

  useEffect(() => {
    if (museumId !== 'louvre') {
      setLouvreFrames([])
      return
    }
    let cancelled = false
    const room = louvreRoomById(louvreRoomId)
    loadLouvreFrames(room.collections, 14).then(seeds => {
      if (cancelled) return
      setLouvreFrames(
        seeds.map(s => ({
          id: s.id,
          title: s.title,
          image: s.image,
          collection: s.collection,
          kind: 'painting' as const,
        })),
      )
    })
    return () => {
      cancelled = true
    }
  }, [museumId, louvreRoomId])

  const xartistsFrames = useMemo(() => {
    const ranked = prioritizeNfts(allNfts)
    const withImg = ranked.filter(n => preferImage(n))
    const list = (withImg.length ? withImg : ranked).slice(0, MUSEUM_CAPACITY.maxArtworksPublic)
    const frames = framesFromNfts(list)
    if (frames.filter(f => f.image).length >= 4) return frames
    const seen = new Set(frames.map(f => f.id))
    const extra = tuduriFallbackFrames().filter(f => !seen.has(f.id))
    return [...frames, ...extra].slice(0, MUSEUM_CAPACITY.maxArtworksPublic)
  }, [allNfts])

  const visitFrames =
    museum?.source === 'onchain'
      ? xartistsFrames
      : museum?.works?.length
        ? museum.works
        : xartistsFrames

  useEffect(() => {
    preloadImages(
      visitFrames.map(f => f.image),
      12,
    )
  }, [museumId, visitFrames])

  const myFrames = useMemo(() => framesFromUserNfts(account.nfts || []), [account.nfts])

  const hallFrames = useMemo(() => {
    if (museumId === 'louvre' && louvreFrames.length >= 4) {
      return louvreFrames.slice(0, MUSEUM_CAPACITY.maxArtworksPublic)
    }
    return mergeVenueFrames(visitFrames, myFrames)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- venueRevision triggers wall remap
  }, [museumId, louvreFrames, visitFrames, myFrames, venueRevision])

  const worldFrames=useMemo(()=>{
    if(museumId!=='xartists'||progress.space==='museum'||!hallFrames.length)return hallFrames
    const index=ART_WORLD_SPACES.findIndex(space=>space.id===progress.space)
    const offset=(index*5)%hallFrames.length
    return [...hallFrames.slice(offset),...hallFrames.slice(0,offset)].slice(0,16)
  },[hallFrames,museumId,progress.space])

  return (
    <div className="xa-museum-page xa-v3-immersive space-y-5">
      <header className="xa-art-world-title">
        <div><p>xArtists / Musée</p><h1>{xaRender(museum?.name || 'Musée')}</h1></div>
        <a href="/game/?place=museum" className="xa-button">{fr ? "Explorer le monde xArtists" : "Explore the xArtists world"}</a>
        <Link to="/create/gallery" className="xa-button secondary">{fr?'Créer mon exposition':'Create exhibition'}</Link>
      </header>
      {mode==='explore'&&<section aria-label={fr?'Visite 3D':'3D visit'} className="xa-art-world-stage">
        <MuseumHall
          key={museumId==='xartists'?progress.space:museumId+':'+louvreRoomId}
          blueprint={museumId==='xartists'&&progress.space!=='museum'?artWorldBlueprint(progress.space):blueprint}
          roomTitle={museumId==='xartists'?(fr?ART_WORLD_SPACES.find(x=>x.id===progress.space)!.fr:ART_WORLD_SPACES.find(x=>x.id===progress.space)!.en):museumId==='louvre'?louvreRoomById(louvreRoomId).label:(museum?.name||'xArtists')}
          frames={worldFrames}
          room={museumId==='xartists'?ART_WORLD_SPACES.find(x=>x.id===progress.space)!.theme: museum?.room||'stone'}
          allowBuy={false}
          onInspect={museumId==='xartists'?inspectWorld:undefined}
        />
      </section>}
      {mode==='explore'&&museumId==='xartists'&&<section className="xa-art-world-control" aria-label="Art World" data-testid="art-world-progress">
        <div className="xa-art-world-score"><div><strong>{fr?'Carnet d’exploration':'Exploration journal'}</strong><small>{saved?(fr?'Sauvegardé sur cet appareil':'Saved on this device'):(fr?'Sauvegarde locale indisponible':'Local save unavailable')}</small></div><div><b>{progress.visited.length}/7</b><small>{fr?'Lieux':'Places'}</small></div><div><b>{progress.inspected.length}</b><small>{fr?'Œuvres ouvertes':'Artworks opened'}</small></div></div>
        <progress value={progress.visited.length} max={7} aria-label={fr?'Lieux visités':'Places visited'}/>
        <p className="xa-art-world-mission">{progress.visited.length===7&&progress.inspected.length>=7?(fr?'Parcours terminé ! Continue à explorer.':'Tour complete! Keep exploring.'):(fr?'Défi : ouvre les 7 lieux et découvre 7 œuvres.':'Challenge: open all 7 places and discover 7 artworks.')} · {Math.min(progress.inspected.length,7)}/7</p>
        <div className="xa-art-world-spaces">{ART_WORLD_SPACES.map((space,index)=><button type="button" key={space.id} aria-pressed={progress.space===space.id} onClick={()=>setProgress(p=>enterSpace(p,space.id))}><span>{String(index+1).padStart(2,'0')}</span><strong>{fr?space.fr:space.en}</strong><small>{progress.visited.includes(space.id)?(fr?'Visité':'Visited'):(fr?'Explorer':'Explore')}</small></button>)}</div>
        <Link to="/marketplace?network=multiversx" className="xa-button primary">{fr?'Voir les NFT disponibles à l’achat':'See NFTs available to buy'} →</Link>
      </section>}
      <div id="museum-visit" tabIndex={-1} role="group" aria-label="Parcours du musée" className="flex flex-wrap gap-2 scroll-mt-28">
        {xaRender((['explore', 'venue', 'map', 'mine', 'pulse'] as Mode[]).map(m => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
             aria-pressed={mode === m}
            className={`rounded-full px-3 py-2 min-h-[44px] text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--xa-accent)] border ${
              mode === m
                ? 'border-[color:var(--xa-border-strong)] bg-[color:var(--xa-accent-soft)] text-[color:var(--xa-text)]'
                : 'border-[color:var(--xa-border)] text-[color:var(--xa-text-secondary)]'
            }`}
          >
            {c({explore:'museumVisit',venue:'museumWalls',map:'tours',mine:'museumCollection',pulse:'intelligence'}[m])}
          </button>
        )))}
      </div>

      {xaRender(mode === 'explore' && (
        <>
          {museumId === 'louvre' && <LouvreWingNav activeId={louvreRoomId} onSelect={setLouvreRoomId} />}
          <div className="xa-museum-select-row"><label><Icon name="museum" size={20}/><span className="sr-only">{c('museumChoose')}</span><select value={museumId} aria-label={c('museumChoose')} onChange={e=>{const id=e.target.value;setMuseumId(id);setParams(p=>{const next=new URLSearchParams(p);next.set('museum',id);next.delete('city');return next},{replace:true})}}>{museums.map(m=><option key={m.id} value={m.id}>{m.name} · {m.city}</option>)}</select></label><span>{c('museumTouchHelp')}</span></div>
          {travelBanner&&<p>{xaRender(travelBanner)}</p>}
          {catalogLoading&&<p role="status">{fr?'Catalogue en cours de chargement…':'Loading catalogue…'}</p>}
          <ArtworkGrid frames={worldFrames} title={xaLocalize("Œuvres de la salle")} wallCount={museumId==='xartists'&&progress.space!=='museum'?artWorldBlueprint(progress.space).walls.length:wallCount} />
          {museumId === 'xartists' && <DriveNftDistributor />}
        </>
      ))}
      {xaRender(mode === 'venue' && (
        <>
          <VenueWallAssign onChanged={() => setVenueRevision(v => v + 1)} />
          <MuseumHall
            blueprint={blueprint}
            roomTitle={museum?.name||'xArtists'}
            frames={hallFrames}
            room={museum?.room || 'cyber'}
            allowBuy={false}
            emptyLabel="Aucun accrochage local dans ce brouillon"
          />
          <ArtworkGrid frames={hallFrames} title={xaLocalize("Vue mur / venue")} wallCount={wallCount} />
        </>
      ))}

      {xaRender(mode === 'map' && <GuidedWorldTour />)}

      {xaRender(mode === 'mine' && (
        <>
          {xaRender(!connected ? (
            <button type="button" className="btn-primary" onClick={requestOpenConnect}>
              {xaRender("Connecter pour voir ma collection ")}</button>
          ) : (
            <>
              {xaRender(myFrames.length > 0 && (
                <MuseumHall
                  blueprint={blueprint}
                  roomTitle={c('museumCollection')}
                  frames={myFrames}
                  room="cyber"
                  allowBuy={false}
                />
              ))}
              <ArtworkGrid frames={myFrames} title={xaLocalize("Ma collection")} wallCount={wallCount} />
            </>
          ))}
        </>
      ))}

      {xaRender(mode === 'pulse' && (
        <HolderPulseTab nfts={account.nfts || []} frames={hallFrames} connected={connected} />
      ))}


    </div>
  )
}
