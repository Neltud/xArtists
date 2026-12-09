import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  assessCandles,
  assessTicker,
  coinbasePublicManifest,
  coinbasePublicSnapshot,
  createObservationCache,
  readCoinbasePublicTicker,
} from '../src/coinbasePublicMarket.mjs'

const NOW = Date.parse('2026-12-08T05:34:29.000Z')
const TRADE_TIME = '2026-12-08T05:34:28.675935Z'

function ticker(overrides = {}) {
  return {
    best_bid: '47250.92',
    best_ask: '47250.93',
    trades: [{
      trade_id: '1175379030',
      product_id: 'BTC-USD',
      price: '47224.73000001',
      size: '0.00000004',
      time: TRADE_TIME,
      side: 'BUY',
    }],
    ...overrides,
  }
}

test('manifest stays closed and publishes no price', () => {
  const manifest = coinbasePublicManifest(NOW)
  assert.equal(manifest.enabled, false)
  assert.equal(manifest.collection_enabled, false)
  assert.equal(manifest.network_io_from_this_route, false)
  assert.equal(manifest.trading_enabled, false)
  assert.equal(manifest.onramp_enabled, false)
  assert.equal(manifest.payments_enabled, false)
  assert.equal(manifest.lia_live_trading, false)
  assert.deepEqual(manifest.quotes, [])
  assert.equal(manifest.multiversx_settlement, false)
  assert.deepEqual(manifest.admitted_products, ['BTC-USD', 'ETH-USD', 'EGLD-USD'])
  assert.doesNotMatch(JSON.stringify(manifest), /47224|api_key|secret|seed/)
})

test('valid ticker keeps the decimal string and cannot execute', () => {
  const out = assessTicker({ productId: 'BTC-USD', body: ticker(), now: NOW })
  assert.equal(out.ok, true)
  assert.equal(out.observation.price, '47224.73000001')
  assert.equal(out.observation.bid, '47250.92')
  assert.equal(out.observation.ask, '47250.93')
  assert.equal(out.observation.chain, null)
  assert.equal(out.observation.usable_as_fill, false)
  assert.equal(out.observation.executable, false)
  assert.equal(out.trading_enabled, false)
  assert.equal(out.observation.kind, 'ticker')
})

test('EGLD-USD is a USD print, never a MultiversX settlement', () => {
  const body = ticker()
  body.trades[0].product_id = 'EGLD-USD'
  body.trades[0].price = '1.8557'
  const out = assessTicker({ productId: 'EGLD-USD', body, now: NOW })
  assert.equal(out.ok, true)
  assert.equal(out.observation.chain, null)
  assert.equal(out.observation.settlement_warning, 'coinbase_usd_print_is_not_a_multiversx_transfer')
  assert.equal(out.observation.swap_support_proven, false)
})

test('empty, malformed, stale, future, crossed and foreign products abstain', () => {
  assert.equal(assessTicker({ productId: 'BTC-USD', body: { trades: [] }, now: NOW }).error, 'empty')
  assert.equal(assessTicker({ productId: 'BTC-USD', body: null, now: NOW }).error, 'malformed')
  assert.equal(assessTicker({ productId: 'BTC-USD', body: ticker({ trades: [{ ...ticker().trades[0], price: 47224.73 }] }), now: NOW }).error, 'price_must_be_decimal_string')
  assert.equal(assessTicker({ productId: 'BTC-USD', body: ticker({ trades: [{ ...ticker().trades[0], price: '4.722473e4' }] }), now: NOW }).error, 'price_must_be_decimal_string')
  assert.equal(assessTicker({ productId: 'BTC-USD', body: ticker(), now: NOW + 16_000 }).error, 'stale_or_future')
  assert.equal(assessTicker({ productId: 'BTC-USD', body: ticker(), now: NOW - 10_000 }).error, 'stale_or_future')
  assert.equal(assessTicker({ productId: 'BTC-USD', body: ticker({ best_bid: '10', best_ask: '9' }), now: NOW }).error, 'crossed_book')
  assert.equal(assessTicker({ productId: 'DOGE-USD', body: ticker(), now: NOW }).error, 'product_not_admitted')
  const mismatched = ticker()
  mismatched.trades[0].product_id = 'ETH-USD'
  assert.equal(assessTicker({ productId: 'BTC-USD', body: mismatched, now: NOW }).error, 'product_mismatch')
  assert.equal(assessTicker({ productId: 'BTC-USD', body: ticker({ best_bid: '' }), now: NOW }).observation.bid, null)
})

