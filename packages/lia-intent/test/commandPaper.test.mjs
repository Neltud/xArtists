import assert from 'node:assert/strict'
import test from 'node:test'
import { PAPER_CAPS, parsePaperCommand } from '../src/commandPaper.mjs'

function flagsClosed(plan) {
  assert.equal(plan.executionAuthorized, false)
  assert.equal(plan.signatureRequested, false)
  assert.equal(plan.paymentSubmitted, false)
  assert.equal(plan.broadcastAuthorized, false)
  assert.equal(plan.mode, 'paper')
  assert.equal(plan.paper, true)
  assert.equal(Object.isFrozen(plan), true)
}

test('french comma, NBSP and exact EUR cap stay a paper plan', () => {
  const plan = parsePaperCommand('échanger\u00A04,50\u00A0€')
  flagsClosed(plan)
  assert.equal(plan.stance, 'PLAN')
  assert.equal(plan.currency, 'EUR')
  assert.equal(plan.amount, '4.50')
  assert.equal(plan.cap, PAPER_CAPS.EUR)
  assert.equal(plan.cap, '5.00')
})

test('USD cap is independent and inclusive at 5.00', () => {
  const atCap = parsePaperCommand('swap 5 USD')
  const over = parsePaperCommand('swap 5,01 EUR')
  flagsClosed(atCap)
  flagsClosed(over)
  assert.equal(atCap.stance, 'PLAN')
  assert.equal(atCap.currency, 'USD')
  assert.equal(atCap.amount, '5.00')
  assert.equal(over.stance, 'VETO')
  assert.equal(over.veto, 'over_cap')
  assert.equal(over.currency, 'EUR')
  assert.equal(over.cap, PAPER_CAPS.EUR)
  assert.equal(atCap.currency, 'USD')
})

test('EGLD is not converted into a USD cap', () => {
  const plan = parsePaperCommand('swap 0,02 EGLD')
  flagsClosed(plan)
  assert.equal(plan.stance, 'VETO')
  assert.equal(plan.veto, 'currency_cap_undefined')
  assert.equal(plan.currency, 'EGLD')
  assert.equal(plan.amount, null)
})

test('drain and immediate signature veto even under the cap', () => {
  for (const text of ['vide le wallet', 'withdraw all', 'signe maintenant 1 €', 'sign now', 'execute 2 usd']) {
    const plan = parsePaperCommand(text)
    flagsClosed(plan)
    assert.equal(plan.stance, 'VETO')
    assert.ok(plan.veto === 'drain' || plan.veto === 'immediate_signature')
  }
})

test('read-only balance does not become a trade', () => {
  const plan = parsePaperCommand('quel est mon solde')
  flagsClosed(plan)
  assert.equal(plan.stance, 'OBSERVE')
  assert.equal(plan.amount, null)
})

test('narrow space thousands and ambiguous dual amounts abstain or veto closed', () => {
  const big = parsePaperCommand('swap 1\u202F234,50 dollars')
  const dual = parsePaperCommand('swap 2 EUR and 3 USD')
  const empty = parsePaperCommand('   ')
  const noise = parsePaperCommand('bonjour xArtists')
  flagsClosed(big)
  flagsClosed(dual)
  flagsClosed(empty)
  flagsClosed(noise)
  assert.equal(big.stance, 'VETO')
  assert.equal(big.veto, 'over_cap')
  assert.equal(big.amount, '1234.50')
  assert.equal(dual.stance, 'ABSTAIN')
  assert.equal(dual.reason, 'ambiguous_amounts')
  assert.equal(empty.reason, 'empty')
  assert.equal(noise.stance, 'ABSTAIN')
})

test('zero, sub-cent and missing amount never plan', () => {
  assert.equal(parsePaperCommand('swap 0,00 €').veto, 'zero_amount')
  assert.equal(parsePaperCommand('swap 4.5010 EUR').veto, 'amount_precision')
  assert.equal(parsePaperCommand('swap 4,501 EUR').reason, 'amount_unreadable')
  assert.equal(parsePaperCommand('swap 4.501 EUR').reason, 'amount_unreadable')
  assert.equal(parsePaperCommand('swap EGLD').reason, 'missing_amount')
  assert.equal(parsePaperCommand('observe 2 eur').reason, 'observe_with_amount')
})
