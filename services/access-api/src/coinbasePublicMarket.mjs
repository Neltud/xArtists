/**
 * Coinbase Advanced Trade — public market normalizer (issue #707).
 *
 * Phase 1 manifest stays closed. Phase 2 snapshot may read three hardcoded
 * public tickers. A normalized print is not a fill, not an onramp, and not a
 * MultiversX transfer. EGLD-USD is a USD spot print and must never be sent
 * to an erd address.
 */

const LOCK = Object.freeze({
  executable: false,
  execution_authorized: false,
  signing_authorized: false,
  trading_enabled: false,
  onramp_enabled: false,
  payments_enabled: false,
  usable_as_fill: false,
  independently_verified: false,
})

const ADMITTED = Object.freeze({
  'BTC-USD': Object.freeze({ base: 'BTC', quote: 'USD' }),
  'ETH-USD': Object.freeze({ base: 'ETH', quote: 'USD' }),
  'EGLD-USD': Object.freeze({
    base: 'EGLD',
    quote: 'USD',
    settlement_warning: 'coinbase_usd_print_is_not_a_multiversx_transfer',
  }),
})

const DECIMAL = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,16})?$/
const TRADE_MAX_AGE_MS = 15_000
const FUTURE_SKEW_MS = 2_000
const TICKER_URL = 'https://api.coinbase.com/api/v3/brokerage/market/products'
const GRANULARITY_MS = Object.freeze({
  ONE_MINUTE: 60_000,
  FIVE_MINUTE: 300_000,
  FIFTEEN_MINUTE: 900_000,
  THIRTY_MINUTE: 1_800_000,
  ONE_HOUR: 3_600_000,
  TWO_HOUR: 7_200_000,
  SIX_HOUR: 21_600_000,
  ONE_DAY: 86_400_000,
})

function fail(error) {
  return { ok: false, error, observation: null, ...LOCK }
}

function positiveDecimal(value) {
  return typeof value === 'string' && DECIMAL.test(value) && !/^0(?:\.0+)?$/.test(value)
}

function scale(value) {
  const [whole, frac = ''] = value.split('.')
  return BigInt(whole) * (10n ** 16n) + BigInt((frac + '0'.repeat(16)).slice(0, 16))
}

function optionalDecimal(value) {
  if (value == null || value === '') return { ok: true, value: null }
  if (!positiveDecimal(value)) return { ok: false }
  return { ok: true, value }
}

export function coinbasePublicManifest(now = Date.now()) {
  const clock = Number.isFinite(now) ? now : Date.now()
  return {
    schema_version: 1,
    policy_id: 'coinbase-public-market-v1',
    status: 'adapter_present_read_disabled',
    enabled: false,
    collection_enabled: false,
    network_io_from_this_route: false,
    ...LOCK,
    quotes: [],
    admitted_products: Object.keys(ADMITTED),
    egld_product_admitted_as_usd_print_only: true,
    multiversx_settlement: false,
    rights_status: 'public_market_endpoint_not_a_resale_license',
    lia_live_trading: false,
    note: 'Phase 1 normalizer. This route does not call Coinbase and does not return prices.',
    checked_at: new Date(clock).toISOString(),
  }
}

function project(productId, fields) {
  const spec = ADMITTED[productId]
  return {
    ok: true,
    error: null,
    ...LOCK,
    observation: {
      source: 'coinbase-public-advanced-trade',
      source_url: `${TICKER_URL}/${productId}/ticker`,
      product_id: productId,
      base: spec.base,
      quote_currency: spec.quote,
      chain: null,
      settlement_warning: spec.settlement_warning || null,
      swap_support_proven: false,
      rights_status: 'public_market_endpoint_not_a_resale_license',
      ...LOCK,
      ...fields,
    },
  }
}

function ageOf(iso, now) {
  const observed = Date.parse(iso)
  if (!Number.isFinite(observed)) return null
  return now - observed
}

