import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

test('legacy Stripe Genesis payment helper stays closed even with a complete configured environment', async () => {
  const priorFetch = globalThis.fetch
  const priorWindow = globalThis.window
  let fetchCalls = 0
  let redirects = 0
  globalThis.fetch = async () => { fetchCalls++; throw new Error('unexpected network') }
  globalThis.window = { location: { origin: 'https://xartists.example', set href(_value) { redirects++ } } }
  try {
    const source = read('../src/lib/stripe.ts')
    // Vite supplies import.meta.env at build time. Test the real helper
    // under both missing and fully defined values without running checkout.
    for (const env of [{
      VITE_ACCESS_API_BASE: 'https://invalid.example',
      VITE_STRIPE_PUBLISHABLE_KEY: 'synthetic-not-a-real-key',
      VITE_STRIPE_PAYMENT_LINK_PULSE: 'https://invalid.example/pulse',
      VITE_STRIPE_PAYMENT_LINK_YIELD: 'https://invalid.example/yield',
      VITE_STRIPE_PAYMENT_LINK_SENTINEL: 'https://invalid.example/sentinel',
      VITE_GENESIS_COMMERCIAL_GO: '1',
    }, {}]) {
      const fixture = stripTypeScriptTypes(source.replaceAll('import.meta.env', '(' + JSON.stringify(env) + ')'))
      const helper = await import('data:text/javascript;base64,' + Buffer.from(fixture).toString('base64'))
      assert.equal(helper.isStripeConfigured(), false)
      for (const packId of ['pulse','yield','sentinel']) {
        await assert.rejects(helper.createStripeCheckoutSession({ pack_id: packId, buyer_address: 'synthetic' }), /stripe_legacy_pack_checkout_disabled/)
        assert.equal(await helper.startStripeCardPayment({ packId, buyerAddress: 'synthetic' }), 'unavailable')
      }
    }
    assert.equal(fetchCalls, 0)
    assert.equal(redirects, 0)
  } finally {
    globalThis.fetch = priorFetch
    if (priorWindow === undefined) delete globalThis.window
    else globalThis.window = priorWindow
  }
})

test('legacy payment methods and Stripe status both use the same fail-closed guard', () => {
  const source = read('../src/lib/payments.ts')
  assert.match(source, /if \(isStripeConfigured\(\)\) m\.push\('stripe'\)/)
  assert.match(source, /function stripeStatusHint\(\): string \{\s*return isStripeConfigured\(\) \? 'API' : 'off'/)
  assert.doesNotMatch(source, /getStripePaymentLink|getAccessApiBase/)
  const policy = read('../src/config/commercialTargets.ts')
  assert.match(policy, /FIAT_PACK_NFT_PURCHASE_SUPPORTED\s*=\s*false/)
})
