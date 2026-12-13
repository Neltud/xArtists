import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { admitPrint, comparePrints } from '../src/liquidityPaper.mjs'

const NOW = Date.parse('2026-12-13T05:34:00.000Z')

function locks(out) {
  assert.equal(out.executable, false)
  assert.equal(out.execution_authorized, false)
  assert.equal(out.rebalance_authorized, false)
  assert.equal(out.signing_authorized, false)
  assert.equal(out.trading_enabled, false)
  assert.equal(out.usable_as_fill, false)
  assert.equal(out.lia_live_trading, false)
}

test('a fresh string price is admitted and a stale print is not a quote', () => {
  const fresh = admitPrint({
    venue: 'coinbase_public',
    product: 'BTC-USD',
    price: '48459.73',
    observed_at: '2026-12-13T05:33:50.000Z',
  }, NOW)
  assert.equal(fresh.ok, true)
  assert.equal(fresh.observation.quote, null)
  assert.equal(fresh.observation.age_ms, 10_000)
  locks(fresh)

  const stale = admitPrint({
    venue: 'coinbase_public',
    product: 'EGLD-USD',
    price: '1.912',
    observed_at: '2026-12-13T03:32:55.488Z',
  }, NOW)
  assert.equal(stale.ok, false)
  assert.equal(stale.reason, 'stale')
  assert.equal(stale.observation, null)
  locks(stale)
})

test('numbers, unknown venues and EGLD product mismatch cannot become an order', () => {
  assert.equal(admitPrint({
    venue: 'coinbase_public',
    product: 'BTC-USD',
    price: 100,
    observed_at: '2026-12-13T05:33:59.000Z',
  }, NOW).reason, 'price_not_string')
  assert.equal(admitPrint({
    venue: 'binance_guess',
    product: 'BTC-USD',
    price: '1',
    observed_at: '2026-12-13T05:33:59.000Z',
  }, NOW).reason, 'venue_not_admitted')
  const mismatch = comparePrints(
    { venue: 'coinbase_public', product: 'EGLD-USD', price: '1.90', observed_at: '2026-12-13T05:33:59.000Z' },
    { venue: 'xexchange_public', product: 'EGLD', price: '1.90', observed_at: '2026-12-13T05:33:59.000Z' },
    NOW,
  )
  assert.equal(mismatch.reason, 'product_mismatch')
  assert.equal(mismatch.comparison, null)
  locks(mismatch)
})

test('equal fresh prints report zero spread and still refuse a rebalance', () => {
  const out = comparePrints(
    { venue: 'coinbase_public', product: 'ETH-USD', price: '1486.71', observed_at: '2026-12-13T05:33:59.000Z' },
    { venue: 'xexchange_public', product: 'ETH-USD', price: '1501.5771', observed_at: '2026-12-13T05:33:59.000Z' },
    NOW,
  )
  assert.equal(out.ok, true)
  assert.equal(out.comparison.action, 'observe_only')
  assert.equal(out.comparison.order, null)
  assert.equal(out.comparison.spread_bps, '100')
  assert.equal(out.rebalance_authorized, false)
  locks(out)
})

test('the module is not mounted and cannot enable trading', () => {
  const server = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  const source = readFileSync(new URL('../src/liquidityPaper.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(server, /liquidityPaper/)
  assert.doesNotMatch(source, /fetch\(|COINBASE_API_KEY|paybox_checkout_enabled\s*=\s*true|LIA_LIVE_TRADING/)
  assert.match(source, /rebalance_authorized: false/)
})
