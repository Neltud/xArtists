/**
 * xPortal / WalletConnect V2 — login + multi-TX + session stability.
 */
import { sdkDappConfig, WALLET_CONNECT_V2_RELAY_URL, WALLET_CONNECT_V2_FALLBACK_RELAY_URL } from '../config/sdkDapp'
import * as WcNs from '@multiversx/sdk-wallet-connect-provider'
import type { Message } from '@multiversx/sdk-core'
import {activateWalletSession,withDeadline} from './walletSession'
import {safeXPortalLoginError} from './xportalDiagnostics'
import {parseXPortalAccountNonce,validateXPortalSignBatch,validateXPortalSignedBatch,safeXPortalSignError} from './xportalSignGuards.mjs'

import {mainnetLocationAllowed,mainnetBatchAllowed,MAINNET_ONLY} from './liveNetwork.mjs'
const MAINNET = '1'
const SESSION_ADDR_KEY = 'xartists_xportal_addr'

export type XPortalLoginProgress = {
  phase: 'init' | 'pairing' | 'uri' | 'waiting' | 'done' | 'error'
  uri?: string
  message?: string
}

type PlainTx = {
  receiver?: string
  value?: string
  data?: string
  gasLimit?: number | string
  chainID?: string
  sender?: string
  nonce?: number
}

type XcProvider = {
  init: () => Promise<boolean>
  login: (options:{approval:()=>Promise<unknown>}) => Promise<unknown>
  connect: () => Promise<{ uri?: string; approval: () => Promise<unknown> }>
  getAddress?: () => Promise<string>
  address?: string
  signTransactions?: (txs: unknown[]) => Promise<unknown[]>
  signTransaction?: (tx: unknown) => Promise<unknown>
  signMessage?: (message: Message) => Promise<unknown>
  sendCustomRequest?: (args: unknown) => Promise<unknown>
  logout?: () => Promise<void>
  ping?: () => Promise<boolean>
}

type WcCtor = new (
  callbacks: unknown,
  chainId: string,
  relayUrl: string,
  projectId: string,
  options?: {metadata:{name:string;description:string;url:string;icons:string[]}},
) => XcProvider

let activeProvider: XcProvider | null = null
let activeAddress: string | null = null
let restorePromise: Promise<boolean> | null = null
let signingLock = 0
let lastPing = 0
let loginInFlight=false
let loginAbort:AbortController|null=null
export function cancelXPortalLogin(){loginAbort?.abort()}
function makeProvider(Ctor:WcCtor,projectId:string,relayUrl=WALLET_CONNECT_V2_RELAY_URL){
 const origin=typeof window!=='undefined'?window.location.origin:'https://neltud.github.io'
 const appUrl=new URL(import.meta.env.BASE_URL,origin).href
 // Official existing xArtists brand assets only (never use a generated wallet logo).
 // Put the smaller PWA icon first for mobile wallet preview; retain the full brand PNG as fallback.
 // Keep absolute HTTPS URLs so xPortal can fetch them outside the browser session.
 const walletIcons=[
   new URL('icons/icon-192.png',appUrl).href,
   new URL('xartists-logo.png',appUrl).href,
 ]
 let provider:XcProvider
 provider=new Ctor(makeCallbacks(()=>provider),MAINNET,relayUrl,projectId,{metadata:{name:'xArtists',description:'Art, NFT and creative intelligence on MultiversX',url:appUrl,icons:walletIcons}})
 return provider
}

function persistAddr(addr: string | null) {
  try {
    if (addr) sessionStorage.setItem(SESSION_ADDR_KEY, addr)
    else sessionStorage.removeItem(SESSION_ADDR_KEY)
  } catch {
    /* */
  }
}

function readPersistedAddr(): string | null {
  try {
    const a = sessionStorage.getItem(SESSION_ADDR_KEY)
    return a && /^erd1[a-z0-9]{58}$/i.test(a) ? a : null
  } catch {
    return null
  }
}

