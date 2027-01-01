import { test, expect } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const BASE = ''
function contrastRatio(foreground: string, background: string): number {
  const luminance = (color: string) => {
    const rgb = color.replace(/^rgba?\(/, '').split(',').slice(0, 3).map(channel => Number.parseFloat(channel.trim()))
    const linear = rgb.map(n => {
      const channel = n / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
  }
  const a = luminance(foreground), b = luminance(background)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
mkdirSync('artifacts/ux-mobile', { recursive: true })

async function visit(page: import('@playwright/test').Page, path: string) {
  // Editorial assertions deliberately exercise the explicit accessible classic view.
  const url=new URL(path,'https://local.invalid');if(url.pathname==='/'&&!url.searchParams.has('view'))url.searchParams.set('view','page')
  await page.goto(BASE + url.pathname+url.search+url.hash, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#root')).toBeVisible()
}

test.describe('xArtists public accessibility, local built frontend only', () => {

  for(const width of [390,1440]){
    test(`owned NFT #75 at ${width}px: search, price reset and unsigned preparation`,async({page})=>{
      const address='erd1'+'q'.repeat(58)
      const rows=Array.from({length:100},(_,i)=>{
        const nonce=i+1,hex=nonce.toString(16).padStart(2,'0')
        return {identifier:'ART-abcdef-'+hex,collection:'ART-abcdef',nonce,
          name:'Sculpture '+String(nonce).padStart(3,'0'),balance:'1',type:'NonFungibleESDT',
          uris:['ipfs://Qm'+'a'.repeat(44)]}
      })
      let transactions=0,ownershipReads=0
      page.on('request',request=>{
        if(request.method()==='POST'&&/\/transactions(?:\?|$)/.test(request.url()))transactions++
      })
      await page.addInitScript(address=>localStorage.setItem('xartists_wallet',JSON.stringify({
        connected:true,address,method:'paste_readonly',
      })),address)
      await page.route('https://api.multiversx.com/**',route=>{
        const url=new URL(route.request().url()),base='/accounts/'+address
        const headers={'access-control-allow-origin':'*'}
        if(url.pathname===base+'/nfts')return route.fulfill({headers,json:rows})
        if(url.pathname===base+'/tokens')return route.fulfill({headers,json:[]})
        if(url.pathname===base)return route.fulfill({headers,json:{balance:'1000000000000000000',nonce:0}})
        if(url.pathname.startsWith(base+'/nfts/'))ownershipReads++
        return route.fulfill({status:503,headers,json:{error:'fixture_unavailable'}})
      })
      await page.setViewportSize({width,height:900})
      await visit(page,'/marketplace/?lang=fr')
      // The legacy alias resolves asynchronously after the dApp entry loads.
      // Measure the exact canonical route before testing the same-document CTA.
      await expect(page).toHaveURL(/\/explore\/market\?lang=fr$/)
      // The public CTA must reveal the seller section on the existing document.
      const currentUrl=page.url()
      await page.evaluate(()=>document.documentElement.dataset.listingProbe='same-document')
      await page.getByRole('button',{name:/Mettre un NFT en vente/}).click()
      const seller=page.locator('#xa-market-sell')
      await expect(seller).toBeVisible()
      await expect(seller).toBeFocused()
      await expect(page.locator('html')).toHaveAttribute('data-listing-probe','same-document')
      expect(page.url()).toBe(currentUrl)
      const search=seller.locator('#xa-owned-nft-search')
      await expect(seller.getByRole('button',{name:'Préparer la mise en vente',exact:true})).toHaveCount(48)
      await search.fill('Sculpture 075')
      await expect(seller.getByRole('button',{name:'Préparer la mise en vente',exact:true})).toHaveCount(1)
      await seller.getByRole('button',{name:'Préparer la mise en vente',exact:true}).click()
      let dialog=page.getByRole('dialog',{name:'Sculpture 075'})
      await expect(dialog).toBeVisible()
      const price=dialog.getByPlaceholder('Saisir un prix en EGLD')
      await expect(price).toHaveValue('')
      await price.fill('1.25')
      await expect(dialog.getByRole('button',{name:'Vérifier frais et royalties'})).toBeDisabled()
      await page.screenshot({animations:'disabled',path:`artifacts/ux-mobile/owned-nft-75-${width}.png`})
      await dialog.getByRole('button',{name:'Annuler',exact:true}).click()
      await search.fill('Sculpture 076')
      await seller.getByRole('button',{name:'Préparer la mise en vente',exact:true}).click()
      dialog=page.getByRole('dialog',{name:'Sculpture 076'})
      await expect(dialog.getByPlaceholder('Saisir un prix en EGLD')).toHaveValue('')
      await expect(dialog.getByRole('button',{name:'Vérifier frais et royalties'})).toBeDisabled()
      expect(transactions).toBe(0)
      expect(ownershipReads).toBe(0)

      await visit(page,'/marketplace/?lang=fr&list=ART-abcdef-4b')
      dialog=page.getByRole('dialog',{name:'Sculpture 075'})
      await expect(dialog).toBeVisible()
      await expect(dialog.getByPlaceholder('Saisir un prix en EGLD')).toHaveValue('')
      await expect(dialog.getByRole('button',{name:'Vérifier frais et royalties'})).toBeDisabled()
      await dialog.getByRole('button',{name:'Annuler',exact:true}).click()
      await expect(page.getByRole('dialog',{name:'Sculpture 075'})).toHaveCount(0)
      expect(transactions).toBe(0)
      expect(ownershipReads).toBe(0)

      await visit(page,'/wallet/?lang=fr&network=multiversx&tab=nft')
      const card=page.locator('.xa-wallet-nfts article').filter({hasText:'Sculpture 001'})
      await expect(card).toBeVisible()
      const walletUrl=page.url()
      await page.evaluate(()=>document.documentElement.dataset.listingProbe='wallet-document')
      await card.getByRole('button',{name:'Mettre en vente',exact:true}).click()
      dialog=page.getByRole('dialog',{name:'Sculpture 001'})
      await expect(dialog).toBeVisible()
      await expect(dialog.getByPlaceholder('Saisir un prix en EGLD')).toHaveValue('')
      await expect(dialog.getByRole('button',{name:'Vérifier frais et royalties'})).toBeDisabled()
      await expect(page.locator('html')).toHaveAttribute('data-listing-probe','wallet-document')
      expect(page.url()).toBe(walletUrl)
      await dialog.getByRole('button',{name:'Annuler',exact:true}).click()
      await expect(dialog).toHaveCount(0)
      expect(transactions).toBe(0)
      expect(ownershipReads).toBe(0)
    })
  }

  test('home artwork polish respects reduced motion and keyboard focus', async ({page})=>{
    await page.setViewportSize({width:1280,height:900})
    await page.emulateMedia({reducedMotion:'reduce'})
    await visit(page,'/?lang=fr')
    const artwork=page.locator('.xa-home-artwork').first()
    await expect(artwork).toBeVisible()
    await artwork.hover()
    expect(await artwork.evaluate(el=>getComputedStyle(el).transform)).toBe('none')
    expect(await artwork.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s')
    await artwork.focus()
    await expect(artwork).toBeFocused()
    expect(await artwork.evaluate(el=>parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThanOrEqual(2)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
  })

  test('market breadth counts only valid observations and stays within mobile viewport',async({page})=>{
    await page.setViewportSize({width:360,height:844})
    await page.route('https://api.coingecko.com/api/v3/simple/price?**',route=>route.fulfill({
      headers:{'access-control-allow-origin':'*'},
      json:{
        bitcoin:{usd:60000,usd_24h_change:1,last_updated_at:Math.floor(Date.now()/1000)},
        ethereum:{usd:1700,usd_24h_change:-2,last_updated_at:Math.floor(Date.now()/1000)},
        solana:{usd:72,usd_24h_change:0,last_updated_at:Math.floor(Date.now()/1000)},
        'elrond-erd-2':{usd:2,usd_24h_change:3,last_updated_at:Math.floor(Date.now()/1000)-3600}
      }
    }))
    await page.route('https://api.frankfurter.dev/**',route=>route.fulfill({status:503,headers:{'access-control-allow-origin':'*'}}))
    await page.route('https://api.gold-api.com/**',route=>route.fulfill({status:503,headers:{'access-control-allow-origin':'*'}}))
    await visit(page,'/intelligence/xorus/?lang=fr')
    const tape=page.getByTestId('market-quotes-first')
    await expect(tape.getByTestId('xorus-market-coverage')).toContainText('3 / 15')
    await expect(tape.locator('.xa-market-breadth-legend')).toContainText('1 en hausse')
    await expect(tape.locator('.xa-market-breadth-legend')).toContainText('1 en baisse')
    await expect(tape.locator('.xa-market-breadth-legend')).toContainText('1 stables')
    await expect(tape.locator('.xa-market-quote-grid article').filter({hasText:'EGLD'})).toContainText('Indisponible')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
  })

  for(const [lang,width] of [['fr',390],['en',1440]] as const){
    test(`xOrus analysis product at ${width}px: derived findings and source outage (${lang})`,async({page})=>{
      await page.setViewportSize({width,height:900})
      await page.route(/^https:\/\/api\.frankfurter\.dev\/v1\/latest\?/,route=>route.fulfill({
        headers:{'access-control-allow-origin':'*'},
        json:{base:'USD',date:new Date().toISOString().slice(0,10),rates:{EUR:0.9125,GBP:0.7654,CHF:0.8345,JPY:159.54}},
      }))
      const report=JSON.parse(readFileSync(new URL('../apps/frontend/public/data/xorus_analysis_preview.json',import.meta.url),'utf8'))
      // Deliberately unverified paper fixture, never a live provider assertion.
      report.coverage.signals_analyzed=1
      report.coverage.families_analyzed=1
      report.agents[1].status='paper_unverified'
      report.agents[1].families[0]={family:'price',signals_analyzed:1,reading:'negative'}
      report.provider_payload='private-provider-response-do-not-render'
      let unavailable=false
      await page.route('**/data/xorus_analysis_preview.json',route=>unavailable
        ?route.fulfill({status:503,body:'unavailable'})
        :route.fulfill({json:report}))
      await page.route('https://api.multiversx.com/economics*',route=>{
        // A hung optional quote must not hold back the analysis report.
        if(lang==='fr'&&!unavailable)return
        return route.fulfill({status:503,body:'unavailable'})
      })
      // This fixture verifies the classic quote tape, not the quote-free 3D experience.
      await visit(page,`/intelligence/xorus/?lang=${lang}&view=page`)
      const quotes=page.getByTestId('market-quotes-first')
      await expect(quotes).toBeVisible()
      await expect(quotes.getByRole('heading',{name:lang==='fr'?'Cours des marchés':'Market prices'})).toBeVisible()
      await expect(quotes.getByRole('article').filter({hasText:'USD/EUR'})).toContainText(lang==='fr'?'0,9125':'0.9125')
      expect(await quotes.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('[data-testid="xorus-decision-desk"]')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true)
      const analysis=page.getByTestId('xorus-analysis-report')
      await expect(analysis).toContainText(lang==='fr'?'Les données collectées servent d’entrées internes':'Collected data are internal inputs')
      await expect(analysis).toContainText(lang==='fr'?'Hypothèses paper uniquement':'Paper hypotheses only')
      await analysis.locator('summary').click()
      await expect(analysis).toContainText(lang==='fr'?'lecture négative':'negative reading')
      await expect(analysis).toContainText(lang==='fr'?'Analyse indisponible':'Analysis unavailable')
      await expect(page.getByTestId('xorus-decision-desk')).toContainText(lang==='fr'?'aucun ordre autorisé':'no order authorized')
      await expect(analysis).not.toContainText('private-provider-response-do-not-render')
      if(lang==='fr')await expect(page.getByRole('button',{name:'Actualiser les sources'})).toBeDisabled()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
      await page.screenshot({animations:'disabled',path:`artifacts/ux-mobile/xorus-analysis-${lang}-${width}.png`})
      unavailable=true
      await expect(page.getByRole('button',{name:lang==='fr'?'Actualiser les sources':'Check sources'})).toBeEnabled()
      await page.getByRole('button',{name:lang==='fr'?'Actualiser les sources':'Check sources'}).click()
      await expect(page.getByRole('button',{name:lang==='fr'?'Actualiser les sources':'Check sources'})).toBeEnabled()
      await expect(analysis).toContainText(lang==='fr'?'Rapport indisponible ou non conforme':'Report unavailable or invalid')
      await expect(analysis).not.toContainText(lang==='fr'?'lecture négative':'negative reading')
    })
  }

  for (const width of [360, 390, 430]) {
    test(`marketplace at ${width}px: artwork-first grid stays readable without wallet`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await visit(page, '/marketplace/?lang=fr')
      await expect(page.locator('.xa-market-depth')).not.toHaveAttribute('open','')
      await page.locator('.xa-market-depth > summary').click()
      // The artwork catalog replaces the marketing hero on the marketplace tab.
      await expect(page.locator('.xa-marketplace-hero')).toHaveCount(0)
      const title = page.locator('.xa-market-grid__heading h2')
      await expect(title).toHaveText('Œuvres à découvrir')
      const firstCard = page.locator('.xa-market-grid__card').first()
      // A marketplace with no verified inventory must render an honest empty state.
      // Never force unminted Drive originals into the grid just to satisfy this test.
      if (await firstCard.isVisible()) {
        const colors = await firstCard.evaluate(el => ({
          background: getComputedStyle(el).backgroundColor,
          title: getComputedStyle(el.querySelector('h3')!).color,
        }))
        expect(contrastRatio(colors.title, colors.background), 'market card title contrast').toBeGreaterThanOrEqual(4.5)
      } else {
        await expect(page.locator('.xa-market-grid__empty')).toBeVisible()
      }
      await expect(page.locator('.xa-market-grid').getByRole('searchbox')).toBeVisible()
      const categories = page.locator('.xa-marketplace-category')
      await expect(categories).toHaveCount(3)
      const navigationDisplay = await page.locator('.xa-marketplace-categories__grid').evaluate(el =>
        getComputedStyle(el).display)
      expect(navigationDisplay, 'compact horizontally scrolling marketplace categories').toBe('flex')
      await expect(page.locator('.xa-market-grid__drive-mint a')).toHaveAttribute('href', /studio/)
      await expect(page.locator('.xa-market-grid img[src*="/art/drive/"]')).toHaveCount(0)
      await expect(page.locator('.xa-market-tech').first()).not.toHaveAttribute('open', '')
      const grid = page.locator('.xa-market-grid__cards')
      if (await grid.isVisible()) {
        const columns = await grid.evaluate(el =>
          getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)
        expect(columns, 'two NFT columns on mobile').toBe(2)
      } else {
        await expect(page.locator('.xa-market-grid__empty')).toBeVisible()
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, `Marketplace horizontal overflow at ${width}px`).toBeLessThanOrEqual(12)
      await page.screenshot({ animations: 'disabled', path: `artifacts/ux-mobile/marketplace-editorial-${width}.png` })
      await categories.nth(1).click()
      await expect(page).toHaveURL(/tab=rwa/)
    })
  }

  test('NFT catalogue filters work without a wallet or pretending Drive originals are tokens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/marketplace/?lang=fr')
    await page.locator('.xa-market-depth > summary').click()
    const gallery = page.locator('.xa-market-grid')
    await expect(gallery.getByRole('heading', { name: 'Œuvres à découvrir' })).toBeVisible()
    await expect(gallery.locator('.xa-market-grid__drive-mint a[href*="/studio"]')).toBeVisible()
    await expect(gallery.locator('img[src*="/art/drive/"]')).toHaveCount(0)
    await expect(gallery.getByRole('button', { name: 'Atelier xArtists' })).toHaveCount(0)
    await expect(gallery.getByRole('button', { name: 'NFT MultiversX' })).toBeVisible()
    await expect(gallery.getByRole('button', { name: 'Index externe' })).toBeVisible()
    await expect(gallery.getByRole('button', { name: /Acheter|Buy now|Enchérir/i })).toHaveCount(0)
    await gallery.getByRole('searchbox').fill('original-drive-not-minted')
    await expect(gallery.locator('.xa-market-grid__card')).toHaveCount(0)
    await gallery.getByRole('searchbox').fill('')
    await gallery.getByRole('button', { name: 'NFT MultiversX' }).click()
    await expect(gallery.getByRole('button', { name: 'NFT MultiversX' })).toHaveAttribute('aria-pressed','true')
    await gallery.getByRole('button', { name: 'Tout voir' }).click()
  })

  for (const [width, expectedColumns] of [[768, 3], [1440, 4]] as const) {
    test(`NFT catalog at ${width}px is responsive even when the chain index is empty`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await visit(page, '/marketplace/?lang=fr')
      await page.locator('.xa-market-depth > summary').click()
      const cards = page.locator('.xa-market-grid__cards')
      await expect(page.locator('.xa-market-grid')).toBeVisible()
      await expect(page.locator('.xa-market-grid img[src*="/art/drive/"]')).toHaveCount(0)
      if (await cards.isVisible()) {
        const columns = await cards.evaluate(el =>
          getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)
        expect(columns, 'responsive NFT grid columns').toBe(expectedColumns)
      } else {
        await expect(page.locator('.xa-market-grid__empty')).toBeVisible()
      }
      await expect(page.locator('.xa-marketplace-hero')).toHaveCount(0)
    })
  }

  test('marketplace visitor entry respects all eight selected languages', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const cases: Array<[string,string,string]> = [
      ['fr','Œuvres à découvrir','Art numérique'],
      ['en','Explore artworks','Digital art'],
      ['es','Explorar obras','Arte digital'],
      ['de','Kunstwerke entdecken','Digitale Kunst'],
      ['ru','Открыть работы','Цифровое искусство'],
      ['uk','Відкрити роботи','Цифрове мистецтво'],
      ['zh','探索艺术作品','数字艺术'],
      ['ar','استكشف الأعمال','الفن الرقمي'],
    ]
    for (const [lang, title, category] of cases) {
      await visit(page, '/marketplace/?lang=' + lang)
      await page.locator('.xa-market-depth > summary').click()
      await expect(page.locator('.xa-market-grid__heading h2')).toContainText(title)
      const tabs = page.locator('.xa-marketplace-category')
      await expect(tabs).toHaveCount(3)
      await expect(tabs.first()).toContainText(category)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('html')).toHaveAttribute('dir', lang==='ar'?'rtl':'ltr')
      await expect(page.locator('.xa-marketplace-status')).toBeVisible()
      const overflow=await page.evaluate(() => document.documentElement.scrollWidth-innerWidth)
      expect(overflow, 'Localized marketplace overflow for '+lang).toBeLessThanOrEqual(12)
    }
  })

  for (const width of [390, 1440]) {
    test('NFT Factory guided flow at '+width+'px: create, verify and publish remain clear', async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await visit(page, '/create/nft-factory')
      const factory = page.locator('[data-testid="nft-factory-paper"]')
      await expect(factory).toBeVisible()
      const steps = page.getByRole('navigation', { name: 'Étapes de création NFT' })
      await expect(steps.getByRole('button')).toHaveCount(3)
      await expect(steps.getByRole('button', { name: /1\. Créer/ })).toHaveAttribute('aria-current', 'step')
      await expect(page.getByRole('heading', { name: '1. Imaginez votre collection' })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Déclaration des droits' })).toHaveCount(0)
      await expect(page.getByText('Réglages avancés (agents, paramètres, devis simulé)')).toBeVisible()
      await expect(page.getByRole('button', { name: /Payer et générer/ })).toHaveCount(0)
      await steps.getByRole('button', { name: /2\. Vérifier/ }).click()
      await expect(page.getByRole('heading', { name: '2. Vérifiez votre œuvre' })).toBeVisible()
      await expect(page.getByRole('checkbox', { name: /Je confirme disposer des droits/ })).toBeVisible()
      await expect(page.getByLabel(/Votre photo, vidéo ou sculpture 3D/)).toBeVisible()
      await expect(page.getByRole('button', { name: 'Vérifier mon fichier' })).toBeDisabled()
      await steps.getByRole('button', { name: /3\. Publier/ }).click()
      await expect(page.getByRole('heading', { name: '3. Préparez votre publication' })).toBeVisible()
      await expect(page.getByText(/Publication non disponible ici/)).toBeVisible()
      await expect(page.getByRole('link', { name: 'Poursuivre dans Creator Studio' })).toBeVisible()
      await expect(page.getByRole('button', { name: /Déployer mon SC/ })).toHaveCount(0)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, 'NFT Factory overflow at '+width+'px').toBeLessThanOrEqual(12)
      await page.screenshot({ animations: 'disabled', path: 'artifacts/ux-mobile/nft-factory-publish-'+width+'.png' })
    })
  }

  for (const width of [390, 1440]) {
    test(`optional TRO and RWA detail opens by keyboard at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await visit(page, '/finance/tro/sale/?lang=fr')
      const roadmap = page.locator('#tro-roadmap-details-trigger')
      const summary = roadmap.locator(':scope > summary')
      await expect(roadmap).not.toHaveAttribute('open', '')
      await expect(page.locator('.tro-portal__availability')).toHaveText('Bridge et vente directe fermés')
      await expect(page.getByRole('button', { name: /bridge|acheter|déposer/i })).toHaveCount(0)
      await summary.press('Enter')
      await expect(roadmap).toHaveAttribute('open', '')
      await expect(page.locator('#tro-transparency')).toBeVisible()
      await expect(page.locator('#tro-transparency')).toContainText('Aucun achat, transfert ou dépôt')
      await summary.press('Space')
      await expect(page.locator('#tro-transparency')).toBeHidden()

      await visit(page, '/explore/rwa/')
      await expect(page.locator('.rwa-public__card')).toHaveCount(3)
      await expect(page.locator('#rwa-study-0')).toBeHidden()
      await expect(page.getByText(/Garde physique : non vérifiée/).first()).toBeVisible()
      await page.locator('#rwa-study-0-trigger').click()
      await expect(page.getByText(/Valeur fictive indicative/).first()).toBeVisible()
      const preparation = page.locator('#rwa-preparation-trigger')
      await preparation.click()
      const title = page.locator('#rwa-preparation input:not([type="file"])').first()
      await title.fill('Étude locale de vérification')
      await preparation.click()
      await preparation.click()
      await expect(title).toHaveValue('Étude locale de vérification')
      await page.screenshot({ animations: 'disabled', fullPage: true, path: `artifacts/ux-mobile/rwa-details-${width}.png` })
    })
  }
  for (const width of [360, 390, 430]) {
    test(`mobile ${width}px: no auto-WebGL and five discover-first mobile destinations`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await visit(page, '/')
      await expect(page.locator('.xa-mobile-dock')).toBeVisible()
      await expect(page.locator('.xa-mobile-dock a')).toHaveCount(5)
      await expect(page.locator('.xa-first-hero')).toBeVisible()
      await expect(page.locator('.xa-v3-universes .xa-v3-world')).toHaveCount(4)
      await expect(page.locator('.xa-first-hero canvas')).toHaveCount(0)
      for (const path of ['/marketplace', '/studio', '/intelligence/xorus', '/finance', '/wallet']) {
        await expect(page.locator(`.xa-mobile-dock a[href*="${path}"]`)).toHaveCount(1)
      }
      const menu = page.locator('.xa-mobile-trigger')
      await menu.click()
      await page.locator('.xa-mobile-advanced summary').click()
      await expect(page.locator('.xa-mobile-menu a[href*="/explore/auction"]')).toBeVisible()
      await expect(page.locator('.xa-mobile-menu a[href*="/finance/governance"]')).toBeVisible()
      await expect(page.locator('.xa-mobile-menu a[href*="/create/world-rights"]')).toBeVisible()
      await page.keyboard.press('Escape')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, `Home horizontal overflow at ${width}px: ${overflow}px`).toBeLessThanOrEqual(12)
      await page.screenshot({ animations: 'disabled', path: `artifacts/ux-mobile/home-${width}.png` })
    })
  }

  for (const width of [360, 390, 430]) {
    test(`museum at ${width}px: modes are clear, keyboard-accessible and do not overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await visit(page, '/museum')
      const museum = page.locator('.xa-museum-page')
      await expect(museum).toBeVisible()
      const modes = page.getByRole('group', { name: 'Parcours du musée' })
      const buttons = modes.getByRole('button')
      await expect(buttons).toHaveCount(5)
      await expect(buttons.first()).toHaveAttribute('aria-pressed', 'true')
      const touchHeight = await buttons.first().evaluate(el => el.getBoundingClientRect().height)
      expect(touchHeight, 'museum mode control must be at least 44px high').toBeGreaterThanOrEqual(44)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `museum overflow at ${width}px`).toBeLessThanOrEqual(12)
      await page.screenshot({ animations: 'disabled', path: `artifacts/ux-mobile/museum-${width}.png` })
      const scene = page.locator('.xa-museum-stage, .xa-museum-page [role="application"]').first()
      await expect(page.locator('.xa-art-world-stage')).toBeVisible()
      expect(await page.locator('.xa-art-world-stage').evaluate(el=>Boolean(el.compareDocumentPosition(document.getElementById('museum-visit')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true)
      await expect(scene).toBeAttached({ timeout: 20000 })
      await scene.scrollIntoViewIfNeeded()
      await page.screenshot({ animations: 'disabled', path: `artifacts/ux-mobile/museum-stage-${width}.png` })
      const webglButton = scene.locator('.xa-museum-hud-actions button').first()
      if (await webglButton.count()) {
        const height = await webglButton.evaluate(el => el.getBoundingClientRect().height)
        expect(height, 'immersive museum HUD target must be 44px high').toBeGreaterThanOrEqual(44)
      }
      await buttons.nth(2).focus()
      await buttons.nth(2).press('Enter')
      await expect(buttons.nth(2)).toHaveAttribute('aria-pressed', 'true')
    })
  }

  test('museum at 390px: blank WebGL can be replaced by real artwork CSS 3D and restored', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await visit(page, '/museum')
    await expect(page.locator('.xa-art-world-stage')).toBeVisible()
    const switcher = page.getByRole('group', { name: 'Mode d’affichage du musée' })
      .getByRole('button')
    await expect(switcher).toBeVisible({ timeout: 25000 })
    await expect(switcher).toHaveAttribute('aria-pressed', 'false')
    await switcher.click()
    await expect(switcher).toHaveAttribute('aria-pressed', 'true')
    const fallback = page.locator('.xa-museum-page [role="application"][aria-label^="Salle 3D"]')
    await expect(fallback).toBeVisible()
    const artworks = fallback.locator('[data-art]')
    await expect(artworks.first()).toBeAttached()
    await expect(artworks.first().locator('img')).toBeAttached()
    await expect(page.locator('.xa-museum-stage')).toHaveCount(0)
    await switcher.click()
    await expect(switcher).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.xa-museum-stage')).toBeVisible({ timeout: 25000 })
    await page.screenshot({ animations: 'disabled',
      path: 'artifacts/ux-mobile/museum-webgl-recovery-390.png' })
  })

  test('touch museum at 390px: joystick and fullscreen controls remain reachable', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    try {
      const page = await context.newPage()
      await visit(page, '/museum')
      await expect(page.locator('.xa-art-world-stage')).toBeVisible()
      const stage = page.locator('.xa-museum-stage')
      await expect(stage).toBeVisible({ timeout: 20000 })
      await stage.scrollIntoViewIfNeeded()
      const fullscreen = stage.getByRole('button', { name: /plein écran|full screen/i })
      await expect(fullscreen).toBeVisible()
      const hudHeight = await fullscreen.evaluate(el => el.getBoundingClientRect().height)
      expect(hudHeight).toBeGreaterThanOrEqual(44)
      const joystick = stage.locator('.xa-museum-joystick')
      await expect(joystick).toBeVisible()
      const stick = await joystick.boundingBox()
      const dock = await page.locator('.xa-mobile-dock').boundingBox()
      expect(stick && dock, 'joystick and dock should be measurable').toBeTruthy()
      if (stick && dock) {
        expect(stick.y + stick.height, 'joystick must not hide under mobile dock').toBeLessThan(dock.y)
        const artViewport = await stage.locator('.xa-museum-canvas').boundingBox()
        expect(artViewport, 'gallery canvas is present').toBeTruthy()
        if(artViewport) {
          expect(artViewport.y + artViewport.height, 'movement stays below artwork viewport').toBeLessThanOrEqual(stick.y + 2)
          for(const selector of ['.xa-museum-hud-actions','.xa-museum-art-tour','.xa-museum-image-status']) {
            const control=await stage.locator(selector).boundingBox({timeout:1500}).catch(()=>null)
            if(control) expect(control.y+control.height, selector+' stays above artwork viewport').toBeLessThanOrEqual(artViewport.y+2)
          }
        }
        const bottomHud = await stage.locator('.xa-museum-bottom-hud').boundingBox()
        expect(bottomHud, 'the inspect/walk HUD should be present').toBeTruthy()
        if (bottomHud) {
          expect(bottomHud.y + bottomHud.height, 'inspect/walk HUD must not hide under mobile dock').toBeLessThan(dock.y)
        }
      }
      await page.screenshot({ animations: 'disabled', path: 'artifacts/ux-mobile/museum-touch-stage-390.png' })
    } finally {
      await context.close()
    }
  })

  test('desktop 1440px Home remains navigable, without wallet', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, '/')
    await expect(page.locator('.xa-header .xa-desktop-nav')).toBeVisible()
    await expect(page.locator('.xa-header .xa-desktop-nav a')).toHaveCount(4)
    await expect(page.locator('.xa-first-hero')).toBeVisible()
    await expect(page.locator('.xa-home-editorial h1')).toBeVisible()
    await expect(page.locator('.xa-v3-universes .xa-v3-world')).toHaveCount(4)
    await expect(page.locator('.xa-home-editorial a[href*="marketplace"]')).toBeVisible()
    await page.screenshot({ animations: 'disabled', path: 'artifacts/ux-mobile/home-desktop-1440.png' })
  })

  test('light-first theme toggle is visible and dark preference survives reload', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, '/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect.poll(()=>page.locator('.xa-connect').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(113, 56, 200)')
    const toggle = page.locator('.xa-theme-toggle')
    await expect(toggle).toBeVisible()
    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect.poll(()=>page.locator('.xa-connect').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(198, 162, 250)')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  test('reduced motion requests a lightweight static Home, even on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await visit(page, '/')
    await expect(page.locator('.xa-first-hero')).toBeVisible()
    await expect(page.locator('.xa-first-hero canvas')).toHaveCount(0)
    await expect(page.locator('.xa-first-journeys')).toBeVisible()
  })

  test('editorial roadmap is readable on mobile and desktop without wallet or fake checkout', async ({ page }) => {
    for(const width of [390, 1440]){
      await page.setViewportSize({width,height:900})
      await visit(page, '/roadmap/')
      await expect(page.locator('.xa-roadmap-page h1')).toBeVisible()
      await expect(page.locator('.xa-roadmap-milestone')).toHaveCount(5)
      await expect(page.locator('.xa-roadmap-milestone a[href*="/issues/"]')).toHaveCount(5)
      await expect(page.locator('.xa-roadmap-note')).toBeVisible()
      await expect(page.locator('.xa-mobile-dock')).toHaveCount(1)
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      expect(overflow, `roadmap horizontal overflow at ${width}px`).toBeLessThanOrEqual(12)
      await page.screenshot({animations:'disabled',path:`artifacts/ux-mobile/roadmap-${width}.png`})
    }
  })

  test('home personal entry is useful on desktop and mobile without a decorative scene or wallet prompt', async ({ page }) => {
    await page.setViewportSize({width:1440,height:900})
    await visit(page,'/?lang=fr')
    await expect(page.locator('.xa-orbital-stage')).toHaveCount(0)
    await expect(page.locator('.xa-first-hero canvas')).toHaveCount(0)
    await expect(page.locator('.xa-home-personal')).toBeVisible()
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setViewportSize({width:390,height:844})
    await expect(page.locator('.xa-home-personal')).toBeVisible()
    await expect(page.locator('.xa-mobile-dock')).toBeVisible()
    await page.locator('.xa-home-personal').click()
    await expect(page).toHaveURL(/\/workspace\/wallet/)
    await expect(page.locator('.xa-cockpit-hero')).toBeVisible()
    await expect(page.locator('[role="dialog"]')).toHaveCount(0)
  })

  test('phone screenshots: compact connected-wallet header always exposes menu and music via dialog', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('xartists_wallet', JSON.stringify({connected:true,address:'erd1'+'q'.repeat(58),method:'paste_readonly'})))
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 })
      await visit(page, '/auction/?lang=fr')
      const header = page.locator('.xa-header-inner')
      await expect(header).toBeVisible()
      const menu = page.locator('.xa-mobile-trigger')
      await expect(menu).toBeVisible()
      await expect(page.locator('.xa-connect svg')).toBeVisible()
      await expect(page.locator('.xa-connect span')).toBeHidden()
      await expect(page.locator('.xa-connect')).toHaveAttribute('aria-label', 'Mon wallet')
      await expect(page.locator('.music-player-toggle')).toBeHidden()
      const box = await menu.boundingBox()
      expect(box, 'menu has measurable hit target').toBeTruthy()
      expect(box!.width).toBeGreaterThanOrEqual(35)
      expect(box!.x + box!.width).toBeLessThanOrEqual(width)
      await menu.click()
      await expect(page.locator('.xa-mobile-lang select')).toBeVisible()
      await expect(page.locator('.xa-mobile-music')).toBeVisible()
      await page.keyboard.press('Escape')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, `header overflow at ${width}px`).toBeLessThanOrEqual(12)
      await page.screenshot({ animations: 'disabled', path: `artifacts/ux-mobile/header-readability-${width}.png` })
    }
  })

  test('phone screenshots: auction and guide disclaimers remain readable in light theme', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/auction/')
    await expect(page.locator('.xa-auction-preview')).toBeVisible()
    const preview = await page.locator('.xa-auction-preview').evaluate(el => ({
      background: getComputedStyle(el).backgroundColor,
      text: getComputedStyle(el.querySelector('h2')!).color,
    }))
    expect(preview.background).toBe('rgb(32, 37, 30)')
    expect(contrastRatio(preview.text, preview.background)).toBeGreaterThanOrEqual(7)
    const warning = await page.locator('.xa-auction-public-notice').evaluate(el => getComputedStyle(el).color)
    expect(warning).not.toBe('rgb(255, 237, 213)')
    await page.screenshot({ animations: 'disabled', path: 'artifacts/ux-mobile/auction-contrast-390.png' })
    await visit(page, '/guide/')
    const guideNotice = page.locator('header [role="status"]')
    await expect(guideNotice).toBeVisible()
    const guideColors = await guideNotice.evaluate(el => {
      const probe = document.createElement('span')
      probe.style.color = 'var(--xa-bg)'
      el.append(probe)
      const background = getComputedStyle(probe).color
      probe.remove()
      return { foreground: getComputedStyle(el).color, background }
    })
    expect(contrastRatio(guideColors.foreground, guideColors.background), 'guide copy must contrast with the light background').toBeGreaterThanOrEqual(4.5)
  })

  test('phone screenshots: NFT factory layers and inputs do not escape viewport', async ({ page }) => {
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await visit(page, '/nft-factory/')
      await expect(page.locator('.xa-nft-factory')).toBeVisible()
      await page.getByLabel('Mode de design').selectOption('layers')
      await expect(page.locator('.xa-nft-variant-row').first()).toBeVisible()
      const steps = page.getByRole('navigation', { name: 'Étapes de création NFT' })
      await steps.getByRole('button', { name: /2\. Vérifier/ }).click()
      const rights = page.getByRole('checkbox', { name: /Je confirme disposer des droits/ })
      await expect(rights).toBeVisible()
      expect(await rights.evaluate(el => el.getBoundingClientRect().width)).toBeLessThan(32)
      await steps.getByRole('button', { name: /1\. Créer/ }).click()
      await expect(page.locator('.xa-nft-variant-row').first()).toBeVisible()
      const offscreen = await page.locator('.xa-nft-factory').evaluate(el =>
        [...el.querySelectorAll('input, textarea, select, button, .card, .xa-nft-layer-row, .xa-nft-variant-row')]
          .filter(node => {
            const rect = node.getBoundingClientRect()
            return rect.width > 0 && (rect.right > window.innerWidth + 2 || rect.left < -2)
          })
          .map(node => ({ tag: node.tagName, className: node.className, right: Math.round(node.getBoundingClientRect().right) }))
      )
      expect(offscreen, `NFT Factory clipped controls at ${width}px`).toEqual([])
      await page.screenshot({ animations: 'disabled', path: `artifacts/ux-mobile/nft-layers-fit-${width}.png` })
    }
  })

  test('phone screenshot: staking pool cards use readable light surfaces', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/staking/')
    const card = page.locator('.xa-staking-pool-card').first()
    await expect(card).toBeVisible()
    expect(await card.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(241, 237, 249)')
    await page.screenshot({ animations: 'disabled', path: 'artifacts/ux-mobile/staking-pool-contrast-390.png' })
  })

  test('visitor guide at 390px never links to retired Slot, and offers legal access', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/guide/')
    await expect(page.getByRole('heading', { name: /quatre étapes|four steps/i })).toBeVisible()
    await expect(page.locator('main h1')).toHaveCount(1)
    await expect(page.locator('a[href*="/slot"]')).toHaveCount(0)
    await expect(page.locator('.xa-guide-steps a')).toHaveCount(4)
    for (const path of ['/museum', '/create/gallery', '/studio', '/marketplace']) {
      await expect(page.locator(`.xa-guide-steps a[href*="${path}"]`)).toBeVisible()
    }
    const advancedGuide = page.locator('.xa-guide-advanced')
    await expect(advancedGuide).not.toHaveAttribute('open', '')
    await advancedGuide.locator('summary').press('Enter')
    await expect(advancedGuide).toHaveAttribute('open', '')
    for (const path of ['/dao', '/auction', '/lia', '/offres', '/legal']) {
      await expect(advancedGuide.locator(`a[href*="${path}"]`)).toBeVisible()
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(overflow, 'guide horizontal overflow at 390px').toBeLessThanOrEqual(12)
    await page.screenshot({ animations: 'disabled', fullPage: true, path: 'artifacts/ux-mobile/guide-390.png' })
  })

  test('mobile menu reveals beginner actions, then optional specialist tools by keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/')
    await page.locator('.xa-mobile-trigger').click()
    await expect(page.locator('.xa-mobile-start')).toBeVisible()
    for (const path of ['/marketplace', '/studio', '/intelligence/xorus', '/finance', '/wallet']) {
      await expect(page.locator(`.xa-mobile-start a[href*="${path}"]`)).toBeVisible()
    }
    const advancedMenu = page.locator('.xa-mobile-advanced')
    await expect(advancedMenu).not.toHaveAttribute('open', '')
    await advancedMenu.locator('summary').press('Enter')
    await expect(advancedMenu).toHaveAttribute('open', '')
    await expect(advancedMenu.locator('a[href*="/finance/governance"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.xa-mobile-menu')).toBeHidden()
  })

  test('module directory exposes searchable service rows including wallet and gallery', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/directory/')
    await expect(page.locator('.xa-directory-page .xa-filter-search input')).toBeVisible()
    await expect(page.locator('.xa-directory-list a[href*="/wallet"]')).toBeVisible()
    await expect(page.locator('.xa-directory-page a[href*="/create/gallery"]')).toBeVisible()
    await expect(page.locator('.xa-directory-page .xa-directory-list a').first()).toBeVisible()
    await page.locator('.xa-directory-options > summary').click()
    await expect(page.locator('.xa-directory-stage-controls')).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(overflow, 'directory horizontal overflow at 390px').toBeLessThanOrEqual(12)
  })

  test('previous crashing Hatom and Support route render headings without provider error', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const [path, label] of [
      ['/finance/hatom/', /Hatom Protocol/i],
      ['/finance/support/', /Soutenir xArtists|Support xArtists/i],
    ] as const) {
      await visit(page, path)
      await expect(page.getByRole('heading', { name: label }).last()).toBeVisible()
      await expect(page.getByText('Page unavailable')).toHaveCount(0)
      await expect(page.getByText(/must be used inside MultiversXProvider/)).toHaveCount(0)
    }
  })

  test('TRO/Solana informational portal loads directly and never exposes a deposit', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/finance/tro/sale/?lang=fr')
    await expect(page.locator('#tro-hero-title')).toBeVisible()
    await expect(page.locator('.tro-portal__availability')).toHaveText('Bridge et vente directe fermés')
    await expect(page.locator('.xa-token-networks .xa-token-network')).toHaveCount(2)
    await expect(page.getByRole('button', { name: /bridge|acheter|déposer/i })).toHaveCount(0)
    await expect(page.getByText('Page unavailable')).toHaveCount(0)
    await page.screenshot({ animations: 'disabled', fullPage: true, path: 'artifacts/ux-mobile/tro-sale-390.png' })
  })

  test('advertising mock never instructs EGLD transfer and RWA says values are paper', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/create/visibility/')
    await expect(page.getByText(/Présentation uniquement/)).toBeVisible()
    await expect(page.getByText(/Ne transférez pas d’EGLD/)).toBeVisible()
    await expect(page.getByText(/Paiement V1/)).toHaveCount(0)
    await page.screenshot({ animations: 'disabled', fullPage: true, path: 'artifacts/ux-mobile/visibility-390.png' })

    await visit(page, '/explore/rwa/')
    await expect(page.getByText(/Catalogue de démonstration/)).toBeVisible()
    await expect(page.getByText(/Garde physique : non vérifiée/).first()).toBeVisible()
    await page.screenshot({ animations: 'disabled', fullPage: true, path: 'artifacts/ux-mobile/rwa-390.png' })
  })

  test('mobile 390px: public journey scrolls without sideways overflow or wallet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const path of ['/guide/', '/marketplace/', '/auction/', '/explore/rwa/', '/finance/tro/sale/', '/legal/']) {
      await visit(page, path)
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `${path} horizontal overflow at 390px: ${overflow}px`).toBeLessThanOrEqual(12)
      await expect(page.locator('.xa-mobile-dock')).toBeVisible()
    }
  })

  test('status is visitor-first; legal tabs have distinct accessible labels', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/workspace/status/')
    await expect(page.getByText(/Disponibilité des services/)).toBeVisible()
    await expect(page.getByRole('button', { name: /diagnostics techniques/ })).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#xa-operator-diagnostics')).toHaveCount(0)

    await visit(page, '/legal/')
    const tabs = page.locator('button[aria-controls="xa-legal-content"]')
    await expect(tabs).toHaveCount(6)
    await expect(page.getByRole('button', { name: /Product terms|Conditions produits/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Terms of use|Conditions d’utilisation/ })).toBeVisible()
    await page.screenshot({ animations: 'disabled', fullPage: true, path: 'artifacts/ux-mobile/legal-390.png' })
  })
  test('RWA and $TRO headings contrast with default light and optional dark theme',async ({page})=>{
    await page.setViewportSize({width:390,height:844})
    for(const [path,selector] of [['/explore/rwa/','.rwa-public__lead h1'],['/finance/tro/sale/','#tro-hero-title']] as const){
      await visit(page,path)
      // On 390px mobile the header theme toggle is deliberately hidden.
      // Exercise the actual accessible theme control inside the mobile menu.
      await page.locator('.xa-mobile-trigger').click()
      const mobileTheme = page.locator('.xa-mobile-preferences .xa-button').first()
      await expect(mobileTheme).toBeVisible()
      for(const theme of ['light','dark'] as const){
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
        // The app intentionally fades body background over .24s. Verify the
        // settled theme instead of racing an in-progress color transition.
        await expect.poll(async ()=>{
          const colors=await page.locator(selector).evaluate(el=>({
            ink:getComputedStyle(el).color,paper:getComputedStyle(document.body).backgroundColor
          }))
          return contrastRatio(colors.ink,colors.paper)
        },{message:path+' '+theme+' settled contrast',timeout:3000}).toBeGreaterThanOrEqual(7)
        if(theme==='light')await mobileTheme.click()
      }
      await mobileTheme.click()
      await expect(page.locator('html')).toHaveAttribute('data-theme','light')
      await expect(page.locator('main')).toHaveCount(1)
    }
  })

  test('RWA editorial card and disclosure text contrast in both themes',async({page})=>{
     await page.setViewportSize({width:390,height:844})
     for(const theme of ['light','dark'] as const){
       await visit(page,'/explore/rwa/?lang=fr')
       await page.evaluate(t=>{document.documentElement.dataset.theme=t},theme)
       const card=page.locator('.rwa-public__card').first()
       await expect(card).toBeVisible()
       const colors=await card.evaluate(el=>{
         const bg=getComputedStyle(el).backgroundColor
         const disclosure=el.querySelector('.xa-public-disclosure')!
         return {
           bg,title:getComputedStyle(el.querySelector('h2')!).color,
           muted:getComputedStyle(el.querySelector('.rwa-public__custody')!).color,
           warning:getComputedStyle(el.querySelector('.rwa-public__label')!).color,
           disclosureBg:getComputedStyle(disclosure).backgroundColor,
           disclosureText:getComputedStyle(disclosure.querySelector('button')!).color
         }
       })
       for(const color of [colors.title,colors.muted,colors.warning])expect(contrastRatio(color,colors.bg)).toBeGreaterThanOrEqual(4.5)
       expect(contrastRatio(colors.disclosureText,colors.disclosureBg)).toBeGreaterThanOrEqual(4.5)
       await expect(card).toContainText('Garde physique : non vérifiée')
       expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
     }
   })

   test('mobile RWA and $TRO anchor links reveal safe information without horizontal overflow',async ({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'})
    for(const width of [360,390,430]){
      await page.setViewportSize({width,height:844})
      await visit(page,'/explore/rwa/')
      await expect(page.locator('.rwa-public__quicknav a')).toHaveCount(4)
      await expect(page.getByText(/Catalogue de démonstration/).first()).toBeVisible()
      await page.locator('.rwa-public__quicknav a[href="#rwa-tools"]').click()
      await expect(page).toHaveURL(/#rwa-tools$/)
      await expect(page.locator('#rwa-preparation-trigger')).toHaveAttribute('aria-expanded','false')
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'RWA overflow '+width).toBeLessThanOrEqual(12)
      await visit(page,'/finance/tro/sale/?lang=fr')
      await expect(page.locator('.xa-token-networks .xa-token-network')).toHaveCount(2)
      await expect(page.locator('.tro-portal__availability')).toContainText('Bridge et vente directe fermés')
      const details=page.locator('#tro-roadmap-details-trigger')
      await expect(details).not.toHaveAttribute('open','')
      await details.locator('summary').press('Enter')
      await expect(details).toHaveAttribute('open','')
      await expect(page.locator('#tro-transparency')).toContainText('Aucun achat, transfert ou dépôt')
      await expect(page.getByRole('button',{name:/bridge|acheter/i})).toHaveCount(0)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'TRO overflow '+width).toBeLessThanOrEqual(12)
    }
  })

  test('beginner guide is honestly four main choices in French, Spanish and Arabic RTL', async ({ page }) => {
    await page.setViewportSize({width:390,height:844})
    for(const [lang,title,dir] of [
      ['fr',/quatre étapes/i,'ltr'],
      ['es',/cuatro pasos/i,'ltr'],
      ['ar',/أربع خطوات/,'rtl'],
    ] as const) {
      await visit(page,'/guide/?lang='+lang)
      await expect(page.locator('html')).toHaveAttribute('lang',lang)
      await expect(page.locator('html')).toHaveAttribute('dir',dir)
      await expect(page.locator('.xa-guide-page h1')).toHaveText(title)
      await expect(page.locator('.xa-guide-steps a')).toHaveCount(4)
      await expect(page.locator('.xa-guide-advanced')).not.toHaveAttribute('open','')
      await expect(page.locator('.xa-guide-notice')).toBeVisible()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'guide overflow '+lang).toBeLessThanOrEqual(12)
    }
  })

  test('global search matches a French term without accents, like the directory',async({page})=>{
    await page.setViewportSize({width:1440,height:900})
    await visit(page,'/guide/?lang=fr')
    await page.locator('.xa-search-trigger').click()
    const search=page.locator('.xa-search-dialog input[role="combobox"]')
    await expect(search).toBeVisible()
    await search.fill('musee')
    await expect(page.locator('.xa-search-results [role="option"]')).toHaveCount(1)
    await expect(page.locator('.xa-search-results')).toContainText('Expositions')
    await search.press('Enter')
    await expect(page).toHaveURL(/\/explore\/museum\/?/)
  })

  test('Home → Marketplace → Studio mainnet journey remains wallet-free to browse',async({page})=>{
    for(const width of [390,1440]){
      await page.setViewportSize({width,height:844})
      await page.emulateMedia({reducedMotion:'reduce'})
      await visit(page,'/?lang=fr')
      await page.locator('.xa-first-details > summary').click()
      const home=page.locator('[data-mainnet-journey="home"]')
      await expect(home).toBeVisible()
      await expect(home.locator('.xa-mainnet-journey-steps a')).toHaveCount(3)
      await expect(home.getByText('MultiversX · mainnet')).toBeVisible()
      await expect(home.getByRole('button',{name:'Connecter xPortal'})).toBeVisible()
      await expect(home.locator('a[href="https://explorer.multiversx.com/"]')).toHaveAttribute('target','_blank')
      await home.locator('a[href*="/marketplace"]').click()
      const market=page.locator('[data-mainnet-journey="market"]')
      await expect(market).toBeVisible()
      await expect(market.locator('a[aria-current="step"]')).toHaveCount(1)
      await expect(market.locator('a[aria-current="step"]')).toContainText('Marketplace')
      await market.locator('a[href*="/studio"]').click()
      await expect(page.locator('#xa-studio-mint')).toBeVisible()
      await expect(page.locator('.xa-studio-journey [aria-current="step"]')).toHaveText('Œuvre')
      await expect(page.locator('.xa-studio-advanced')).not.toHaveAttribute('open','')
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      expect(overflow,'journey width '+width).toBeLessThanOrEqual(12)
      await page.screenshot({animations:'disabled',
        path:`artifacts/ux-mobile/mainnet-journey-${width}.png`})
    }
  })


  test('xOrus paper terminal persists simulations and applies caps without wallet or order requests',async({page})=>{
    await page.setViewportSize({width:390,height:844})
    await visit(page,'/intelligence/xorus/?lang=fr&view=simulation')
    await page.evaluate(()=>localStorage.removeItem('xartists-xorus-paper-ledger-v1'))
    await page.reload()
    const terminal=page.getByTestId('xorus-paper-terminal')
    await expect(terminal).toContainText('100 USD virtuels')
    const requests:string[]=[]
    page.on('request',r=>{if(/\/v1\/xorus\/(execute|orders|swap|sign)|walletconnect|reown/.test(r.url()))requests.push(r.url())})
    await terminal.getByRole('button',{name:'Simuler une entrée',exact:true}).click()
    await expect(terminal).toContainText('Entrée virtuelle : 5.00 USD')
    await terminal.getByRole('button',{name:'Simuler une entrée',exact:true}).click()
    await expect(terminal.getByRole('alert')).toContainText('déjà ouverte sur ce réseau')
    await page.reload()
    await expect(terminal).toContainText('Entrée virtuelle : 5.00 USD')
    await terminal.getByLabel('Valeur fictive actuelle (USD)').fill('3.99')
    await terminal.getByRole('button',{name:'Simuler la valeur',exact:true}).click()
    await expect(terminal.getByRole('status')).toContainText('seuil d’arrêt')
    await terminal.getByRole('button',{name:'Clôturer la simulation',exact:true}).click()
    await expect(terminal).toContainText('Simulation clôturée · résultat fictif : -1.03 USD')
    await terminal.getByRole('button',{name:'Simuler une entrée',exact:true}).click()
    await expect(terminal.getByRole('alert')).toContainText('Seuil de pertes sur 24 h atteint')
    expect(requests).toEqual([])
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
    expect(overflow).toBeLessThanOrEqual(12)
    await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/xorus-paper-terminal-390.png'})
  })

  test('Intelligence is readable on mobile: understand, agents, one local experiment',async({page})=>{
    await page.setViewportSize({width:390,height:844})
    await page.emulateMedia({reducedMotion:'reduce'})
    await visit(page,'/intelligence/xorus/?lang=fr')
    await expect(page.locator('.xa-intelligence-path')).toHaveCount(0)
    await page.locator('.xa-sidebar-toggle').click()
    const journey=page.locator('#xa-context-navigation')
    for(const path of ['/intelligence/xorus','/intelligence/agents','/workspace/agents','/intelligence/lab']){
      await expect(journey.locator('a[href="'+path+'"]')).toBeVisible()
    }
    await page.locator('.xa-sidebar-toggle').click()
    await expect(page.getByRole('heading',{name:'xOrus Intelligence',level:1})).toBeVisible()
    await page.locator('.xa-xorus-page > .xa-task-details > summary').click()
    await expect(page.getByRole('button',{name:'Afficher les outils avancés'})).toHaveAttribute('aria-expanded','false')
    await expect(page.locator('#xorus-paybox-wallet')).toHaveCount(0)
    await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/intelligence-xorus-390.png'})

    await visit(page,'/intelligence/agents/?lang=fr')
    await expect(page.getByRole('heading',{name:'Les agents xOrus, simplement'})).toBeVisible()
    const packs=page.locator('details').filter({hasText:'Catalogue Genesis NFT (distinct des agents)'})
    await expect(packs).not.toHaveAttribute('open','')
    await expect(page.getByText('Médias NFT mainnet non prêts · achats suspendus')).toHaveCount(0)
    await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/intelligence-agents-390.png'})

    await visit(page,'/intelligence/lab/?lang=fr')
    await expect(page.getByRole('heading',{name:'Le laboratoire xOrus'})).toBeVisible()
    await expect(page.getByRole('button',{name:'Analyse xOrus'})).toHaveAttribute('aria-pressed','true')
    await expect(page.getByTestId('xorus-decision-desk')).toContainText('aucun ordre autorisé')
    await page.getByRole('button',{name:'Simulation'}).click()
    await expect(page.getByRole('radio',{name:'Marché variable'})).toBeChecked()
    await page.getByRole('radio',{name:'Marché calme'}).check()
    await expect(page.getByText('Variation inventée')).toBeVisible()
    await expect(page.getByText(/Simulation locale uniquement/)).toBeVisible()
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
    expect(overflow,'Intelligence horizontal overflow at 390px').toBeLessThanOrEqual(12)
    await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/intelligence-lab-390.png'})
  })

  test('direct /lab network and simulation views render without lazy CSS preload failure',async({page})=>{
    await page.setViewportSize({width:390,height:844})
    await visit(page,'/lab?view=network&lang=fr')
    const lab=page.locator('.xa-lab')
    await expect(lab).toBeVisible({timeout:20000})
    await expect(lab.getByRole('heading',{name:'Le laboratoire xOrus'})).toBeVisible()
    await expect(lab.getByRole('button',{name:'Connexions'})).toHaveAttribute('aria-pressed','true')
    await expect(lab.locator('.xa-lab-switch')).toHaveCSS('display','grid')
    await expect(page.getByText('Page unavailable')).toHaveCount(0)
    await lab.getByRole('button',{name:'Simulation'}).click()
    await expect(page).toHaveURL(/view=simulation/)
    await expect(lab.getByRole('button',{name:'Simulation'})).toHaveAttribute('aria-pressed','true')
    await expect(lab.getByText('Simulation pédagogique')).toBeVisible()
    await expect(lab.getByText(/Simulation locale uniquement/)).toBeVisible()
    await expect(page.getByText('Page unavailable')).toHaveCount(0)
  })

  test('canonical Studio deep link has its light-first styles before any wallet action',async({page})=>{
    for(const path of ['/create/studio/','/studio/']){
      await page.setViewportSize({width:390,height:844})
      await visit(page,path+'?lang=fr')
      await expect(page.locator('.xa-creator-studio')).toBeVisible()
      await expect(page.locator('.xa-studio-journey')).toHaveCSS('display','grid')
      await expect(page.locator('#xa-studio-estimate-quantity')).toBeHidden()
      await expect(page.getByRole('button',{name:'Signer la création NFT'})).toHaveCount(0)
      const picker = await page.locator('.xa-studio-photo-picker').boundingBox()
      const dock = await page.locator('.xa-mobile-dock').boundingBox()
      expect(picker!.y + picker!.height,'picker above the mobile dock').toBeLessThan(dock!.y)
      await expect(page.locator('.xa-studio-advanced')).not.toHaveAttribute('open','')
      await page.locator('.xa-studio-advanced > summary').click()
      await expect(page.locator('#xa-studio-collections')).toBeVisible()
      await expect(page.locator('.xa-not-found')).toHaveCount(0)
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      expect(overflow,'studio direct link '+path).toBeLessThanOrEqual(12)
    }
  })


})

