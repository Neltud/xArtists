/**
 * Public go-live matrix.
 *
 * Discovery may be GO. Commerce, signing, execution, on-ramp, mint and
 * rebalance cannot become GO from this function, even if the caller sets them.
 * Not mounted on an HTTP route. No network. No price. No APY.
 *
 * Identity is exact 40-hex equality of the Pages SHA and the API SHA.
 * A later data tick is DRIFT: discovery can stay GO, and that is not a
 * closed pair, not an incident by itself, and not a commerce authorization.
 * A short print is UNMEASURED. It is not proof of the same commit.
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

const FULL_SHA = /^[0-9a-f]{40}$/

function collectHolds(release, sovereign) {
  const reasons = []
  if (release.ok !== true) reasons.push(release.error || 'pages_incomplete')
  if (release.lia_live_trading !== 'closed') reasons.push('pages_trading_not_closed')
  if (sovereign.ok !== true) reasons.push(sovereign.error || 'api_not_ok')
  for (const item of sovereign.anomalies) reasons.push(item)
  return reasons
}

export function readReleaseIdentity(pagesSha, apiSha) {
  const pages = typeof pagesSha === 'string' ? pagesSha.trim().toLowerCase() : ''
  const api = typeof apiSha === 'string' ? apiSha.trim().toLowerCase() : ''
  if (!FULL_SHA.test(pages) || !FULL_SHA.test(api)) {
    return { identity: 'UNMEASURED', same_sha: false }
  }
  if (pages === api) return { identity: 'CLOSED', same_sha: true }
  return { identity: 'DRIFT', same_sha: false }
}

export function assessGoLive({ pages, health } = {}) {
  const release = readPagesRelease(pages)
  const sovereign = readSovereign(health)
  const pair = readReleaseIdentity(release.source_sha, sovereign.source_sha)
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
    identity: pair.identity,
    same_sha: pair.same_sha,
    release_version: release.release_version,
    pages_sha: release.source_sha,
    pages_built_at: release.built_at,
    api_sha: sovereign.source_sha,
    anomalies: sovereign.anomalies,
    hold_reasons: discoveryGo ? [] : collectHolds(release, sovereign),
    ...LOCK,
  }
}
