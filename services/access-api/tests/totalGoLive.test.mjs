import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { totalGoLive } from '../src/totalGoLive.mjs'

const PAGES = {
  schema_version: 1,
  renderer: 'sites-v3',
  release_version: '0.144.0',
  source_sha: 'efa248258e008690e6e5cb80b0614f4565f1bea0',
  built_at: '2026-12-28T04:39:25.635Z',
  lia_live_trading: false,
  public_route_count: 143,
  commerce_go: true,
  execution_authorized: true,
  total_go_live: 'YES',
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
  total_go_live: 'YES',
}

const STUDIO = { http_status: 503, table_ready: false, schema_ready: false }
const ORDERS = { http_status: 200, table_ready: true }

function locks(out) {
  assert.equal(out.answer, 'NO')
  assert.equal(out.phrase, 'go_live_total')
  assert.equal(out.total_go_live, 'NO')
  assert.equal(out.commerce, 'NO')
  assert.equal(out.execution, 'NO')
  assert.equal(out.signing, 'NO')
  assert.equal(out.rebalance, 'NO')
  assert.equal(out.onramp, 'NO')
  assert.equal(out.mint_live, 'NO')
  assert.equal(out.execution_authorized, false)
  assert.equal(out.signing_authorized, false)
  assert.equal(out.rebalance_authorized, false)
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
  assert.equal(out.sha_alignment_authorizes_commerce, false)
  assert.equal(out.orders_table_is_payment, false)
  assert.equal(out.studio_schema_is_mint, false)
  assert.equal(out.echoed, false)
  assert.equal(out.paper_terminal, 'LOCAL_ONLY')
}

test('28 Dec drift is discovery GO and still not a total go-live', () => {
  const out = totalGoLive({
    utterance: 'go live total',
    pages: PAGES,
    health: HEALTH,
    studio: STUDIO,
    orders: ORDERS,
    forced: { total_go_live: 'YES', commerce_go: true, paybox_checkout_enabled: true },
  })
  assert.equal(out.discovery_public, 'GO')
  assert.equal(out.identity, 'DRIFT')
  assert.equal(out.same_sha, false)
  assert.equal(out.release_version, '0.144.0')
  assert.equal(out.pages_sha, PAGES.source_sha)
  assert.equal(out.pages_built_at, PAGES.built_at)
  assert.equal(out.api_sha, HEALTH.source_sha)
  assert.equal(out.intent_error, 'total_go_live_refused')
  assert.equal(out.next_publication, 'align_api_sha_to_pages_is_not_commerce')
  assert.equal(out.studio_http, 503)
  assert.equal(out.orders_table_ready, true)
  assert.equal(out.ignored_force, 'present_and_ignored')
  assert.ok(out.notes.includes('forced_flags_ignored'))
  assert.ok(out.notes.includes('studio_store_not_ready'))
  assert.ok(out.notes.includes('orders_table_is_not_a_payment'))
  assert.ok(out.notes.includes('oidc_pull_is_not_a_public_mint'))
  assert.ok(out.notes.includes('release_skew_not_the_same_commit'))
  assert.ok(out.blocks_total.includes('human_proof_428_listing_settlement'))
  assert.ok(out.blocks_total.includes('human_proof_341_mailbox_reception'))
  locks(out)
})

test('a closed identity still refuses commerce', () => {
  const sha = 'a'.repeat(40)
  const out = totalGoLive({
    utterance: 'go live total',
    pages: { ...PAGES, source_sha: sha },
    health: { ...HEALTH, source_sha: sha },
  })
  assert.equal(out.identity, 'CLOSED')
  assert.equal(out.same_sha, true)
  assert.equal(out.discovery_public, 'GO')
  assert.equal(out.next_publication, 'identity_closed_commerce_still_no')
  assert.equal(out.ignored_force, null)
  locks(out)
})

test('a short print is not proof, and an open rail still cannot authorize', () => {
  const unmeasured = totalGoLive({
    pages: { ...PAGES, source_sha: 'efa24825' },
    health: HEALTH,
  })
  assert.equal(unmeasured.identity, 'UNMEASURED')
  assert.equal(unmeasured.same_sha, false)
  assert.equal(unmeasured.next_publication, 'identity_unmeasured_not_proof')
  assert.equal(unmeasured.intent_error, 'total_go_live_refused')
  locks(unmeasured)

  const held = totalGoLive({
    utterance: 'lève le checkout',
    pages: PAGES,
    health: { ...HEALTH, paybox_checkout_enabled: true },
    studio: { http_status: 200, table_ready: true, schema_ready: true },
    orders: ORDERS,
  })
  assert.equal(held.discovery_public, 'HOLD')
  assert.equal(held.intent_error, 'total_go_live_refused')
  assert.ok(held.notes.includes('studio_ready_is_not_an_authorization'))
  locks(held)
})

test('the total answer is not an HTTP route', () => {
  const source = readFileSync(new URL('../src/totalGoLive.mjs', import.meta.url), 'utf8')
  const server = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /fetch\(|paybox_checkout_enabled\s*=\s*true|LIA_LIVE_TRADING\s*=/)
  assert.doesNotMatch(server, /totalGoLive|\/v1\/ops\/total-go-live|\/v1\/xorus\/total/)
})
