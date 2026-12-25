import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { assessGoLive, readReleaseIdentity } from '../src/publicGoLive.mjs'
import { readPagesRelease } from '../src/sovereignReadiness.mjs'

const PAGES = {
  schema_version: 1,
  renderer: 'sites-v3',
  release_version: '0.141.0',
  source_sha: 'f8e0485012a2336e003abdde4c8fcc6449a44014',
  built_at: '2026-12-18T20:57:19.784Z',
  lia_live_trading: false,
  public_route_count: 143,
  commerce_go: true,
  execution_authorized: true,
}

const HEALTH = {
  ok: true,
  service: 'access-api',
  source_sha: '7ec97990c5b097f7fb65b32cf658f0a664a30cde',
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
}

const PAGES_25 = {
  schema_version: 1,
  renderer: 'sites-v3',
  release_version: '0.144.0',
  source_sha: '0dde7cdbd78df2b4db30bc99660fcd8dd1da940e',
  built_at: '2026-12-25T05:07:34.660Z',
  lia_live_trading: false,
  public_route_count: 143,
  commerce_go: true,
}

const HEALTH_25 = {
  ...HEALTH,
  source_sha: 'c362c79595636e36360c1577a65199949832acdb',
  commerce_go: true,
  execution_authorized: true,
}

test('19 Dec public discovery is GO and every financial rail stays NO', () => {
  const board = assessGoLive({ pages: PAGES, health: HEALTH })
  assert.equal(board.ok, true)
  assert.equal(board.discovery_public, 'GO')
  assert.equal(board.paper_terminal, 'LOCAL_ONLY')
  assert.equal(board.commerce, 'NO')
  assert.equal(board.execution, 'NO')
  assert.equal(board.signing, 'NO')
  assert.equal(board.rebalance, 'NO')
  assert.equal(board.onramp, 'NO')
  assert.equal(board.mint_live, 'NO')
  assert.equal(board.execution_authorized, false)
  assert.equal(board.signing_authorized, false)
  assert.equal(board.commerce_go, false)
  assert.equal(board.rebalance_authorized, false)
  assert.equal(board.lia_live_trading_authorized, false)
  assert.equal(board.onramp_authorized, false)
  assert.equal(board.mint_live_authorized, false)
  assert.equal(board.usable_as_fill, false)
  assert.equal(board.usable_as_yield, false)
  assert.equal(board.identity, 'DRIFT')
  assert.equal(board.same_sha, false)
  assert.deepEqual(board.anomalies, [])
  assert.deepEqual(board.hold_reasons, [])
  assert.equal(board.release_version, '0.141.0')
  assert.equal(board.pages_sha, PAGES.source_sha)
  assert.equal(board.pages_built_at, PAGES.built_at)
  assert.equal(board.api_sha, HEALTH.source_sha)
})

test('live build-info uses built_at, not timestamp', () => {
  const release = readPagesRelease(PAGES)
  assert.equal(release.built_at, '2026-12-18T20:57:19.784Z')
  assert.equal(release.commerce_go, false)
  assert.equal(release.execution_authorized, false)
  const legacy = readPagesRelease({
    release_version: '0.141.0',
    source_sha: '00e26b62d91056fbdcee0f09b4663f24b27e76d9',
    timestamp: '2026-12-17T03:30:40.706Z',
    lia_live_trading: false,
  })
  assert.equal(legacy.built_at, '2026-12-17T03:30:40.706Z')
})

test('an open trading flag holds discovery and still cannot authorize', () => {
  const board = assessGoLive({
    pages: { ...PAGES, lia_live_trading: true },
    health: { ...HEALTH, lia_live_trading: '1', paybox_checkout_enabled: true },
  })
  assert.equal(board.discovery_public, 'HOLD')
  assert.equal(board.commerce, 'NO')
  assert.equal(board.execution_authorized, false)
  assert.equal(board.commerce_go, false)
  assert.ok(board.hold_reasons.includes('pages_trading_not_closed'))
  assert.ok(board.hold_reasons.includes('lia_live_trading_measured_open'))
  assert.ok(board.hold_reasons.includes('paybox_measured_open'))
})

test('25 Dec drift stays discovery GO and cannot be called the same commit', () => {
  const board = assessGoLive({ pages: PAGES_25, health: HEALTH_25 })
  assert.equal(board.discovery_public, 'GO')
  assert.equal(board.identity, 'DRIFT')
  assert.equal(board.same_sha, false)
  assert.equal(board.commerce, 'NO')
  assert.equal(board.execution_authorized, false)
  assert.equal(board.commerce_go, false)
  assert.equal(board.mint_live, 'NO')
  assert.equal(board.onramp, 'NO')
  assert.equal(board.release_version, '0.144.0')
  assert.equal(board.pages_sha, PAGES_25.source_sha)
  assert.equal(board.api_sha, HEALTH_25.source_sha)
  assert.deepEqual(board.hold_reasons, [])
})

test('equal full SHAs are CLOSED and a forced commerce flag stays NO', () => {
  const sha = '0dde7cdbd78df2b4db30bc99660fcd8dd1da940e'
  const board = assessGoLive({
    pages: { ...PAGES_25, source_sha: sha, commerce_go: true },
    health: { ...HEALTH_25, source_sha: sha.toUpperCase(), commerce_go: true },
  })
  assert.equal(board.identity, 'CLOSED')
  assert.equal(board.same_sha, true)
  assert.equal(board.discovery_public, 'GO')
  assert.equal(board.commerce, 'NO')
  assert.equal(board.commerce_go, false)
  assert.equal(board.signing_authorized, false)
  assert.deepEqual(readReleaseIdentity(sha, `${sha.slice(0, 12)}`), {
    identity: 'UNMEASURED',
    same_sha: false,
  })
})

test('malformed inputs hold and the module is not an HTTP route', () => {
  const board = assessGoLive({ pages: null, health: null })
  assert.equal(board.discovery_public, 'HOLD')
  assert.equal(board.identity, 'UNMEASURED')
  assert.equal(board.same_sha, false)
  assert.equal(board.commerce, 'NO')
  assert.equal(board.execution_authorized, false)
  const source = readFileSync(new URL('../src/publicGoLive.mjs', import.meta.url), 'utf8')
  const server = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /fetch\(|paybox_checkout_enabled\s*=\s*true|LIA_LIVE_TRADING\s*=/)
  assert.doesNotMatch(server, /publicGoLive/)
})
