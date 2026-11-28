import {localizeChild as xaLocalize, renderChild as xaRender, usePhraseLocale as xaUsePhraseLocale} from '../i18n/phraseRuntime'
/** Creator Studio — collections + mint + list + certification for physical artwork. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useWallet } from '../context/WalletContext'
import { useUserAccount } from '../hooks/useUserAccount'
import { useStudioMintTx } from '../hooks/useStudioMintTx'
import { requestOpenConnect } from '../lib/walletEvents'
import { canListOwnedNft, canBuyAgent } from '../config/scStatus'
import PhysicalNftCertifier from '../components/PhysicalNftCertifier'
import CreatorMediaUpload from '../components/CreatorMediaUpload'
import StudioVisualWorkspace,{readStudioDraft} from '../components/studio/StudioVisualWorkspace'
import ArtworkTurntableLab from '../components/ArtworkTurntableLab'
import MainnetJourney from '../components/MainnetJourney'
import { useToast } from '../components/ui/Toast'
import { asText } from '../lib/safeRender'
import { saveStudioCollection, isValidCollectionId, isValidMintMediaUri } from '../lib/studioOnChainMint'
import {useCopy} from '../experience/state'

const NFT_PREPARATION_TIERS = [[1, 90], [10, 500], [100, 2500], [1000, 10000], [5000, 30000], [10000, 50000]]

function estimateNftPreparationCents(quantity: number): number | null {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) return null
  for (let index = 1; index < NFT_PREPARATION_TIERS.length; index++) {
    const [upperQuantity, upperCents] = NFT_PREPARATION_TIERS[index]
    if (quantity <= upperQuantity) {
      const [lowerQuantity, lowerCents] = NFT_PREPARATION_TIERS[index - 1]
      return lowerCents + Math.round((quantity - lowerQuantity) * (upperCents - lowerCents) / (upperQuantity - lowerQuantity))
    }
  }
  return null
}

export default function StudioPage() {
  const [estimateQuantity, setEstimateQuantity] = useState('1')
  const estimateCents = estimateNftPreparationCents(Number(estimateQuantity))
  xaUsePhraseLocale()
  const c=useCopy()
  const advancedRef=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    const reveal=()=>{if(/^#xa-studio-(collections|turntable)$/.test(window.location.hash))advancedRef.current?.setAttribute('open','')}
    reveal();window.addEventListener('hashchange',reveal)
    return()=>window.removeEventListener('hashchange',reveal)
  },[])

  const [params] = useSearchParams()
  const sculptureMode = params.get('mode') === 'sculpture'
  const { connected, address, canAttemptSign } = useWallet()
  const account = useUserAccount(connected ? address : null)
  const nfts = account.nfts || []
  const listLive = canListOwnedNft()
  const agentMint = canBuyAgent()
  const [mediaSelection,setMediaSelection]=useState<{file:File;description:string}|null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [name, setName] = useState('Atelier')
  const [ticker, setTicker] = useState('ATELIER')
  const [nftName, setNftName] = useState(() => readStudioDraft().title)
  const [nftMediaUri, setNftMediaUri] = useState('')
  const [pinnedMedia, setPinnedMedia] = useState<{mediaUri:string;metadataUri:string;attributes:string;title:string}|null>(null)
  const [collectionInput, setCollectionInput] = useState({wallet:'',value:''})
  const walletKey = connected ? address || '' : ''
  const tokenIdInput = collectionInput.wallet===walletKey ? collectionInput.value : ''
  const setTokenIdInput = (value:string) => setCollectionInput({wallet:walletKey,value})
  const mint = useStudioMintTx()
  const { push } = useToast()

  const ownedCollections = useMemo(() => {
    const map = new Map<string, { id: string; count: number; sampleName: string }>()
    for (const n of nfts) {
      const c = String(n?.collection || '').trim()
      if (!c || !c.includes('-')) continue
      const prev = map.get(c)
      if (prev) prev.count += 1
      else map.set(c, { id: c, count: 1, sampleName: asText(n.name || c) })
    }
    return Array.from(map.values()).sort((a, b) => a.id.localeCompare(b.id))
  }, [nfts])

  const owned = useMemo(
    () =>
      nfts
        .filter(n => n?.identifier)
        .slice(0, 48)
        .map(n => ({
          id: String(n.identifier),
          name: asText(n.name || n.identifier),
          collection: asText(n.collection || ''),
          thumb: n.url || n.media?.[0]?.url || undefined,
        })),
    [nfts],
  )

  const activeCollectionId =
    tokenIdInput.trim() ? (isValidCollectionId(tokenIdInput.trim()) ? tokenIdInput.trim() : '') :
      mint.collection?.tokenIdentifier || ''
  const mintBlocker = mint.mintReceipt ? 'Vérifiez la création précédente ci-dessous.' :
    !connected ? 'Connectez votre wallet xPortal.' :
    !mint.canSign ? 'Connectez un wallet capable de signer.' :
    !nftName.trim() || nftName.trim().length<2 || nftName.trim().length>50 ? 'Indiquez un titre de 2 à 50 caractères.' :
    !isValidMintMediaUri(nftMediaUri) ? 'Publiez votre œuvre ou indiquez une adresse IPFS/HTTPS valide.' :
    pinnedMedia && pinnedMedia.title !== nftName.trim() ? 'Le titre a changé : préparez de nouveau les métadonnées.' :
    !isValidCollectionId(activeCollectionId) ? 'Choisissez ou créez une collection NFT.' : ''

  const selectExisting = (id: string) => {
    setTokenIdInput(id)
    const tickerOnly = id.split('-')[0] || id
    const rec = {
      ticker: tickerOnly,
      name: tickerOnly,
      tokenIdentifier: id,
      roleSet: false,
      walletAddress: address,
      at: Date.now(),
    }
    saveStudioCollection(rec)
    mint.setCollection(rec)
    push(`Collection active : ${id}`, 'ok')
  }

  const runIssue = async () => {
    if (!connected) return requestOpenConnect()
    const r = await mint.issueCollection(name, ticker)
    push(
      r.ok ? (r.confirmed ? 'Collection émise — copie son identifiant depuis Explorer' : 'Collection demandée — en attente de confirmation') : asText(r.error, 'Échec'),
      r.ok ? 'ok' : 'err',
    )
  }

  const runRole = async () => {
    const id = activeCollectionId
    if (!id) {
      push('Choisis ou saisis un token id (TICKER-xxxxxx)', 'err')
      return
    }
    const r = await mint.setCreateRole(id)
    push(r.ok ? (r.alreadySet ? 'Rôle NFTCreate déjà confirmé on-chain' : 'Rôle demandé — vérifie Explorer avant mint') : asText(r.error, 'Échec'), r.ok ? 'ok' : 'err')
  }

  const runMint = async () => {
    if (mint.pending || mintBlocker) return
    const id = activeCollectionId
    if (pinnedMedia && pinnedMedia.title !== nftName.trim()) {
      push('Le titre a changé depuis le pin IPFS. Recrée les métadonnées avant de signer.', 'err')
      return
    }
    const r = await mint.createNft({
      tokenIdentifier: id,
      name: nftName,
      royaltiesPct: 5,
      attributes: pinnedMedia && pinnedMedia.mediaUri===nftMediaUri.trim() ? pinnedMedia.attributes : 'studio:xartists',
      uris: [nftMediaUri.trim()],
    })
    push(r.ok ? (r.confirmed ? 'Mint confirmé sur MultiversX' : 'Mint soumis, confirmation blockchain en attente') : asText(r.error, 'Échec'), r.ok ? 'ok' : 'err')
  }

  return (
    <div className="xa-creator-studio xa-creator-studio-v2 animate-fade-in mx-auto max-w-3xl space-y-8 px-4 pb-28 pt-6 sm:px-7">
      <header className="space-y-2"><h1 className="section-title display">Studio · Créer un NFT</h1><p className="text-sm text-[color:var(--xa-text-secondary)]">Ajoutez votre photo. xArtists prépare et héberge votre œuvre ; vous confirmez la création dans votre wallet.</p></header>
      <section id="xa-studio-mint" className="card xa-studio-workflow space-y-3">
        <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">{xaRender("Créer mon NFT")}</h2>
        <div className="xa-studio-price"><div><p className="text-xs text-[color:var(--xa-text-secondary)]">{xaRender("Création à l’unité")}</p><strong className="xa-studio-price-value">{xaRender("0,90 € HT")}</strong><p className="text-xs">{xaRender("Tarif cible : 0,90 € HT par NFT")}</p></div><div className="text-xs text-[color:var(--xa-text-secondary)]">{xaRender("Hébergement standard, publication et métadonnées inclus. Frais blockchain en plus, affichés avant signature. Estimation non facturée à ce stade.")}</div></div>
        <ol className="xa-studio-journey" aria-label="Votre parcours de création"><li>1 · Œuvre</li><li>2 · Collection</li><li>3 · Signature</li></ol>
        <label className="block text-sm font-medium" htmlFor="xa-studio-nft-name">
          Nom de l’œuvre
        </label>
        <input
          id="xa-studio-nft-name"
          value={nftName}
          onChange={e => setNftName(e.target.value)}
          className="w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] px-2 py-1.5 text-sm text-[color:var(--xa-text)]"
          placeholder={xaLocalize("Nom de l’œuvre")}
          maxLength={50}
        />
        {!connected && <button type="button" className="btn-primary w-full min-h-[44px] text-sm" onClick={requestOpenConnect}>Connecter mon wallet xPortal</button>}
        <CreatorMediaUpload title={nftName} selection={mediaSelection} onReady={pin => {
          setPinnedMedia(pin)
          setNftMediaUri(pin?.mediaUri || '')
        }} />
        <details className="text-sm"><summary>Options avancées : réutiliser un média existant (facultatif)</summary>
        <label className="block text-sm text-[color:var(--xa-text-secondary)]">
          Adresse IPFS/HTTPS (facultative)
          <input
            value={nftMediaUri}
            onChange={e => {setNftMediaUri(e.target.value);setPinnedMedia(null)}}
            className="mt-1 w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] px-3 py-2 text-xs text-[color:var(--xa-text)]"
            placeholder="ipfs://bafy.../artwork.png"
          />
        </label></details>
        <p className="text-sm text-[color:var(--xa-text-secondary)]">Vous n’avez rien à héberger vous-même lorsque le service de publication est disponible. Choisissez ensuite votre collection, puis confirmez dans xPortal.</p>
        {connected&&<>
          <label className="block text-sm">Ma collection
            <select className="mt-1 w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] p-2 text-sm" value={activeCollectionId}
              onChange={event=>{if(event.target.value)selectExisting(event.target.value)}}>
              <option value="" disabled>Choisir une collection</option>
              {activeCollectionId&&!ownedCollections.some(c=>c.id===activeCollectionId)&&<option value={activeCollectionId}>{activeCollectionId}</option>}
              {ownedCollections.map(c=><option key={c.id} value={c.id}>{c.id}</option>)}
            </select>
          </label>
          <label className="block text-sm">Identifiant d’une collection existante (si elle n’apparaît pas ci-dessus)
            <input value={tokenIdInput} onChange={event=>setTokenIdInput(event.target.value)} placeholder="ART-abcdef" autoComplete="off" spellCheck={false} className="mt-1 w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] p-2 text-sm" />
          </label>
          <div className="flex flex-wrap gap-2">
            <a href="#xa-studio-collections" onClick={()=>advancedRef.current?.setAttribute('open','')} className="btn-secondary text-sm">Créer ou gérer ma collection</a>
            {activeCollectionId&&<button type="button" disabled={mint.pending||!mint.canSign} onClick={()=>void runRole()} className="btn-secondary text-sm">Autoriser la création (si nécessaire)</button>}
          </div>
        </>}
        <p className="text-xs text-[color:var(--xa-text-secondary)]">MultiversX mainnet · 1 NFT · Royalties 5 % · Les frais réseau sont confirmés dans votre wallet.</p>
        {mintBlocker && <p id="xa-studio-mint-blocker" role="status" className="text-sm text-[color:var(--xa-text-secondary)]">{mintBlocker}</p>}
        <button
          type="button"
          className="btn-primary w-full text-sm min-h-[48px]"
          disabled={mint.pending || !!mintBlocker}
          aria-describedby={mintBlocker ? 'xa-studio-mint-blocker' : undefined}
          onClick={() => void runMint()}
        >
          {xaRender(mint.pending ? 'Signature…' : 'Signer la création NFT')}
        </button>
        {mint.mintReceipt?.status==='pending'&&<div className="space-y-2 rounded-xl border border-[color:var(--xa-border)] p-3" role="status">
          <strong>Création soumise · vérification nécessaire</strong>
          <p className="text-sm text-[color:var(--xa-text-secondary)]">Ne signez pas une seconde fois. Retrouvez la transaction dans xPortal ou Explorer.</p>
          <form onSubmit={event=>{event.preventDefault();const hash=String(new FormData(event.currentTarget).get('mintHash')||'');void mint.recheckMint(hash)}}>
            <label className="block text-xs">Hash de transaction (si différent de la référence)
              <input name="mintHash" maxLength={64} defaultValue={/^[a-f0-9]{64}$/i.test(mint.mintReceipt.reference)?mint.mintReceipt.reference:''} placeholder="Hash Explorer" className="mt-1 w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] p-2 text-sm"/>
            </label>
            <button type="submit" className="btn-secondary mt-2 w-full min-h-[44px]" disabled={mint.pending}>Vérifier sur MultiversX</button>
          </form>
        </div>}
        {mint.mintReceipt?.status==='confirmed'&&<div className="space-y-2 rounded-xl border border-[color:var(--xa-border)] p-3" role="status">
          <strong>NFT créé · transaction confirmée</strong>
          <a className="block underline text-sm" href={'https://explorer.multiversx.com/transactions/'+mint.mintReceipt.reference} target="_blank" rel="noopener noreferrer">Voir la transaction confirmée</a>
          {listLive ? <Link className="btn-primary w-full text-sm" to="/marketplace#xa-market-sell">Mettre en vente mon NFT</Link> : <p className="text-sm">La mise en vente est indisponible actuellement. Votre NFT reste dans votre wallet.</p>}
          <button type="button" className="btn-secondary w-full text-sm" disabled={mint.pending} onClick={()=>{if(mint.startAnotherMint()){setNftName('');setNftMediaUri('');setPinnedMedia(null)}}}>Préparer un autre NFT</button>
        </div>}
        {mint.lastTx && <p className="break-all text-xs text-cyan-900 dark:text-cyan-100">Référence de transaction : {mint.lastTx}
          {/^[a-f0-9]{64}$/i.test(mint.lastTx) && <a
            href={'https://explorer.multiversx.com/transactions/' + mint.lastTx}
            target="_blank" rel="noopener noreferrer" className="ml-2 underline">Voir Explorer</a>}
        </p>}
        {xaRender(mint.error && <p className="text-sm text-amber-900 dark:text-amber-100">{xaRender(asText(mint.error))}</p>)}
      </section>
      <section aria-labelledby="xa-studio-estimate-title" className="card space-y-3">
        <h2 id="xa-studio-estimate-title" className="section-title text-xl">{xaRender("Tarifs de création NFT")}</h2>
        <p>{xaRender("Une œuvre physique photographiée ou un fichier numérique, à l’unité ou en collection. Même tarif cible sur Solana et MultiversX ; création Solana non disponible à ce stade.")}</p>
        <label className="block" htmlFor="xa-studio-estimate-quantity">{xaRender("Nombre de NFT (1 à 10 000)")}</label>
        <input id="xa-studio-estimate-quantity" type="number" min={1} max={10000} step={1}
          className="w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] px-3 py-2"
          value={estimateQuantity} onChange={event => setEstimateQuantity(event.target.value)} />
        <p role="status">
          {estimateCents === null ? xaRender("Saisis un nombre entier entre 1 et 10 000.") : (
            <>{xaRender("Création xArtists estimée (HT)")} <strong>{new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' }).format(estimateCents / 100)}</strong></>
          )}
        </p>
        <p className="text-sm">{xaRender("Tarif cible comprenant la préparation, la publication décentralisée, les métadonnées et l’hébergement standard des fichiers compatibles. Frais blockchain en supplément. La capacité, la durée de conservation et les conditions des collections doivent être confirmées avant tout achat. Aucun paiement à cette étape.")}</p>
      </section>
      <details className="xa-studio-visual-options card"><summary><strong>Atelier visuel</strong><span>Préparer et prévisualiser mes œuvres</span></summary>
      <StudioVisualWorkspace title={nftName} onTitle={setNftName} onAdvanced={()=>document.getElementById('xa-studio-mint')?.scrollIntoView({block:'start'})} onPrepare={(file,description)=>{setMediaSelection({file,description});window.requestAnimationFrame(()=>document.getElementById('xa-studio-mint')?.scrollIntoView({block:'start'}))}}/>
      </details>
      <details className="xa-studio-advanced" ref={advancedRef}>
        <summary><strong>{c('simpleStudioAdvancedTitle')}</strong><span>{c('simpleStudioAdvancedDesc')}</span></summary>
      <div className="xa-studio-technical">
      <header className="space-y-1">
        <p className="section-label">{xaRender("Création")}</p>
        <h2 className="section-title display text-2xl">{xaRender(sculptureMode ? "Créer le NFT de ma sculpture" : "Creator Studio")}</h2>
        <p className="text-sm leading-7 text-[color:var(--xa-text-secondary)]">
          {xaRender("Ajoute une image, une vidéo ou une musique depuis ton appareil. La publication et la création NFT demandent ensuite des vérifications et une signature. ")}</p>
      </header>

      <MainnetJourney current="studio" />
      <section aria-label="Parcours création sculpture" className="card space-y-2 border border-cyan-500/25">
        <h2 className="font-semibold text-[color:var(--xa-text)]">Ma sculpture → NFT sur MultiversX</h2>
        <p className="text-sm text-[color:var(--xa-text-secondary)]">
          Photographie ou modèle GLB de ton œuvre physique, collection artiste, média publié sur IPFS, puis signature du mint dans ton wallet. La rotation de photos n'est pas une reconstruction 3D certifiée.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/lab?view=3d" className="btn-secondary text-sm">1 · Prévisualiser la sculpture</Link>
          <Link to="/create/digital-twin" className="btn-secondary text-sm">2 · Préparer le jumeau 3D</Link>
          <a href="#xa-studio-mint" className="btn-primary text-sm">3 · Publier puis signer le NFT</a>
          <Link to="/marketplace#xa-market-sell" className="btn-secondary text-sm">4 · Mettre en vente</Link>
        </div>
        <p className="text-xs text-amber-900 dark:text-amber-100">Le mint exige la preuve du rôle NFTCreate, un média distant valide et une signature humaine. La récompense proposée de 1 TRO par NFT physique vérifié n'est pas versée automatiquement.</p>
      </section>

      <ol className="xa-studio-steps" aria-label="Étapes pour créer un NFT artiste">
        <li><strong>1 · Wallet</strong><span>Connecte ton compte artiste.</span></li>
        <li><strong>2 · Collection</strong><span>Choisis une collection et vérifie ton rôle.</span></li>
        <li><strong>3 · Œuvre</strong><span>Envoie ton fichier et confirme tes droits.</span></li>
        <li><strong>4 · Signature</strong><span>Contrôle les frais et confirme dans ton wallet.</span></li>
      </ol>

      <section id="xa-studio-collections" className="card xa-studio-workflow space-y-4">
        <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">
          {xaRender("Mes collections (")}{xaRender(ownedCollections.length)})
        </h2>
        {xaRender(!connected ? (
          <button type="button" className="btn-primary text-sm" onClick={requestOpenConnect}>
            {xaRender("Connecter wallet ")}</button>
        ) : ownedCollections.length === 0 ? (
          <p className="text-sm text-[color:var(--xa-text-secondary)]">
            {xaRender("Aucune collection NFT détectée sur ce wallet — crée-en une ci-dessous. ")}</p>
        ) : (
          <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-xl border border-[color:var(--xa-border)] p-2">
            {xaRender(ownedCollections.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => selectExisting(c.id)}
                className={`w-full text-left rounded-lg px-3 py-2 text-sm border transition ${
                  activeCollectionId === c.id
                    ? 'border-emerald-400/50 bg-emerald-500/10 text-[color:var(--xa-text)]'
                    : 'border-transparent hover:bg-[color:var(--xa-surface-hover)] text-zinc-300'
                }`}
              >
                <span className="mono font-medium">{xaRender(c.id)}</span>
                <span className="text-[color:var(--xa-text-secondary)]"> · {xaRender(c.count)} {xaRender(" NFT")}</span>
              </button>
            )))}
          </div>
        ))}
        <label className="block text-sm text-[color:var(--xa-text-secondary)]">
          {xaRender("Ou coller un token id (TICKER-xxxxxx) ")}<input
            value={tokenIdInput}
            onChange={e => setTokenIdInput(e.target.value.trim())}
            placeholder={xaLocalize("XART-abc123")}
            className="mt-1 w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] px-2 py-1.5 text-sm text-[color:var(--xa-text)] mono"
          />
        </label>
        {xaRender(activeCollectionId && (
          <p className="text-sm text-emerald-900 dark:text-emerald-200 mono">{xaRender("Active : ")}{xaRender(activeCollectionId)}</p>
        ))}
      </section>

      <section className="card xa-studio-workflow space-y-3">
        <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">{xaRender("Nouvelle collection (optionnel)")}</h2>
        {xaRender(connected && (
          <p className="text-sm text-[color:var(--xa-text-secondary)] mono truncate">{xaRender(asText(address))}</p>
        ))}
        <label className="block text-sm text-[color:var(--xa-text-secondary)]">
          {xaRender("Nom ")}<input
            value={name}
            onChange={e => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] px-2 py-1.5 text-sm text-[color:var(--xa-text)]"
          />
        </label>
        <label className="block text-sm text-[color:var(--xa-text-secondary)]">
          {xaRender("Ticker (A-Z 3–10) ")}<input
            value={ticker}
            onChange={e => setTicker(e.target.value.toUpperCase())}
            className="mt-1 w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] px-2 py-1.5 text-sm text-[color:var(--xa-text)]"
          />
        </label>
        <p className="text-sm">Nouvelle collection : 0,05 EGLD + frais réseau. Une collection existante compatible évite ce coût de création.</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary text-sm"
            disabled={mint.pending || !mint.canSign || !canAttemptSign}
            onClick={() => void runIssue()}
          >
            {xaRender(mint.pending ? 'Signature…' : 'Créer une collection')}
          </button>
          <button
            type="button"
            className="btn-secondary text-sm"
            disabled={mint.pending || !activeCollectionId}
            onClick={() => void runRole()}
          >
            {xaRender("Autoriser la création NFT ")}</button>
        </div>
        <p className="text-xs text-[color:var(--xa-text-secondary)]">
          {xaRender("Après confirmation, copiez l’identifiant de collection depuis Explorer et autorisez la création NFT si nécessaire. ")}</p>
        <a href="#xa-studio-mint" className="btn-secondary text-sm min-h-[44px]">Revenir à mon œuvre</a>
      </section>

      <div id="xa-studio-turntable"><ArtworkTurntableLab /></div>

      <section className="card xa-studio-workflow space-y-3">
        <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">{xaRender("Mes NFT (")}{xaRender(owned.length)})</h2>
        {xaRender(connected && owned.length === 0 && (
          <p className="text-sm text-[color:var(--xa-text-secondary)]">{xaRender("Aucun NFT — mint ou importe une collection.")}</p>
        ))}
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto">
          {xaRender(owned.map(n => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => setPicked(n.id)}
                className={`w-full text-left rounded-xl border p-2 ${
                  picked === n.id ? 'border-violet-400/50 bg-violet-500/10' : 'border-[color:var(--xa-border)]'
                }`}
              >
                {xaRender(n.thumb ? (
                  <img
                    src={n.thumb}
                    alt=""
                    className="w-full aspect-square object-cover rounded-lg mb-1.5 bg-[color:var(--xa-surface-hover)]"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-lg mb-1.5 bg-[color:var(--xa-surface-hover)]" />
                ))}
                <p className="text-xs text-[color:var(--xa-text)] truncate">{xaRender(asText(n.name))}</p>
                <p className="text-xs text-[color:var(--xa-text-secondary)] mono truncate">{xaRender(n.collection)}</p>
              </button>
            </li>
          )))}
        </ul>
        {xaRender(picked && (
          <Link
            to={`/marketplace?list=${encodeURIComponent(picked)}`}
            className="btn-primary text-sm inline-block"
          >
            {xaRender("Mettre en vente ")}</Link>
        ))}
        <div className="flex flex-wrap gap-2">
          <Link to="/marketplace" className="btn-secondary text-sm inline-block">
            {xaRender("Marketplace")}{xaRender(listLive ? ' · vérification vendeur active' : '')}
          </Link>
          <Link to="/my-packs" className="btn-secondary text-sm inline-block">
            {xaRender("Mes salles ")}</Link>
        </div>
      </section>

      <section className="card xa-studio-surface space-y-4 border border-[color:var(--xa-border)] bg-[color:var(--xa-surface)]">
        <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">{xaRender("Certification d’une œuvre physique")}</h2>
        <p className="text-sm text-[color:var(--xa-text-secondary)] leading-relaxed">
          {xaRender("Photo HD → hash SHA-256 local → certificats CoA / CoP. Réévaluation future via intention xOrus ")}<code className="text-xs text-[color:var(--xa-text-secondary)]"> PHYGITAL_REEVAL</code>.
        </p>
        <PhysicalNftCertifier />
      </section>

      <section className="card xa-studio-surface space-y-4">
        <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">
          {xaRender("Packs Agent IA")}{xaRender(agentMint ? '' : ' · bientôt on-chain')}
        </h2>
        <p role="status" className="mt-3 text-xs leading-6 text-[color:var(--xa-text-secondary)]">
          Découverte uniquement : les packs Genesis ne sont pas en vente. Les objectifs 33 / 22 / 11 EGLD ne sont pas des devis, et les abonnements Stripe sans wallet ne contiennent aucun NFT.
        </p>
        <Link to="/offres" className="mt-3 inline-flex min-h-[44px] items-center rounded-xl border border-[color:var(--xa-border)] px-4 py-2 text-xs text-[color:var(--xa-text)]">
          Comparer les offres et leur disponibilité
        </Link>
      </section>
      </div>
      </details>
    </div>
  )
}
