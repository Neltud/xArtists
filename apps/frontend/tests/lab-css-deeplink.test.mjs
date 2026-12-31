import test from 'node:test'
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

const modules=readFileSync(new URL('../src/experience/modules.ts',import.meta.url),'utf8')
const page=readFileSync(new URL('../src/pages/LabPage.tsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../src/pages/lab-page.css',import.meta.url),'utf8')

test('Lab stylesheet is bundled before lazy JS resolution for /lab direct links',()=>{
  assert.match(modules,/^import '\.\.\/pages\/lab-page\.css'$/m)
  assert.match(modules,/module\('lab','\/intelligence\/lab',\['\/lab','\/labo'\]/)
  assert.doesNotMatch(page,/import ['"]\.\/lab-page\.css['"]/)
  assert.match(page,/const Network = lazy\(\(\) => import\('\.\/EntityMap'\)\)/)
  assert.match(css,/\.xa-lab/)
  assert.match(css,/\.xa-lab-switch/)
})
test('Lab exposes paper-only sculpture turntable and simulations and offers a user-controlled view switch',()=>{
  assertXorusCopy(page,"lab3dNote","La rotation locale n’est pas un maillage 3D certifié ni un mint NFT. Étapes réelles : média vérifié → IPFS confirmé → mint signé dans Studio.","Local photo rotation is neither a certified mesh nor an NFT mint. Actual path: verified media → confirmed IPFS → signed mint in Studio.")
  assert.match(page,/view === 'analysis' \? <Analysis\/> : view === '3d' \? <SculptureTurntable\/> : view === 'network' \? <Network\/> : <Simulation\/>/)
  assert.match(page,/const Analysis = lazy\(\(\) => import\('\.\.\/components\/intelligence\/XorusDecisionDesk'\)\)/)
  assert.match(page,/params\.get\('view'\) === 'simulation' \? 'simulation' : 'analysis'/)
  assert.match(page,/aria-pressed=\{view === 'network'\}/)
  assert.match(page,/setParams\(updated\)/)
  assert.doesNotMatch(page,/sendTransaction|signWithXPortal|buyPack|dispatchMintSculpture/)
})
