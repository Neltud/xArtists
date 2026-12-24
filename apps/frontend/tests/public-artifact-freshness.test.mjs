import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {artifactFreshness,archiveDate} from '../src/lib/publicArtifactFreshness.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const at=Date.parse('2026-12-24T20:00:00Z')
test('archive timestamps are not HTTP checks or a fabricated current timestamp',()=>{
 for(const stamp of [null,{}, {updated:'bad'},{updated:'2026-12-31T00:00:00Z'},{updated:'2026-11-31T00:00:00Z'}])assert.equal(artifactFreshness(stamp,at).state,'unavailable')
 assert.equal(artifactFreshness({updated:'2026-08-28T04:33:00Z'},at).state,'stale')
 assert.equal(archiveDate({ts:'2026-11-11T17:40:00Z'},at),'2026-11-11T17:40:00.000Z')
 assert.equal(artifactFreshness({ts:'2026-12-24T19:58:00Z'},at).state,'dated')
})
test('spatial paper board exposes safe archive only, never price vendor requests',()=>{
 const board=read('src/components/intelligence/XorusPaperBoard.tsx')
 assert.match(board,/PAPER · ABSTAIN/);assert.match(board,/status.signalsReported/);assert.match(board,/status.familiesReported/)
 assert.match(board,/interpretXorusSnapshot/);assert.doesNotMatch(board,/api.multiversx.com|coingecko|sendTransaction/)
 assert.match(read('src/pages/XorusPage.tsx'),/quoteFree&&view==='analysis'&&<XorusPaperBoard/)
})
test('historical oracle cannot become a fresh quote and legacy holder display is archival',()=>{
 const hook=read('src/hooks/useOraclePrice.ts')
 assert.match(hook,/live_news.json/);assert.match(hook,/parseStreetEgld/);assert.match(hook,/row.at\/1000/);assert.doesNotMatch(hook,/oracle_prices.json|Date.now\(\) \/ 1000/)
 const holder=read('src/components/lia/HolderTerminal.tsx')
 assert.doesNotMatch(holder,/● LIVE|\[LIVE\]|Real balances|equity_now_usd \?\? start/)
 assert.match(holder,/historical \/ not current/)
 assert.match(read('src/components/DataHealthStrip.tsx'),/artifactFreshness/)
})
