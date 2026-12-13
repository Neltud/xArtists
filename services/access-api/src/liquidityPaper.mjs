/**
 * Paper liquidity admission. No network. No invented price. No HTTP route.
 *
 * Two already-normalized prints may be compared in basis points.
 * A spread is not an order. EGLD-USD is not an EGLD settlement.
 * rebalance_authorized is always false.
 */

const LOCK = Object.freeze({
  executable: false,
  execution_authorized: false,
  rebalance_authorized: false,
  signing_authorized: false,
  trading_enabled: false,
  usable_as_fill: false,
  lia_live_trading: false,
})

const DECIMAL = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,16})?$/
const VENUES = new Set(['coinbase_public', 'xexchange_public', 'hatom_public'])
const WINDOW_MS = 15_000

function fail(reason) {
  return { ok: false, reason, observation: null, comparison: null, ...LOCK }
}

function scale(value) {
  const [whole, frac = ''] = value.split('.')
  return BigInt(whole) * (10n ** 16n) + BigInt((frac + '0'.repeat(16)).slice(0, 16))
}

export function admitPrint(input, nowMs) {
  if (!input || typeof input !== 'object') return fail('malformed')
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs)) return fail('clock_invalid')
  const { venue, product, price, observed_at: observedAt } = input
  if (!VENUES.has(venue)) return fail('venue_not_admitted')
  if (typeof product !== 'string' || !/^[A-Z0-9-]{2,16}$/.test(product)) return fail('product_not_admitted')
  if (typeof price !== 'string' || !DECIMAL.test(price)) return fail('price_not_string')
  if (typeof observedAt !== 'string') return fail('timestamp_missing')
  const stamp = Date.parse(observedAt)
  if (!Number.isFinite(stamp)) return fail('timestamp_invalid')
  const age = nowMs - stamp
  if (age < 0) return fail('clock_skew')
  if (age > WINDOW_MS) return fail('stale')
  const observation = {
    venue,
    product,
    price,
    observed_at: observedAt,
    age_ms: age,
    settlement_warning: product === 'EGLD-USD' || product === 'EGLD'
      ? 'usd_or_ticker_print_is_not_a_multiversx_transfer'
      : null,
    quote: null,
  }
  return { ok: true, reason: 'fresh', observation, comparison: null, ...LOCK }
}

function spreadBps(left, right) {
  const a = scale(left)
  const b = scale(right)
  const diff = a > b ? a - b : b - a
  const base = a < b ? a : b
  if (base === 0n) return null
  return ((diff * 10000n) + (base / 2n)) / base
}

export function comparePrints(leftInput, rightInput, nowMs) {
  const left = admitPrint(leftInput, nowMs)
  const right = admitPrint(rightInput, nowMs)
  if (!left.ok || !right.ok) {
    return {
      ok: false,
      reason: !left.ok ? left.reason : right.reason,
      observation: null,
      comparison: null,
      sides: { left: left.reason, right: right.reason },
      ...LOCK,
    }
  }
  if (left.observation.venue === right.observation.venue) return fail('same_venue')
  if (left.observation.product !== right.observation.product) return fail('product_mismatch')
  const bps = spreadBps(left.observation.price, right.observation.price)
  return {
    ok: true,
    reason: 'observed_only',
    observation: null,
    comparison: {
      product: left.observation.product,
      left_venue: left.observation.venue,
      right_venue: right.observation.venue,
      spread_bps: bps === null ? null : bps.toString(),
      action: 'observe_only',
      order: null,
    },
    ...LOCK,
  }
}
