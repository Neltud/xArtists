import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
test('editorial home links to existing working routes without a duplicate wallet CTA',()=>{
 const src=read('experience/Pages.tsx'), home=src.slice(src.indexOf('export function Home'),src.indexOf('const LEGACY_GROUP_AREA'))
 for(const route of ['/explore/museum','/create/studio','/intelligence/xorus','/finance','/marketplace'])assert.ok(home.includes('to="'+route+'"'))
 assert.ok(home.includes('xa-v3-universes'));assert.ok(!home.includes('xa-home-personal'))
})
test('real xOrus components remain connected, simulation remains explicit',()=>{
 const src=read('pages/XorusPage.tsx')
 for(const name of ['LiveAssetTape','XorusDecisionDesk','XorusNetworkStatus','PaperTradingPanel'])assert.ok(src.includes('<'+name))
 assert.ok(src.includes("params.get('view')==='simulation'"))
})
test('V3 styles are imported and motion fallback exists',()=>{
 assert.ok(read('App.tsx').includes("import './experience/editorial-v3.css'"))
 const css=read('experience/editorial-v3.css')
 for(const marker of ['xa-editorial-v3','xa-v3-immersive','xa-v3-atelier','xa-v3-terminal','prefers-reduced-motion:reduce'])assert.ok(css.includes(marker))
})