test('task navigation follows wallet, access and creator aliases without conflating ownership',async({page})=>{
 await page.setViewportSize({width:1440,height:900})
 await visit(page,'/my-packs/?lang=fr')
 await expect(page.locator('.xa-primary-rail .xa-rail-navigation a[aria-current="page"]')).toHaveText('Agents & IA')
 await expect(page.locator('main h1')).toHaveCount(1)
 await expect(page.locator('.xa-module-sidebar a[href="/workspace/agents"]')).toHaveAttribute('aria-current','page')
 await visit(page,'/create/gallery/?lang=fr')
 await expect(page.locator('.xa-primary-rail .xa-rail-navigation a[aria-current="page"]')).toHaveText('Studio')
 await expect(page.getByRole('link',{name:'Ouvrir dans xArtists'})).toHaveAttribute('href','/game/?place=gallery-builder')
 await expect(page.getByRole('heading',{name:'Ajouter une œuvre'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'Mon exposition'})).toBeVisible()
 await expect(page.getByRole('link',{name:'Droits des œuvres'})).not.toBeVisible()
 await page.getByText('Options de l’exposition',{exact:true}).click()
 await expect(page.getByRole('link',{name:'Droits des œuvres'})).toHaveAttribute('href','/create/world-rights')
 await page.setViewportSize({width:390,height:844})
 await visit(page,'/portfolio/?lang=fr')
 await expect(page).toHaveURL(/\/workspace\/wallet\?.*view=assets/)
 await expect(page.locator('.xa-wallet-views button[aria-current="page"]')).toHaveText('Tokens')
 await expect(page.locator('.xa-mobile-dock a[aria-current="page"]')).toHaveAttribute('href','/wallet')
 await expect(page.locator('main h1')).toHaveCount(1)
 await expect(page.locator('.xa-cockpit-hero')).toBeVisible()
 await expect(page.locator('[role="dialog"]')).toHaveCount(0)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
 await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/wallet-architecture-390.png'})
})

