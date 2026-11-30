import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
test('market shelf describes its independent verified source and preserves transaction revalidation',()=>{
 const s=read('components/market/MarketplaceLiveShelf.tsx')
 assert.match(s,/Verified listings/)
 assert.match(s,/general catalogue below uses a separate inventory/)
 assert.match(s,/await readVerifiedListing\(quote.listingId\)/)
 assert.match(s,/fresh.priceAtomic!==quote.priceAtomic/)
 assert.doesNotMatch(s,/Available now/)
})
test('command display never promotes app mode to proof of execution',()=>{
 const s=read('command-center/DashboardSource.tsx')
 assert.match(s,/Command · read only/)
 assert.doesNotMatch(s,/getAppMode|String\(mode\)/)
 assert.doesNotMatch(read('command-center/ProjectionBridge.tsx'),/LIVE · COMMAND CENTER/)
})
test('artwork certification uses explicit physical artwork terminology',()=>{
 const s=read('i18n/auditKeys.ts')
 assert.match(s,/'cert.kicker': 'Œuvre physique et NFT · Préparation'/)
 assert.match(s,/'cert.kicker': 'Physical artwork and NFT · Preparation'/)
 assert.doesNotMatch(read('pages/StudioPage.tsx'),/PHYGITAL_REEVAL/)
})
