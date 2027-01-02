import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assertArtMarketCopy } from './helpers/locale-display-contract.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const panel = read('../src/components/market/ArtpriceOfficialPanel.tsx')
const market = read('../src/pages/MarketplacePage.tsx')
const technicalCopy = read('../src/experience/marketTechnicalCopy.ts')
const artCopy = read('../src/experience/artMarketCopy.ts')
const rwa = read('../src/components/PhysicalWorkFlowPanel.tsx')
const tro = read('../src/pages/TroCrosschainPage.tsx')
const readme = read('../../../README.md')

test('live art market screens no longer advertise external Etsy/Shopify merchants or sales', () => {
  for (const [path,c] of [
    ['Marketplace',market],['Marketplace localized copy',artCopy],['PhysicalWork',rwa],['TRO',tro],['README',readme],
  ]) {
    assert.doesNotMatch(c, /(?:Shopify|Etsy|myshopify|etsy\.com)/i, path)
  }
  assert.match(market, /ArtpriceOfficialPanel/)
  // The RWA step now renders the real language catalogue rather than hardcoded French.
  assert.match(market, /\['02',artMarketCopy\(lang,'marketDocument'\),artMarketCopy\(lang,'marketDocumentDetails'\)\]/)
  assert.match(market, /<p[^>]*>\{step\[2\]\}<\/p>/)
  for (const [lang, expected] of [
    ['fr', /Aucune vente directe active\.$/],
    ['en', /No active direct sales\.$/],
    ['es', /No hay ventas directas activas\.$/],
    ['de', /Kein aktiver Direktverkauf\.$/],
    ['ru', /Прямые продажи не действуют\.$/],
    ['uk', /Прямі продажі не діють\.$/],
    ['zh', /直接销售尚未开放。$/],
    ['ar', /لا توجد مبيعات مباشرة فعّالة\.$/],
  ]) assertArtMarketCopy(market, 'marketDocumentDetails', expected, lang)
  assert.match(rwa, /Registre logistique actuellement indisponible/)
  assert.doesNotMatch(rwa, /fetch\(|POST|signAccessMessage|startPackPayment|createCheckoutSession/)
})

test('Artprice panel displays official publisher and official report only; no paid rows or fake price', () => {
  assert.match(panel, /fr\.artprice\.com\/artprice-news\/13751\//)
  assert.match(panel, /fr\.artprice\.com\/'/)
  assert.match(technicalCopy, /208 000 œuvres/);assert.ok(panel.includes("c('artpriceCount')"))
  assert.match(technicalCopy, /juillet 2025 à juin 2026/);assert.ok(panel.includes("c('artpriceHistorical')"))
  assert.match(panel, /le-marche-de-lart-contemporain-2026/)
  assert.match(technicalCopy, /licence officielle en attente/);assert.ok(panel.includes("c('artpricePending')"))
  assert.match(technicalCopy, /Aucune cote ou estimation publiée/);assert.ok(panel.includes("c('artpricePending')"))
  assert.match(panel, /noopener noreferrer/)
  assert.match(panel, /VITE_ACCESS_API_BASE/)
  assert.doesNotMatch(panel, /lib\/stripe|createStripeCheckoutSession/)
  assert.match(panel, /\/v1\/artprice\/status/)
  assert.doesNotMatch(panel, /\/v1\/artprice\/records/)
  assert.doesNotMatch(panel, /(?:axios|cheerio|scrape|crawl|iframe|dangerouslySetInnerHTML)/)
  assert.doesNotMatch(panel, /data:\s*\[\{.*(?:estimate|hammer_price|sale_price)/s)
})

test('Artprice and retired vendor messaging is readable in both light and dark and mobile', () => {
  for (const c of [panel,rwa]) {
    assert.match(c, /bg-white/)
    assert.match(c, /dark:bg-zinc-900/)
    assert.match(c, /dark:text-zinc-100/)
    assert.match(c, /min-h-\[44px\]/)
    assert.match(c, /text-sm leading-7/)
  }
  assert.match(panel, /role="status"/)
  assert.match(rwa, /role="status"/)
})