test('legacy laboratory and agent shelf links retain query context in their shared destinations',async({page})=>{
 for(const [path,view] of [['/sim','simulation'],['/entities','network']]){
  await visit(page,path+'/?lang=fr&from=legacy')
  await expect(page).toHaveURL(new RegExp('/intelligence/lab\\?.*view='+view))
  expect(new URL(page.url()).searchParams.get('lang')).toBe('fr')
  expect(new URL(page.url()).searchParams.get('from')).toBe('legacy')
  await expect(page.locator('.xa-lab-switch button[aria-pressed="true"]')).toHaveText(view==='simulation'?'Simulation':'Connexions')
 }
 await visit(page,'/marketplace/?tab=packs&lang=fr')
 await expect(page).toHaveURL(/\/intelligence\/agents\?/)
 await expect(page.getByRole('heading',{name:'Les agents xOrus, simplement'})).toBeVisible()
 await expect(page.locator('.xa-marketplace-category')).toHaveCount(0)
})


for(const theme of ['light','dark'] as const){
 for(const width of [390,1440]){
  test(`wallet cockpit stays readable with ${theme} preference at ${width}px`,async({page})=>{
   await page.addInitScript(theme=>localStorage.setItem('xa-theme',theme),theme)
   await page.setViewportSize({width,height:900})
   await page.emulateMedia({reducedMotion:'reduce'})
   await visit(page,'/wallet/?lang=fr')
   await expect(page.locator('.xa-cockpit-hero')).toBeVisible()
   await expect(page.locator('.xa-cockpit-ai,.xa-cockpit-discover')).toHaveCount(0)
   await expect(page.locator('.xa-wallet-quick-links a')).toHaveCount(2)
   await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
   await expect(page.locator('main')).toHaveCSS('background-color','rgb(13, 9, 21)')
   const colors=await page.evaluate(()=>[
    '.xa-cockpit-title-row h1',
    '.xa-cockpit-notice','.xa-wallet-views button','.xa-wallet-quick-links a',
   ].map(selector=>{
    const element=document.querySelector(selector)!
    let surface:Element|null=element,background=''
    while(surface){
     background=getComputedStyle(surface).backgroundColor
     if(background!=='rgba(0, 0, 0, 0)'&&background!=='transparent')break
     surface=surface.parentElement
    }
    return {selector,foreground:getComputedStyle(element).color,background}
   }))
   for(const color of colors)expect(contrastRatio(color.foreground,color.background),color.selector+' contrast').toBeGreaterThanOrEqual(4.5)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
   await page.screenshot({animations:'disabled',path:`artifacts/ux-mobile/clarity-wallet-${theme}-${width}.png`})
  })
 }
}

