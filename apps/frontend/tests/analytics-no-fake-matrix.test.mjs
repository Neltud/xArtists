import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
// Evaluate the actual localized product copy, not a removed inline FR/EN literal.
const xorusCopySource=readFileSync(new URL('../src/experience/xorusPublicCopy.ts',import.meta.url),'utf8')
const xorusCopyModule={exports:{}}
new Function('module','exports',ts.transpileModule(xorusCopySource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(xorusCopyModule,xorusCopyModule.exports)
const publicCopy=xorusCopyModule.exports.xorusPublicCopy
function assertXorusCopy(component,key,fr,en){
  assert.ok(component.includes("x('"+key+"')"),'Missing display copy at guarded use-site: '+key)
  assert.equal(publicCopy('fr')(key),fr)
  assert.equal(publicCopy('en')(key),en)
  for(const lang of ['es','de','ru','uk','zh','ar'])assert.ok(publicCopy(lang)(key).trim(),lang+' '+key)
}

const source=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const analytics=source('../src/pages/MarketAnalyticsPage.tsx')
const oldMatrix=source('../src/components/lia/MatrixBoard.tsx')
const desk=source('../src/components/intelligence/XorusDecisionDesk.tsx')
const liquidity=source('../src/components/defi/TroLiquidityPanel.tsx')

test('public analytics serves actual source-backed xOrus decision, not simulated LIA table',()=>{
  assert.match(analytics,/import XorusDecisionDesk/)
  assert.match(analytics,/<XorusDecisionDesk\s*\/>/)
  assert.match(analytics,/import MarketPage from/)
  assert.match(analytics,/Les anciens tableaux de scores construits à partir de prix fictifs ont été retirés/)
  assert.doesNotMatch(analytics,/import MatrixBoard|<MatrixBoard/)
  assert.match(desk,/data\/xorus_board\.json/)
  assertXorusCopy(desk,"deskCautious","Analyse prudente","Cautious analysis")
  assert.match(desk,/parseMultiversxEconomics/)
  assert.match(desk,/to="\/explore\/analytics"/)
  assert.doesNotMatch(desk,/to="\/market"/)
})

test('retired matrix component can never fabricate BTC/TRO prices or a strategy',()=>{
  assert.match(oldMatrix,/Compatibility-only stub/)
  assert.match(oldMatrix,/L’ancienne matrice de démonstration a été retirée/)
  assert.doesNotMatch(oldMatrix,/matrixFromPulse\(|runDecisionCycle\(|fetchEgldPrice\(|priceUsd \*|confidence: 0\.55/)
  assert.doesNotMatch(analytics,/matrixFromPulse|runDecisionCycle/)
})

test('liquidity does not confuse browser check time with a certified source update',()=>{
  assert.match(liquidity,/CONSULTÉ · source non certifiée/)
  assert.match(liquidity,/Les horaires indiquent une consultation de l’API/)
  assert.match(liquidity,/TVL et APR sont indicatifs/)
  assert.doesNotMatch(liquidity,/\{xaRender\("LIVE "\)\}/)
})
