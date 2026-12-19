/**
 * Public go-live matrix.
 *
 * Discovery may be GO. Commerce, signing, execution, on-ramp, mint and
 * rebalance cannot become GO from this function, even if the caller sets them.
 * Not mounted on an HTTP route. No network. No price. No APY.
 */
import { readPagesRelease, readSovereign } from './sovereignReadiness.mjs'

const LOCK = Object.freeze({
  execution_authorized: false,
  signing_authorized: false,
  rebalance_authorized: false,
  commerce_go: false,
  commerce_announcement_authorized: false,
  lia_live_trading_authorized: false,
  onramp_authorized: false,
  mint_live_authorized: false,
  usable_as_fill: false,
  usable_as_yield: false,
})

function collectHolds(release, sovereign) {
  const reasons = []
  if (release.ok !== true) reasons.push(release.error || 'pages_incomplete')
  if (release.lia_live_trading !== 'closed') reasons.push('pages_trading_not_closed')
  if (sovereign.ok !== true) reasons.push(sovereign.error || 'api_not_ok')
  for (const item of sovereign.anomalies) reasons.push(item)
  return reasons
}

export function assessGoLive({ pages, health } = {}) {
  const release = readPagesRelease(pages)
  const sovereign = readSovereign(health)
  const discoveryGo = release.ok === true
    && release.lia_live_trading === 'closed'
    && sovereign.ok === true
    && sovereign.anomalies.length === 0
  return {
    ok: discoveryGo,
    discovery_public: discoveryGo ? 'GO' : 'HOLD',
    paper_terminal: 'LOCAL_ONLY',
    commerce: 'NO',
    execution: 'NO',
    signing: 'NO',
    rebalance: 'NO',
    onramp: 'NO',
    mint_live: 'NO',
    release_version: release.release_version,
    pages_sha: release.source_sha,
    pages_built_at: release.built_at,
    api_sha: sovereign.source_sha,
    anomalies: sovereign.anomalies,
    hold_reasons: discoveryGo ? [] : collectHolds(release, sovereign),
    ...LOCK,
  }
}