export function assessTicker({ productId, body, now = Date.now() } = {}) {
  if (!ADMITTED[productId]) return fail('product_not_admitted')
  if (!Number.isFinite(now)) return fail('invalid_clock')
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('malformed')
  if (!Array.isArray(body.trades) || body.trades.length === 0) return fail('empty')
  let newest = null
  for (const trade of body.trades) {
    if (!trade || typeof trade !== 'object') return fail('malformed')
    if (trade.product_id !== productId) return fail('product_mismatch')
    if (!positiveDecimal(trade.price)) return fail('price_must_be_decimal_string')
    if (typeof trade.time !== 'string') return fail('observed_at_required')
    const age = ageOf(trade.time, now)
    if (age == null) return fail('observed_at_invalid')
    if (trade.side != null && trade.side !== '' && trade.side !== 'BUY' && trade.side !== 'SELL') {
      return fail('side_invalid')
    }
    if (trade.size != null && trade.size !== '' && !positiveDecimal(trade.size)) return fail('size_invalid')
    if (!newest || Date.parse(trade.time) > Date.parse(newest.time)) newest = trade
  }
  const age = ageOf(newest.time, now)
  if (age < -FUTURE_SKEW_MS || age > TRADE_MAX_AGE_MS) return fail('stale_or_future')
  const bid = optionalDecimal(body.best_bid)
  const ask = optionalDecimal(body.best_ask)
  if (!bid.ok || !ask.ok) return fail('book_decimal_invalid')
  if (bid.value && ask.value && scale(bid.value) > scale(ask.value)) return fail('crossed_book')
  return project(productId, {
    kind: 'ticker',
    price: newest.price,
    bid: bid.value,
    ask: ask.value,
    side: newest.side === 'BUY' || newest.side === 'SELL' ? newest.side : null,
    observed_at: new Date(Date.parse(newest.time)).toISOString(),
  })
}

export function assessCandles({ productId, body, granularity, now = Date.now() } = {}) {
  const windowMs = GRANULARITY_MS[granularity]
  if (!ADMITTED[productId]) return fail('product_not_admitted')
  if (!windowMs) return fail('granularity_not_admitted')
  if (!Number.isFinite(now)) return fail('invalid_clock')
  const rows = body && Array.isArray(body.candles) ? body.candles : null
  if (!rows) return fail('malformed')
  if (rows.length === 0) return fail('empty')
  let chosen = null
  for (const row of rows) {
    if (!row || typeof row !== 'object') return fail('malformed')
    if (row.product_id != null && row.product_id !== productId) return fail('product_mismatch')
    if (typeof row.start !== 'string' || !/^[0-9]{10}$/.test(row.start)) return fail('candle_start_invalid')
    const startMs = Number(row.start) * 1000
    if (!Number.isSafeInteger(startMs)) return fail('candle_start_invalid')
    if (now < startMs + windowMs) continue
    if (!positiveDecimal(String(row.close ?? '')) && !positiveDecimal(row.close)) return fail('price_must_be_decimal_string')
    if (typeof row.close !== 'string') return fail('price_must_be_decimal_string')
    if (!chosen || startMs > chosen.startMs) chosen = { startMs, close: row.close }
  }
  if (!chosen) return fail('open_candle_only')
  const closeAt = chosen.startMs + windowMs
  const age = now - closeAt
  if (age > windowMs + TRADE_MAX_AGE_MS) return fail('stale_or_future')
  return project(productId, {
    kind: 'closed_candle',
    price: chosen.close,
    bid: null,
    ask: null,
    side: null,
    observed_at: new Date(closeAt).toISOString(),
    granularity,
  })
}

function responseStatus(res) {
  const status = res && res.status
  if (status === 429) return fail('rate_limited')
  if (status !== 200) return fail('upstream_status')
  return null
}

async function readJson(res) {
  if (!res || typeof res.json !== 'function') return { error: fail('malformed') }
  const length = Number(res.headers?.get?.('content-length'))
  if (Number.isFinite(length) && length > 200_000) return { error: fail('payload_too_large') }
  try {
    return { body: await res.json() }
  } catch {
    return { error: fail('malformed') }
  }
}

