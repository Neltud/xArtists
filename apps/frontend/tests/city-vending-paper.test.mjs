import test from 'node:test'
import assert from 'node:assert/strict'
import { assessVendingPaper, vendingCopy, VENDING_REFERENCE_ATOMIC } from '../public/game/city-vending-paper.mjs'

test('NFT vending dossier stays a closed 2.50 EGLD catalogue reference', () => {
  const paper = assessVendingPaper()
  assert.equal(paper.issue, 756)
  assert.equal(paper.reference_atomic, VENDING_REFERENCE_ATOMIC)
  assert.equal(paper.reference_atomic, '2500000000000000000')
  assert.equal(paper.executable, false)
  assert.equal(paper.mint_live_authorized, false)
  assert.equal(paper.quote_present, false)
  assert.equal(paper.usable_as_fill, false)
  assert.equal(paper.network_io, false)
  assert.equal(paper.egld_settlement, 'CLOSED')
  assert.equal(paper.esdt_settlement, 'CLOSED')
  assert.equal(paper.card_onramp, 'CLOSED')
  assert.equal(paper.signature_authorized, false)
  assert.equal(paper.payment_authorized, false)
  const lines = vendingCopy()
  assert.equal(lines[0], 'Référence catalogue : 2,50 EGLD par NFT.')
  assert.match(lines.at(-1), /pas une cotation/)
  assert.equal(lines.join('\n').includes('USDC'), true)
  assert.equal(JSON.stringify(paper).includes('true'), false)
})
