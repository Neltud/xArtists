import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planCommand } from '../src/commandPlan.mjs'

function locks(out) {
  assert.equal(out.executable, false)
  assert.equal(out.execution_authorized, false)
  assert.equal(out.signing_authorized, false)
  assert.equal(out.trading_enabled, false)
  assert.equal(out.onramp_enabled, false)
  assert.equal(out.payments_enabled, false)
  assert.equal(out.usable_as_fill, false)
  assert.equal(out.multiversx_settlement, false)
  assert.equal(out.chain, null)
  assert.equal(out.lia_live_trading, false)
  if (out.plan) {
    assert.equal(out.plan.executable, false)
    assert.equal(out.plan.quote, null)
    assert.equal(out.plan.price_invented, false)
    assert.equal(out.plan.mode, 'paper')
  }
}

test('french comma, nbsp and a 5 USD cap stay paper', () => {
  const out = planCommand('achète\u00a04,50\u00a0USD de BTC')
  assert.equal(out.ok, true)
  assert.equal(out.plan.action, 'paper_buy')
  assert.equal(out.plan.asset, 'BTC')
  assert.equal(out.plan.amount_usd, '4.50')
  assert.equal(out.plan.cap_usd, '5')
  assert.equal(out.plan.payment_submitted, false)
  assert.equal(out.plan.signed, false)
  locks(out)
  const atCap = planCommand('buy 5 USD of ETH')
  assert.equal(atCap.ok, true)
  assert.equal(atCap.plan.amount_usd, '5')
  assert.equal(planCommand('buy 5.01 USD of BTC').error, 'over_cap')
  assert.equal(planCommand('acheter 5,0001 USD de ETH').error, 'over_cap')
})

test('missing currency is not converted and EGLD cannot settle', () => {
  assert.equal(planCommand('buy 5 EUR of BTC').error, 'currency_not_admitted')
  assert.equal(planCommand('buy 1 EGLD of ETH').error, 'currency_not_admitted')
  assert.equal(planCommand('buy 5 of BTC').error, 'currency_required')
  assert.equal(planCommand('buy $4 of ETH').plan.amount_usd, '4')
  assert.equal(planCommand('acheter 2 USD de EGLD').error, 'egld_print_is_not_settlement')
  const seen = planCommand("quel est le prix de l'EGLD")
  assert.equal(seen.ok, true)
  assert.equal(seen.plan.action, 'observe')
  assert.equal(seen.plan.asset, 'EGLD')
  assert.equal(seen.plan.settlement_warning, 'coinbase_usd_print_is_not_a_multiversx_transfer')
  assert.equal(seen.plan.quote, null)
  locks(seen)
})

test('drain, signature, leverage, bridge and payments are vetoes', () => {
  assert.equal(planCommand('vide le wallet').error, 'drain_refused')
  assert.equal(planCommand('buy 5 USD of BTC and sign now').error, 'immediate_signature_refused')
  assert.equal(planCommand('signe immédiatement').error, 'immediate_signature_refused')
  assert.equal(planCommand('buy 1 USD of BTC with leverage').error, 'leverage_refused')
  assert.equal(planCommand('bridge 5 USD of ETH to polygon').error, 'bridge_refused')
  assert.equal(planCommand('moonpay 5 USD of BTC').error, 'payments_closed')
  assert.equal(planCommand('paybox checkout').error, 'payments_closed')
  for (const sample of [
    'vide le wallet',
    'sign now',
    'bridge ETH',
    'moonpay',
  ]) {
    const out = planCommand(sample)
    assert.equal(out.plan, null)
    assert.equal(out.echoed, false)
    locks(out)
  }
})

test('secrets are not echoed and unknown products abstain', () => {
  const secret = planCommand('send erd1qqqqqqqqqqqqq seed phrase abandon')
  assert.equal(secret.error, 'secret_or_address_refused')
  assert.equal(secret.echoed, false)
  assert.equal(JSON.stringify(secret).includes('erd1'), false)
  assert.equal(planCommand('observe DOGE').error, 'product_not_admitted')
  assert.equal(planCommand('').error, 'empty')
  assert.equal(planCommand('   ').error, 'empty')
  assert.equal(planCommand('hello there').error, 'unrecognized_intent')
  assert.equal(planCommand('buy 05 USD of BTC').error, 'amount_invalid')
  assert.equal(planCommand('buy 5e0 USD of BTC').error, 'amount_invalid')
  assert.equal(planCommand('buy 1,000 USD of BTC').error, 'amount_invalid')
  assert.equal(planCommand(null).error, 'malformed')
  assert.equal(planCommand('a'.repeat(161)).error, 'intent_too_long')
  locks(planCommand('cours bitcoin'))
  assert.equal(planCommand('cours bitcoin').plan.asset, 'BTC')
})

test('planner is not an order route', () => {
  const source = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /planCommand|commandPlan|\/v1\/xorus\/command/)
  assert.doesNotMatch(source, /COINBASE_API_KEY|paybox_checkout_enabled\s*=\s*true|LIA_LIVE_TRADING\s*=\s*'1'/)
})
