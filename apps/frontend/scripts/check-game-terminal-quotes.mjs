import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict'
import {approachTerminal} from './check-game-terminal-approach.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'

// Network guard covers the external providers and the bundled headline files.
// NFT listing and read-only chain traffic are deliberately not quote matches.
const quoteRequest = /coingecko\.|frankfurter\.|gold-api\.|coinbase\.|binance\.|\/economics\b|\/mex\/(pairs|tokens\/prices)\/|\/data\/(live_news|mvx_news)\.json|\/v1\/xorus\/analysis/i
// The game may read its own published street/hall snapshot. A service frame
// may not. All external provider requests and dynamic analysis stay forbidden.
export const permittedGameSnapshot=(req,origin)=>{
 try { const u=new URL(req.url()),frame=new URL(req.frame().url());
  return req.method()==='GET'&&u.origin===origin&&u.pathname==='/data/live_news.json'&&!u.search&&frame.origin===origin&&frame.pathname==='/game/';
 }catch{return false}
}
const wait = (root, selector, text) => root.locator(selector).filter({hasText:text}).waitFor({timeout:20000})
const tape = '[data-testid="market-quotes-first"]'
export async function checkGameTerminalQuotes(browser, origin){
 const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
 const desktop=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'})
 try {
  for(const ctx of [mobile,desktop])await ctx.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
  for(const [place,path] of [['command','command'],['lia','xorus']]){
   const page=await mobile.newPage(), requests=[]
   page.on('request',req=>{if(quoteRequest.test(req.url())&&!permittedGameSnapshot(req,origin)) requests.push(req.url())})
   await page.goto(origin+'/game/?place='+place,{waitUntil:'domcontentloaded'})
   await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
   const placeLabel=await page.locator('#mode').innerText()
   await approachTerminal(page,page,roomFor(buildings.find(b=>b.id===place),'hall'))
   await page.locator('#enter').tap()
   await page.locator('#serviceOpen').tap()
   const frame=page.frameLocator('#serviceFrame')
   await frame.locator('.xa-app[data-immersive="true"] h1').first().waitFor({timeout:20000})
   if(path==='xorus')await frame.locator('#xorus-edition-title').waitFor({timeout:10000})
   assert.equal(await frame.locator(tape).count(),0)
   assert.deepEqual(requests,[])
   await page.locator('#serviceClose').tap()
   await page.locator('#serviceDialog').waitFor({state:'hidden'})
   assert.equal(await page.locator('#mode').innerText(),placeLabel)
   // Keep the production CSP intact: wait for the public DOM state without eval.
   await page.locator('#serviceFrame[src]').waitFor({state:'detached'})
   await page.close()

   const native=await desktop.newPage(), nativeRequests=[]
   native.on('request',req=>{if(quoteRequest.test(req.url())&&!permittedGameSnapshot(req,origin))nativeRequests.push(req.url())})
   for(const query of ['?world=3d','']){
    await native.goto(origin+'/intelligence/'+path+'/'+query,{waitUntil:'domcontentloaded'})
    await native.locator('.xa-spatial-frame').waitFor({timeout:20000})
    await native.locator('.xa-spatial-service-link').click()
    await native.locator('.xa-spatial-service-open h1').first().waitFor({timeout:20000})
    assert.equal(await native.locator(tape).count(),0)
    assert.deepEqual(nativeRequests,[])
    await native.getByRole('button',{name:/Retour au lieu|Return to place/}).click()
    await native.locator('.xa-spatial-service-open').waitFor({state:'hidden'})
   }
   await Promise.all([
    native.waitForRequest(req=>quoteRequest.test(req.url()),{timeout:20000}),
    native.goto(origin+'/intelligence/'+path+'/?view=page',{waitUntil:'domcontentloaded'}),
   ])
   await native.locator(tape).waitFor({timeout:20000})
   await native.close()
  }
 }finally{await Promise.all([mobile.close(),desktop.close()])}
 console.log('PASS Command Center and xOrus terminals stay quote-free; only same-origin game snapshots are permitted; classic retains its tape')
}
