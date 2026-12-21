/**
 * Guardian desk — paper only.
 *
 * Binds a sentence and two optional prints to the public go-live matrix.
 * Discovery may be GO. A paper plan is not a quote. A spread is not an order.
 * Commerce, signing, execution, on-ramp, mint and rebalance stay NO even if
 * the caller forces them. Not mounted on an HTTP route. No network. No APY.
 */
import { assessGoLive } from './publicGoLive.mjs'
import { planCommand } from './commandPlan.mjs'
import { comparePrints } from './liquidityPaper.mjs'

const LOCK = Object.freeze({
  executable: false,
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
  payments_enabled: false,
  trading_enabled: false,
})

function closedPlan(error) {
  return { ok: false, error, plan: null, echoed: false, ...LOCK }
}

function closedLiquidity(reason) {
  return { ok: false, reason, observation: null, comparison: null, ...LOCK }
}

export function reviewDesk({ pages, health, utterance, prints, nowMs } = {}) {
  const board = assessGoLive({ pages, health })
  const discoveryGo = board.discovery_public === 'GO'
  const command = utterance === undefined
    ? null
    : (discoveryGo ? planCommand(utterance) : closedPlan('discovery_hold'))
  let liquidity = null
  if (prints !== undefined) {
    if (!discoveryGo) liquidity = closedLiquidity('discovery_hold')
    else if (!Array.isArray(prints) || prints.length !== 2) liquidity = closedLiquidity('prints_required')
    else liquidity = comparePrints(prints[0], prints[1], nowMs)
  }
  return {
    ok: discoveryGo && (command === null || command.ok === true) && (liquidity === null || liquidity.ok === true),
    discovery_public: board.discovery_public,
    paper_terminal: 'LOCAL_ONLY',
    commerce: 'NO',
    execution: 'NO',
    signing: 'NO',
    rebalance: 'NO',
    onramp: 'NO',
    mint_live: 'NO',
    guardian: discoveryGo ? 'WATCH' : 'HOLD',
    hold_reasons: board.hold_reasons,
    release_version: board.release_version,
    pages_sha: board.pages_sha,
    pages_built_at: board.pages_built_at,
    api_sha: board.api_sha,
    command,
    liquidity,
    ...LOCK,
  }
}