export async function readCoinbasePublicTicker({
  productId,
  fetchImpl,
  now = Date.now(),
  timeoutMs = 2500,
} = {}) {
  if (!ADMITTED[productId]) return fail('product_not_admitted')
  if (typeof fetchImpl !== 'function') return fail('fetch_not_configured')
  if (!Number.isInteger(timeoutMs) || timeoutMs < 200 || timeoutMs > 5000) return fail('invalid_timeout')
  const url = `${TICKER_URL}/${productId}/ticker`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    let res
    try {
      res = await fetchImpl(url, {
        method: 'GET',
        signal: ctrl.signal,
        redirect: 'error',
        headers: { accept: 'application/json' },
      })
    } catch (error) {
      if (error && error.name === 'AbortError') return fail('timeout')
      return fail('upstream_unreachable')
    }
    const blocked = responseStatus(res)
    if (blocked) return blocked
    const parsed = await readJson(res)
    if (parsed.error) return parsed.error
    return assessTicker({ productId, body: parsed.body, now })
  } finally {
    clearTimeout(timer)
  }
}

export function createObservationCache({ ttlMs = 5000, maxEntries = 4 } = {}) {
  if (ttlMs !== 5000 || maxEntries !== 4) {
    return { get() { return null }, set() { return false } }
  }
  const store = new Map()
  return {
    get(key, now = Date.now()) {
      const hit = store.get(key)
      if (!hit || now - hit.at > ttlMs) {
        store.delete(key)
        return null
      }
      if (hit.observation.executable !== false || hit.observation.usable_as_fill !== false) return null
      return hit.observation
    },
    set(key, observation, now = Date.now()) {
      if (!observation || observation.executable !== false || observation.usable_as_fill !== false) return false
      if (typeof key !== 'string' || key.length > 40) return false
      if (store.size >= maxEntries && !store.has(key)) {
        const oldest = store.keys().next().value
        store.delete(oldest)
      }
      store.set(key, { at: now, observation })
      return true
    },
  }
}

export async function coinbasePublicSnapshot({
  now = Date.now(),
  fetchImpl,
  cache,
  readEnabled = false,
} = {}) {
  const clock = Number.isFinite(now) ? now : Date.now()
  if (readEnabled !== true) return coinbasePublicManifest(clock)
  const products = Object.keys(ADMITTED)
  const base = {
    schema_version: 1,
    policy_id: 'coinbase-public-market-v1',
    enabled: false,
    collection_enabled: true,
    ...LOCK,
    admitted_products: products,
    egld_product_admitted_as_usd_print_only: true,
    multiversx_settlement: false,
    rights_status: 'public_market_endpoint_not_a_resale_license',
    lia_live_trading: false,
    checked_at: new Date(clock).toISOString(),
  }
  if (typeof fetchImpl !== 'function') {
    return {
      ...base,
      status: 'public_read_unconfigured',
      network_io_from_this_route: false,
      quotes: [],
      rejected: products.map((product_id) => ({ product_id, error: 'fetch_not_configured' })),
      note: 'Phase 2 requested a public read, but no fetch implementation is configured. No price is invented.',
    }
  }
  let network = false
  const results = await Promise.all(products.map(async (productId) => {
    const hit = cache && typeof cache.get === 'function' ? cache.get(productId, clock) : null
    if (hit && hit.product_id === productId && hit.executable === false && hit.usable_as_fill === false) {
      return { productId, observation: hit }
    }
    network = true
    const out = await readCoinbasePublicTicker({ productId, fetchImpl, now: clock })
    if (out.ok && out.observation && out.observation.product_id === productId
      && out.observation.executable === false && out.observation.usable_as_fill === false) {
      if (cache && typeof cache.set === 'function') cache.set(productId, out.observation, clock)
      return { productId, observation: out.observation }
    }
    return { productId, observation: null, error: out.error || 'rejected' }
  }))
  const quotes = results.filter((row) => row.observation).map((row) => row.observation)
  const rejected = results.filter((row) => !row.observation).map((row) => ({
    product_id: row.productId,
    error: row.error,
  }))
  return {
    ...base,
    status: quotes.length ? 'public_read_only' : 'public_read_empty',
    network_io_from_this_route: network,
    quotes,
    rejected,
    note: 'Phase 2 public prints only. A USD price is not a fill, not an onramp, and cannot settle on MultiversX.',
  }
}