test('approved art gallery uses source-linked pieces and studio preview remains local-only', async ({page})=>{
 await page.setViewportSize({width:1440,height:900})
 await visit(page,'/marketplace/?lang=fr')
 await expect(page.locator('.xa-featured-gallery')).toBeVisible()
 await expect(page.locator('.xa-market-depth')).not.toHaveAttribute('open','')
 await expect(page.locator('main h1')).toHaveCount(1)
 await expect(page.locator('main h1')).toBeVisible()
 await expect(page.locator('.xa-featured-work')).toHaveCount(3)
 await expect(page.locator('.xa-featured-work h3').first()).toContainText('TRANSMUNDO 03')
 await expect(page.locator('.xa-featured-work h3').nth(1)).toContainText('BlackArtPass')
 await expect(page.locator('.xa-featured-work h3').nth(2)).toContainText('Line Up #03')
 await expect(page.locator('.xa-featured-gallery-disclaimer')).toContainText('archivé')
 await expect(page.locator('.xa-featured-work a[href*="explorer.multiversx.com/nfts/"]')).toHaveCount(6)
 await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/clarity-gallery-1440.png'})
 await page.setViewportSize({width:390,height:844})
 await expect(page.locator('main h1')).toBeVisible()
 await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/clarity-gallery-390.png'})
 await page.locator('.xa-market-depth > summary').click()
 await expect(page.locator('main h1')).toHaveCount(1)
 await expect(page.locator('#xa-market-grid-title')).toHaveJSProperty('tagName','H2')
 await page.setViewportSize({width:1440,height:900})
 await visit(page,'/studio/?lang=fr')
 await expect(page.locator('#xa-studio-mint')).toBeVisible()
 await page.locator('.xa-studio-visual-options > summary').click()
 await expect(page.locator('.xa-visual-studio')).toBeVisible()
 await expect(page.locator('.xa-studio-advanced')).not.toHaveAttribute('open','')
 await expect(page.locator('.xa-visual-studio-columns')).toHaveCSS('display','grid')
 await expect(page.locator('.xa-visual-studio-publication button.primary')).toBeDisabled()
 await expect(page.getByRole('button',{name:'Préparer un brouillon privé'})).toBeDisabled()
 await expect(page.locator('.xa-visual-studio-publication button').filter({hasText:'Restaurer un brouillon privé'})).toBeEnabled()
 await expect(page.locator('.xa-visual-studio-preview-label')).toContainText('exemple')
 await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/clarity-studio-1440.png'})
 const input=page.locator('.xa-visual-studio input[type="file"][multiple]')
 await input.setInputFiles({name:'test-art.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/B9sAAAAASUVORK5CYII=','base64')})
 await expect(page.locator('.xa-visual-studio-preview-label')).toContainText('local')
 await expect(page.locator('.xa-visual-studio-media-row')).toHaveCount(1)
 await page.locator('#xa-visual-work-title').fill('Ma création test')
 const requests:string[]=[]
 page.on('request',req=>{if(req.method()!=='GET'&&req.url().includes('/v1/studio/media/'))requests.push(req.url())})
 await expect(page.locator('.xa-visual-studio-publication button.primary')).toBeEnabled()
 await expect(page.getByRole('button',{name:'Préparer un brouillon privé'})).toBeEnabled()
 await page.locator('.xa-visual-studio-publication button.primary').click()
 await expect(page.locator('.xa-studio-advanced')).not.toHaveAttribute('open','')
 await expect(page.locator('#xa-studio-mint')).toBeVisible()
 await expect(page.locator('#xa-studio-mint')).toContainText('test-art.png')
 await expect(page.locator('#xa-studio-mint input[type="checkbox"]:checked')).toHaveCount(0)
 await expect(page.getByRole('button',{name:'Envoyer mon œuvre'})).toBeHidden()
 expect(requests).toEqual([])
 await page.reload()
 await page.locator('.xa-studio-visual-options > summary').click()
 await expect(page.locator('#xa-visual-work-title')).toHaveValue('Ma création test')
 await expect(page.locator('.xa-visual-studio-media-row')).toHaveCount(0)
 await expect(page.locator('.xa-visual-studio-preview-label')).toContainText('exemple')
 await page.setViewportSize({width:390,height:844})
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 expect(overflow,'visual studio horizontal overflow').toBeLessThanOrEqual(12)
 await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/clarity-studio-390.png'})
})

