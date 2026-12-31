import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as nodeModule from 'node:module'
import {fileURLToPath} from 'node:url'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
const nativeStrip = typeof nodeModule.stripTypeScriptTypes === 'function' ? nodeModule.stripTypeScriptTypes : null
const data = source => 'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
const types = nativeStrip ? data(nativeStrip(read('src/i18n/types.ts'))) : null
async function actual(name) {
  if(nativeStrip) return import(data(nativeStrip(read(name).replace("'../i18n/types'",JSON.stringify(types)))))
  const {buildSync} = await import('esbuild')
  return import(data(buildSync({entryPoints:[fileURLToPath(new URL('../'+name,import.meta.url))],bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent'}).outputFiles[0].contents))
}
const {artMarketCopy} = await actual('src/experience/artMarketCopy.ts')
const {order,text,copy} = await actual('src/experience/locale.ts')
const {LANGS} = await actual('src/i18n/types.ts')
const market = read('src/pages/MarketplacePage.tsx')
const audio = read('src/components/PlaylistPlayerModal.tsx')
const langs = ['fr','en','es','de','ru','uk','zh','ar']
const marketKeys = ['marketRwaProvenance','marketWalletContractNotice','marketPhysicalHeading','marketPhysicalSteps','marketCertify','marketCertifyDetails','marketDocument','marketDocumentDetails','marketAttest','marketAttestDetails','marketPhysicalNotice','marketRegisterWork']
const audioKeys = ['musicProviderLabel','musicNelsonPlaylist','musicAmbientPlaylist','musicHidePlayer','musicPlaybackHelp','musicStop','musicOpenProvider','musicShowActive','musicActivateNelson','musicActivate']
const script = {ru:/\p{Script=Cyrillic}/u,uk:/\p{Script=Cyrillic}/u,zh:/\p{Script=Han}/u,ar:/\p{Script=Arabic}/u}
test('Both catalogues agree on the language order',()=>{
  assert.deepEqual(order,langs)
  assert.deepEqual(LANGS.map(v=>v.id),langs)
})
for(const lang of langs) {
 test('Marketplace footer and physical-art copy is localized: '+lang,()=>{
  for(const key of marketKeys) {
   const value=artMarketCopy(lang,key)
   assert.ok(value.trim(),key)
   assert.ok(market.includes("artMarketCopy(lang,'"+key+"')"),key)
   if(lang!=='fr') assert.notEqual(value,artMarketCopy('fr',key),key)
   if(script[lang]) assert.match(value,script[lang],key)
  }
  assert.equal(artMarketCopy(lang,'museum'),['Musée','Museum','Museo','Museum','Музей','Музей','博物馆','متحف'][langs.indexOf(lang)])
  assert.equal(text(lang,'auction'),['Enchères','Auctions','Subastas','Auktionen','Аукционы','Аукціони','拍卖','المزادات'][langs.indexOf(lang)])
 })
 test('Audio launcher, dialog and controls are localized: '+lang,()=>{
  for(const key of audioKeys) {
   const row=copy[key]
   assert.equal(row.length,8,key)
   const value=text(lang,key)
   assert.equal(value,row[langs.indexOf(lang)],key)
   assert.ok(value.trim()&&audio.includes("'"+key+"'"),key)
   if(lang!=='fr' && key!=='musicNelsonPlaylist') assert.notEqual(value,text('fr',key),key)
   if(script[lang]) assert.match(value,script[lang],key)
   if(['musicProviderLabel','musicPlaybackHelp','musicOpenProvider'].includes(key)) {
    assert.equal(value.split('{provider}').length,2,key)
   }
  }
  assert.match(text(lang,'musicActivateNelson'),/Nelson Tuduri/)
 })
}
test('Observed Russian residuals are replaced with actual Russian catalogue values',()=>{
 assert.equal(artMarketCopy('ru','museum'),'Музей')
 assert.equal(text('ru','auction'),'Аукционы')
 assert.equal(artMarketCopy('ru','marketWalletContractNotice'),'xArtists · Покупка только после проверки кошелька и контракта')
 assert.equal(text('ru','musicActivateNelson'),'Включить инструментальную музыку Nelson Tuduri')
 assert.match(market,/<Link to="\/museum"[^>]*>\{artMarketCopy\(lang,'museum'\)\}/)
 assert.match(market,/<Link to="\/auction"[^>]*>\{c\('auction'\)\}/)
 assert.doesNotMatch(market,/>Musée</)
 assert.doesNotMatch(market,/>Enchères</)
 assert.doesNotMatch(market,/Aucun achat sans contrôle wallet\/contrat/)
 assert.match(audio,/aria-label=\{text\(lang, enabled \? 'musicShowActive' : isNelsonPlaylist \? 'musicActivateNelson' : 'musicActivate'\)\}/)
})
test('Keep names, routes, safety notices and voluntary audio interaction',()=>{
 assert.match(market,/<Link to="\/studio"[^>]*>Creator Studio</)
 assert.match(market,/<Link to="\/marketplace\?tab=opensea"[^>]*>OpenSea · Solana</)
 assert.match(market,/<Link to="\/rwa"[^>]*>\{artMarketCopy\(lang,'marketRwaProvenance'\)\}/)
 assert.match(market,/c\(live\?'marketStatusLive':'marketStatusOff'\)/)
 assert.match(artMarketCopy('en','marketPhysicalNotice'),/No third-party merchant or external payment/)
 assert.match(artMarketCopy('en','marketPhysicalNotice'),/legally distinct/)
 assert.match(artMarketCopy('en','marketDocumentDetails'),/No active direct sales/)
 assert.match(audio,/const \[enabled, setEnabled\] = useState\(isMusicEnabled\)/)
 assert.match(audio,/const show = \(\) => \{\s+if \(!enabled\) setMusicEnabled\(true\)\s+setVisible\(true\)/)
 assert.match(audio,/const stop = \(\) => \{\s+setMusicEnabled\(false\)\s+setVisible\(false\)/)
 assert.match(audio,/\{enabled && \(/)
 assert.match(audio,/src=\{buildEmbedSrc\(cfg, true\)\}/)
 assert.match(audio,/onClick=\{\(\) => setVisible\(false\)\}/)
 assert.match(audio,/aria-label=\{playlistLabel\}/)
 assert.match(audio,/title=\{playlistLabel\}/)
})

test('The app passes the active provider locale to the persistent player',()=>{
 const app=read('src/App.tsx')
 const root=read('src/DappRoot.tsx')
 assert.match(app,/const \{lang\}=useI18n\(\)/)
 assert.match(app,/<PlaylistPlayerModal lang=\{lang\}\/>/)
 assert.match(root,/<I18nProvider>.*<App\/>.*<\/I18nProvider>/)
 assert.match(audio,/PlaylistPlayerModal\(\{ lang = 'fr' \}: \{ lang\?: Lang \}\)/)
 assert.doesNotMatch(audio,/I18nContext|phraseRuntime/)
})
