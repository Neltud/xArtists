import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export async function checkCulturalAtlas(browser,origin){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'fr-FR'})
 try{
  await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
  await context.addInitScript(()=>{try{localStorage.setItem('xartists_lang','fr')}catch{}})
  const page=await context.newPage()
  const open=async()=>{
   await page.goto(origin+'/game/?place=tours',{waitUntil:'domcontentloaded'})
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(page);
   await page.locator('#menuToggle').tap()
   await page.locator('#notebook-tours').tap()
   const atlas=page.frameLocator('#serviceFrame').getByTestId('cultural-atlas')
   await atlas.getByLabel('Région',{exact:true}).waitFor({timeout:30000})
   return atlas
  }
  let atlas=await open()
  await atlas.getByLabel('Région',{exact:true}).selectOption('africa')
  await atlas.getByRole('searchbox').fill('Dakar')
  const dakar=atlas.locator('[data-city="dakar"]')
  await dakar.waitFor()
  assert.match(await dakar.textContent(),/salle 3D non disponible/)
  await dakar.getByRole('button',{name:'Ajouter au carnet'}).tap()
  await atlas.getByLabel('Mon carnet uniquement',{exact:false}).check()
  assert.equal(await atlas.locator('[data-city]').count(),1)
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:30000}),atlas.getByRole('button',{name:'Exporter mon carnet (JSON)'}).tap()])
  assert.equal(download.suggestedFilename(),'xartists-cultural-passport.json')
  const file=JSON.parse(await readFile(await download.path(),'utf8'))
  assert.equal(file.kind,'personal-wishlist-not-bookings')
  assert.deepEqual(file.destinations.map(x=>x.id),['dakar'])
  await page.locator('#serviceClose').tap()
  atlas=await open()
  await atlas.getByLabel('Mon carnet uniquement',{exact:false}).check()
  await atlas.locator('[data-city="dakar"]').getByRole('button',{name:'Retirer du carnet'}).waitFor()
  await atlas.getByLabel('Mon carnet uniquement',{exact:false}).uncheck()
  await atlas.getByRole('searchbox').fill('Tokyo')
  await atlas.locator('[data-city="tokyo"]').getByRole('button',{name:'Tokyo National Museum',exact:false}).waitFor()
  await page.locator('#serviceClose').tap()
 }finally{await context.close()}
 console.log('PASS cultural atlas: in-game mobile directory, regional search, persistent passport and JSON export')
}

export async function checkDailyArtLab(browser,origin){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'fr-FR'})
 try{
  await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
  await context.addInitScript(()=>{try{localStorage.setItem('xartists_lang','fr')}catch{}})
  const page=await context.newPage()
  let failed=0
  // The city now reads the same public archive for its own panels. Fail only
  // the embedded DAILY service's first request so its error/retry is exercised.
  await page.route('**/data/daily/editions.json',route=>{
   if(route.request().frame().parentFrame()&&failed++===0)return route.abort();
   return route.continue();
  })
  await page.goto(origin+'/game/?place=daily',{waitUntil:'domcontentloaded'})
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(page);
  await page.locator('#menuToggle').tap()
  await page.locator('#notebook-daily').tap()
  const frame=page.frameLocator('#serviceFrame'),lab=frame.locator('section[aria-labelledby="daily-art-lab-title"]')
  await lab.getByRole('heading',{name:'Humain / Machine'}).waitFor({timeout:30000})
  await frame.getByRole('alert').filter({hasText:'Archive indisponible'}).waitFor()
  const before=await lab.getByRole('img').getAttribute('src')
  await lab.getByRole('button',{name:'Nouvelle composition'}).tap()
  await lab.getByLabel('Palette').selectOption('1')
  assert.notEqual(await lab.getByRole('img').getAttribute('src'),before)
  const [download]=await Promise.all([page.waitForEvent('download'),lab.getByRole('button',{name:'Exporter SVG'}).tap()])
  assert.equal(download.suggestedFilename(),'xartists-study-2-1.svg')
  assert.match(await readFile(await download.path(),'utf8'),/^<svg xmlns=/)
  await frame.getByRole('button',{name:'Réessayer'}).tap()
  await frame.getByRole('alert').filter({hasText:'Archive indisponible'}).waitFor({state:'hidden',timeout:30000})
  assert(failed>=2)
  await page.locator('#serviceClose').tap()
 }finally{await context.close()}
 console.log('PASS DAILY local art laboratory, independent from archive error; SVG export and archive retry')
}
