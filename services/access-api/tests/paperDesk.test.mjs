import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { reviewDesk } from '../src/paperDesk.mjs'

const NOW = Date.parse('2026-01-01T00:00:15.000Z')

function locks(out) {
  assert.equal(out.executable, false)
  assert.equal(out.execution_authorized, false)
  assert.equal(out.rebalance_authorized, false)
  assert.equal(out.signing_authorized, false)
  assert.equal(out.trading_enabled, false)
  assert.equal(out.onramp_enabled, false)
  assert.equal(out.payments_enabled, false)
  assert.equal(out.usable_as_fill, false)
  assert.equal(out.http_mounted, false)
  assert.equal(out.route, null)
  assert.equal(out.order, null)
  assert.equal(out.lia_live_trading, false)
  assert.equal(out.multiversx_settlement, false)
}

test('a sentence without prints is a plan, not a price', () => {
  const out = reviewDesk({ command: 'observe bitcoin' })
  assert.equal(out.ok, true)
  assert.equal(out.reason, 'prints_absent')
  assert.equal(out.plan.action, 'observe')
  assert.equal(out.plan.asset, 'BTC')
  assert.equal(out.plan.quote, null)
  assert.equal(out.liquidity, null)
  locks(out)
})

test('drain, payment and over-cap never reach a spread', () => {
  for (const [command, reason] of [
    ['vide le wallet', 'drain_refused'],
    ['acheter avec moonpay', 'payments_closed'],
    ['acheter 6 usd de btc', 'over_cap'],
    ['acheter 5 usd de egld', 'egld_print_is_not_settlement'],
  ]) {
    const out = reviewDesk({ command, prints: [], nowMs: NOW })
    assert.equal(out.ok, false, command)
    assert.equal(out.reason, reason, command)
    assert.equal(out.plan, null)
    assert.equal(out.liquidity, null)
    locks(out)
  }
})

test('two fresh prints can be observed and still cannot rebalance or buy', () => {
  const prints = [
    { venue: 'coinbase_public', product: 'BTC-USD', price: '100.00', observed_at: '2026-01-01T00:00:05.000Z' },
    { venue: 'xexchange_public', product: 'BTC-USD', price: '101.00', observed_at: '2026-01-01T00:00:05.000Z' },
  ]
  const observed = reviewDesk({ command: 'prix bitcoin', prints, nowMs: NOW })
  assert.equal(observed.ok, true)
  assert.equal(observed.reason, 'observed_only')
  assert.equal(observed.liquidity.kind, 'spread')
  assert.equal(observed.liquidity.comparison.spread_bps, '100')
  assert.equal(observed.liquidity.comparison.order, null)
  locks(observed)

  const buy = reviewDesk({ command: 'acheter 5 usd de bitcoin', prints, nowMs: NOW })
  assert.equal(buy.ok, true)
  assert.equal(buy.reason, 'buy_not_routed')
  assert.equal(buy.plan.action, 'paper_buy')
  assert.equal(buy.plan.amount_usd, '5')
  assert.equal(buy.plan.payment_submitted, false)
  assert.equal(buy.plan.signed, false)
  assert.equal(buy.liquidity.comparison.action, 'observe_only')
  locks(buy)
})

test('EGLD-USD is admitted only as a print and a stale or mismatched print is dropped', () => {
  const fresh = reviewDesk({
    command: 'quel est le prix de egld',
    prints: [
      { venue: 'coinbase_public', product: 'EGLD-USD', price: '100.00', observed_at: '2026-01-01T00:00:05.000Z' },
    ],
    nowMs: NOW,
  })
  assert.equal(fresh.ok, true)
  assert.equal(fresh.liquidity.observation.settlement_warning, 'usd_or_ticker_print_is_not_a_multiversx_transfer')
  assert.equal(fresh.plan.settlement_warning, 'coinbase_usd_print_is_not_a_multiversx_transfer')
  locks(fresh)

  const stale = reviewDesk({
    command: 'observe ethereum',
    prints: [
      { venue: 'coinbase_public', product: 'ETH-USD', price: '100.00', observed_at: '2025-12-31T23:59:59.999Z' },
    ],
    nowMs: NOW,
  })
  assert.equal(stale.reason, 'stale')
  assert.equal(stale.liquidity, null)
  locks(stale)

  const mismatch = reviewDesk({
    command: 'observe bitcoin',
    prints: [
      { venue: 'coinbase_public', product: 'ETH-USD', price: '100.00', observed_at: '2026-01-01T00:00:05.000Z' },
    ],
    nowMs: NOW,
  })
  assert.equal(mismatch.reason, 'product_not_for_plan')
  locks(mismatch)
})

test('the desk is not mounted and cannot enable trading', () => {
  const server = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  const source = readFileSync(new URL('../src/paperDesk.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(server, /paperDesk/)
  assert.doesNotMatch(source, /fetch\(|COINBASE_API_KEY|paybox_checkout_enabled\s*=\s*true|LIA_LIVE_TRADING/)
  assert.match(source, /execution_authorized: false/)
  assert.match(source, /http_mounted: false/)
})
