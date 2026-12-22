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
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000})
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
