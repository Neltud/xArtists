import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildSync} from 'esbuild'
const r=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const {outputFiles}=buildSync({stdin:{contents:`export {copy,order,text} from './src/experience/locale';export {chromeCopy,chromeKeys,journeyTitle} from './src/experience/chromeCopy';export {universeLinks} from './src/experience/universesV3'`,resolveDir:new URL('../',import.meta.url).pathname,loader:'ts'},bundle:true,format:'esm',write:false,platform:'node'})
const {copy,order,text,chromeCopy,chromeKeys,journeyTitle,universeLinks}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
const langs=['fr','en','es','de','ru','uk','zh','ar']
const homepage=['homeGameTagline','homeGameTitle','homeGameDesc','homeEnterCity','homeOtherServices','homeDiscoverArt','homeOriginalArt','homeOriginalCollection','homeOtherArtwork','homeGalleryDesc','homeStudioDesc','homeXorusDesc','directoryInventoryNote']
test('Home and inventory have eight explicit locale values instead of a binary French-English branch',()=>{
 assert.deepEqual(order,langs)
 const src=r('src/experience/Pages.tsx'),home=src.slice(src.indexOf('export function Home(){'),src.indexOf('const LEGACY_GROUP_AREA'))
 for(const key of homepage){assert.equal(copy[key].length,8);for(const l of langs){assert.ok(text(l,key).length>3);assert.notEqual(text(l,key),key);if(l!=='en')assert.notEqual(text(l,key),text('en',key))}assert.ok(src.includes(`c('${key}')`))}
 assert.doesNotMatch(home,/\bfr\s*\?/)
 assert.equal(text('ru','homeStudioDesc'),'Подготовить и представить произведение искусства.')
 assert.equal(text('ru','homeXorusDesc'),'Читать обзоры рынка.')
 assert.doesNotMatch(home,/Prepare and present an artwork\.|Read the market observations\./)
})
test('Related module rail preserves exact original destination order and FR/EN while supporting eight languages',()=>{
 const expected={market:['/studio','/museum'],museum:['/marketplace','/create/gallery'],studio:['/nft-factory','/marketplace'],'nft-factory':['/studio','/create/gallery'],wallet:['/my-packs','/tro','/lp'],packs:['/wallet','/agents'],agents:['/my-packs','/offres'],dao:['/tro','/lp','/wallet'],tro:['/dao','/lp','/wallet'],liquidity:['/tro','/dao','/wallet'],staking:['/tro','/dao','/wallet'],daily:['/museum','/marketplace'],missing:[]}
 for(const [id,paths] of Object.entries(expected)){
  const links=universeLinks(id);assert.deepEqual(links.map(a=>a.to),paths)
  for(const a of links){assert.equal(copy[a.copyKey].length,8);assert.equal(text('fr',a.copyKey),a.fr);assert.equal(text('en',a.copyKey),a.en);for(const l of langs)assert.ok(text(l,a.copyKey).trim())}
 }
 for(const key of ['relatedActions','relatedContinue'])for(const l of langs){assert.ok(text(l,key).trim());assert.notEqual(text(l,key),key)}
 assert.match(r('src/experience/Pages.tsx'),/c\(link\.copyKey\)/)
})
test('Shared chrome has complete strings, localized title selection and an explicit source-language fallback for stale titles',()=>{
 assert.ok(chromeKeys.length>=46)
 for(const key of chromeKeys)for(const l of langs)assert.ok(chromeCopy(l,key).trim(),l+' '+key)
 for(const id of ['artiste','collectionneur','recherche','civique','media','finance','services','tech','community'])for(const l of langs){const fr=chromeCopy('fr',id),en=chromeCopy('en',id);assert.deepEqual(journeyTitle(l,id,fr,en),{text:chromeCopy(l,id),locale:l})}
 assert.deepEqual(journeyTitle('ar','finance','Source FR','Source EN'),{text:'Source EN',locale:'en'})
 assert.deepEqual(journeyTitle('fr','missing','Source FR','Source EN'),{text:'Source FR',locale:'fr'})
 assert.notEqual(chromeCopy('ru','explore3dLabel'),chromeCopy('en','explore3dLabel'))
})
