import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as nodeModule from 'node:module'

const source = readFileSync(new URL('../src/services/aggregatorService.ts', import.meta.url), 'utf8')
const strip = readFileSync(new URL('../src/components/SwapQuoteStrip.tsx', import.meta.url), 'utf8')
// Execute the actual TS adapter, not a copied implementation. Node 20 CI
// has Vite/esbuild; Node 24 supports native erasable type stripping.
const code = typeof nodeModule.stripTypeScriptTypes === 'function'
  ? nodeModule.stripTypeScriptTypes(source)
  : (await import('esbuild')).transformSync(source, { loader: 'ts', format: 'esm' }).code
const { findBestRoute, quoteSwapPreview, aggregatorService } = await import(
  'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
)

test('legacy adapter never invents or admits a route without verified evidence', async () => {
  const previous = globalThis.fetch
  let calls = 0
  globalThis.fetch = () => { calls++; throw Error('unexpected network') }
  try {
    for (const [from,to,amount] of [['EGLD','USDC',1],['TRO','WEGLD',2],['MEX','EGLD',1e6],['', 'wrong', NaN]]) {
      const result = await findBestRoute(from,to,amount)
      assert.deepEqual(result, { best: null, candidates: [], pools: [] })
      assert.equal(await quoteSwapPreview(from,to,String(amount)),null)
    }
    assert.equal(await aggregatorService.quoteSwapPreview('EGLD','USDC','100'),null)
    assert.equal(calls,0)
  } finally { globalThis.fetch = previous }
})

test('legacy prompt is a source-honest status rather than a venue quote', () => {
  assert.match(strip,/Aucune cotation vérifiée\. Aucune transaction\./)
  assert.match(strip,/No verified quote\. No transaction\./)
  assert.match(strip,/role="status"/)
  assert.doesNotMatch(strip,/quoteSwapPreview|findBestRoute|useEffect|fetch\(|priceImpactBps|amountOutHuman|\.dex\b/)
})
