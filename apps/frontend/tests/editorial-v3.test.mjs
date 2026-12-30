import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {buildSync} from 'esbuild'
const {outputFiles}=buildSync({entryPoints:[new URL('../src/experience/locale.ts',import.meta.url).pathname],bundle:true,format:'esm',write:false,platform:'node'})
const {copy,order,text}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
test('editorial home links to existing working routes without a duplicate wallet CTA',()=>{
 const src=read('experience/Pages.tsx'), home=src.slice(src.indexOf('export function Home'),src.indexOf('const LEGACY_GROUP_AREA'))
 for(const route of ['/explore/museum','/studio','/intelligence/xorus','/finance','/marketplace'])assert.ok(home.includes('to="'+route+'"'))
 assert.ok(home.includes('xa-v3-universes'));assert.equal((home.match(/className="xa-home-personal"/g)||[]).length,1);assert.ok(home.includes('to="/wallet"'))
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

test('related actions are real registered aliases and universe assignment is presentation only',()=>{
 const s=read('experience/universesV3.ts'), routes=read('experience/modules.ts')
 for(const match of s.matchAll(/action\('([^']+)'/g)){const path=match[1];assert.ok(path==='/offres'||routes.includes("'"+path+"'"),path)}
 assert.ok(read('experience/Pages.tsx').includes('data-universe={universe}'))
 assert.doesNotMatch(s,/sendTransaction|fetch\(|localStorage|signTransaction/)
})

test('xArtists has one free alpha entry before the four worlds',()=>{
 const src=read('experience/Pages.tsx'), home=src.slice(src.indexOf('export function Home'),src.indexOf('const LEGACY_GROUP_AREA'))
 const feature=home.indexOf('className="xa-home-feature"')
 assert.ok(feature>home.indexOf('className="xa-first-hero'))
 assert.ok(feature<home.indexOf('className="xa-v3-universes"'))
 const gameLinks=[...home.matchAll(/href=\{([^{}]*'\/game\/'[^{}]*)\}/g)];assert.equal(gameLinks.length,1);assert.equal((home.match(/href="\/game\/"/g)||[]).length,0,'no duplicate locale-bypassing game link');
 const banner=home.slice(feature,home.indexOf('className="xa-first-journeys"'))
 assert.match(banner,/href=\{[^{}]*'\/game\/'[^{}]*\} className="xa-home-feature-card"/);const expr=gameLinks[0][1];for(const lang of ['fr','en','es','de','ru','uk','zh','ar']){const href=runInNewContext(expr,{lang,gameParams:new URLSearchParams()});assert.equal(href,lang==='fr'?'/game/':'/game/?lang='+lang);assert.equal(runInNewContext(expr,{lang,gameParams:new URLSearchParams('lang=fr')}),'/game/?lang='+lang)}
 assert.ok(banner.includes('xArtists · ALPHA'))
 assert.match(banner,/c\('homeGameDesc'\)/);assert.match(banner,/c\('homeEnterCity'\)/)
 assert.match(text('fr','homeGameDesc'),/sans wallet ni paiement/);assert.match(text('en','homeGameDesc'),/no wallet or payment required/)
 assert.equal(text('fr','homeEnterCity'),'Entrer dans la ville');assert.equal(text('en','homeEnterCity'),'Enter the city')
 for(const key of ['homeGameDesc','homeEnterCity']){assert.equal(copy[key].length,8);for(const l of order){assert.ok(text(l,key).trim());assert.notEqual(text(l,key),key);if(l!=='en')assert.notEqual(text(l,key),text('en',key))}}
 assert.equal((home.match(/data-world="/g)||[]).length,4)
 assert.doesNotMatch(banner,/sendTransaction|signTransaction|connectWallet|checkout/i)
 const css=read('experience/editorial-v3.css')
 assert.ok(css.includes('.xa-brand-v3 .xa-editorial-v3 .xa-home-feature-card:focus-visible'))
 assert.doesNotMatch(css,/PLACEHOLDER_CSS/)
})

test('home uses one grid and the directory exposes search before optional details',()=>{
 const src=read('experience/Pages.tsx')
 const home=src.slice(src.indexOf('export function Home'),src.indexOf('const LEGACY_GROUP_AREA'))
 assert.match(home,/href="#xa-first-what"/)
 assert.doesNotMatch(home,/xa-first-tiles/)
 const directory=src.slice(src.indexOf('export function Directory'),src.indexOf('export function ModulePage'))
 assert.ok(directory.indexOf('type="search"')<directory.indexOf('<select'))
 assert.ok(directory.indexOf('<select')<directory.indexOf('xa-directory-options'))
 assert.match(directory,/<ul className="xa-directory-list">/)
 assert.match(directory,/StageBadge stage=\{publicStage\(m.id\)\}/)
 assert.doesNotMatch(directory,/xa-directory-starters|xa-module-grid/)
})


test('one xArtists brand and canonical museum entry',()=>{
 const home=read('experience/Pages.tsx'),museum=read('pages/MuseumPage.tsx');
 assert.match(home,/c\('homeGameTagline'\)/);
 assert.equal(text('fr','homeGameTagline'),'Explore. Crée. Construis.');assert.equal(text('en','homeGameTagline'),'Explore. Create. Build.');assert.equal(copy.homeGameTagline.length,8);
 assert.match(museum,/href="\/game\/\?place=museum"/);
 assert.doesNotMatch(museum,/href="\/art-hunter\/index\.html"/);
})
