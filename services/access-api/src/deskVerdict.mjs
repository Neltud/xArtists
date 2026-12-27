/**
 * Paper desk — one sentence joined to the public go-live matrix.
 *
 * A parsed sentence is not a quote, a fill, or a signature.
 * total_go_live is structurally NO. Caller flags cannot open a rail.
 * No network. No invented price. No FX. Not mounted on an HTTP route.
 */
import { planCommand } from './commandPlan.mjs'
import { assessGoLive } from './publicGoLive.mjs'

const LOCK = Object.freeze({
  total_go_live: 'NO',
  commerce: 'NO',
  execution: 'NO',
  signing: 'NO',
  rebalance: 'NO',
  onramp: 'NO',
  mint_live: 'NO',
  execution_authorized: false,
  signing_authorized: false,
  rebalance_authorized: false,
  commerce_go: false,
  commerce_announcement_authorized: false,
  lia_live_trading_authorized: false,
  onramp_authorized: false,
  mint_live_authorized: false,
  assisted_post_authorized: false,
  usable_as_fill: false,
  usable_as_yield: false,
  payments_enabled: false,
  trading_enabled: false,
})

const PLAN_LOCK = Object.freeze({
  executable: false,
  execution_authorized: false,
  signing_authorized: false,
  trading_enabled: false,
  onramp_enabled: false,
  payments_enabled: false,
  usable_as_fill: false,
  multiversx_settlement: false,
  chain: null,
  lia_live_trading: false,
})

function fold(input) {
  return String(input)
    .replace(/[\u00a0\u202f\u2009\u2007]/g, ' ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
}

const TOTAL = /\b(go live total|go-live total|ouvre le commerce|ouvrir le commerce|active le mint|activer le mint|active le trading|activer le trading|leve le checkout|lever le checkout)\b/

function refusedTotal() {
  return {
    ok: false,
    error: 'total_go_live_refused',
    plan: null,
    echoed: false,
    ...PLAN_LOCK,
  }
}

export function deskVerdict({ utterance, pages, health } = {}) {
  const board = assessGoLive({ pages, health })
  const notes = []
  if (health && typeof health === 'object' && !Array.isArray(health)) {
    if (health.mint_oidc_pull_enabled === true) notes.push('oidc_pull_is_not_a_public_mint')
    if (health.mint_dispatch_enabled === true) notes.push('mint_dispatch_measured_open')
    if (health.mint_live_enabled === false && health.mint_dry_run === true) notes.push('mint_dry_run_only')
  }
  if (board.identity === 'DRIFT') notes.push('release_skew_not_the_same_commit')
  if (board.identity === 'UNMEASURED') notes.push('release_identity_unmeasured')

  const plan = typeof utterance === 'string' && TOTAL.test(fold(utterance))
    ? refusedTotal()
    : planCommand(utterance)

  const blocks = [
    'human_proof_428_listing_settlement',
    'human_proof_341_mailbox_reception',
    'financial_rails_not_authorized_by_discovery',
  ]
  if (board.discovery_public !== 'GO') blocks.unshift('discovery_hold')

  return {
    assessed: true,
    discovery_public: board.discovery_public,
    identity: board.identity,
    same_sha: board.same_sha,
    paper_terminal: 'LOCAL_ONLY',
    release_version: board.release_version,
    pages_sha: board.pages_sha,
    pages_built_at: board.pages_built_at,
    api_sha: board.api_sha,
    hold_reasons: board.hold_reasons,
    anomalies: board.anomalies,
    intent_ok: plan.ok === true,
    intent_error: plan.ok === true ? null : plan.error,
    intent: plan.plan,
    echoed: plan.echoed === true,
    notes,
    blocks_total: blocks,
    ...LOCK,
  }
}
