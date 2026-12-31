import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createPayboxSession, payboxConfig, buildHmacMessage, signPayboxHmac } from '../src/paybox.mjs'

const cfg = payboxConfig({
  PAYBOX_ENV: 'preprod', PAYBOX_SITE: '1999888', PAYBOX_RANG: '32',
  PAYBOX_HMAC_KEY: '0123456789ABCDEF'.repeat(4),
})
const ipnUrl = 'https://example.invalid/ipn'

for (const [id, price_cents] of [['pulse', 11000], ['yield', 7500], ['sentinel', 5000]]) {
  test(`PayBox ${id}: canonical signed return bound to server order, never client URLs`, () => {
    const orderId = `xa_${id}_fixture`
    const { fields } = createPayboxSession({
      pack: { id, price_cents }, orderId, ipnUrl,
      successUrl: 'https://example.invalid/attacker?order=someone_else',
      cancelUrl: 'https://example.invalid/cancel',
    }, cfg)
    assert.equal(fields.PBX_CMD, orderId)
    assert.equal(fields.PBX_TOTAL, String(price_cents))
    assert.equal(fields.PBX_DEVISE, '978')
    assert.equal(fields.PBX_EFFECTUE, `https://xartists.art/my-packs?order=${orderId}`)
    assert.equal(fields.PBX_REFUSE, `https://xartists.art/my-packs?order=${orderId}&cancelled=1`)
    assert.equal(fields.PBX_ANNULE, fields.PBX_REFUSE)
    assert.equal(fields.PBX_REPONDRE_A, ipnUrl)
    const message = buildHmacMessage(fields)
    assert.ok(message.includes(`PBX_EFFECTUE=${fields.PBX_EFFECTUE}`))
    assert.equal(fields.PBX_HMAC, signPayboxHmac(message, cfg.hmacKey))
  })
}

test('HTTP session call does not forward arbitrary browser return URLs', () => {
  const source = readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8')
  const call = source.match(/const session = createPayboxSession\(\{([\s\S]*?)\}, PAYBOX\)/)?.[1]
  assert.ok(call)
  assert.match(call, /\borderId\b/)
  assert.doesNotMatch(call, /body\.(success_url|cancel_url)/)
})
