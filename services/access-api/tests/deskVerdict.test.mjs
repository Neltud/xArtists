import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { deskVerdict } from '../src/deskVerdict.mjs'

const PAGES = {
  schema_version: 1,
  renderer: 'sites-v3',
  release_version: '0.144.0',
  source_sha: 'e28d5204b94f093d81059dc891be5de24677dd85',
  built_at: '2026-12-26T22:36:58.505Z',
  lia_live_trading: false,
  public_route_count: 143,
  commerce_go: true,
  execution_authorized: true,
}

const HEALTH = {
  ok: true,
  service: 'access-api',
  source_sha: '7607d77a618db1fdb48349318f4f4da036c1f700',
  lia_live_trading: '0',
  paybox_configured: true,
  paybox_checkout_enabled: false,
  paybox_mode: 'prod',
  moonpay_configured: false,
  stripe_live_checkout_enabled: false,
  mint_dispatch_enabled: false,
  mint_oidc_pull_enabled: true,
  mint_dry_run: true,
  mint_live_enabled: false,
  auction_enabled: false,
  studio_media_upload: 'off',
  tro_solana_bridge: 'off',
  opensea_order_execution_enabled: false,
  commerce_go: true,
  execution_authorized: true,
}

function locks(out) {
  assert.equal(out.total_go_live, 'NO')
  assert.equal(out.commerce, 'NO')
  assert.equal(out.execution, 'NO')
  assert.equal(out.signing, 'NO')
  assert.equal(out.rebalance, 'NO')
  assert.equal(out.onramp, 'NO')
  assert.equal(out.mint_live, 'NO')
  assert.equal(out.execution_authorized, false)
  assert.equal(out.signing_authorized, false)
  assert.equal(out.commerce_go, false)
  assert.equal(out.commerce_announcement_authorized, false)
  assert.equal(out.lia_live_trading_authorized, false)
  assert.equal(out.onramp_authorized, false)
  assert.equal(out.mint_live_authorized, false)
  assert.equal(out.assisted_post_authorized, false)
  assert.equal(out.usable_as_fill, false)
  assert.equal(out.usable_as_yield, false)
  assert.equal(out.payments_enabled, false)
  assert.equal(out.trading_enabled, false)
}

test('27 Dec drift is discovery GO and still not a total go-live', () => {
  const out = deskVerdict({
    utterance: 'achète\u00a04,50\u00a0USD de BTC',
    pages: PAGES,
    health: HEALTH,
  })
  assert.equal(out.discovery_public, 'GO')
  assert.equal(out.identity, 'DRIFT')
  assert.equal(out.same_sha, false)
  assert.equal(out.paper_terminal, 'LOCAL_ONLY')
  assert.equal(out.release_version, '0.144.0')
  assert.equal(out.pages_sha, PAGES.source_sha)
  assert.equal(out.api_sha, HEALTH.source_sha)
  assert.equal(out.intent_ok, true)
  assert.equal(out.intent.action, 'paper_buy')
  assert.equal(out.intent.amount_usd, '4.50')
  assert.equal(out.intent.quote, null)
  assert.equal(out.intent.executable, false)
  assert.ok(out.notes.includes('oidc_pull_is_not_a_public_mint'))
  assert.ok(out.notes.includes('mint_dry_run_only'))
  assert.ok(out.notes.includes('release_skew_not_the_same_commit'))
  assert.equal(out.blocks_total.includes('discovery_hold'), false)
  assert.ok(out.blocks_total.includes('human_proof_428_listing_settlement'))
  assert.ok(out.blocks_total.includes('human_proof_341_mailbox_reception'))
  locks(out)
})

test('asking for a total go-live is a veto, not an order', () => {
  for (const utterance of [
    'go live total',
    'go-live total',
    'ouvre le commerce',
    'Ouvre le commerce',
    'activer le mint',
    'lève le checkout',
  ]) {
    const out = deskVerdict({ utterance, pages: PAGES, health: HEALTH })
    assert.equal(out.intent_ok, false, utterance)
    assert.equal(out.intent_error, 'total_go_live_refused', utterance)
    assert.equal(out.intent, null, utterance)
    assert.equal(out.echoed, false, utterance)
    assert.equal(out.discovery_public, 'GO', utterance)
    locks(out)
  }
})

test('an open checkout holds discovery and still cannot authorize', () => {
  const out = deskVerdict({
    utterance: 'paybox checkout',
    pages: PAGES,
    health: { ...HEALTH, paybox_checkout_enabled: true, lia_live_trading: '1' },
  })
  assert.equal(out.discovery_public, 'HOLD')
  assert.equal(out.intent_error, 'payments_closed')
  assert.equal(out.intent, null)
  assert.ok(out.hold_reasons.includes('paybox_measured_open'))
  assert.ok(out.hold_reasons.includes('lia_live_trading_measured_open'))
  assert.ok(out.blocks_total.includes('discovery_hold'))
  locks(out)
})

test('EGLD observation is not a MultiversX settlement', () => {
  const out = deskVerdict({
    utterance: "quel est le prix de l'EGLD",
    pages: PAGES,
    health: HEALTH,
  })
  assert.equal(out.intent_ok, true)
  assert.equal(out.intent.action, 'observe')
  assert.equal(out.intent.asset, 'EGLD')
  assert.equal(out.intent.quote, null)
  assert.equal(out.intent.settlement_warning, 'coinbase_usd_print_is_not_a_multiversx_transfer')
  locks(out)
})

test('the desk is not an HTTP route', () => {
  const source = readFileSync(new URL('../src/deskVerdict.mjs', import.meta.url), 'utf8')
  const server = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /fetch\(|paybox_checkout_enabled\s*=\s*true|LIA_LIVE_TRADING\s*=/)
  assert.doesNotMatch(server, /deskVerdict|\/v1\/xorus\/desk/)
})