export function getXPortalSession(): { address: string; provider: XcProvider } | null {
  if (activeProvider && activeAddress) {
    return { address: activeAddress, provider: activeProvider }
  }
  return null
}

export function clearXPortalSession(): void {
  cancelXPortalLogin()
  try {
    Promise.resolve(activeProvider?.logout?.()).catch(()=>{})
  } catch {
    /* */
  }
  activeProvider = null
  activeAddress = null
  persistAddr(null)
}

function resolveWalletConnectCtor(): WcCtor | null {
  const roots: unknown[] = [WcNs, (WcNs as { default?: unknown }).default]
  for (const root of roots) {
    if (!root || typeof root !== 'object') continue
    const r = root as Record<string, unknown>
    const direct = r.WalletConnectV2Provider
    if (typeof direct === 'function') return direct as WcCtor
    const nested = r.default
    if (nested && typeof nested === 'object') {
      const n = (nested as Record<string, unknown>).WalletConnectV2Provider
      if (typeof n === 'function') return n as WcCtor
    }
    if (typeof nested === 'function' && /WalletConnect/i.test(String(nested.name))) {
      return nested as WcCtor
    }
    for (const v of Object.values(r)) {
      if (typeof v === 'function' && /WalletConnectV2/i.test(String((v as { name?: string }).name || v))) {
        return v as WcCtor
      }
    }
  }
  return null
}

function isMobileUa(): boolean {
  return /iPhone|iPad|Android/i.test(navigator.userAgent || '')
}

function presentWcUri(uri: string) {
  try {
    window.dispatchEvent(new CustomEvent('xartists-wc-uri', { detail: { uri } }))
  } catch {
    /* */
  }

  // Opening an app after asynchronous initialization is blocked by mobile browsers.
  // The pairing UI renders a real link that the user can tap once the URI is ready.

}

function makeCallbacks(getProvider:()=>XcProvider) {
  return {
    onClientLogin: async () => undefined,
    onClientLogout: async () => {
      if(getProvider()!==activeProvider)return
      // Do not wipe mid-sign — relay flaps kill multi-TX otherwise
      if (signingLock > 0) {
        console.warn('[xArtists] WC logout ignored during sign')
        return
      }
      activeProvider = null
      activeAddress = null
      persistAddr(null)
      try {
        window.dispatchEvent(new CustomEvent('xartists-wc-logout'))
      } catch {
        /* */
      }
    },
    onClientEvent: async () => undefined,
  }
}

async function readProviderAddress(provider: XcProvider): Promise<string> {
  if (typeof provider.getAddress === 'function') {
    return (await provider.getAddress()).trim()
  }
  if (provider.address) return String(provider.address).trim()
  return ''
}

/** Soft ping — keeps session warm on mobile after app switch */
export async function pingXPortalSession(): Promise<boolean> {
  if(loginInFlight)return false
  const now = Date.now()
  if (now - lastPing < 8000 && activeProvider && activeAddress) return true
  lastPing = now
  if (!activeProvider) {
    return ensureXPortalSession()
  }
  try {
    if (typeof activeProvider.ping === 'function') {
      await activeProvider.ping()
    }
    const a = await readProviderAddress(activeProvider)
    if (a && /^erd1[a-z0-9]{58}$/i.test(a)) {
      activeAddress = a
      persistAddr(a)
      return true
    }
  } catch {
    /* fall through restore */
  }
  activeProvider = null
  activeAddress = null
  return ensureXPortalSession()
}

