import test from 'node:test'
import assert from 'node:assert/strict'
import { PACK_CATALOG, getPack } from '../src/packCatalog.mjs'
import { PACK_FIAT_CENTS, buildPackQuote } from '../src/quote.mjs'
import { genesisPlan } from '../src/genesisPreview.mjs'
import { STRIPE_PACKS, buildStripeSession } from '../src/stripeCheckout.mjs'
import { createPayboxSession, payboxConfig } from '../src/paybox.mjs'

const expected = { pulse: 11000, yield: 7500, sentinel: 5000 }
// Fixtures only: builds local form fields; no provider/network call.
const cfg = payboxConfig({
  PAYBOX_SITE: '1999888', PAYBOX_RANG: '32',
  PAYBOX_HMAC_KEY: 'ab'.repeat(32), PAYBOX_ENV: 'preprod',
})
const form = pack => ({
  pack, orderId: 'xa_catalog_fixture',
  successUrl: 'https://example.test/ok',
  cancelUrl: 'https://example.test/cancel',
  ipnUrl: 'https://example.test/ipn',
})

test('quote, Genesis preview, Stripe sandbox and PayBox use the exact same EUR list', () => {
  assert.deepEqual(PACK_FIAT_CENTS, expected)
  assert.deepEqual(Object.keys(PACK_CATALOG), Object.keys(expected))
  assert.deepEqual(Object.keys(STRIPE_PACKS), Object.keys(expected))
  assert.ok(Object.isFrozen(PACK_CATALOG))
  for (const [id, cents] of Object.entries(expected)) {
    const pack = getPack(id)
    assert.ok(Object.isFrozen(pack))
    assert.equal(pack.price_cents, cents)
    assert.equal(pack.price_eur, cents / 100)
    assert.equal(buildPackQuote({ pack_id: id, rate_eur_per_egld: 10, amount_cents: 1 }).amount_cents, cents)
    assert.equal(genesisPlan(id).target_cents, cents)
    assert.equal(genesisPlan(id).checkout_enabled, false)
    assert.equal(genesisPlan(id).mint_enabled, false)
    const stripe = buildStripeSession({ order_id: 'xs_fixture', pack_id: id, amount_cents: cents }, 'https://example.test')
    assert.equal(stripe.get('line_items[0][price_data][unit_amount]'), String(cents))
    assert.equal(stripe.get('line_items[0][price_data][currency]'), 'eur')
    const paybox = createPayboxSession(form(pack), cfg)
    assert.equal(paybox.fields.PBX_TOTAL, String(cents))
    assert.equal(paybox.fields.PBX_DEVISE, '978')
    assert.equal(paybox.delivery, 'ipn_only')
  }
})

test('unsupported IDs and coerced keys cannot enter the quote or payment forms', () => {
  for (const id of ['constructor', '__proto__', 'toString', 'gold', ['pulse'], {}, 110, null]) {
    assert.throws(() => getPack(id), { message: 'unknown_pack_id', statusCode: 400 })
    assert.throws(() => buildPackQuote({ pack_id: id, rate_eur_per_egld: 10 }), { message: 'unknown_pack_id', statusCode: 400 })
    assert.throws(() => createPayboxSession(form({ id, price_cents: 11000 }), cfg), /invalid_server_amount/)
    assert.throws(() => buildStripeSession({ pack_id: id, amount_cents: 11000, order_id: 'xs_fixture' }, 'https://example.test'), /invalid_pack/)
  }
  assert.equal(getPack(' PULSE ').id, 'pulse')
})

test('signed PayBox form and Stripe sandbox refuse stale, string or tampered cents', () => {
  const historical = { pulse: 1800, yield: 1200, sentinel: 800 }
  for (const [id, cents] of Object.entries(expected)) {
    for (const wrong of [historical[id], cents - 1, cents + 1, String(cents), null]) {
      assert.throws(() => createPayboxSession(form({ id, price_cents: wrong }), cfg), /invalid_server_amount/)
      assert.throws(() => buildStripeSession({ pack_id: id, amount_cents: wrong, order_id: 'xs_fixture' }, 'https://example.test'), /invalid_pack/)
    }
  }
})
