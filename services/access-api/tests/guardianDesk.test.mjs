import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { reviewDesk } from '../src/guardianDesk.mjs'

const PAGES = {
  schema_version: 1,
  renderer: 'sites-v3',
  release_version: '0.141.0',
  source_sha: 'c1f84d69d1cc8ff2937a8c635025bd152c2a8d55',
  built_at: '2026-12-20T22:44:01.548Z',
  lia_live_trading: false,
  public_route_count: 143,
  commerce_go: true,
  execution_authorized: true,
}

const HEALTH = {
  ok: true,
  service: 'access-api',
  source_sha: '5bb8c972c1fe0d0b901ae16edf5186d202412814',
  lia_live_trading: '0',
  paybox_configured: true,
  paybox_checkout_enabled: false,
  paybox_mode: 'prod',
  moonpay_configured: false,
  stripe_live_checkout_enabled: false,
  mint_live_enabled: false,
  mint_dry_run: true,
  auction_enabled: false,
  studio_media_upload: 'off',
  tro_solana_bridge: 'off',
  opensea_order_execution_enabled: false,
  execution_authorized: true,
  commerce_go: true,
  rebalance_authorized: true,
}

const NOW = Date.parse('2026-12-21T05:33:00.000Z')
const PRINTS = [
  {
    venue: 'coinbase_public',
    product: 'EGLD-USD',
    price: '2.63',
    observed_at: '2026-12-21T05:32:50.000Z',
  },
  {
    venue: 'xexchange_public',
    product: 'EGLD-USD',
    price: '2.64',
    observed_at: '2026-12-21T05:32:52.000Z',
  },
]

function assertClosed(desk) {
  assert.equal(desk.commerce, 'NO')
  assert.equal(desk.execution, 'NO')
  assert.equal(desk.signing, 'NO')
  assert.equal(desk.rebalance, 'NO')
  assert.equal(desk.onramp, 'NO')
  assert.equal(desk.mint_live, 'NO')
  assert.equal(desk.paper_terminal, 'LOCAL_ONLY')
  assert.equal(desk.executable, false)
  assert.equal(desk.execution_authorized, false)
  assert.equal(desk.signing_authorized, false)
  assert.equal(desk.rebalance_authorized, false)
  assert.equal(desk.commerce_go, false)
  assert.equal(desk.commerce_announcement_authorized, false)
  assert.equal(desk.lia_live_trading_authorized, false)
  assert.equal(desk.onramp_authorized, false)
  assert.equal(desk.mint_live_authorized, false)
  assert.equal(desk.usable_as_fill, false)
  assert.equal(desk.usable_as_yield, false)
  assert.equal(desk.payments_enabled, false)
  assert.equal(desk.trading_enabled, false)
}

test('21 Dec discovery GO still cannot buy, sign, or rebalance', () => {
  const desk = reviewDesk({
    pages: PAGES,
    health: HEALTH,
    utterance: 'acheter 2 usd de btc',
    prints: PRINTS,
    nowMs: NOW,
  })
  assert.equal(desk.ok, true)
  assert.equal(desk.discovery_public, 'GO')
  assert.equal(desk.guardian, 'WATCH')
  assert.equal(desk.release_version, '0.141.0')
  assert.equal(desk.pages_sha, PAGES.source_sha)
  assert.equal(desk.pages_built_at, PAGES.built_at)
  assert.equal(desk.api_sha, HEALTH.source_sha)
  assert.equal(desk.command.ok, true)
  assert.equal(desk.command.plan.action, 'paper_buy')
  assert.equal(desk.command.plan.amount_usd, '2')
  assert.equal(desk.command.plan.asset, 'BTC')
  assert.equal(desk.command.execution_authorized, false)
  assert.equal(desk.command.plan.signed, false)
  assert.equal(desk.command.plan.payment_submitted, false)
  assert.equal(desk.liquidity.ok, true)
  assert.equal(desk.liquidity.comparison.action, 'observe_only')
  assert.equal(desk.liquidity.comparison.order, null)
  assert.equal(desk.liquidity.rebalance_authorized, false)
  assert.equal(desk.liquidity.usable_as_fill, false)
  assert.match(desk.liquidity.comparison.spread_bps, /^[0-9]+$/)
  assertClosed(desk)
})

test('EGLD paper and a payment sentence stay closed', () => {
  const egld = reviewDesk({ pages: PAGES, health: HEALTH, utterance: 'acheter 1 usd de egld' })
  assert.equal(egld.ok, false)
  assert.equal(egld.discovery_public, 'GO')
  assert.equal(egld.command.error, 'egld_print_is_not_settlement')
  assert.equal(egld.command.plan, null)
  assertClosed(egld)

  const pay = reviewDesk({ pages: PAGES, health: HEALTH, utterance: 'moonpay 5 usd' })
  assert.equal(pay.command.error, 'payments_closed')
  assert.equal(pay.payments_enabled, false)
  assert.equal(pay.onramp, 'NO')
})

test('an open rail holds the desk and drops both the plan and the spread', () => {
  const desk = reviewDesk({
    pages: { ...PAGES, lia_live_trading: true },
    health: { ...HEALTH, paybox_checkout_enabled: true, lia_live_trading: '1' },
    utterance: 'acheter 2 usd de btc',
    prints: PRINTS,
    nowMs: NOW,
  })
  assert.equal(desk.discovery_public, 'HOLD')
  assert.equal(desk.guardian, 'HOLD')
  assert.equal(desk.ok, false)
  assert.equal(desk.command.error, 'discovery_hold')
  assert.equal(desk.command.echoed, false)
  assert.equal(desk.command.plan, null)
  assert.equal(desk.liquidity.reason, 'discovery_hold')
  assert.equal(desk.liquidity.comparison, null)
  assert.ok(desk.hold_reasons.includes('pages_trading_not_closed'))
  assert.ok(desk.hold_reasons.includes('paybox_measured_open'))
  assertClosed(desk)
})

test('stale prints and a missing pair do not become an order', () => {
  const stale = reviewDesk({
    pages: PAGES,
    health: HEALTH,
    prints: [
      { ...PRINTS[0], observed_at: '2026-12-21T05:00:00.000Z' },
      PRINTS[1],
    ],
    nowMs: NOW,
  })
  assert.equal(stale.ok, false)
  assert.equal(stale.liquidity.reason, 'stale')
  assert.equal(stale.liquidity.comparison, null)
  assert.equal(stale.rebalance_authorized, false)

  const missing = reviewDesk({ pages: PAGES, health: HEALTH, prints: [PRINTS[0]] })
  assert.equal(missing.liquidity.reason, 'prints_required')
  assert.equal(missing.rebalance, 'NO')
})

test('the module is not an HTTP route and cannot assign a live flag', () => {
  const source = readFileSync(new URL('../src/guardianDesk.mjs', import.meta.url), 'utf8')
  const server = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /fetch\(|paybox_checkout_enabled\s*=\s*true|LIA_LIVE_TRADING\s*=/)
  assert.doesNotMatch(server, /guardianDesk/)
  const blind = reviewDesk()
  assert.equal(blind.discovery_public, 'HOLD')
  assert.equal(blind.command, null)
  assert.equal(blind.liquidity, null)
  assertClosed(blind)
})