test('mobile Studio preserves the draft while blocked and advances only for a valid existing file',async({page})=>{
 await page.setViewportSize({width:360,height:780})
 await page.emulateMedia({reducedMotion:'reduce'})
 const writes:string[]=[]
 page.on('request',request=>{
   if(request.method()==='POST' && /\/v1\/studio\/media\/|\/transactions(?:\?|$)/.test(request.url())) writes.push(request.url())
 })
 await page.route('**/v1/studio/media/config',route=>route.fulfill({json:{ok:true,enabled:false}}))
 await visit(page,'/create/studio/?lang=fr#xa-studio-mint')
 const studio=page.locator('#xa-studio-mint')
 await expect(studio.getByText('L’envoi de fichiers est indisponible.')).toBeVisible()
 await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/studio-creation-blocked-360.png'})
 await studio.locator('input.xa-studio-photo-input').setInputFiles({
   name:'oeuvre.png',mimeType:'image/png',
   buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/B9sAAAAASUVORK5CYII=','base64'),
 })
 await studio.getByLabel('Nom de l’œuvre').fill('Mon œuvre de test')
 await studio.getByRole('button',{name:'Réessayer'}).click()
 await expect(studio.getByText('Aperçu local uniquement')).toBeVisible()
 await expect(studio.getByLabel('Nom de l’œuvre')).toHaveValue('Mon œuvre de test')
 await expect(studio.getByRole('button',{name:'Envoyer mon œuvre'})).toBeHidden()
 await expect(studio.getByRole('button',{name:'Signer la création NFT'})).toBeHidden()
 await studio.getByText('Utiliser un fichier déjà en ligne',{exact:true}).click()
 const uri=studio.getByLabel('Adresse IPFS ou HTTPS')
 await uri.fill('invalid')
 await expect(studio.getByRole('button',{name:'Utiliser ce fichier'})).toBeDisabled()
 await uri.fill('https://example.com/art.png')
 await studio.getByRole('button',{name:'Utiliser ce fichier'}).click()
 await expect(studio.locator('[aria-current="step"]')).toHaveText('Collection')
 await expect(studio.getByRole('heading',{name:'Choisir une collection'})).toBeFocused()
 await expect(studio.getByRole('button',{name:'Connecter mon wallet'})).toBeVisible()
 await expect(studio.getByRole('button',{name:'Signer la création NFT'})).toBeHidden()
 await studio.getByRole('button',{name:'Modifier l’œuvre'}).click()
 await expect(studio.getByText('Aperçu local uniquement')).toBeVisible()
 await expect(studio.getByLabel('Nom de l’œuvre')).toHaveValue('Mon œuvre de test')
 expect(writes).toEqual([])
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})