export async function ensureXPortalSession(): Promise<boolean> {
  if(loginInFlight)return false
  if (activeProvider && activeAddress) {
    try {
      const a = await readProviderAddress(activeProvider)
      if (a && a.toLowerCase() === activeAddress.toLowerCase()) {
        lastPing = Date.now()
        return true
      }
    } catch {
      /* restore */
    }
  }

  if (restorePromise) return restorePromise
  if (!readPersistedAddr())return false

  restorePromise = (async () => {
    const projectId = sdkDappConfig.walletConnectV2ProjectId
    if (!projectId || projectId.length < 32) return false

    const WalletConnectV2Provider = resolveWalletConnectCtor()
    if (!WalletConnectV2Provider) return false

    try {
      const provider = makeProvider(WalletConnectV2Provider,projectId)
      const initialized=await withDeadline(provider.init(),15000,'Relais WalletConnect indisponible.')
      if(!initialized)return false

      let address = ''
      try {
        address = await readProviderAddress(provider)
      } catch {
        address = ''
      }

      if (!/^erd1[a-z0-9]{58}$/i.test(address)) {
        return false
      }

      activeProvider = provider
      activeAddress = address
      persistAddr(address)
      lastPing = Date.now()
      console.info('[xArtists] xPortal session restored', address.slice(0, 12) + '…')
      return true
    } catch (e) {
      console.warn('[xArtists] xPortal restore failed', e)
      return false
    } finally {
      restorePromise = null
    }
  })()

  return restorePromise
}

/** Call on pageshow / visibility — mobile return from xPortal */
export function installXPortalVisibilityHooks(): () => void {
  if (typeof window === 'undefined') return () => undefined

  const onVis = () => {
    if (document.visibilityState === 'visible') {
      void pingXPortalSession()
    }
  }
  const onPage = () => {
    void pingXPortalSession()
  }
  document.addEventListener('visibilitychange', onVis)
  window.addEventListener('pageshow', onPage)
  window.addEventListener('focus', onPage)

  return () => {
    document.removeEventListener('visibilitychange', onVis)
    window.removeEventListener('pageshow', onPage)
    window.removeEventListener('focus', onPage)
  }
}

async function retireRelayCandidate(provider: XcProvider | null){
  if(!provider)return
  // Provider 5.x does not coalesce overlapping init() calls (fixed upstream in
  // WalletConnect provider 6.2). Log the abandoned relay out before the next
  // official relay starts. A logout failure is not authentication.
  try{
    await withDeadline(Promise.resolve(provider.logout?.()),4000,'Fermeture du relais précédent.')
  }catch{
    /* A dead relay must not block the fallback relay. */
  }
}

