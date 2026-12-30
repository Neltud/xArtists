import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {buildSync} from 'esbuild'
const {outputFiles}=buildSync({stdin:{contents:"export {copy,order,text} from './src/experience/locale';export {chromeCopy} from './src/experience/chromeCopy'",resolveDir:new URL('../',import.meta.url).pathname,loader:'ts'},bundle:true,format:'esm',write:false,platform:'node'})
const {copy,order,text,chromeCopy}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
const source=(p)=>readFileSync(new URL('../'+p,import.meta.url))
const pub=(p)=>source('public/'+p)
const digest=b=>createHash('sha256').update(b).digest('hex')

test('desktop, mobile, game, PWA and sharing use the approved X Dimension mark',()=>{
 const stamp=JSON.parse(pub('brands/x-dimension-integrity.json'))
 for(const [name,sha] of Object.entries(stamp))assert.equal(digest(pub(name)),sha,name)
 const vector=pub('brands/xartists-dimension.svg').toString()
 const paths=[...vector.matchAll(/<path[^>]+\/>/g)].map(m=>m[0])
 assert.equal(paths.length,3)
 for(const name of ['brands/xartists-dimension-app.svg','icons/app-icon.svg','favicon.svg','offline.html']){
   assert(paths.every(path=>pub(name).toString().includes(path)),name)
 }
 const installed=JSON.parse(pub('manifest.webmanifest'))
 assert.equal(installed.id,'/')
 assert.equal(installed.start_url,'/')
 for(const item of [...installed.icons,...installed.shortcuts.flatMap(s=>s.icons)]){
   const url=new URL(item.src,'https://xartists.art')
   assert.equal(url.searchParams.get('v'),'x-dimension')
   assert(stamp[url.pathname.slice(1)],'install artwork missing from brand stamp')
 }
 assert.equal(digest(pub('xartists-logo.png')),digest(pub('icons/icon-512.png')))
 const social=pub('og-image.png')
 assert.equal(social.readUInt32BE(16),1200)
 assert.equal(social.readUInt32BE(20),630)
 const web=source('index.html').toString(),game=pub('game/index.html').toString()
 for(const html of [web,game]){
   assert.match(html,/og:image" content="https:\/\/xartists\.art\/og-image\.png\?v=x-dimension"/)
   assert.match(html,/apple-touch-icon\.png\?v=x-dimension/)
 }
 assert.match(source('src/experience/Shell.tsx').toString(),/className="xa-logo-mark" src="\/brands\/xartists-dimension\.svg"/)
 assert.match(game,/class="city-hud-brand"><img[^>]+xartists-dimension\.svg/)
 assert.doesNotMatch(pub('game/city-polish.css').toString(),/\.hud \.city-hud-brand\s*\{\s*display:none/)
})

test('single public xArtists identity and the approved bilingual tagline keep all existing entry points',()=>{
 const home=source('src/experience/Pages.tsx').toString(),shell=source('src/experience/Shell.tsx').toString(),game=pub('game/index.html').toString();
 assert.match(home,/c\('homeGameTagline'\)/);assert.equal(text('fr','homeGameTagline'),'Explore. Crée. Construis.');assert.equal(text('en','homeGameTagline'),'Explore. Create. Build.');assert.equal(copy.homeGameTagline.length,8);
 assert.match(home,/xArtists · ALPHA/);const desktop=shell.match(/className="xa-classic-city" href=\{([^{}]+)\} aria-label=\{(chromeCopy\(lang,'explore3dLabel'\))\}/);const mobile=shell.match(/className="xa-mobile-menu-group xa-mobile-start"><a href=\{([^{}]+)\} onClick=\{closeMobile\}/);assert(desktop&&mobile,'both desktop and mobile canonical game entry points');for(const lang of ['fr','en','es','de','ru','uk','zh','ar'])for(const search of ['','?lang=fr']){const ctx={lang,location:{search},URLSearchParams,chromeCopy};const expected=lang==='fr'&&!search?'/game/':'/game/?lang='+lang;assert.equal(runInNewContext(desktop[1],ctx),expected);assert.equal(runInNewContext(mobile[1],ctx),expected);assert.equal(runInNewContext(desktop[2],ctx),chromeCopy(lang,'explore3dLabel'));assert.ok(chromeCopy(lang,'explore3dLabel').includes('xArtists'));if(lang!=='en')assert.notEqual(chromeCopy(lang,'explore3dLabel'),chromeCopy('en','explore3dLabel'))}assert.equal(chromeCopy('fr','explore3dLabel'),'Explorer xArtists en 3D');assert.equal(chromeCopy('en','explore3dLabel'),'Explore xArtists in 3D');
 for(const html of [source('index.html').toString(),game]){
  assert.match(html,/<title>xArtists — Explore\. Crée\. Construis\.<\/title>/);
  assert.match(html,/og:title" content="xArtists — Explore\. Crée\. Construis\."/);
 }
 assert.match(game,/class="city-hud-brand"><img[^>]+alt=""[^>]+><span>xArtists<\/span><\/span>/);
 assert.match(game,/src="\.\/city\.mjs"/);assert.match(game,/id="serviceFrame"/);
 for(const name of ['game/index.html','game/race.html','game/arena.html','game/casino.html','game/casino-room.html','game/vault/index.html','game/journal/index.html','art-hunter/index.html']){
  assert.doesNotMatch(pub(name).toString(),/\bart hunter\b/i,name);assert.match(pub(name).toString(),/xArtists/,name);
 }
 for(const name of ['src/experience/Pages.tsx','src/experience/Shell.tsx','src/experience/ModuleJourney.tsx','src/pages/AccountPage.tsx','src/pages/LegalPage.tsx','src/pages/CreatorGalleryPage.tsx'])assert.doesNotMatch(source(name).toString(),/\bart hunter\b/i,name);
 const alias=pub('art-hunter/index.html').toString();assert.match(alias,/href="\/game\/"/);assert.match(alias,/district\.js/);
 assert.match(pub('art-hunter/district.js').toString(),/xartists\.art-hunter\.seine\.v1/);assert.match(pub('art-hunter/walls.js').toString(),/xartists\.art-hunter\.wall\.v1\./);
 const manifest=JSON.parse(pub('manifest.webmanifest'));assert.equal(manifest.name,'xArtists');assert.equal(manifest.short_name,'xArtists');assert.match(manifest.description,/Explore\. Crée\. Construis\./);assert.equal(manifest.scope,'/');
});
