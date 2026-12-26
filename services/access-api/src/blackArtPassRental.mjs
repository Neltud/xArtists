/**
 * Read-only Black Art Pass admission candidate.
 * The catalogue identifies ASFT-a6273a-01 as BlackArtPass (ArtPassSFT).
 * Neither an arbitrary collection nonce nor browser/marketplace claims grant it.
 * No order, contract, rental, payment, listing, reservation record or wallet
 * transaction is created by this module.
 */
import { verifyJwt } from './verifyAccess.mjs'
import { erdToPubkey } from './siwx.mjs'

export const BLACK_ART_PASS = Object.freeze({
  network: 'mainnet', chainId: '1', collection: 'ASFT-a6273a',
  identifier: 'ASFT-a6273a-01', nonce: 1,
})
const PLACEMENTS = new Set(['gallery_wall', 'advertising'])
const API = 'https://api.multiversx.com'
const LOCK = Object.freeze({
  rental_active: false, reservation_created: false, payment_enabled: false,
  executable: false, signing_required: false,
})
const result = (status, error) => ({
  status, body: { ok: false, eligible: false, error, ...LOCK },
})
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function verifiedSession(authorization, secret) {
  const match = typeof authorization === 'string' && /^Bearer ([^\s]+)$/.exec(authorization)
  if (!match || match[1].length > 4096) return null
  const p = verifyJwt(match[1], secret)
  // Legacy unsigned SAMPLE tokens and unrelated account JWTs must not grant access.
  if (!p || p.iss !== 'xartists-access-api' || p.wallet_proof_verified !== true ||
      typeof p.sub !== 'string' || !Number.isSafeInteger(p.iat) || p.iat > Date.now()/1000 + 1)
    return null
  try { erdToPubkey(p.sub); return p.sub } catch { return null }
}

async function currentOwnership(owner, request) {
  const url = API + '/accounts/' + encodeURIComponent(owner) + '/nfts/' + BLACK_ART_PASS.identifier
  try {
    const response = await request(url, {
      method: 'GET', redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
    })
    if (response?.status === 404) return 'not_held'
    if (response?.ok !== true) return 'unavailable'
    const size = Number(response.headers?.get?.('content-length') ?? 0)
    if (!Number.isFinite(size) || size > 65536) return 'unavailable'
    const row = await response.json()
    // The audited account-scoped endpoint itself supplies the owner context.
    // If optional owner/network/nonce/type fields are returned they cannot disagree.
    if (!isRecord(row) || row.identifier !== BLACK_ART_PASS.identifier ||
        row.collection !== BLACK_ART_PASS.collection ||
        (row.owner !== undefined && row.owner !== owner) ||
        (row.chainID !== undefined && String(row.chainID) !== BLACK_ART_PASS.chainId) ||
        (row.chainId !== undefined && String(row.chainId) !== BLACK_ART_PASS.chainId) ||
        (row.nonce !== undefined && row.nonce !== 1 && row.nonce !== '1') ||
        (row.type !== undefined && row.type !== 'SemiFungibleESDT') ||
        typeof row.balance !== 'string' || !/^(?:0|[1-9]\d{0,77})$/.test(row.balance))
      return 'unavailable'
    return row.balance === '0' ? 'not_held' : 'held'
  } catch { return 'unavailable' }
}

/**
 * GET inventory is made only after verified wallet proof and strict request validation.
 * The server-owned fetch adapter is injectable only for deterministic tests.
 * No grant is persisted; fresh ownership must be rechecked when actual inventory,
 * reservation and checkout authority exists. An eligibility result is not a lease.
 */
export async function checkBlackArtPassRental({
  enabled = false, siwxRequired = false, jwtSecret, authorization, body,
  request = globalThis.fetch,
} = {}) {
  if (!enabled) return result(503, 'rental_eligibility_disabled')
  if (!siwxRequired || typeof jwtSecret !== 'string' || jwtSecret.length < 16)
    return result(503, 'wallet_auth_proof_required')
  if (!isRecord(body) || Object.keys(body).length !== 1 ||
      !Object.hasOwn(body, 'placement') || !PLACEMENTS.has(body.placement))
    return result(400, 'invalid_placement_request')
  const owner = verifiedSession(authorization, jwtSecret)
  if (!owner) return result(401, 'verified_wallet_required')
  if (typeof request !== 'function') return result(503, 'ownership_unavailable')
  const ownership = await currentOwnership(owner, request)
  if (ownership === 'not_held') return result(403, 'black_art_pass_required')
  if (ownership !== 'held') return result(503, 'ownership_unavailable')
  return {
    status: 200, body: {
      ok: true, eligible: true, placement: body.placement,
      plan: 'request_only', entitlement: 'black_art_pass_holder',
      ownership_checked_at: new Date().toISOString(),
      recheck_required: true,
      draft: { placement: body.placement, status: 'not_reserved' },
      ...LOCK,
    },
  }
}
