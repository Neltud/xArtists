import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildings} from '../public/game/city-map.mjs'
import {localizedPurpose} from '../public/game/city-module-locales.mjs'
import {runInNewContext} from 'node:vm'
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

const modules=read('../src/experience/modules.ts')
const registry=read('../src/experience/publicReadiness.ts')
const pages=read('../src/experience/Pages.tsx')
const road=read('../src/experience/PublicRoadmap.tsx')
const app=read('../src/App.tsx')
const shell=read('../src/experience/Shell.tsx')
const styles=read('../src/experience/experience.css')
const orbital=read('../src/experience/OrbitalArt.tsx')
const locales=read('../src/experience/locale.ts')

test('every module has exactly one conservative editorial stage and no stage means live funds',()=>{
 const ids=[...modules.matchAll(/^\s*module\('([^']+)'/gm)].map(m=>m[1])
 const rows=[...registry.matchAll(/^\s*(?:'([^']+)'|([a-z-]+)): '(browse|preview|roadmap)',/gm)]
 const stages=new Map(rows.map(m=>[m[1]||m[2],m[3]]))
 assert.equal(ids.length,45)
 assert.equal(stages.size,ids.length)
 assert.deepEqual([...stages.keys()].sort(),[...ids].sort())
 for(const id of ['market','museum','legal','guide'])assert.equal(stages.get(id),'browse')
 for(const id of ['daily','auction','studio','gallery-builder','nft-factory','world-rights','dao','lia','lab'])assert.equal(stages.get(id),'preview')
 for(const id of ['trading','staking','liquidity','burnify'])assert.equal(stages.get(id),'roadmap')
 assert.match(registry,/Unknown modules fail towards "roadmap"/)
 assert.doesNotMatch(registry,/checkout_enabled\s*=\s*true|mint_live_enabled\s*=\s*true/)
})

test('public roadmap is routed, discoverable, translated and linked to verifiable release issues',()=>{
 assert.match(app,/path="\/roadmap" element=\{<PublicRoadmap\/>\}/)
 assert.match(app,/path="\/feuille-de-route"/)
 assert.match(shell,/to="\/guide"/)
 assert.match(pages,/to="\/roadmap"/)
 assert.match(shell,/to="\/roadmap" onClick=\{closeMobile\}/)
 assert.match(road,/publicMilestones\.map/)
 assert.match(road,/github\.com\/Neltud\/xArtists\/issues/)
 assert.match(road,/roadmapNoDate/)
 for(const key of ['stageBrowse','stagePreview','stageRoadmap','roadmapLabel','roadmapTitle','roadmapIntro','roadmapNoDate','roadmapMint','roadmapPayments','roadmapDao','roadmapBridge']){
   const match=locales.match(new RegExp('  '+key+': (\\[[^\\n]*\\]),'))
   assert.ok(match,'missing public translation: '+key)
   const row=JSON.parse(match[1])
   assert.equal(row.length,8,'incomplete translation: '+key)
 }
})

test('module pages, directory and home show readiness without claiming financial LIVE',()=>{
 assert.match(pages,/StageBadge/)
 assert.match(pages,/PUBLIC_STAGE_ORDER/ )
 assert.match(pages,/xa-directory-stage-controls/)
 assert.match(pages,/StageBadge stage=\{publicStage\(m.id\)\}/)
 assert.match(pages,/xa-home-utilities/)
 assert.match(pages,/to="\/roadmap"/)
 const home=pages.slice(pages.indexOf('export function Home()'),pages.indexOf('export function GroupPage'))
 assert.doesNotMatch(home,/sendTransaction|signTransaction|checkout_enabled|mint_live_enabled/)
})

test('CSS-3D decorative sculpture retains responsive, static and reduced-motion defaults',()=>{
 assert.doesNotMatch(pages,/<OrbitalArt\/>/)
 assert.match(pages,/xa-home-personal/)
 assert.match(orbital,/xa-orbital-panel-one/)
 assert.match(orbital,/aria-hidden="true"/)
 assert.doesNotMatch(orbital,/WebGLRenderer|Canvas|requestAnimationFrame|Math\.random|fetch\(/)
 assert.match(styles,/@keyframes xa-orbital-rotate/)
 assert.match(styles,/html\[data-motion="off"\] \.xa-orbital-axis\{animation:none\}/)
 assert.match(styles,/@media\(prefers-reduced-motion:reduce\)\{\.xa-orbital-axis\{animation:none!important\}\}/)
 assert.match(styles,/\.xa-first-art\.xa-orbital-art\{display:none\}/)
 assert.match(shell,/MOBILE_AREAS.map/)
})

test('roadmap totals use canonical size and link an inventory that includes advanced and historical routes',()=>{
 assert.match(road,/\{modules\.length\} \{c\('modules'\)\}/)
 assert.match(road,/stage=\$\{stage\}&inventory=1/)
 assert.match(pages,/params\.get\('inventory'\)==='1'/)
 assert.match(pages,/inventory\|\|isSoftLaunchVisible\(m,lab\)/)
 assert.match(pages,/\['group','area','q','stage','inventory'\]/)
 assert.match(pages,/inventory&&<p role="status">\{c\('directoryInventoryNote'\)\}/)
 const row=JSON.parse(locales.match(/  directoryInventoryNote: (\[[^\n]*\]),/)[1])
 assert.equal(row.length,8);assert.match(row[0],/Aucun accès supplémentaire/);assert.match(row[1],/No additional access/)
 assert(row.every(v=>typeof v==='string'&&v.trim().length>0))
})

test('all 45 services plus three community places describe a distinct purpose and operating limit before optional sourced context',()=>{
 const purpose=read('../src/experience/modulePurpose.ts')
 const info=read('../src/experience/ContextInformation.tsx')
 const ids=[...modules.matchAll(/^\s*module\('([^']+)'/gm)].map(m=>m[1])
 const keys=[...purpose.matchAll(/^\s*(?:'([^']+)'|([a-z-]+)):\[/gm)].map(m=>m[1]||m[2])
 assert.equal(ids.length,45);assert.equal(keys.length,48);const community=buildings.filter(b=>b.community);assert.deepEqual(community.map(b=>[b.id,b.serviceId]),[['civic-hall','guide'],['collective-gallery','museum'],['makers-house','gallery-builder']]);assert(community.every(b=>ids.includes(b.serviceId)&&!ids.includes(b.id)));assert.deepEqual(keys.sort(),[...ids,...community.map(b=>b.id)].sort());
 assert.match(info,/MODULE_PURPOSE\[id\]/);assert.match(info,/localizer\?\.localizedPurpose\(purpose,id,lang\)\?\?/)
 assert.match(info,/purpose\[fr\?0:2\]/)
 assert.match(info,/purpose\[fr\?1:3\]/)
 assert.match(info,/<details/)
 assert.match(info,/localizer\?\.localizedPlaceInfo\(info,id,lang\)\?\?\{/);assert.match(info,/href=\{localizedInfo\.source\.url\}/)
 const literal=purpose.slice(purpose.indexOf('= {')+2);const rows=runInNewContext('('+literal+')');assert.equal(Object.keys(rows).length,48);assert.equal(new Set(Object.values(rows).map(r=>r[0])).size,48);for(const id of keys){const r=rows[id];assert.equal(r.length,4);assert(r.every(v=>typeof v==='string'&&v.trim().length>0));assert.equal(localizedPurpose(r,id,'fr').purpose,r[0]);assert.equal(localizedPurpose(r,id,'fr').warning,r[1]);assert.equal(localizedPurpose(r,id,'en').purpose,r[2]);assert.equal(localizedPurpose(r,id,'en').warning,r[3]);const ar=localizedPurpose(r,id,'ar');assert(['ar','en','fr'].includes(ar.locale));assert(ar.purpose&&ar.warning);}
 assert.doesNotMatch(purpose,/fetch\(|sendTransaction\(|signTransaction\(/)
})

test('standalone gallery editor has its own city shortcut without a nested game in the framed service',()=>{
 assert.match(pages,/<ModuleJourney id=\{m.id\} fr=\{fr\}\/>/)
 const journey=read('../src/experience/ModuleJourney.tsx')
 assert.match(journey,/window\.self!==window\.top\)return null/)
 assert.match(journey,/guide\?\.current.gameHref/)
})
