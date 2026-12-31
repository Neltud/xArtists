import {assertGenesisCopy} from './helpers/locale-display-contract.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8')

test('Genesis product pages reject mixed Whop/EUR checkout and show separate Stripe services', () => {
  const s = source('../src/pages/PackLandingPage.tsx')
  assert.doesNotMatch(s, /whop\.com\/checkout\//i)
  assert.doesNotMatch(s, /Whop|PackCheckout|PackOpenTheater|pack\.priceEur\.list/)
  assertGenesisCopy(s,'servicesOnly',/Abonnements mainstream · services seulement/)
  assertGenesisCopy(s,'mainstreamNote',/ne contiennent aucun NFT/)
  assert.match(s, /GENESIS_TARGETS_BY_ID/)
  assertGenesisCopy(s,'packStatus',/33 \/ 22 \/ 11 EGLD sont archivés/)
  assert.match(s, /target\.targetEur/)
  assertGenesisCopy(s,'targetPrice',/Relevé contrat du 08\/11/)
})

test('Public footer points to the official GitBook and dashboard avoids a false live label', () => {
  assert.match(source('../src/experience/Shell.tsx'), /https:\/\/xartists\.gitbook\.io\/xartists\//)
  assert.doesNotMatch(source('../src/command-center/DashboardSource.tsx'), /LIVE · Command/)
})

test('CSP allows the verified HTTPS Akash catalog without unsupported meta frame-ancestors', () => {
  const html = source('../index.html')
  assert.match(html, /connect-src[^"]+https:\/\/kc7hfr7tb9aqreaqtst0834c2c\.ingress\.hurricane\.akash\.pub/)
  assert.doesNotMatch(html, /frame-ancestors/)
})

test('closed commercial pack offers do not imply that the independent art marketplace is closed', () => {
 const s=source('../src/pages/CommercialLaunchPage.tsx')
 assert.match(s,/Aucun abonnement ni achat des packs Genesis n’est ouvert sur cette page/)
 assert.match(s,/No subscriptions or Genesis pack purchases are open on this page/)
 assert.match(s,/marché des œuvres déjà listées est distinct des packs Genesis/)
 assert.match(s,/to="\/explore\/market\?view=page#xa-market-live-shelf"/)
 assert.doesNotMatch(s,/No subscriptions or NFTs are for sale|Aucun abonnement ni achat NFT n’est ouvert/)
 const market=source('../src/pages/MarketplacePage.tsx')
 assert.match(market,/window.location.hash==='#xa-market-live-shelf'&&selected==='art'/)
})
