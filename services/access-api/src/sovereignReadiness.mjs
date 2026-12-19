/**
 * Sovereign readiness — paper reading of a measured health document.
 *
 * A true flag is reported. It never becomes authorization.
 * This module is not mounted on an HTTP route.
 * No network. No invented APY. No FX conversion.
 * TVL figures live in the dated ops note, not here.
 */

export const POLICY = Object.freeze({
  execution_authorized: false,
  signing_authorized: false,
  rebalance_authorized: false,
  commerce_go: false,
  commerce_announcement_authorized: false,
  lia_live_trading_authorized: false,
  usable_as_fill: false,
  usable_as_yield: false,
})

function classify(value) {
  if (value === true || value === '1' || value === 'true' || value === 'on') return 'open'
  if (value === false || value === 0 || value === '0' || value === 'off' || value === 'false') return 'closed'
  return 'unmeasured'
}

function rail(id, label, measured, detail) {
  return { id, label, measured, detail }
}

export function readSovereign(health) {
  if (!health || typeof health !== 'object' || Array.isArray(health)) {
    return {
      ok: false,
      error: 'malformed',
      service: null,
      source_sha: null,
      rails: [],
      anomalies: [],
      paybox_configured: false,
      paybox_mode: null,
      ...POLICY,
    }
  }
  const rails = [
    rail('lia_live_trading', 'LIA live', classify(health.lia_live_trading), 'Measured flag is not authorization.'),
    rail(
      'paybox',
      'PayBox',
      classify(health.paybox_checkout_enabled),
      health.paybox_configured === true ? 'Configured is not collected.' : 'Configuration not observed.',
    ),
    rail('moonpay', 'MoonPay', classify(health.moonpay_configured), 'On-ramp is not a merchant.'),
    rail('stripe', 'Stripe live', classify(health.stripe_live_checkout_enabled), 'Live checkout stays closed here.'),
    rail(
      'mint',
      'Mint live',
      classify(health.mint_live_enabled),
      health.mint_dry_run === true ? 'Dry-run only.' : 'Public mint is not opened by this reader.',
    ),
    rail('auction', 'Auctions', classify(health.auction_enabled), 'No auction sale.'),
    rail(
      'studio',
      'Studio upload',
      health.studio_media_upload === 'off' ? 'closed' : classify(health.studio_media_upload),
      'Studio media stays closed.',
    ),
    rail(
      'tro',
      'TRO bridge',
      health.tro_solana_bridge === 'off' ? 'closed' : classify(health.tro_solana_bridge),
      'No bridge. A bridge is not a yield.',
    ),
    rail('opensea', 'OpenSea', classify(health.opensea_order_execution_enabled), 'Order execution stays closed.'),
  ]
  const anomalies = rails.filter((item) => item.measured === 'open').map((item) => `${item.id}_measured_open`)
  if (health.ok !== true) anomalies.push('health_not_ok')
  return {
    ok: health.ok === true,
    error: null,
    service: typeof health.service === 'string' ? health.service : null,
    source_sha: typeof health.source_sha === 'string' ? health.source_sha : null,
    rails,
    anomalies,
    paybox_configured: health.paybox_configured === true,
    paybox_mode: typeof health.paybox_mode === 'string' ? health.paybox_mode : null,
    ...POLICY,
  }
}

export function readPagesRelease(info) {
  if (!info || typeof info !== 'object' || Array.isArray(info)) {
    return {
      ok: false,
      error: 'malformed',
      release_version: null,
      source_sha: null,
      built_at: null,
      lia_live_trading: 'unmeasured',
      commerce_go: false,
      execution_authorized: false,
    }
  }
  const release = typeof info.release_version === 'string' ? info.release_version : null
  const sha = typeof info.source_sha === 'string' ? info.source_sha : null
  const built = typeof info.built_at === 'string'
    ? info.built_at
    : typeof info.timestamp === 'string'
      ? info.timestamp
      : null
  return {
    ok: Boolean(release && sha),
    error: release && sha ? null : 'incomplete',
    release_version: release,
    source_sha: sha,
    built_at: built,
    lia_live_trading: classify(info.lia_live_trading),
    commerce_go: false,
    execution_authorized: false,
  }
}