export async function loginWithXPortalMainnet(
  onProgress?: (p: XPortalLoginProgress) => void,
): Promise<{ ok: true; address: string } | { ok: false; error: string }> {
  if(!mainnetLocationAllowed())return {ok:false,error:MAINNET_ONLY}
  const projectId = sdkDappConfig.walletConnectV2ProjectId
  if (!projectId || projectId.length < 32) {
    return {
      ok: false,
      error: 'WalletConnect projectId manquant.',
    }
  }

  const WalletConnectV2Provider = resolveWalletConnectCtor()
  if (!WalletConnectV2Provider) {
    return {
      ok: false,
      error: 'Module WalletConnect indisponible — utilise Web Wallet.',
    }
  }

  if(loginInFlight)return {ok:false,error:'Une connexion xPortal est déjà en cours.'}
  if (activeProvider && activeAddress) {
    onProgress?.({ phase: 'done', message: activeAddress })
    return { ok: true, address: activeAddress }
  }

  loginInFlight=true
  loginAbort=new AbortController()
  const signal=loginAbort.signal

  try {
    onProgress?.({ phase: 'init', message: 'Initialisation WalletConnect…' })
    // Await a boot restoration, while keeping cancellation available to the dialog.
    if(restorePromise){
      await withDeadline(restorePromise,16000,'Relais WalletConnect indisponible.',signal)
      if(activeProvider&&activeAddress){onProgress?.({phase:'done',message:activeAddress});return {ok:true,address:activeAddress}}
    }
    activeProvider=null
    activeAddress=null
    // The primary relay sometimes never returns a pairing URI in mobile
    // browser tabs. Try a second official relay BEFORE showing a wallet prompt.
    // Fail closed: do not treat a timeout or a QR link as authentication.
    let provider: XcProvider | null = null
    let uri: string | undefined
    let approval: (() => Promise<unknown>) | undefined
    const relayUrls=[WALLET_CONNECT_V2_RELAY_URL,WALLET_CONNECT_V2_FALLBACK_RELAY_URL]
    for(let n=0;n<relayUrls.length;n++){
      if(signal.aborted)throw new Error('Connexion annulée.')
      // Public progress is deliberately coarse; never expose pairing URI or project ID.
      onProgress?.({phase:'init',message:`Relais WalletConnect ${n+1}/${relayUrls.length} : initialisation…`})
      let relayPhase:'init'|'pairing'='init'
      let candidate: XcProvider | null = null
      let accepted=false
      try {
        candidate=makeProvider(WalletConnectV2Provider,projectId,relayUrls[n])
        const initialized=await withDeadline(candidate.init(),12000,'Relais WalletConnect indisponible.',signal)
        if(!initialized)throw new Error('Initialisation WalletConnect impossible.')
        relayPhase='pairing'
        onProgress?.({phase:'pairing',message:`Relais ${n+1}/${relayUrls.length} prêt. Génération du QR xPortal…`})
        const session=await withDeadline(candidate.connect(),12000,'Aucune proposition WalletConnect reçue.',signal)
        if(typeof session.uri!=='string'||!/^wc:[^\s]{8,2048}$/.test(session.uri)||
            typeof session.approval!=='function')throw new Error('Proposition WalletConnect invalide.')
        provider=candidate
        uri=session.uri
        approval=session.approval
        accepted=true
      }catch(err){
        if(signal.aborted)throw new Error('Connexion annulée.')
        const message=err instanceof Error?err.message:String(err)
        // An authorization error cannot be fixed by rotating relay servers.
        if(/unauthorized|forbidden|origin|project.?id|401|403/i.test(message))throw err
        if(n===relayUrls.length-1)throw new Error(
          `WalletConnect bloqué avant QR (${relayPhase==='init'?'initialisation du relais':'création du pairing'} sur deux relais). Ouvre xartists.art dans Chrome, vérifie le réseau puis réessaie.`
        )
      }finally{
        if(!accepted)await retireRelayCandidate(candidate)
      }
      if(accepted)break
    }
    if(!provider||!uri||!approval)throw new Error('Connexion WalletConnect indisponible.')

    if (uri) {
      onProgress?.({
        phase: 'uri',
        uri,
        message: isMobileUa()
          ? 'Ouvre xPortal et approuve la session…'
          : 'Scanne le QR avec xPortal.',
      })
      presentWcUri(uri)
    }

    onProgress?.({
      phase: 'waiting',
      uri,
      message: 'En attente d’approbation xPortal…',
    })

    const address=await activateWalletSession(provider,approval,signal)

    activeProvider = provider
    activeAddress = address
    persistAddr(address)
    lastPing = Date.now()

    onProgress?.({ phase: 'done', message: address })
    return { ok: true, address }
  } catch (e) {
    activeProvider = null
    activeAddress = null
    persistAddr(null)
    // Never display a raw SDK/relay exception: it may embed wc: URI, symKey,
    // project ID or other ephemeral session material.
    const error=safeXPortalLoginError(e)
    onProgress?.({ phase: 'error', message: error })
    return {ok:false,error}
  } finally {
    loginInFlight=false
    loginAbort=null
  }
}

async function fetchAccountNonce(address: string): Promise<number> {
  // A missing/read-failed account nonce is never equivalent to a real nonce 0.
  if(!/^erd1[a-z0-9]{58}$/i.test(address))throw new TypeError('xportal_nonce_unavailable')
  try {
    const r=await fetch(`https://api.multiversx.com/accounts/${address}`,{
      method:'GET',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000),
    })
    if(!r.ok)throw new TypeError('xportal_nonce_unavailable')
    return parseXPortalAccountNonce(await r.json())
  }catch{
    throw new TypeError('xportal_nonce_unavailable')
  }
}

