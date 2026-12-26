/**
 * Inject window.__xartistsSendTx
 * Multi-TX: sign batch + broadcast EACH signed tx (nonce chain).
 */
import {mainnetLocationAllowed,mainnetBatchAllowed,MAINNET_ONLY} from '../lib/liveNetwork.mjs'
import {
  getEmpireState,
  empireTxStart,
  empireTxSigning,
  empireTxBroadcast,
  empireTxSuccess,
  empireTxError,
} from '../store/empireStore'
import { DAPP_CALLBACK_BASE } from '../config/sdkDapp'
import {
  getXPortalSession,
  ensureXPortalSession,
  signWithXPortalSession,
  broadcastSignedTx,
} from '../lib/xportalWc'
import { getSignMode, markPipeline } from '../lib/signTransport'
import {sdkV5CurrentSession,trySdkV5Send} from './sdkV5Runtime'
import {chooseSdkV5Transport,sdkV5SendOnce} from '../lib/sdkV5TransportPolicy.mjs'

const EXPLORER = 'https://explorer.multiversx.com'
const WALLET_HOOK = 'https://wallet.multiversx.com/hook/transaction'

type TxInput = {
  receiver?: string
  value?: string
  data?: string
  gasLimit?: number | string
  sender?: string
  nonce?: number
  chainID?: string
}

type DisplayInfo = {
  processingMessage?: string
  successMessage?: string
  errorMessage?: string
}

type SendResult = { sessionId?: string }

function toPlainTx(t: unknown): TxInput {
  if (!t || typeof t !== 'object') return {}
  const o = t as Record<string, unknown>
  return {
    receiver: String(o.receiver ?? ''),
    value: String(o.value ?? '0'),
    data: typeof o.data === 'string' ? o.data : '',
    gasLimit: (o.gasLimit as number | string) ?? 12_000_000,
    sender: o.sender ? String(o.sender) : undefined,
    nonce: typeof o.nonce === 'number' ? o.nonce : undefined,
    chainID: o.chainID ? String(o.chainID) : '1',
  }
}

function buildWalletHookUrl(tx: TxInput, callbackUrl: string): string {
  const params = new URLSearchParams()
  params.set('receiver', tx.receiver || '')
  params.set('value', tx.value || '0')
  params.set('gasLimit', String(tx.gasLimit ?? 12_000_000))
  if (tx.data) params.set('data', tx.data)
  params.set('callbackUrl', callbackUrl)
  return `${WALLET_HOOK}?${params.toString()}`
}

function defaultCallback(): string {
  try {
    const origin = (DAPP_CALLBACK_BASE || 'https://neltud.github.io/xArtists').replace(/\/$/, '')
    const hash = window.location.hash || '#/studio'
    return `${origin}/${hash.startsWith('#') ? hash : '#' + hash}`
  } catch {
    return 'https://neltud.github.io/xArtists/#/studio'
  }
}

async function tryXPortalSignAndBroadcast(list: unknown[],expectedAddress:string): Promise<SendResult | null> {
  const t0 = markPipeline('ensure_session')
  if (!getXPortalSession()) {
    await ensureXPortalSession()
  }
  if (!getXPortalSession()) return null

  const plains = list as TxInput[]
  if (!plains[0]?.receiver?.startsWith('erd1')) return null

  markPipeline('sheet', t0)
  const signed = await signWithXPortalSession(plains,expectedAddress)
  if (!signed.ok) {
    empireTxError(signed.error)
    throw new Error(signed.error)
  }

  empireTxBroadcast('xportal-wc')
  markPipeline('broadcast', t0)

  // Multi-TX: broadcast every signed tx in order
  let lastHash = ''
  for (let i = 0; i < signed.signed.length; i++) {
    const live=getXPortalSession()
    if(!live||live.address!==expectedAddress||getEmpireState().wallet.address!==expectedAddress)throw Error('Session modifiée : diffusion restante bloquée. Vérifie Explorer.')
    const br = await broadcastSignedTx(signed.signed[i])
    if (br.error || !br.hash) {
      const msg =
        signed.signed.length > 1
          ? `TX ${i + 1}/${signed.signed.length}: ${br.error || 'broadcast \u00e9chou\u00e9'}`
          : br.error || 'Broadcast \u00e9chou\u00e9'
      empireTxError(msg)
      throw new Error(msg)
    }
    lastHash = br.hash
    // small gap so gateway accepts sequential nonces
    if (i < signed.signed.length - 1) {
      await new Promise(r => setTimeout(r, 400))
    }
  }

  empireTxSuccess(lastHash, `${EXPLORER}/transactions/${lastHash}`)
  markPipeline('done', t0)
  return { sessionId: lastHash }
}

function openWebWalletHook(plain: TxInput): SendResult {
  const callback = defaultCallback()
  const hookUrl = buildWalletHookUrl(plain, callback)
  empireTxBroadcast('wallet-hook')
  try {
    window.location.assign(hookUrl)
  } catch {
    window.open(hookUrl, '_blank', 'noopener,noreferrer')
  }
  return { sessionId: 'wallet-hook' }
}

let submissionInFlight=false
function injectSendTx() {
  const w = window as unknown as {
    __xartistsSendTx?: (txs: unknown[], info?: DisplayInfo) => Promise<SendResult>
  }

  w.__xartistsSendTx = async (txs, info) => {
    if(submissionInFlight)throw Error('Une transaction est déjà en cours.')
    submissionInFlight=true
    try {
    const requested = Array.isArray(txs) ? txs : [txs]
    if(!mainnetLocationAllowed()||!mainnetBatchAllowed(requested))throw new Error(MAINNET_ONLY)
    const label = info?.processingMessage || 'Transaction MultiversX'
    empireTxStart(label)
    empireTxSigning()

    const list = Array.isArray(txs) ? txs : [txs]
    if (!list.length) {
      const msg = 'Aucune transaction'
      empireTxError(msg)
      throw new Error(msg)
    }

    const wallet=getEmpireState().wallet
    const method=wallet.connected?wallet.method:null
    const mode=getSignMode()
    if(!wallet.address || !method || method==='paste_readonly'||method==='pem')throw Error('Wallet signant non connecté.')
    // Restore only the explicitly selected WC provider. No fallback after an attempted signature.
    if((method==='xportal'||method==='wallet_connect') && mode!=='hook' && !getXPortalSession() && !sdkV5CurrentSession())await ensureXPortalSession()
    const session=getXPortalSession(), sdk=sdkV5CurrentSession()
    const transport=chooseSdkV5Transport({mode,method,connectedAddress:wallet.address,sessionAddress:session?.address,sdkAddress:sdk?.address,sdkType:sdk?.type})
    try {
      return await sdkV5SendOnce({transport,handlers:{
        wc:()=>tryXPortalSignAndBroadcast(list,wallet.address!),
        sdk:async()=>{
          const result=await trySdkV5Send(list,wallet.address!,info)
          if(result){empireTxBroadcast(result.sessionId)}
          return result
        },
        hook:async()=>{
          if (list.length !== 1) throw Error('Ce navigateur ne peut pas signer le lot complet. Aucune transaction envoyée.')
          return openWebWalletHook(toPlainTx(list[0]))
        },
      }})
    } catch(e) { empireTxError('Signature ou diffusion non confirmée. Vérifie ton wallet et Explorer avant de réessayer.');throw e }
    } finally { submissionInFlight=false }
  }
}

export function bootstrapSendTx(): void {
  if (typeof window === 'undefined') return
  try {
    injectSendTx()
  } catch (e) {
    console.warn('[bootstrapSendTx]', e)
  }
}
