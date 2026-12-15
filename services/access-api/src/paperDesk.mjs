/**
 * Paper desk. Joins a command plan with optional already-normalized prints.
 *
 * No network. No invented price. Not mounted on an HTTP route.
 * A plan is not a signature. A spread is not an order.
 * EGLD-USD remains a USD print, never a MultiversX settlement.
 * rebalance_authorized and execution_authorized stay false.
 */

import { planCommand } from './commandPlan.mjs'
import { admitPrint, comparePrints } from './liquidityPaper.mjs'

const LOCK = Object.freeze({
  executable: false,
  execution_authorized: false,
  rebalance_authorized: false,
  signing_authorized: false,
  trading_enabled: false,
  onramp_enabled: false,
  payments_enabled: false,
  usable_as_fill: false,
  http_mounted: false,
  route: null,
  order: null,
  lia_live_trading: false,
  multiversx_settlement: false,
})

const PRODUCT = Object.freeze({
  BTC: 'BTC-USD',
  ETH: 'ETH-USD',
  EGLD: 'EGLD-USD',
})

function closed(reason, ok, plan, liquidity) {
  return { ok, reason, plan, liquidity, ...LOCK }
}

export function reviewDesk(input) {
  if (!input || typeof input !== 'object') return closed('malformed', false, null, null)
  const planned = planCommand(input.command)
  if (!planned.ok) return closed(planned.error, false, null, null)
  const plan = planned.plan
  const prints = input.prints
  if (prints == null || (Array.isArray(prints) && prints.length === 0)) {
    return closed('prints_absent', true, plan, null)
  }
  if (!Array.isArray(prints)) return closed('prints_malformed', false, plan, null)
  if (prints.length > 2) return closed('prints_count', false, plan, null)
  if (typeof input.nowMs !== 'number' || !Number.isFinite(input.nowMs)) {
    return closed('clock_invalid', false, plan, null)
  }
  const expected = PRODUCT[plan.asset]
  if (!expected || prints.some((print) => !print || print.product !== expected)) {
    return closed('product_not_for_plan', false, plan, null)
  }
  if (prints.length === 1) {
    const admitted = admitPrint(prints[0], input.nowMs)
    if (!admitted.ok) return closed(admitted.reason, false, plan, null)
    return closed(
      plan.action === 'paper_buy' ? 'buy_not_routed' : 'observed_only',
      true,
      plan,
      { kind: 'single', observation: admitted.observation, comparison: null },
    )
  }
  const compared = comparePrints(prints[0], prints[1], input.nowMs)
  if (!compared.ok) return closed(compared.reason, false, plan, null)
  return closed(
    plan.action === 'paper_buy' ? 'buy_not_routed' : 'observed_only',
    true,
    plan,
    { kind: 'spread', observation: null, comparison: compared.comparison },
  )
}