test('focused support, DAO and token pages keep the initial mobile view concise',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.emulateMedia({reducedMotion:'reduce'})
 for(const [path,name,limit] of [['/finance/support/','support',140],['/finance/governance/','dao',180],['/finance/tro/sale/','token',180]] as const){
  await visit(page,path+'?lang=fr')
  await expect(page.locator('.xa-task-page')).toBeVisible()
  await expect(page.locator('main h1')).toHaveCount(1)
  const body=page.locator('.xa-task-page')
  const words=(await body.innerText()).trim().split(/\s+/).length
  expect(words,name+' default text density').toBeLessThan(limit)
  await expect(body.getByText('Services LIA',{exact:false})).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
  await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/focused-'+name+'-390.png'})
 }
 await visit(page,'/finance/governance/?lang=fr')
 await expect(page.getByRole('button',{name:'Essayer « Pour »',exact:true})).toHaveCount(0)
 await page.locator('.xa-task-tabs').getByRole('button',{name:'Règles',exact:true}).click()
 const practice=page.locator('.xa-dao-practice')
 await expect(practice).not.toHaveAttribute('open','')
 await practice.locator(':scope > summary').press('Enter')
 await expect(page.getByRole('button',{name:'Essayer « Pour »',exact:true}).first()).toBeVisible()
})

for(const width of [390,1440]){
 test('MultiversX mainnet is the only selectable wallet network at '+width+'px',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('xa-network','solana'))
  await page.setViewportSize({width,height:900})
  await page.emulateMedia({reducedMotion:'reduce'})
  let solanaReads=0,mutations=0
  page.on('request',request=>{
   if(request.url().includes('api.mainnet-beta.solana.com'))solanaReads++
   if(request.method()==='POST'&&/\/transactions(?:\?|$)|\/v1\/xorus\/(execute|orders|sign)/.test(request.url()))mutations++
  })
  await page.route('https://api.mainnet-beta.solana.com/**',route=>route.abort())
  // A stale local choice cannot activate Solana or require a wallet.
  await visit(page,'/wallet/?lang=fr&world=page')
  const chooser=page.getByRole('group',{name:'Réseau',exact:true})
  await expect(chooser.getByRole('button',{name:'MultiversX mainnet',exact:true})).toHaveAttribute('aria-pressed','true')
  await expect(chooser.locator('img[src$="/brands/multiversx.svg"]')).toBeVisible()
  await expect(chooser.getByRole('button',{name:'Autres réseaux · fermés',exact:true})).toBeDisabled()
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('xa-network'))).toBe('multiversx')
  await expect(page.getByRole('button',{name:'Connecter un wallet',exact:true})).toBeVisible()
  await expect(page.locator('.xa-solana-wallet')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
  // An explicit foreign-chain URL must fail closed, not silently convert to MX.
  await visit(page,'/wallet/?lang=fr&world=page&network=solana')
  const closed=page.getByRole('region',{name:'Réseau fermé'})
  await expect(closed.getByRole('heading',{name:'Réseau non activé'})).toBeVisible()
  await expect(closed.getByRole('status')).toContainText('aucune connexion, signature, transaction ni conversion automatique')
  await expect(page).toHaveURL(/network=solana/)
  await expect(page.locator('.xa-solana-wallet,.xa-wallet-cockpit')).toHaveCount(0)
  await expect(page.getByRole('link',{name:'Phantom',exact:true})).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Connecter un wallet',exact:true})).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
  await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/closed-wallet-'+width+'.png'})
  // Returning to MX is an explicit user choice, never a fallback conversion.
  await closed.getByRole('link',{name:'Ouvrir MultiversX mainnet'}).click()
  await expect(page).toHaveURL(/network=multiversx/)
  await expect(chooser.getByRole('button',{name:'MultiversX mainnet',exact:true})).toHaveAttribute('aria-pressed','true')
  await expect(page.getByRole('button',{name:'Connecter un wallet',exact:true})).toBeVisible()
  expect(solanaReads).toBe(0);expect(mutations).toBe(0)
 })
}

test('closed network never requests Wallet Standard consent, signature or RPC even with an injected provider',async({page})=>{
 const address='11111111111111111111111111111111'
 await page.addInitScript(({address})=>{
  const state=window as any
  state.__solanaConnects=0;state.__solanaSigns=0;state.__solanaRegisters=0
  const accounts=[{address,publicKey:new Uint8Array(32),chains:['solana:mainnet'],features:['solana:signTransaction','solana:signMessage']}]
  const wallet={version:'1.0.0',name:'Wallet test local',icon:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/B9sAAAAASUVORK5CYII=',chains:['solana:mainnet'],accounts,features:{
   'standard:connect':{version:'1.0.0',connect:async()=>{state.__solanaConnects++;throw Error('connection forbidden in this test')}},
   'standard:events':{version:'1.0.0',on:()=>()=>{}},
   'standard:disconnect':{version:'1.0.0',disconnect:async()=>{}},
   'solana:signTransaction':{version:'1.0.0',supportedTransactionVersions:['legacy',0],signTransaction:async()=>{state.__solanaSigns++;throw Error('signing forbidden in this test')}},
   'solana:signMessage':{version:'1.0.0',signMessage:async()=>{state.__solanaSigns++;throw Error('signing forbidden in this test')}},
   'solana:signAndSendTransaction':{version:'1.0.0',supportedTransactionVersions:['legacy',0],signAndSendTransaction:async()=>{state.__solanaSigns++;throw Error('signing forbidden in this test')}},
  }}
  const register=(api:any)=>{state.__solanaRegisters++;api.register(wallet)}
  window.addEventListener('wallet-standard:app-ready',(event:any)=>register(event.detail))
  window.dispatchEvent(new CustomEvent('wallet-standard:register-wallet',{detail:register}))
 },{address})
 const rpc:string[]=[],mutations:string[]=[]
 await page.route('https://api.mainnet-beta.solana.com/**',route=>{rpc.push(route.request().url());return route.abort()})
 page.on('request',request=>{if(request.method()==='POST'&&/\/transactions(?:\?|$)|\/v1\/xorus\/(execute|orders|sign)/.test(request.url()))mutations.push(request.url())})
 await page.setViewportSize({width:390,height:900})
 await page.emulateMedia({reducedMotion:'reduce'})
 for(const query of ['network=solana','network=ethereum','network=multiversx&network=solana']){
  await visit(page,'/wallet/?lang=fr&world=page&'+query)
  const closed=page.getByRole('region',{name:'Réseau fermé'})
  await expect(closed).toBeVisible()
  await expect(closed.getByRole('heading',{name:'Réseau non activé'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Wallet test local',exact:true})).toHaveCount(0)
  await expect(page.locator('.xa-wallet-cockpit,.xa-solana-assets,.xa-wallet-address')).toHaveCount(0)
  expect(await page.evaluate(()=>(window as any).__solanaConnects)).toBe(0)
  expect(await page.evaluate(()=>(window as any).__solanaSigns)).toBe(0)
  expect(await page.evaluate(()=>(window as any).__solanaRegisters)).toBe(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
 }
 expect(rpc).toEqual([]);expect(mutations).toEqual([])
})

test('foreign-chain marketplace and governance are closed; OpenSea remains documentary only',async({page})=>{
 await page.setViewportSize({width:390,height:900})
 await page.emulateMedia({reducedMotion:'reduce'})
 let solanaReads=0,mutations=0,documentaryReads=0
 await page.route('https://api.mainnet-beta.solana.com/**',route=>{solanaReads++;return route.abort()})
 page.on('request',request=>{if(request.method()==='POST'&&/\/transactions(?:\?|$)|\/v1\/xorus\/(execute|orders|sign)/.test(request.url()))mutations++})
 await page.route('**/v1/marketplace/opensea/collection?*',route=>{
  const request=route.request(),url=new URL(request.url())
  expect(request.method()).toBe('GET')
  expect(url.searchParams.get('chain')).toBe('solana')
  expect(url.searchParams.get('slug')).toBe('archive-test')
  documentaryReads++
  return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{ok:true,chain:'solana',collection:'archive-test',collection_name:'Collection archive test',collection_url:'https://opensea.io/collection/archive-test',mode:'read_only',on_site_order_enabled:false,items:[{identifier:'archive-1',name:'Œuvre archive test',image_url:null,opensea_url:'https://opensea.io/assets/solana/archive-1',collection:'archive-test'}]}})
 })
 for(const [path,name] of [['/marketplace/?network=solana&buy=2&list=ART-abcdef-01','market'],['/dao/?network=solana','dao']] as const){
  await visit(page,path+'&lang=fr&world=page')
  const closed=page.getByRole('region',{name:'Réseau fermé'})
  await expect(closed).toBeVisible()
  await expect(closed.getByRole('status')).toContainText('aucune connexion, signature, transaction ni conversion automatique')
  await expect(closed.getByRole('link',{name:'Ouvrir MultiversX mainnet'})).not.toHaveAttribute('href',/buy=|list=/)
  await expect(page.getByRole('button',{name:/acheter|buy|mint|essayer|voter|vote for/i})).toHaveCount(0)
  await expect(page.locator('.xa-solana-market,.xa-marketplace,.xa-dao-practice,[role="dialog"]')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
  await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/closed-'+name+'-390.png'})
 }
 expect(solanaReads).toBe(0);expect(documentaryReads).toBe(0);expect(mutations).toBe(0)
 await visit(page,'/marketplace/?network=multiversx&tab=opensea&lang=fr&world=page')
 const archive=page.getByRole('region',{name:'OpenSea · Solana'})
 await expect(archive).toBeVisible()
 await expect(archive).toContainText('Lecture seule')
 await expect(page.getByRole('group',{name:'Réseau',exact:true}).getByRole('button',{name:'MultiversX mainnet',exact:true})).toHaveAttribute('aria-pressed','true')
 await archive.locator('#xa-solana-collection').fill('archive-test')
 await archive.locator('button[type="submit"]').click()
 await expect(archive.getByRole('heading',{name:'Collection archive test'})).toBeVisible()
 await expect(archive.getByRole('link',{name:/Œuvre archive test/})).toHaveAttribute('href','https://opensea.io/assets/solana/archive-1')
 await expect(archive.getByRole('button',{name:/acheter|buy|mint|connecter|signer/i})).toHaveCount(0)
 await expect(page).toHaveURL(/network=multiversx/)
 expect(documentaryReads).toBe(1);expect(solanaReads).toBe(0);expect(mutations).toBe(0)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
})

for (const width of [390,1440]) {
 for (const theme of ['light','dark'] as const) {
  test(`art-first home preserves readable violet hero at ${width}px in ${theme} mode`,async({page})=>{
   await page.addInitScript(theme=>localStorage.setItem('xa-theme',theme),theme)
   await page.setViewportSize({width,height:900})
   await page.emulateMedia({reducedMotion:'reduce'})
   await visit(page,'/?lang=fr')
   await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
   const hero=page.locator('.xa-home-editorial')
   await expect(hero).toBeVisible()
   await expect(hero.locator('h1')).toHaveCSS('color','rgb(255, 255, 255)')
   await expect(hero).toHaveCSS('background-image',/radial-gradient/)
   await expect(hero.locator('.xa-home-editorial-art a[href^="https://explorer.multiversx.com/nfts/"]')).toHaveCount(2)
   await expect(hero.locator('.xa-home-editorial-art a[href="/explore/museum"] img')).toBeVisible()
   await expect(hero.locator('.xa-home-editorial-art')).toBeVisible()
   await expect(hero.locator('.xa-first-actions a')).toHaveCount(2)
   for(const href of ['#xa-first-what','/marketplace'])await expect(hero.locator('.xa-first-actions a[href="'+href+'"]')).toBeVisible()
   await expect(page.locator('.xa-v3-universes a[href="/explore/museum"]')).toBeVisible()
   const cityFeature=page.locator('.xa-home-feature-card[data-feature="culture-city"]')
   await expect(cityFeature).toBeVisible()
   // Explicit locale selection must survive the classic-to-game navigation.
   await expect(cityFeature).toHaveAttribute('href','/game/?lang=fr')
   await expect(cityFeature).toContainText('xArtists · ALPHA')
   await expect(cityFeature).toContainText('sans wallet ni paiement')
   await expect(hero.locator('.xa-home-feature-card[data-feature="culture-city"]')).toHaveCount(1)
   await expect(page.locator('.xa-home-feature-card[data-feature="culture-city"]')).toHaveCount(1)
   await expect(page.locator('.xa-home-editorial + .xa-first-journeys .xa-v3-universes')).toHaveCount(1)
   await expect(page.locator('.xa-home-feature canvas')).toHaveCount(0)
   await expect(page.locator('.xa-home-utilities .xa-home-personal')).toHaveCount(1)
   await expect(page.locator('.xa-home-utilities .xa-home-personal')).toBeVisible()
   await expect(hero.locator('h1')).toBeVisible()
   await expect(hero.locator('canvas')).toHaveCount(0)
   await expect(page.locator('.xa-v3-universes .xa-v3-world')).toHaveCount(4)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
   await page.screenshot({animations:'disabled',path:`artifacts/ux-mobile/editorial-home-${theme}-${width}.png`})
  })
 }
}

test('Art World restores a selected exhibition after reload and keeps scene above tools',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await visit(page,'/museum')
  const world=page.getByTestId('art-world-progress')
  await expect(world.locator('.xa-art-world-spaces button')).toHaveCount(7)
  const garage=world.getByRole('button',{name:/Garage/})
  await garage.click()
  await expect(garage).toHaveAttribute('aria-pressed','true')
  await expect(world).toContainText('2/7')
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('xa.art-world.progress.v1')||'{}').space)).toBe('garage')
  await page.reload({waitUntil:'domcontentloaded'})
  await expect(garage).toHaveAttribute('aria-pressed','true')
  await expect(world).toContainText('2/7')
  await expect(page.locator('.xa-art-world-stage')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
})

