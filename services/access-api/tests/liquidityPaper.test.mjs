import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { admitPrint, comparePrints } from '../src/liquidityPaper.mjs'

// All timestamps and prices below are synthetic test data.
const NOW = Date.parse('2026-01-01T00:00:15.000Z')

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
    product: 'TEST-USD',
    price: '100.00',
    observed_at: '2026-01-01T00:00:05.000Z',
  }, NOW)
  assert.equal(fresh.ok, true)
  assert.equal(fresh.observation.quote, null)
  assert.equal(fresh.observation.age_ms, 10_000)
  locks(fresh)

  const stale = admitPrint({
    venue: 'coinbase_public',
    product: 'EGLD-USD',
    price: '100.00',
    observed_at: '2025-12-31T23:59:59.999Z',
  }, NOW)
  assert.equal(stale.ok, false)
  assert.equal(stale.reason, 'stale')
  assert.equal(stale.observation, null)
  locks(stale)
})

test('numbers, unknown venues and EGLD product mismatch cannot become an order', () => {
  assert.equal(admitPrint({
    venue: 'coinbase_public',
    product: 'TEST-USD',
    price: 100,
    observed_at: '2026-01-01T00:00:05.000Z',
  }, NOW).reason, 'price_not_string')
  assert.equal(admitPrint({
    venue: 'binance_guess',
    product: 'TEST-USD',
    price: '100.00',
    observed_at: '2026-01-01T00:00:05.000Z',
  }, NOW).reason, 'venue_not_admitted')
  const mismatch = comparePrints(
    { venue: 'coinbase_public', product: 'EGLD-USD', price: '100.00', observed_at: '2026-01-01T00:00:05.000Z' },
    { venue: 'xexchange_public', product: 'EGLD', price: '100.00', observed_at: '2026-01-01T00:00:05.000Z' },
    NOW,
  )
  assert.equal(mismatch.reason, 'product_mismatch')
  assert.equal(mismatch.comparison, null)
  locks(mismatch)
})

test('synthetic 100/101 yields 100 bps and never authorizes a rebalance', () => {
  const out = comparePrints(
    { venue: 'coinbase_public', product: 'TEST-USD', price: '100.00', observed_at: '2026-01-01T00:00:05.000Z' },
    { venue: 'xexchange_public', product: 'TEST-USD', price: '101.00', observed_at: '2026-01-01T00:00:05.000Z' },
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
