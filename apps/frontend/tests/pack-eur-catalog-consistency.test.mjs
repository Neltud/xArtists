import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PACK_FIAT_CENTS } from '../../../services/access-api/src/quote.mjs'

const expected = { pulse: 11000, yield: 7500, sentinel: 5000 }
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

test('all shipped and fallback JSON catalogues agree with the server EUR targets', () => {
  assert.deepEqual(PACK_FIAT_CENTS, expected)
  for (const directory of ['../public/data/', '../../../data/', '../../../docs/data/']) {
    for (const [file, field] of [['agents_catalog.json', 'packs'], ['nft_packs.json', 'series']]) {
      const path = directory + file
      const catalog = JSON.parse(read(path))
      assert.equal(catalog[field].length, 3, path)
      assert.deepEqual(Object.fromEntries(catalog[field].map(p => [p.id, p.price_eur * 100])), expected, path)
      if (field === 'packs') assert.ok(catalog.packs.every(p => p.status === 'catalog_only'), path)
      else assert.equal(catalog.mint.sc_status, 'pending_deploy', path)
    }
  }
})

test('both frontend price displays use the same three fixed EUR targets', () => {
  const source = read('../src/config/agentPacks.ts')
  const profileBlock = source.split('export const AGENT_PACKS:')[1].split('export const AGENT_PACK_SC_SNAPSHOT')[0]
  const eurBlock = source.split('export const AGENT_PACKS_EUR =')[1].split('export function')[0]
  assert.deepEqual(Object.fromEntries([...profileBlock.matchAll(/id: '(pulse|yield|sentinel)'[\s\S]*?priceEur: \{[^}]*list: (\d+) \}/g)].map(([,id,eur]) => [id, Number(eur) * 100])), expected)
  for (const [id, cents] of Object.entries(expected)) {
    assert.match(eurBlock, new RegExp(`\\b${id}: \\{[^}]*priceEur: ${cents / 100}, priceCents: ${cents} \\}`))
  }
})