test('xOrus mainnet readout presents a recent receipt then clears it on a failed refresh', async({page})=>{
  await page.setViewportSize({width:390,height:844})
  const stamp=new Date(Date.now()-1000).toISOString()
  let unavailable=false
  await page.route('https://br-steep-sun-bab7l93p-xorushub.compute.c-8.eu-central-1.aws.neon.tech/v1/xorus/network-status',route=>route.fulfill({
    status:unavailable?503:200,headers:{'access-control-allow-origin':'*'},json:unavailable?{ok:false}:{
      ok:true,schema:'xorus_network_status/v1',mode:'read_only',execution_authorized:false,trading_enabled:false,
      signing_authorized:false,executable:false,independently_verified_market_signals:0,
      checked_at:stamp,receipt_source_sha:'1'.repeat(40),
      agents:[{network:'multiversx',status:'observed',source_data_at:stamp,finalized_height:123456},
        {network:'solana',status:'observed',source_data_at:stamp,finalized_height:654321}]
    }
  }))
  await page.goto('/intelligence/xorus/?lang=fr',{waitUntil:'domcontentloaded'})
  const readout=page.getByTestId('xorus-network-status')
  await expect(readout).toBeVisible()
  await expect(readout.locator('strong')).toHaveCount(2)
  await expect(readout).toContainText('Dernier cycle')
  await expect(readout).toContainText('lecture seule')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
  await page.screenshot({animations:'disabled',path:'artifacts/ux-mobile/xorus-mainnet-receipt-390.png'})
  unavailable=true
  await readout.getByRole('button',{name:'Actualiser les réseaux'}).click()
  await expect(readout).toContainText('Aucun reçu récent disponible')
  await expect(readout.locator('strong')).toHaveCount(0)
})


test('NFT Factory downloads a real collection and its manifest without writes', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  const writes:string[]=[]
  page.on('request',request=>{
    if(request.method()==='POST' && /\/v1\/studio\/media\/|\/transactions(?:\/|\?|$)/.test(request.url()))
      writes.push(request.url())
  })
  await visit(page,'/create/nft-factory/?lang=fr')
  await page.getByLabel('Nombre de NFT (1–100)').fill('2')
  await page.getByRole('button',{name:'Continuer : vérifier mon œuvre'}).click()
  const rights=page.getByRole('checkbox',{name:/Je confirme disposer des droits/})
  const exporter=page.getByTestId('collection-archive')
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0foAAAAASUVORK5CYII=', 'base64')
  await exporter.getByLabel('Images de la collection').setInputFiles([
    {name:'02.png',mimeType:'image/png',buffer:png}, {name:'01.png',mimeType:'image/png',buffer:png},
  ])
  const build=exporter.getByRole('button',{name:'Préparer l’archive IPFS', exact:true})
  await expect(build).toBeDisabled()
  await rights.check()
  await build.click()
  const [archive]=await Promise.all([
    page.waitForEvent('download'),
    exporter.getByRole('button',{name:'Télécharger l’archive IPFS',exact:true}).click(),
  ])
  expect(archive.suggestedFilename()).toBe('xartists-collection.car')
  expect(readFileSync(await archive.path()).length).toBeGreaterThan(500)
  const [manifest]=await Promise.all([
    page.waitForEvent('download'),
    exporter.getByRole('button',{name:'Télécharger le manifeste',exact:true}).click(),
  ])
  const result=JSON.parse(readFileSync(await manifest.path(),'utf8'))
  expect(result.ipfs_pinned).toBe(false)
  expect(result.archive_root).toMatch(/^bafyrei/)
  expect(result.editions.map((row:{source_name:string})=>row.source_name)).toEqual(['01.png','02.png'])
  expect(result.editions[0].metadata_uri).toMatch(/^ipfs:\/\/bafy/)
  await rights.uncheck()
  await expect(exporter.getByRole('button',{name:'Télécharger l’archive IPFS'})).toHaveCount(0)
  const openDraft=async()=>{
    await page.getByRole('navigation',{name:'Étapes de création NFT'}).getByRole('button',{name:/3\. Publier/}).click()
    const draft=page.getByTestId('factory-production-draft')
    await draft.getByLabel('Manifeste de collection (JSON)').setInputFiles({
      name:'collection.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(result))
    })
    await draft.getByLabel('Adresse publique MultiversX de l’artiste').fill('erd1mmh2j5y8esv2tmmyeau3hr4xa2u2te3zc3j9wumn3v5vm8uvsczqnucj5l')
    await draft.getByLabel('Identifiant de collection MultiversX').fill('ATELIER-abcdef')
    await draft.getByRole('button',{name:'Préparer / retrouver le lot'}).click()
    await expect(draft).toContainText('2 transactions non signées préparées')
    const walletStep=draft.getByTestId('factory-wallet-step')
    await expect(walletStep.getByRole('button',{name:'Vérifier puis ouvrir xPortal'})).toBeDisabled()
    await expect(walletStep.getByRole('checkbox')).toBeDisabled()
    return draft
  }
  const first=await openDraft()
  const [journal]=await Promise.all([
    page.waitForEvent('download'),first.getByRole('button',{name:'Exporter le journal local'}).click()
  ])
  const initial=JSON.parse(readFileSync(await journal.path(),'utf8'))
  expect(initial.revision).toBe(0)
  expect(initial.journal.entries).toHaveLength(2)
  await page.reload({waitUntil:'domcontentloaded'})
  const restored=await openDraft()
  await expect(restored).toContainText('révision 0')
  await restored.getByLabel('Royalties (%)').fill('7')
  await restored.getByRole('button',{name:'Préparer / retrouver le lot'}).click()
  await expect(restored.getByRole('alert')).toContainText('Journal différent du plan')
  await expect(restored.getByRole('button',{name:'Exporter le plan non signé'})).toHaveCount(0)
  expect(writes).toEqual([])
})

test('a Factory manifest can reach Studio collection selection after public IPFS verification', async ({page})=>{
  const { exportLocalCollectionArchive } = await import('../apps/frontend/src/lib/collectionArchive.mjs')
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0foAAAAASUVORK5CYII=', 'base64')
  const draft={edition:1,name:'Reflets violets #0001',description:'Image de recette',attributes:[]}
  const {manifest}=await exportLocalCollectionArchive({
    title:'Reflets violets',files:[new File([png],'01.png',{type:'image/png'})],editions:[draft],rightsDeclared:true,
  })
  const row=manifest.editions[0]
  const metadata=JSON.stringify({
    name:draft.name,description:draft.description,image:row.image_uri,attributes:[],
    properties:{category:'image',mime:'image/png',image_sha256:row.image_sha256,edition:1},
  })
  let available=false
  const writes:string[]=[]
  const reads:string[]=[]
  page.on('request',request=>{
    if(request.method()==='POST' && /\/v1\/studio\/media\/|\/transactions(?:\/|\?|$)/.test(request.url()))
      writes.push(request.url())
  })
  await page.route('https://ipfs.filebase.io/ipfs/**', route => {
    const headers={'access-control-allow-origin':'*'}
    const cid=new URL(route.request().url()).pathname.split('/').at(-1)
    reads.push(cid || '')
    if(!available) return route.fulfill({status:404,headers})
    if(cid===row.image_uri.slice(7)) return route.fulfill({status:200,headers,body:png})
    if(cid===row.metadata_uri.slice(7)) return route.fulfill({status:200,headers,body:metadata})
    return route.fulfill({status:404,headers})
  })
  await page.setViewportSize({width:390,height:844})
  await visit(page,'/create/nft-factory/?lang=fr')
  await page.getByRole('button',{name:/3\. Publier/}).click()
  await page.getByRole('link',{name:'Poursuivre dans Creator Studio'}).click()
  const importer=page.getByTestId('studio-manifest-import')
  await expect(importer).toBeVisible()
  await importer.getByLabel('Manifeste de collection (.json)').setInputFiles({
    name:'collection.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(manifest)),
  })
  const verify=importer.getByRole('button',{name:'Vérifier l’édition sur IPFS'})
  await expect(verify).toBeDisabled()
  await importer.getByRole('checkbox',{name:'Je détiens les droits de publier cette œuvre.'}).check()
  await verify.click()
  await expect(importer.getByRole('alert')).toContainText('indisponibles sur la passerelle IPFS')
  await expect(page.getByRole('heading',{name:'Choisir une collection',exact:true})).toHaveCount(0)
  available=true
  await verify.click()
  await expect(page.getByRole('heading',{name:'Choisir une collection',exact:true})).toBeVisible()
  await expect(page.getByTestId('studio-manifest-verified')).toBeVisible()
  await expect(page.locator('#xa-studio-mint')).toContainText(draft.name)
  expect(reads).toContain(row.image_uri.slice(7))
  expect(reads).toContain(row.metadata_uri.slice(7))
  expect(writes).toEqual([])
})

test('Studio portable draft preserves exact local bytes and rejects corruption without writes',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 const writes:string[]=[]
 page.on('request',req=>{if(req.method()==='POST'&&/\/v1\/studio\/media\/|\/transactions(?:\/|\?|$)/.test(req.url()))writes.push(req.url())})
 await visit(page,'/studio/?lang=fr')
 await page.getByTestId('studio-open-art').click()
 const media=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==','base64')
 await page.locator('.xa-visual-studio input[type=file][multiple]').setInputFiles({name:'portable.png',mimeType:'image/png',buffer:media})
 await page.locator('#xa-visual-work-title').fill('Brouillon de test')
 await page.locator('#xa-visual-work-description').fill('Création privée')
 await page.getByRole('button',{name:'Préparer un brouillon privé'}).click()
 const link=page.getByRole('link',{name:'Télécharger le brouillon (.xartdraft)'})
 const [download]=await Promise.all([page.waitForEvent('download'),link.click()])
 const bytes=readFileSync(await download.path())
 expect(bytes.subarray(0,8).toString()).toBe('XADRAFT1')
 const n=bytes.readUInt32BE(8),manifest=JSON.parse(bytes.subarray(12,12+n).toString())
 expect(manifest.media.sha256).toBe(createHash('sha256').update(media).digest('hex'))
 expect(bytes.subarray(12+n)).toEqual(media)
 await page.reload();await page.getByTestId('studio-open-art').click()
 const restore=page.locator('input[type=file][accept=".xartdraft"]')
 await restore.setInputFiles({name:'portable.xartdraft',mimeType:'application/octet-stream',buffer:bytes})
 await expect(page.locator('a[download="portable.png"]')).toBeVisible()
 await expect(page.locator('#xa-visual-work-title')).toHaveValue('Brouillon de test')
 await expect(page.locator('#xa-visual-work-description')).toHaveValue('Création privée')
 const corrupt=Buffer.from(bytes);corrupt[corrupt.length-1]^=1
 await restore.setInputFiles({name:'corrupt.xartdraft',mimeType:'application/octet-stream',buffer:corrupt})
 await expect(page.locator('.xa-visual-studio-message')).toContainText(/invalide|endommagé|trop volumineux/i)
 await expect(page.locator('#xa-visual-work-title')).toHaveValue('Brouillon de test')
 expect(writes).toEqual([])
})