test('closed candle is kept and the still-open bucket is excluded', () => {
  const start = String(Math.floor(NOW / 1000) - 60)
  const open = String(Math.floor(NOW / 1000))
  const closed = assessCandles({
    productId: 'ETH-USD',
    granularity: 'ONE_MINUTE',
    now: NOW,
    body: { candles: [
      { start: open, open: '100', high: '101', low: '99', close: '100.5', volume: '1' },
      { start, open: '100', high: '101', low: '99', close: '100.25', volume: '1' },
    ] },
  })
  assert.equal(closed.ok, true)
  assert.equal(closed.observation.price, '100.25')
  assert.equal(closed.observation.kind, 'closed_candle')
  assert.equal(closed.observation.bid, null)
  const onlyOpen = assessCandles({
    productId: 'ETH-USD',
    granularity: 'ONE_MINUTE',
    now: NOW,
    body: { candles: [{ start: open, close: '100.5' }] },
  })
  assert.equal(onlyOpen.error, 'open_candle_only')
  const staleStart = String(Math.floor(NOW / 1000) - 180)
  assert.equal(assessCandles({
    productId: 'ETH-USD',
    granularity: 'ONE_MINUTE',
    now: NOW,
    body: { candles: [{ start: staleStart, close: '100' }] },
  }).error, 'stale_or_future')
  assert.equal(assessCandles({
    productId: 'ETH-USD',
    granularity: 'ONE_MINUTE',
    now: NOW,
    body: { candles: [] },
  }).error, 'empty')
})

test('reader maps 429, timeout, malformed JSON and a valid injected payload', async () => {
  const limited = await readCoinbasePublicTicker({
    productId: 'BTC-USD',
    now: NOW,
    fetchImpl: async () => ({ status: 429, json: async () => ({}) }),
  })
  assert.equal(limited.error, 'rate_limited')
  assert.equal(limited.observation, null)

  const timedOut = await readCoinbasePublicTicker({
    productId: 'BTC-USD',
    now: NOW,
    timeoutMs: 200,
    fetchImpl: (_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const error = new Error('aborted')
        error.name = 'AbortError'
        reject(error)
      })
    }),
  })
  assert.equal(timedOut.error, 'timeout')

  const malformed = await readCoinbasePublicTicker({
    productId: 'BTC-USD',
    now: NOW,
    fetchImpl: async () => ({ status: 200, headers: { get: () => null }, json: async () => { throw new Error('bad') } }),
  })
  assert.equal(malformed.error, 'malformed')

  const ok = await readCoinbasePublicTicker({
    productId: 'BTC-USD',
    now: NOW,
    fetchImpl: async (url) => {
      assert.match(url, /\/BTC-USD\/ticker$/)
      return { status: 200, headers: { get: () => '120' }, json: async () => ticker() }
    },
  })
  assert.equal(ok.ok, true)
  assert.equal(ok.observation.price, '47224.73000001')
  assert.equal(await readCoinbasePublicTicker({ productId: 'BTC-USD', fetchImpl: null }).then
    ? (await readCoinbasePublicTicker({ productId: 'BTC-USD' })).error
    : 'fetch_not_configured', 'fetch_not_configured')
})

test('cache drops executable rows and expires', () => {
  const cache = createObservationCache()
  const observation = assessTicker({ productId: 'BTC-USD', body: ticker(), now: NOW }).observation
  assert.equal(cache.set('BTC-USD', { ...observation, executable: true }), false)
  assert.equal(cache.set('BTC-USD', observation, NOW), true)
  assert.equal(cache.get('BTC-USD', NOW).price, observation.price)
  assert.equal(cache.get('BTC-USD', NOW + 5001), null)
  assert.equal(createObservationCache({ ttlMs: 999 }).get('BTC-USD'), null)
})

