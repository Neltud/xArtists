import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import {assertGenesisCopy} from './helpers/locale-display-contract.mjs'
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

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const nav=read('../src/components/intelligence/IntelligencePath.tsx')
const agents=read('../src/pages/Agents.tsx')
const lab=read('../src/pages/LabPage.tsx')
const simulation=read('../src/pages/SimulationLab.tsx')
const xorus=read('../src/pages/XorusPage.tsx')
const css=read('../src/pages/lab-page.css')
const routes=read('../src/experience/modules.ts')
const directory=read('../src/experience/Pages.tsx')

test('a single understandable journey connects xOrus, Agents and Lab',()=>{
  for(const path of ['/intelligence/xorus','/intelligence/agents','/intelligence/lab'])
    assert.ok(nav.includes("path: '"+path+"'"),path)
  assert.match(nav,/aria-current=\{selected\?'page':undefined\}/)
  for(const page of [agents,lab,xorus])assert.doesNotMatch(page,/<IntelligencePath\s*\/>/)
  assert.match(css,/\.xa-intelligence-path/)
  assert.match(css,/@media\(max-width:760px\)/)
  assert.match(routes,/import '\.\.\/pages\/lab-page\.css'/)
  assert.match(directory,/isSoftLaunchVisible\(m,lab\)/)
  assert.match(directory,/contextualModules\(modules,m.id\)/)
  assert.match(directory,/areaFor\(m.id\)/)

})

test('Agents leads with real understandable paper roles; historical NFT packs are optional',()=>{
  assertGenesisCopy(agents,'agentsTitle',/Les agents xOrus, simplement/)
  assertGenesisCopy(agents,'analyse',/Analyser les marchés/)
  assertGenesisCopy(agents,'studyDefi',/Étudier les scénarios DeFi/)
  assertGenesisCopy(agents,'risks',/Identifier les risques/)
  assertGenesisCopy(agents,'dataInternal',/Aucune vente d’analyse n’est actuellement ouverte/)
  assertGenesisCopy(agents,'dataInternal',/données collectées restent des entrées internes/)
  assertGenesisCopy(agents,'genesisCatalog',/Catalogue Genesis NFT \(distinct des agents\)/)
  assert.match(agents,/<details ref=\{genesisRef\}/)
  assert.match(agents,/\{showPacks && <div/)
  assertGenesisCopy(agents,'saleClosedShort',/vente fermée/)
  assert.doesNotMatch(agents,/PackCheckout|buyPack\(|sendTransaction\(/)
})

test('Lab offers one selected workflow with separate sculpture preview and safe deep links',()=>{
  assert.match(lab,/params\.get\('view'\) === '3d'/)
  assert.match(lab,/params\.get\('view'\) === 'simulation' \? 'simulation' : 'analysis'/)
  assert.match(lab,/aria-pressed=\{view === 'analysis'\}/)
  assert.match(lab,/view === 'analysis' \? <Analysis\/>/)
  assertXorusCopy(lab,"labAnalysisDesc","Rapport dérivé des observations horodatées, si la collecte serveur est disponible. Une source absente n’est jamais remplacée par de faux signaux.","A derived report from dated observations, if server collection is available. Missing sources are never replaced by fabricated signals.")
  assert.match(lab,/aria-pressed=\{view === 'network'\}/)
  assert.match(lab,/view === '3d' \? <SculptureTurntable\/>/)
  assert.match(lab,/to="\/studio\?mode=sculpture"/)
  assertXorusCopy(lab,"lab3dNote","La rotation locale n’est pas un maillage 3D certifié ni un mint NFT. Étapes réelles : média vérifié → IPFS confirmé → mint signé dans Studio.","Local photo rotation is neither a certified mesh nor an NFT mint. Actual path: verified media → confirmed IPFS → signed mint in Studio.")
  assert.doesNotMatch(lab,/sendTransaction|buyPack\(|mintNFT\(/)
})

test('educational simulation never invents a live stream or executes actions',()=>{
  assert.match(simulation,/100 % fictif/)
  assert.match(simulation,/Simulation locale uniquement/)
  assert.match(simulation,/type="range"/)
  assert.match(simulation,/type="radio"/)
  assert.match(simulation,/const fees=amount\*0\.0025\+0\.08/)
  assert.doesNotMatch(simulation,/setInterval|Math\.random|fetch\(|WebSocket|requestOpenConnect|buyPack\(|signWithXPortal|Stream paper|Board réel/)
})

test('xOrus defaults to analysis without mounting retired consoles',()=>{
  assert.doesNotMatch(xorus,/<IntelligencePath\s*\/>/)
  assert.match(xorus,/<XorusDecisionDesk onRefresh=\{[^\n]+\}\s*\/>/)
  assert.match(xorus,/<XorusAssistedSwapPanel\s*\/>/)
  assert.match(xorus,/XORUS_LIVE_TRADING/)
  assert.match(xorus,/showAdvanced &&/)
  assert.match(xorus,/aria-expanded=\{showAdvanced\}/)
  assertXorusCopy(xorus,"observe","xOrus observe, compare et s’abstient quand les preuves manquent. Aucun ordre n’est envoyé depuis cette page.","xOrus observes, compares and abstains when evidence is thin. This page sends no order.")
  assert.doesNotMatch(xorus,/LiaHubControlRoomLazy|Pack3DCockpit|showArchive|LIVE user-sign xPortal|sendTransaction\(/)
  assert.match(xorus,/view==='simulation'\?n\('paper'\):n\('readOnly'\)/)
})
