import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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

const source = (path) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')

test('xOrus exposes read-only snapshots; unsourced immersive 3D is suspended', () => {
  const lazy = source('components/lia/LiaHubControlRoomLazy.tsx')
  const legacy = source('components/lia/LiaHubControlRoom.tsx')
  const renderers = source('components/lia/holoRenderers.ts')
  assert.match(lazy, /Vue holographique suspendue/)
  assert.match(lazy, /LiaMobileOverview/)
  assert.doesNotMatch(lazy, /Enter immersive view|lazy\(/)
  assert.doesNotMatch(legacy, /WebGLRenderer|requestAnimationFrame|setInterval/)
  assert.doesNotMatch(renderers, /Math\.sin|requestAnimationFrame|APR est\.|SHA-256 · OK/)
})


test('public status differentiates source age, checking time and simulated performance', () => {
  const overview = source('components/lia/LiaMobileOverview.tsx')
  assert.match(overview, /fetchLiaStatus/)
  assert.match(overview, /fetchLiaHubStatus/)
  assert.match(overview, /Aggregator:/)
  assert.match(overview, /Legacy hub snapshot:/)
  assert.match(overview, /Checking a snapshot does not refresh its source/)
  assert.match(overview, /Simulation only/)
  assert.match(overview, /not realized/)
  assert.match(overview, /Last published balance/)
  assert.match(overview, /assessTelemetrySource/)
  assert.match(overview, /status\?\.mindset\?\.vellum_ts/)
  assert.match(overview, /reportedStrategy \|\| 'Unavailable — model delayed or unsourced'/)
  assert.doesNotMatch(overview, /status\?\.mindset\?\.strategy \|\| hub\?\.strategy/)
  assert.doesNotMatch(overview, /\{hub\.note\}/)
})

test('xOrus defaults to read-only analysis and keeps simulations separate', () => {
  const page = source('pages/XorusPage.tsx')
  assert.match(page, /XORUS_LIVE_TRADING/)
  assert.match(page, /n\('analysis'\)/)
  assert.match(page, /useState\(false\)/)
  assert.match(page, /aria-expanded=\{showAdvanced\}/)
  assert.match(page, /showAdvanced &&/)
  assertXorusCopy(page,"observe","xOrus observe, compare et s’abstient quand les preuves manquent. Aucun ordre n’est envoyé depuis cette page.","xOrus observes, compares and abstains when evidence is thin. This page sends no order.")
  assert.match(page, /<XorusDecisionDesk onRefresh=\{[^\n]+\}\s*\/>/)
  assert.match(page, /<XorusAssistedSwapPanel\s*\/>/)
  assert.doesNotMatch(page, /showArchive|Pack3DCockpit|Consoles LIA archivées/)
  assert.match(page, /view==='simulation'\?n\('paper'\):n\('readOnly'\)/)
  assert.match(page, /onClick=\{\(\)=>choose\('simulation'\)\}/)
  assert.match(page, /to="\/agents"/)
  assert.doesNotMatch(page, /sendTransaction\(|mintNFT\(|LIVE user-sign xPortal/)
})

test('legacy page delegates to xOrus without a second implementation', () => {
  const legacy = source('pages/LiaPage.tsx')
  assert.match(legacy, /export \{ default \} from '\.\/XorusPage'/)
  assert.doesNotMatch(legacy, /useEffect|fetch\(|sendTransaction/)
  assert.match(source('pages/XorusPage.tsx'), /function XorusPage\(/)
})
