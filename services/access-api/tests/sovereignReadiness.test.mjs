import assert from 'node:assert/strict'
import test from 'node:test'
import { readPagesRelease, readSovereign } from '../src/sovereignReadiness.mjs'

const PROBE_API = {
  ok: true,
  service: 'access-api',
  source_sha: '792a2f311bf7d4358890dc3421d5c72dbfcb3f28',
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
}

test('17 Dec health is closed and still not an authorization', () => {
  const report = readSovereign(PROBE_API)
  assert.equal(report.ok, true)
  assert.equal(report.execution_authorized, false)
  assert.equal(report.signing_authorized, false)
  assert.equal(report.commerce_go, false)
  assert.equal(report.rebalance_authorized, false)
  assert.equal(report.usable_as_fill, false)
  assert.equal(report.usable_as_yield, false)
  assert.equal(report.anomalies.length, 0)
  assert.ok(report.rails.every((item) => item.measured === 'closed'))
  assert.equal(report.paybox_configured, true)
  assert.equal(report.paybox_mode, 'prod')
  assert.equal(report.source_sha, PROBE_API.source_sha)
})

test('opened flags are anomalies, never authorization', () => {
  const report = readSovereign({
    ok: true,
    lia_live_trading: '1',
    paybox_checkout_enabled: true,
    moonpay_configured: true,
    stripe_live_checkout_enabled: true,
    mint_live_enabled: true,
    auction_enabled: true,
    studio_media_upload: 'on',
    tro_solana_bridge: 'on',
    opensea_order_execution_enabled: true,
    execution_authorized: true,
    commerce_go: true,
  })
  assert.equal(report.execution_authorized, false)
  assert.equal(report.commerce_go, false)
  assert.equal(report.anomalies.length, 9)
})

test('pages release cannot be promoted into commerce', () => {
  const pages = readPagesRelease({
    release_version: '0.141.0',
    source_sha: '00e26b62d91056fbdcee0f09b4663f24b27e76d9',
    timestamp: '2026-12-17T03:30:40.706Z',
    lia_live_trading: false,
    commerce_go: true,
  })
  assert.equal(pages.ok, true)
  assert.equal(pages.lia_live_trading, 'closed')
  assert.equal(pages.commerce_go, false)
  assert.equal(pages.execution_authorized, false)
  assert.equal(readSovereign(null).error, 'malformed')
  assert.equal(readPagesRelease(null).error, 'malformed')
})
