import {assertArtMarketCopy} from './helpers/locale-display-contract.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
test('market shelf describes its independent verified source and preserves transaction revalidation',()=>{
 const s=read('components/market/MarketplaceLiveShelf.tsx')
 assertArtMarketCopy(s,'verified',/Verified listings/,'en')
 assertArtMarketCopy(s,'shelfNote',/general catalogue below uses a separate inventory/,'en')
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

test('large collection workflow reaches existing local manifest planner',()=>{
 const studio=read('pages/StudioPage.tsx')
 const factory=read('pages/NftDistributorPage.tsx')
 assert.match(studio,/\/create\/nft-factory\?step=publish/)
 assert.match(factory,/params\.get\('step'\)==='publish'/)
 assert.match(factory,/<FactoryProductionDraft/)
})
test('network evidence is read only and refreshed while visible',()=>{
 const s=read('components/intelligence/XorusNetworkStatus.tsx')
 assert.match(s,/REFRESH_INTERVAL=5\*60_000/)
 assert.match(s,/document.visibilityState==='visible'/)
 assert.match(s,/p.execution_authorized!==false/)
 assert.match(read('pages/Agents.tsx'),/showNetworkEvidence&&<XorusNetworkStatus\/>/)
})

test('DAO rules disclose incompatible historical contract and unverified Solana prototype',()=>{
 const dao=read('pages/DaoPage.tsx')
 const locale=read('experience/locale.ts')
 assert.match(dao,/daoGovernanceUnavailable/)
 assert.match(dao,/daoLegacyContractWarning/)
 assert.match(dao,/daoSolanaContractWarning/)
 assert.match(locale,/legacy MultiversX code uses LP and ArtPass weights/)
 assert.match(locale,/Solana program is a local prototype/)
})

test('factory lot validates manifest before journal creation and verifies only the selected edition',()=>{
 const s=read('components/FactoryProductionDraft.tsx')
 assert.ok(s.indexOf('await parseStudioCollectionManifest(await file.text())')>0)
 assert.ok(s.indexOf('await parseStudioCollectionManifest(await file.text())')<s.indexOf('const plan=prepareFactoryMintPlan('))
 assert.match(s,/await verifyPublishedStudioEdition\(saved\.manifest,serial,\{signal:controller\.signal\}\)/)
 assert.match(s,/proofRequest\.current===controller&&!controller\.signal\.aborted/)
 assert.match(s,/proofRequest\.current\?\.abort\(\)/)
 assert.match(s,/does not cover other editions, rights or future retention/)
 assert.doesNotMatch(s,/\bsendTransaction\s*\(|\bsignTransaction\s*\(|\bpublicationVerified\s*:\s*true/)
})