test('Studio creates a real local PNG and hands it to NFT preparation without writes', async ({page})=>{
 await page.setViewportSize({width:390,height:844})
 const writes:string[]=[]
 page.on('request',req=>{
  if(req.method()==='POST' && /\/v1\/studio\/media\/|\/transactions(?:\/|\?|$)/.test(req.url()))writes.push(req.url())
 })
 await visit(page,'/studio/?lang=fr')
 await page.getByTestId('studio-open-art').click()
 const atelier=page.locator('.xa-visual-studio')
 await expect(atelier).toBeVisible()
 await expect(atelier.getByRole('link',{name:'Télécharger le PNG'})).toHaveCount(0)
 await atelier.getByTestId('studio-generate-art').click()
 await expect(atelier.locator('.xa-visual-studio-media-row')).toHaveCount(1)
 const image=atelier.locator('.xa-visual-studio-frame img')
 await expect(image).toHaveJSProperty('naturalWidth',1024)
 await expect(image).toHaveJSProperty('naturalHeight',1024)
 await expect(image).toHaveAttribute('src',/^blob:/)
 const [download]=await Promise.all([
  page.waitForEvent('download'),
  atelier.getByRole('link',{name:'Télécharger le PNG'}).click(),
 ])
 expect(download.suggestedFilename()).toMatch(/^xartists-[a-f0-9]{8}\.png$/)
 const png=readFileSync(await download.path())
 expect(png.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a')
 expect(png.readUInt32BE(16)).toBe(1024)
 expect(png.readUInt32BE(20)).toBe(1024)
 expect(png.length).toBeLessThanOrEqual(2*1024*1024)
 await atelier.locator('.xa-visual-studio-publication button.primary').click()
 await expect(page.locator('#xa-studio-mint')).toContainText(/xartists-[a-f0-9]{8}\.png/)
 await expect(page.locator('#xa-studio-mint input[type="checkbox"]:checked')).toHaveCount(0)
 expect(writes).toEqual([])
})


for (const template of ['chromatic','botanical','monochrome']) {
 test('Factory renders actual '+template+' PNGs, associates exact bytes and never publishes', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  const writes:string[]=[]
  page.on('request',req=>{
   if(req.method()==='POST'&&/\/v1\/studio\/media\/|\/transactions(?:\/|\?|$)/.test(req.url()))writes.push(req.url())
  })
  await visit(page,'/create/nft-factory/?lang=fr')
  await page.getByLabel('Nombre de NFT (1–100)').fill('2')
  await page.getByLabel('Modèle',{exact:true}).selectOption(template)
  await page.getByRole('button',{name:'Continuer : vérifier mon œuvre'}).click()
  const renderer=page.getByTestId('factory-template-renderer')
  const generate=renderer.getByRole('button',{name:'Générer les images',exact:true})
  const rights=page.getByRole('checkbox',{name:/Je confirme disposer des droits/})
  await expect(generate).toBeDisabled()
  await rights.check()
  await generate.click()
  const preview=renderer.locator('img')
  await expect(preview).toHaveJSProperty('naturalWidth',768)
  await expect(preview).toHaveJSProperty('naturalHeight',768)
  await expect(preview).toHaveAttribute('src',/^blob:/)
  const save=async()=>{
   const [download]=await Promise.all([page.waitForEvent('download'),renderer.getByRole('button',{name:'Télécharger le PNG'}).click()])
   const png=readFileSync(await download.path())
   expect(png.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a')
   expect(png.readUInt32BE(16)).toBe(768)
   expect(png.readUInt32BE(20)).toBe(768)
   return {name:download.suggestedFilename(),digest:createHash('sha256').update(png).digest('hex')}
  }
  const first=await save()
  await renderer.getByRole('button',{name:'Suivante',exact:true}).click()
  const second=await save()
  expect(first.name).toBe('edition-0001.png')
  expect(second.name).toBe('edition-0002.png')
  expect(first.digest).not.toBe(second.digest)
  const exporter=page.getByTestId('collection-archive')
  await exporter.getByRole('button',{name:'Préparer l’archive IPFS',exact:true}).click()
  const [manifest]=await Promise.all([page.waitForEvent('download'),exporter.getByRole('button',{name:'Télécharger le manifeste',exact:true}).click()])
  const result=JSON.parse(readFileSync(await manifest.path(),'utf8'))
  expect(result.editions.map((row:{image_sha256:string})=>row.image_sha256)).toEqual([first.digest,second.digest])
  expect(result.ipfs_pinned).toBe(false)
  await rights.uncheck()
  await expect(preview).toHaveCount(0)
  await expect(exporter.getByRole('button',{name:'Télécharger le manifeste'})).toHaveCount(0)
  expect(writes).toEqual([])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
 })
}

test('Studio exports a private physical artwork distribution ZIP on mobile without wallet or external publication', async ({page})=>{
 await page.setViewportSize({width:390,height:844})
 const writes:string[]=[]
 await visit(page,'/studio/?lang=fr')
 page.on('request',req=>{if(req.method()==='POST'&&/\/(transactions|listings|v1\/studio\/media)(?:\/|\?|$)/.test(req.url()))writes.push(req.url())})
 const panel=page.locator('#xa-studio-distribution')
 await panel.locator('summary').click()
 const exportButton=panel.getByRole('button',{name:'Exporter le dossier privé ZIP'})
 await expect(exportButton).toBeDisabled()
 await panel.locator('#xa-dist-role').selectOption('gallery')
 await panel.locator('#xa-dist-stock').selectOption('listed')
 for(const [key,value] of Object.entries({title:'Le Passage',artist:'Créatrice test',medium:'Huile sur toile',year:'2026',dimensions:'80 x 60 cm',condition:'Bon état',description:'Tableau original aux pigments bruns.',provenance:'Atelier de la créatrice',price:'1250,05'}))
  await panel.locator('#xa-dist-'+key).fill(value)
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')
 await panel.locator('#xa-dist-images').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:png})
 await panel.getByRole('checkbox',{name:/Je déclare être autorisé/}).check()
 await expect(panel).toContainText('ne publie pas une autre annonce')
 const [download]=await Promise.all([page.waitForEvent('download'),exportButton.click()])
 expect(download.suggestedFilename()).toBe('xartists-dossier-distribution.zip')
 const zip=readFileSync(await download.path())
 expect(zip.readUInt32LE(0)).toBe(0x04034b50)
 const length=zip.readUInt32LE(18),nameLength=zip.readUInt16LE(26),extra=zip.readUInt16LE(28),start=30+nameLength+extra
 const manifest=JSON.parse(zip.subarray(start,start+length).toString())
 expect(manifest.stock.hold).toBe(true)
 expect(manifest.channels.every((c:{publication:string})=>c.publication==='not_submitted')).toBe(true)
 expect(manifest.listingEnabled).toBe(false)
 expect(manifest.images[0].sha256).toBe(createHash('sha256').update(png).digest('hex'))
 await expect(panel).toContainText('Dossier exporté. Stock à confirmer')
 expect(writes).toEqual([])
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(12)
})


test('merch collection uses the actual local catalog and brand masters at 360px',async({page})=>{
 await page.setViewportSize({width:360,height:844})
 await page.emulateMedia({reducedMotion:'reduce'})
 const supplierCalls:string[]=[]
 page.on('request',req=>{if(req.url().includes('api.printful.com'))supplierCalls.push(req.url())})
 await visit(page,'/marketplace/?lang=fr')
 const panel=page.locator('#xa-merch-collection')
 await panel.scrollIntoViewIfNeeded()
 await expect(panel.getByRole('heading',{name:'Collection xArtists · Atelier'})).toBeVisible()
 await expect(panel.locator('li')).toHaveCount(12)
 await panel.getByRole('button',{name:'Textile',exact:true}).click()
 await expect(panel.locator('li')).toHaveCount(4)
 await panel.getByRole('button',{name:'Tout',exact:true}).click()
 await expect(panel.locator('li')).toHaveCount(12)
 await expect(panel).toContainText('Aucun article disponible à la commande')
 await expect(panel.getByRole('link',{name:'Visiter le showroom 3D'})).toHaveAttribute('href',/\/game\/\?atelier=GH-03#cityShops$/)
 for(const image of await panel.locator('img').all()){
  await image.scrollIntoViewIfNeeded()
  await expect.poll(()=>image.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true)
 }
 expect(await panel.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(2)
 await expect(panel.getByRole('button',{name:/acheter|payer|commander/i})).toHaveCount(0)
 expect(supplierCalls).toEqual([])
 await panel.screenshot({path:'artifacts/ux-mobile/merch-collection-360.png'})
 await panel.getByText('Personnaliser avec ma photo',{exact:true}).click()
 const imageData=await page.evaluate(()=>{
  const c=document.createElement('canvas')
  c.width=8;c.height=6
  const ctx=c.getContext('2d')!
  ctx.fillStyle='#ff0000';ctx.fillRect(0,0,8,6)
  return c.toDataURL().split(',')[1]
 })
 const picker=panel.locator('input[type=file]')
 await picker.setInputFiles({name:'local.png',mimeType:'image/png',buffer:Buffer.from(imageData,'base64')})
 const preview=panel.locator('canvas')
 await expect(preview).toBeVisible()
 await panel.locator('select').selectOption('XART-POSTER')
 await expect(preview).toHaveAttribute('width','360')
 expect(await preview.evaluate((c:HTMLCanvasElement)=>c.getContext('2d')!.getImageData(20,20,1,1).data[0])).toBe(255)
 await panel.getByRole('button',{name:'Effacer ma photo'}).click()
 await expect(preview).toBeHidden()
 await expect(preview).toHaveAttribute('width','1')
 await expect(picker).toHaveValue('')
})

test('private merch operator dashboard at mobile width does not overflow or invent margin',async({page})=>{
 await page.setViewportSize({width:360,height:844})
 // Local fixture, neither provider data nor actual user records.
 const {buildMerchOperatorDashboard,renderMerchDashboardHtml}=await import('../services/access-api/src/merchOperatorDashboard.mjs')
 const html=renderMerchDashboardHtml(buildMerchOperatorDashboard({now:Date.now()}))
 await page.setContent(html)
 await expect(page.getByRole('heading',{name:'Gestion commerciale xArtists'})).toBeVisible()
 await expect(page.getByText('Aucun registre importé.')).toBeVisible()
 await expect(page.getByText('Aucune commande importée.')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2)
 await page.screenshot({fullPage:true,path:'artifacts/ux-mobile/merch-private-dashboard-360.png'})
})


for(const theme of ['light','dark'] as const){
 test('merch titles, techniques and prices stay readable at 360px in '+theme,async({page})=>{
  await page.addInitScript(t=>localStorage.setItem('xa-theme',t),theme)
  await page.setViewportSize({width:360,height:844})
  await page.emulateMedia({reducedMotion:'reduce'})
  await visit(page,'/marketplace/?lang=fr')
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
  const cards=page.locator('#xa-merch-collection .xa-merch-item')
  await expect(cards).toHaveCount(12)
  const colors=await cards.evaluateAll(items=>items.flatMap(item=>
   Array.from(item.querySelectorAll('h3,p'),el=>({
    label:el.textContent,ink:getComputedStyle(el).color,paper:getComputedStyle(item).backgroundColor
   }))
  ))
  expect(colors).toHaveLength(36)
  for(const sample of colors)expect(contrastRatio(sample.ink,sample.paper),sample.label||theme).toBeGreaterThanOrEqual(4.5)
 })
}

test('GH-03 opens from the catalog route and clears the local preview on exit',async({page})=>{
 await page.setViewportSize({width:360,height:800})
 await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext
  Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{configurable:true,value:function(this:HTMLCanvasElement,type:string,...args:unknown[]){
   return type.includes('webgl')?null:Reflect.apply(original,this,[type,...args])
  }})
 })
 await page.goto('/game/?atelier=GH-03#cityShops',{waitUntil:'domcontentloaded'})
 await expect(page.locator('#shopChoice')).toHaveValue('stage-hall')
 await expect(page.locator('#mallStopChoice')).toHaveValue('GH-03')
 await page.locator('#shopGuide').click()
 const shop=page.locator('#mallUnitDialog')
 await expect(shop).toBeVisible()
 await expect(shop.locator('#mallUnitTitle')).toContainText('GH-03')
 await shop.locator('details summary').click()
 const png=await page.evaluate(()=>{
  const source=document.createElement('canvas')
  source.width=120;source.height=40
  const ctx=source.getContext('2d')!
  ctx.fillStyle='#135724';ctx.fillRect(0,0,120,40)
  return source.toDataURL().split(',')[1]
 })
 const picker=shop.locator('input[type=file]')
 await picker.setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
 const preview=shop.locator('canvas')
 await expect(preview).toBeVisible()
 const pixel=()=>preview.evaluate((c:HTMLCanvasElement)=>Array.from(c.getContext('2d')!.getImageData(15,15,1,1).data))
 expect(await pixel()).toEqual([19,87,36,255])
 await shop.locator('[data-fit]').click()
 expect(await pixel()).toEqual([255,255,255,255])
 await shop.locator('[data-reset]').click()
 expect(await pixel()).toEqual([19,87,36,255])
 await preview.scrollIntoViewIfNeeded()
 const box=await preview.boundingBox()
 if(!box)throw Error('Missing canvas')
 const x=box.x+box.width/2,y=box.y+box.height/2
 await page.mouse.move(x,y);await page.mouse.down()
 await page.mouse.move(x+25,y,{steps:5});await page.mouse.up()
 expect(Number(await shop.locator('input[type=range]').nth(2).inputValue())).toBeLessThan(0)
 await shop.locator('#mallUnitClose').click()
 await expect(preview).toHaveCount(0)
 await page.locator('#shopGuide').click()
 await expect(picker).toHaveValue('')
 await expect(shop.locator('details')).not.toHaveAttribute('open','')
})
