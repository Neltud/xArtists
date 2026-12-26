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
import ArtDistributionWorkspace from '../components/studio/ArtDistributionWorkspace'
import CreatorMediaUpload from '../components/CreatorMediaUpload'
import StudioPublishedEditionImport from '../components/studio/StudioPublishedEditionImport'
import StudioVisualWorkspace,{readStudioDraft} from '../components/studio/StudioVisualWorkspace'
import ArtworkTurntableLab from '../components/ArtworkTurntableLab'
import { useToast } from '../components/ui/Toast'
import { asText } from '../lib/safeRender'
import { formatCollectionIssueCost, isValidCollectionId, isValidMintMediaUri, saveStudioCollection } from '../lib/studioOnChainMint'
import {useCopy} from '../experience/state'
import type { PublishedStudioEdition } from '../lib/studioPublishedEdition.mjs'

const NFT_PREPARATION_TIERS = [[1, 90], [10, 500], [100, 2500], [1000, 10000], [5000, 30000], [10000, 50000]]
const STUDIO_STEPS = [['artwork', 'Œuvre'], ['collection', 'Collection'], ['signature', 'Signature']] as const

type ExternalArtwork = { mediaUri: string; metadataUri?: string; title?: string; attributes?: string }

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
  const locale = xaUsePhraseLocale()
  const c=useCopy()
  const advancedRef=useRef<HTMLDetailsElement>(null)
  const visualRef=useRef<HTMLDetailsElement>(null)
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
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
  const [existingMediaUri, setExistingMediaUri] = useState('')
  const [externalMedia, setExternalMedia] = useState<ExternalArtwork | null>(null)
  const [pinnedMedia, setPinnedMedia] = useState<PublishedStudioEdition | null>(null)
  const [artworkVersion, setArtworkVersion] = useState(0)
  const [editingArtwork, setEditingArtwork] = useState(false)
  const [reviewCollection, setReviewCollection] = useState('')
  const [tokenIdInput, setTokenIdInput] = useState('')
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
    (isValidCollectionId(tokenIdInput.trim()) ? tokenIdInput.trim() : '') ||
    mint.collection?.tokenIdentifier || ''

  const activeMedia = externalMedia ?? pinnedMedia
  const nftMediaUri = activeMedia?.mediaUri || ''
  const artworkReady = Boolean(nftName.trim()) && isValidMintMediaUri(nftMediaUri)
  const canReview = mint.canSign && isValidCollectionId(activeCollectionId)
  const step = !artworkReady || editingArtwork ? 'artwork'
    : canReview && reviewCollection === activeCollectionId ? 'signature' : 'collection'
  const receipt = mint.mintReceipt
  const transactionReference = receipt?.reference || mint.lastTx
  const explorerHash = transactionReference && /^[a-f0-9]{64}$/i.test(transactionReference) ? transactionReference : null
  const currentView = receipt?.status ?? step
  const previousView = useRef(currentView)
  useEffect(() => {
    if (previousView.current === currentView) return
    previousView.current = currentView
    stepHeadingRef.current?.focus()
  }, [currentView])
  useEffect(() => {
    setTokenIdInput('')
    setReviewCollection('')
  }, [address])

  const showArtwork = () => {
    setReviewCollection('')
    setEditingArtwork(true)
  }

  const resetArtwork = () => {
    if (!mint.startAnotherMint()) return
    setNftName('')
    setExistingMediaUri('')
    setExternalMedia(null)
    setPinnedMedia(null)
    setMediaSelection(null)
    setReviewCollection('')
    setEditingArtwork(false)
    setArtworkVersion(version => version + 1)
  }

  const selectExisting = (id: string) => {
    setReviewCollection('')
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
    const id = activeCollectionId
    if (!id) {
      push('Sélectionne une collection existante ou issue-en une', 'err')
      return
    }
    if (activeMedia?.title && activeMedia.title !== nftName.trim()) {
      push('Le titre a changé depuis le pin IPFS. Recrée les métadonnées avant de signer.', 'err')
      return
    }
    const r = await mint.createNft({
      tokenIdentifier: id,
      name: nftName,
      royaltiesPct: 5,
      attributes: activeMedia?.attributes ?? 'studio:xartists',
      uris: externalMedia?.metadataUri ? [nftMediaUri.trim(), externalMedia.metadataUri] : [nftMediaUri.trim()],
    })
    push(r.ok ? (r.confirmed ? 'Mint confirmé sur MultiversX' : 'Mint soumis, confirmation blockchain en attente') : asText(r.error, 'Échec'), r.ok ? 'ok' : 'err')
  }

  return (
    <div className="xa-creator-studio xa-creator-studio-v2 xa-v3-atelier">
      <header className="xa-studio-intro">
        <h1 className="section-title display">{xaRender(sculptureMode ? 'Créer le NFT de ma sculpture' : 'Créer mon NFT')}</h1>
        {!receipt && !mint.pending && (
          <button type="button" className="btn-secondary w-full" onClick={() => {
            const panel = visualRef.current
            if (panel) {
              panel.open = true
              panel.scrollIntoView({block:'start'})
              panel.querySelector('summary')?.focus({preventScroll:true})
            }
          }} data-testid="studio-open-art">
            {c('studioOpenArtwork')}
          </button>
        )}
        <a className="btn-secondary w-full" href="/atelier/" target="_blank" rel="noopener noreferrer">
          {xaRender('Atelier des offres · Budget et plan sur 30 jours (FR) ↗')}
        </a>
      </header>
      <section id="xa-studio-mint" className="card xa-studio-workflow xa-studio-mint">
        <div hidden={Boolean(receipt)}>
          <ol className="xa-studio-journey" aria-label={xaLocalize('Votre parcours de création')}>
            {STUDIO_STEPS.map(([id, label]) => (
              <li key={id} aria-current={step === id ? 'step' : undefined}>{xaRender(label)}</li>
            ))}
          </ol>

          <div hidden={step !== 'artwork'}>
            <h2 className="sr-only" tabIndex={-1} ref={currentView === 'artwork' ? stepHeadingRef : undefined}>{c('studioMyWork')}</h2>
            <CreatorMediaUpload title={nftName} key={artworkVersion} selection={mediaSelection}
              titleField={
                <label className="xa-studio-field" htmlFor="xa-studio-nft-name">
                  {xaRender('Nom de l’œuvre')}
                  <input id="xa-studio-nft-name" value={nftName} onChange={event => setNftName(event.target.value)}
                    className="w-full px-3 py-2" maxLength={50} />
                </label>
              }
              onReady={pin => {
                setPinnedMedia(pin)
                if (!pin) return
                setExternalMedia(null)
                setReviewCollection('')
                setEditingArtwork(false)
              }}
            />
            {artworkReady && editingArtwork && (
              <button type="button" className="btn-primary w-full" onClick={() => setEditingArtwork(false)}>
                {xaRender('Continuer avec cette œuvre')}
              </button>
            )}
            <details className="xa-studio-disclosure xa-studio-existing-media">
              <summary>{xaRender('Utiliser un fichier déjà en ligne')}</summary>
              <form className="xa-studio-stage" onSubmit={event => {
                event.preventDefault()
                if (!nftName.trim() || !isValidMintMediaUri(existingMediaUri)) return
                setExternalMedia({ mediaUri: existingMediaUri.trim() })
                setReviewCollection('')
                setEditingArtwork(false)
              }}>
                <label className="xa-studio-field">
                  {xaRender('Adresse IPFS ou HTTPS')}
                  <input value={existingMediaUri} onChange={event => setExistingMediaUri(event.target.value)}
                    className="w-full px-3 py-2" placeholder="ipfs://bafy.../artwork.png" maxLength={500} />
                </label>
                {existingMediaUri.trim() && !isValidMintMediaUri(existingMediaUri) && (
                  <p className="xa-studio-note">{xaRender('Saisissez une adresse IPFS ou HTTPS valide.')}</p>
                )}
                {existingMediaUri.trim() && !nftName.trim() && (
                  <p className="xa-studio-note">{xaRender('Ajoutez le nom de l’œuvre pour continuer.')}</p>
                )}
                <button type="submit" className="btn-secondary w-full" disabled={!nftName.trim() || !isValidMintMediaUri(existingMediaUri)}>
                  {xaRender('Utiliser ce fichier')}
                </button>
              </form>
            </details>
            {step === 'artwork' && !receipt && !mint.pending && (
              <details className="xa-studio-disclosure" open={params.get('import') === 'collection' || undefined}>
                <summary>{c('studioManifestOpen')}</summary>
                <StudioPublishedEditionImport
                  onDiscard={() => setExternalMedia(current => current?.metadataUri ? null : current)}
                  onVerified={edition => {
                    setNftName(edition.title)
                    setExternalMedia(edition)
                    setPinnedMedia(null)
                    setMediaSelection(null)
                    setArtworkVersion(version => version + 1)
                    setReviewCollection('')
                    setEditingArtwork(false)
                  }} />
              </details>
            )}
          </div>

          {!receipt && step === 'collection' && (
            <div className="xa-studio-stage">
              <h2 tabIndex={-1} ref={stepHeadingRef}>{xaRender('Choisir une collection')}</h2>
              <p className="xa-studio-note">{nftName}</p>
              {externalMedia?.metadataUri && <p className="xa-studio-note" data-testid="studio-manifest-verified">
                {c('studioManifestVerified')}
              </p>}
              {connected && (
                <>
                  {ownedCollections.length > 0 || activeCollectionId ? (
                    <label className="xa-studio-field">
                      {xaRender('Ma collection')}
                      <select className="w-full px-3 py-2" value={activeCollectionId}
                        onChange={event => { if (event.target.value) selectExisting(event.target.value) }}>
                        <option value="" disabled>{xaRender('Choisir une collection')}</option>
                        {activeCollectionId && !ownedCollections.some(item => item.id === activeCollectionId) && (
                          <option value={activeCollectionId}>{activeCollectionId}</option>
                        )}
                        {ownedCollections.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}
                      </select>
                    </label>
                  ) : <p className="xa-studio-note">{xaRender('Aucune collection trouvée sur ce wallet.')}</p>}
                  <a href="#xa-studio-collections" onClick={() => advancedRef.current?.setAttribute('open', '')}
                    className={mint.canSign && !canReview ? 'btn-primary w-full' : 'xa-studio-link'}>
                    {xaRender('Créer ou gérer ma collection')}
                  </a>
                </>
              )}
              {canReview && (
                <button type="button" className="btn-primary w-full" disabled={mint.pending}
                  onClick={() => setReviewCollection(activeCollectionId)}>{xaRender('Vérifier avant de signer')}</button>
              )}
              {!mint.canSign && (
                <button type="button" className="btn-primary w-full" onClick={requestOpenConnect}>
                  {xaRender(connected ? 'Changer de wallet' : 'Connecter mon wallet')}
                </button>
              )}
              <button type="button" onClick={showArtwork} className="xa-studio-link">{xaRender('Modifier l’œuvre')}</button>
            </div>
          )}

          {!receipt && step === 'signature' && (
            <div className="xa-studio-stage">
              <h2 tabIndex={-1} ref={stepHeadingRef}>{xaRender('Vérifier mon NFT')}</h2>
              <dl className="xa-studio-review">
                <div><dt>{xaRender('Œuvre')}</dt><dd>{nftName}</dd></div>
                <div><dt>{xaRender('Collection')}</dt><dd>{activeCollectionId}</dd></div>
                <div><dt>{xaRender('Réseau')}</dt><dd>MultiversX</dd></div>
                <div><dt>Royalties</dt><dd>5 %</dd></div>
                {externalMedia?.metadataUri && <div>
                  <dt>{c('studioManifestMetadata')}</dt>
                  <dd className="break-all">{externalMedia.metadataUri}</dd>
                </div>}
              </dl>
              <p className="xa-studio-note">{xaRender('Les frais réseau sont affichés dans votre wallet avant signature.')}</p>
              <button type="button" className="btn-primary w-full" disabled={mint.pending}
                onClick={() => void runMint()}>
                {xaRender(mint.pending ? 'Signature…' : 'Signer la création NFT')}
              </button>
              <button type="button" className="xa-studio-link" disabled={mint.pending}
                onClick={() => setReviewCollection('')}>{xaRender('Revenir à ma collection')}</button>
            </div>
          )}
        </div>

        {receipt && (
          <div className="xa-studio-stage">
            <h2 ref={stepHeadingRef} tabIndex={-1} aria-live="polite">
              {xaRender(receipt.status === 'confirmed' ? 'NFT créé' : 'Création à vérifier')}
            </h2>
            {receipt.status === 'pending' ? (
              <>
                <p className="xa-studio-note">{xaRender('Vérifiez cette transaction dans xPortal ou Explorer.')}</p>
                <form className="xa-studio-stage" onSubmit={event => {
                  event.preventDefault()
                  const hash = String(new FormData(event.currentTarget).get('mintHash') || '')
                  void mint.recheckMint(hash)
                }}>
                  <label className="xa-studio-field">
                    {xaRender('Hash de la transaction')}
                    <input name="mintHash" maxLength={64} className="w-full px-3 py-2"
                      defaultValue={/^[a-f0-9]{64}$/i.test(receipt.reference) ? receipt.reference : ''} />
                  </label>
                  <button type="submit" className="btn-primary w-full" disabled={mint.pending}>
                    {xaRender('Vérifier sur MultiversX')}
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link className="btn-primary w-full" to="/marketplace#xa-market-sell">{xaRender('Mettre en vente mon NFT')}</Link>
                <button type="button" className="btn-secondary w-full" disabled={mint.pending} onClick={resetArtwork}>
                  {xaRender('Préparer un autre NFT')}
                </button>
              </>
            )}
          </div>
        )}
        {transactionReference && (
          explorerHash ? (
            <a className="xa-studio-link mt-3" href={'https://explorer.multiversx.com/transactions/' + explorerHash}
              target="_blank" rel="noopener noreferrer">{xaRender('Voir dans Explorer')}</a>
          ) : (
            <details className="xa-studio-disclosure mt-3">
              <summary>{xaRender('Référence de transaction')}</summary>
              <code className="break-all text-xs">{transactionReference}</code>
            </details>
          )
        )}
        {mint.error && <p role="alert" className="xa-studio-note mt-3 text-amber-900 dark:text-amber-100">{xaRender(asText(mint.error))}</p>}
      </section>

      <div className="xa-studio-options">
        <ArtDistributionWorkspace fr={String(locale).startsWith('fr')} />
        <details className="xa-studio-disclosure">
          <summary>{xaRender('Tarifs de création NFT')}</summary>
          <div className="xa-studio-stage">
            <label className="xa-studio-field" htmlFor="xa-studio-estimate-quantity">
              {xaRender('Nombre de NFT (1 à 10 000)')}
              <input id="xa-studio-estimate-quantity" type="number" min={1} max={10000} step={1}
                className="w-full px-3 py-2" value={estimateQuantity} onChange={event => setEstimateQuantity(event.target.value)} />
            </label>
            <p role="status" className="xa-studio-estimate">
              {estimateCents === null ? xaRender('Saisissez un nombre entier entre 1 et 10 000.') : (
                <>
                  <strong>{new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(estimateCents / 100)}</strong>
                  {' '}{xaRender('HT, estimation non facturée')}
                </>
              )}
            </p>
            <p className="xa-studio-note">{xaRender('Hébergement standard, publication et métadonnées inclus. Frais réseau en supplément.')}</p>
            <p className="xa-studio-note">{xaRender('Conditions et durée de conservation à confirmer. Création Solana indisponible.')}</p>
            <Link to={Number(estimateQuantity)>100?"/create/nft-factory?step=publish":"/create/nft-factory"} className="btn-secondary w-full">{Number(estimateQuantity)>100?c('factoryLargeLotAction'):c('factoryArchiveOpen')}</Link>
          </div>
        </details>
        <details className="xa-studio-visual-options xa-studio-disclosure" ref={visualRef}>
          <summary>{xaRender('Atelier visuel')}</summary>
          <StudioVisualWorkspace title={nftName} onTitle={setNftName}
            onAdvanced={() => {
              showArtwork()
              document.getElementById('xa-studio-mint')?.scrollIntoView({block:'start'})
            }}
            onPrepare={(file,description) => {
              if (receipt || mint.pending) {
                push(c('studioArtworkChangePending'), 'err')
                return
              }
              showArtwork()
              setExternalMedia(null)
              setMediaSelection({file, description})
              window.requestAnimationFrame(() => document.getElementById('xa-studio-mint')?.scrollIntoView({block:'start'}))
            }}
          />
        </details>
      </div>

      <details className="xa-studio-advanced xa-studio-disclosure" ref={advancedRef}>
        <summary>{c('simpleStudioAdvancedTitle')}</summary>
        <div className="xa-studio-technical space-y-4">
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
        <p className="text-xs text-[color:var(--xa-text-secondary)]" data-testid="studio-collection-issue-cost">
          {xaRender('Émission de collection : coût unique de')}{' '}
          <strong>{formatCollectionIssueCost(locale)}</strong>
          {'. '}
          {xaRender('Les frais réseau variables s’ajoutent au montant. Vérifiez le total dans votre wallet avant de signer.')}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary text-sm"
            disabled={mint.pending || !canAttemptSign}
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
          {xaRender("Après issue : récupère le token id sur l’explorer (TICKER-xxxxxx), colle-le ci-dessus, puis rôle + mint. ")}</p>
        <a href="#xa-studio-mint" className="xa-studio-link">{xaRender('Reprendre la création')}</a>
      </section>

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
          {xaRender("Photo HD → hash SHA-256 local → certificats CoA / CoP. Réévaluation future via xOrus.")}
        </p>
        <PhysicalNftCertifier />
      </section>

      <section className="card xa-studio-surface space-y-4">
        <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">
          {xaRender("Packs Agent IA")}{xaRender(agentMint ? '' : ' · bientôt on-chain')}
        </h2>
        <p role="status" className="mt-3 text-xs leading-6 text-[color:var(--xa-text-secondary)]">
          Découverte uniquement : les packs Genesis ne sont pas en vente. Les anciens objectifs 33 / 22 / 11 EGLD sont archivés ; les nouveaux prix EUR cibles ne sont pas des devis, et les abonnements Stripe sans wallet ne contiennent aucun NFT.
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
