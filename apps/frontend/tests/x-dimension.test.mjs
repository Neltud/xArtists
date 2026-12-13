import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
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