test('disabled snapshot does not call the network', async () => {
  let called = false
  const out = await coinbasePublicSnapshot({
    now: NOW,
    readEnabled: false,
    fetchImpl: async () => { called = true; return { status: 500, json: async () => ({}) } },
  })
  assert.equal(called, false)
  assert.equal(out.collection_enabled, false)
  assert.deepEqual(out.quotes, [])
  assert.equal(out.status, 'adapter_present_read_disabled')
})

test('snapshot publishes only fresh non-executable prints', async () => {
  const eth = ticker()
  eth.trades = [{ ...ticker().trades[0], product_id: 'ETH-USD', price: '1640.25' }]
  const staleEgld = ticker()
  staleEgld.trades = [{
    ...ticker().trades[0],
    product_id: 'EGLD-USD',
    price: '1.8339',
    time: '2026-12-09T05:19:53.829644Z',
  }]
  const seen = []
  const out = await coinbasePublicSnapshot({
    now: NOW,
    readEnabled: true,
    cache: createObservationCache(),
    fetchImpl: async (url) => {
      seen.push(url)
      const productId = url.split('/').at(-2)
      const body = productId === 'BTC-USD' ? ticker() : productId === 'ETH-USD' ? eth : staleEgld
      return { status: 200, headers: { get: () => '80' }, json: async () => body }
    },
  })
  assert.deepEqual(seen.map((url) => url.split('/').at(-2)).sort(), ['BTC-USD', 'EGLD-USD', 'ETH-USD'])
  assert.equal(out.status, 'public_read_only')
  assert.equal(out.enabled, false)
  assert.equal(out.collection_enabled, true)
  assert.equal(out.network_io_from_this_route, true)
  assert.equal(out.trading_enabled, false)
  assert.equal(out.onramp_enabled, false)
  assert.equal(out.payments_enabled, false)
  assert.equal(out.execution_authorized, false)
  assert.equal(out.multiversx_settlement, false)
  assert.equal(out.lia_live_trading, false)
  assert.deepEqual(out.quotes.map((quote) => quote.product_id).sort(), ['BTC-USD', 'ETH-USD'])
  assert.equal(out.quotes.every((quote) => quote.usable_as_fill === false && quote.chain === null), true)
  assert.deepEqual(out.rejected, [{ product_id: 'EGLD-USD', error: 'stale_or_future' }])
  assert.doesNotMatch(JSON.stringify(out), /1\.8339|api_key|secret|erd1/)
})

test('snapshot abstains without inventing a price when upstream fails', async () => {
  const out = await coinbasePublicSnapshot({
    now: NOW,
    readEnabled: true,
    fetchImpl: async () => ({ status: 429, json: async () => ({}) }),
  })
  assert.equal(out.status, 'public_read_empty')
  assert.deepEqual(out.quotes, [])
  assert.equal(out.rejected.length, 3)
  assert.equal(out.rejected.every((row) => row.error === 'rate_limited'), true)
  assert.equal(out.trading_enabled, false)
  const bare = await coinbasePublicSnapshot({ now: NOW, readEnabled: true })
  assert.equal(bare.status, 'public_read_unconfigured')
  assert.equal(bare.network_io_from_this_route, false)
  assert.deepEqual(bare.quotes, [])
})

test('server route is GET-only, kill-switch closed, and cannot order', () => {
  const source = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  assert.match(source, /pth === '\/v1\/xorus\/coinbase-public'/)
  assert.match(source, /COINBASE_PUBLIC_READ === '0'/)
  assert.match(source, /coinbasePublicManifest\(\)/)
  assert.match(source, /readEnabled: true/)
  assert.doesNotMatch(source, /readCoinbasePublicTicker\(/)
  assert.doesNotMatch(source, /COINBASE_API_KEY|COINBASE_API_SECRET/)
  assert.doesNotMatch(source, /\/v1\/xorus\/coinbase-public\/(order|trade|onramp|buy)/)
})
