import {localizeChild as xaLocalize, renderChild as xaRender, usePhraseLocale as xaUsePhraseLocale} from '../i18n/phraseRuntime'
/**
 * Modal connexion — xPortal / extension + exploration sans wallet (aucun compte créé).
 * Shell tokens: acid accent, graphite surface.
 * Écoute OPEN_CONNECT_EVENT (requestOpenConnect).
 */
import {mainnetLocationAllowed,MAINNET_ONLY} from '../lib/liveNetwork.mjs'
import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useWallet, LIA_WALLET } from '../context/WalletContext'
import {activateV5Provider,cancelV5Activation} from '../providers/sdkV5Runtime'
import { loginWithXPortalMainnet, cancelXPortalLogin } from '../lib/xportalWc'
import { OPEN_CONNECT_EVENT } from '../lib/walletEvents'
import { useI18n } from '../i18n/I18nContext'
import Dialog from '../experience/Dialog'
import WalletPairing from './WalletPairing'

const WEB_WALLET = 'https://wallet.multiversx.com/unlock'

type Props = {
  open?: boolean
  onClose?: () => void
  onConnected?: (address: string) => void
}

export default function LoginModal({ open: controlledOpen, onClose, onConnected }: Props) {
  xaUsePhraseLocale()

  const { t } = useI18n()
  const attempt=useRef(0)
  const { connect } = useWallet()
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const [error, setError] = useState('')
  const [wcUri, setWcUri] = useState<string | null>(null)
  const [manual, setManual] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'classic' | 'simple'>('classic')

  useEffect(() => {
    if (controlledOpen != null) return
    const on = () => {
      setInternalOpen(true)
      setError('')
      setWcUri(null)
    }
    window.addEventListener(OPEN_CONNECT_EVENT, on)
    return () => window.removeEventListener(OPEN_CONNECT_EVENT, on)
  }, [controlledOpen])

  useEffect(() => {
    const onUri = (e: Event) => {
      const u = (e as CustomEvent).detail?.uri
      if (typeof u === 'string') setWcUri(u)
    }
    window.addEventListener('xartists-wc-uri', onUri)
    return () => window.removeEventListener('xartists-wc-uri', onUri)
  }, [])

  const reset = () => {
    setInternalOpen(false)
    onClose?.()
    setError('')
    setWcUri(null)
  }

  const cancelCurrent = () => {
    // Closing/retrying must never silently accept a late WalletConnect approval.
    attempt.current++
    cancelXPortalLogin()
    cancelV5Activation()
    setBusy(false)
    setWcUri(null)
    setError('Connexion annulée. Tu peux relancer xPortal.')
  }
  const close = () => {cancelCurrent();reset()}

  if (!open) return null
  if(!mainnetLocationAllowed())return <Dialog title={t('common.connect')} onClose={close} className="xa-wallet-dialog"><p role="status">{MAINNET_ONLY}</p><Link to="/workspace/wallet?network=multiversx&world=page" onClick={close}>MultiversX mainnet →</Link></Dialog>

  const runXPortal = async () => {
    const id=++attempt.current
    setBusy(true)
    setError('xPortal…')
    setWcUri(null)
    try {
      const res = await loginWithXPortalMainnet(p => {
        if(id!==attempt.current)return
        if (p.uri) setWcUri(p.uri)
        if (p.message) setError(p.message)
      })
      if(id!==attempt.current)return
      if (!res.ok) {
        setError(res.error)
        return
      }
      const linked = connect(res.address, 'xportal')
      if (!linked.ok) {
        setError(linked.error || 'Session refusée')
        return
      }
      onConnected?.(res.address)
      reset()
    } catch (e) {
      if(id===attempt.current)setError(e instanceof Error ? e.message : 'Erreur xPortal')
    } finally {
      if(id===attempt.current)setBusy(false)
    }
  }

  const runExtension = async () => {
    const id=++attempt.current
    setBusy(true)
    setError('')
    try {
      const w = window as unknown as { elrondWallet?: { getAddress?: () => Promise<string> } }
      if (!w.elrondWallet?.getAddress) {
        setError('Extension MultiversX introuvable')
        return
      }
      const addr = await w.elrondWallet.getAddress()
      if(id!==attempt.current)return
      if(String(addr).trim().toLowerCase()===LIA_WALLET.toLowerCase())throw Error('Wallet protocole LIA interdit.')
      await activateV5Provider('extension',String(addr).trim())
      if(id!==attempt.current)return
      const r = connect(String(addr).trim(), 'defi_wallet')
      if (!r.ok) setError(r.error || 'Échec')
      else {
        onConnected?.(String(addr).trim())
        reset()
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setBusy(false)
    }
  }

  const runPaste = () => {
    setError('')
    if (!/^erd1[a-z0-9]{58}$/i.test(manual.trim())) {
      setError('Adresse erd1 invalide')
      return
    }
    const r = connect(manual.trim(), 'paste_readonly')
    if (!r.ok) setError(r.error || 'Échec')
    else {
      onConnected?.(manual.trim())
      close()
    }
  }

  const runSimpleWebWallet = () => {
    window.open(WEB_WALLET, '_blank', 'noopener,noreferrer')
    setError(
      'Web Wallet officiel ouvert. Une adresse erd1 collée sur xArtists permet la lecture seule, pas la signature. Pour signer, connecte xPortal ou une extension autorisée.',
    )
    setMode('classic')
  }


  return (
    <Dialog title={t('common.connect')} onClose={close} className="xa-wallet-dialog">
      <div
        className="w-full max-w-md space-y-4 rounded-2xl border border-[color:var(--xa-border-strong)] bg-[color:var(--xa-bg-elevated)] backdrop-blur-md p-5 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[color:var(--xa-text)] font-tech">{xaRender(t('common.connect'))}</h2>
            <p className="mt-1 text-[12px] text-[color:var(--xa-text-muted)]">
              {xaRender("Non-custodial — aucune clé privée stockée par xArtists. ")}</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={close} aria-label={xaLocalize("Fermer")}>
            ×
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('classic')}
            className={`flex-1 rounded-xl border px-2 py-2 text-[12px] ${
              mode === 'classic'
                ? 'border-[color:var(--xa-border-strong)] bg-[color:var(--xa-accent-soft)] text-[color:var(--xa-text)]'
                : 'border-white/10 text-zinc-500'
            }`}
          >
            {xaRender("Classique ")}</button>
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`flex-1 rounded-xl border px-2 py-2 text-[12px] ${
              mode === 'simple'
                ? 'border-[color:var(--xa-border-strong)] bg-[color:var(--xa-accent-soft)] text-[color:var(--xa-text)]'
                : 'border-white/10 text-zinc-500'
            }`}
          >
            {xaRender("Accès simplifié ")}</button>
        </div>

        {xaRender(mode === 'classic' && (
          <div className="space-y-3">
            {wcUri&&<WalletPairing uri={wcUri}/>}
            <button type="button" className="btn-primary w-full" disabled={busy} onClick={() => void runXPortal()}>
              {xaRender(busy ? 'En attente…' : 'xPortal / WalletConnect')}
            </button>
            {busy&&<button type="button" className="btn-secondary w-full" onClick={cancelCurrent}>
              {xaRender("Annuler la connexion xPortal")}
            </button>}
            {busy&&<p role="status" className="text-[12px] text-[color:var(--xa-text-muted)]">
              {xaRender("Si aucun lien xPortal n’apparaît, le relais sera réessayé automatiquement. Si l’échec persiste, ouvre le site dans Chrome plutôt que dans un navigateur intégré.")}
            </p>}
            <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => void runExtension()}>
              {xaRender("Extension DeFi Wallet ")}</button>
            <div className="space-y-2 border-t border-white/10 pt-3">
              <p className="text-[11px] text-zinc-600">{xaRender("Lecture seule — coller erd1")}</p>
              <input
                value={manual}
                onChange={e => setManual(e.target.value)}
                placeholder="erd1…"
                className="mono w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[color:var(--xa-accent)]"
              />
              <button type="button" className="btn-secondary w-full text-xs" onClick={runPaste}>
                {xaRender("Lecture seule ")}</button>
            </div>
          </div>
        ))}

        {xaRender(mode === 'simple' && (
          <div className="space-y-3">
            <p className="text-[12px] text-[color:var(--xa-text-secondary)] leading-relaxed">
              {xaRender("Explorer le musée, les NFT et les outils de création ne nécessite aucun wallet. Les comptes e-mail vérifiés et les abonnements sont en préparation : cet accès invité ne crée ni compte ni droit NFT.")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/marketplace" className="btn-primary flex-1 text-center text-sm" onClick={close}>
                {xaRender("Découvrir sans wallet")}
              </Link>
              <Link to="/studio" className="btn-secondary flex-1 text-center text-sm" onClick={close}>
                {xaRender("Préparer une œuvre")}
              </Link>
              <Link to="/workspace/account" className="btn-secondary flex-1 text-center text-sm" onClick={close}>
                {xaRender("Mon compte e-mail")}
              </Link>
            </div>
            <p className="text-[12px] text-[color:var(--xa-text-secondary)]">
              {xaRender("Pour créer, vendre ou transférer un NFT, une signature d'un wallet que tu contrôles sera nécessaire.")}
            </p>
            <button type="button" className="btn-secondary w-full" onClick={runSimpleWebWallet}>
              {xaRender("Ouvrir le Web Wallet MultiversX officiel ↗")}
            </button>
            <p className="text-[11px] text-[color:var(--xa-text-muted)]">
              {xaRender("Coller une adresse erd1 permet uniquement de consulter ses actifs, jamais de prouver sa propriété ou de signer.")}
            </p>
          </div>
        ))}

        {xaRender(error && <p className="text-[12px] leading-relaxed text-amber-200/90">{xaRender(error)}</p>)}
      </div>
    </Dialog>
  )
}