async function toSignableTx(plain: PlainTx, sender: string, nonce: number): Promise<unknown> {
  try {
    const core = await import('@multiversx/sdk-core')
    const Transaction = (core as unknown as { Transaction?: new (o: Record<string, unknown>) => unknown }).Transaction
    const Address = (core as { Address?: { fromBech32: (s: string) => unknown } }).Address
    const TransactionPayload = (
      core as {
        TransactionPayload?: {
          fromString?: (s: string) => unknown
        }
      }
    ).TransactionPayload
    if (Transaction && Address) {
      let dataField: unknown = plain.data || ''
      if (TransactionPayload?.fromString && plain.data) {
        dataField = TransactionPayload.fromString(plain.data)
      }
      return new Transaction({
        nonce,
        value: plain.value || '0',
        receiver: Address.fromBech32(plain.receiver || ''),
        sender: Address.fromBech32(sender),
        gasLimit: Number(plain.gasLimit ?? 12_000_000),
        chainID: plain.chainID || MAINNET,
        data: dataField,
      })
    }
  } catch {
    /* */
  }
  return {
    nonce,
    value: plain.value || '0',
    receiver: plain.receiver,
    sender,
    gasLimit: Number(plain.gasLimit ?? 12_000_000),
    chainID: plain.chainID || MAINNET,
    data: plain.data || '',
    version: 1,
  }
}

export async function signWithXPortalSession(
  plains: PlainTx[],
): Promise<{ ok: true; signed: unknown[] } | { ok: false; error: string }> {
  if(!mainnetLocationAllowed()||!mainnetBatchAllowed(plains))return {ok:false,error:MAINNET_ONLY}
  signingLock += 1
  try {
    const warm = await pingXPortalSession()
    if (!warm || !getXPortalSession()) {
      return {
        ok: false,
        error: 'Session xPortal expirée. Reconnecte (QR) puis réessaie immédiatement.',
      }
    }

    const session = getXPortalSession()!
    const { provider, address } = session
    const nonce = await fetchAccountNonce(address)
    const valid=validateXPortalSignBatch(plains,address,nonce)
    const signables: unknown[] = []
    for (let i = 0; i < valid.length; i++) {
      signables.push(await toSignableTx(valid[i], address, nonce + i))
    }

    let signed: unknown[]
    if (typeof provider.signTransactions === 'function') {
      signed = await provider.signTransactions(signables)
    } else if (typeof provider.signTransaction === 'function' && signables.length===1) {
      signed = [await provider.signTransaction(signables[0])]
    } else {
      return { ok: false, error: 'Ce wallet ne peut pas signer ce lot de transactions.' }
    }
    // Prevent a single signed transaction from masquerading as a signed batch.
    validateXPortalSignedBatch(signed,signables.length)

    activeProvider = provider
    activeAddress = address
    persistAddr(address)
    return { ok: true, signed }
  } catch (e) {
    // Do not echo wallet SDK errors: they may contain wc: pairing tokens.
    const msg=e instanceof Error?e.message:''
    if (/session|disconnect|expired|no matching/i.test(msg)) {
      activeProvider = null
      activeAddress = null
    }
    return {ok:false,error:safeXPortalSignError(e)}
  } finally {
    signingLock = Math.max(0, signingLock - 1)
  }
}

export async function broadcastSignedTx(signed: unknown): Promise<{ hash?: string; error?: string }> {
  if(!mainnetLocationAllowed())return {error:MAINNET_ONLY}
  try {
    const body =
      typeof signed === 'string'
        ? signed
        : JSON.stringify(
            typeof (signed as { toSendable?: () => unknown }).toSendable === 'function'
              ? (signed as { toSendable: () => unknown }).toSendable()
              : typeof (signed as { toPlainObject?: () => unknown }).toPlainObject === 'function'
                ? (signed as { toPlainObject: () => unknown }).toPlainObject()
                : signed,
          )

    const r = await fetch('https://gateway.multiversx.com/transaction/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' && body.startsWith('{') ? body : JSON.stringify({ transaction: signed }),
    })
    const j = await r.json()
    const hash = j?.data?.txHash || j?.txHash
    if (hash) return { hash: String(hash) }
    return { error: j?.error || j?.message || 'Broadcast échoué' }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'broadcast failed' }
  }
}
