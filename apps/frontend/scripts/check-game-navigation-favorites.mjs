import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist'),dir=process.env.NAVIGATION_SCREEN_DIR||'navigation-proof';
await mkdir(dir,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+path);
 if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return}
 if((await stat(file)).isDirectory())file=resolve(file,'index.html');
 res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(file));
}catch{res.writeHead(404).end('not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const d of [{name:'desktop',viewport:{width:1440,height:1000}},{name:'mobile',viewport:{width:390,height:844},mobile:true}]){
  const ctx=await browser.newContext({viewport:d.viewport,deviceScaleFactor:1,isMobile:!!d.mobile,hasTouch:!!d.mobile});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const click=async selector=>d.mobile?page.locator(selector).tap():page.locator(selector).click();
  const waitText=async(selector,value)=>{await page.locator(selector).filter({hasText:value}).waitFor({timeout:90000});};
  const row=page.locator('#directory li[data-place-id="museum"]'),pin='#directory li[data-place-id="museum"] .notebook-pin';
  const map=async()=>{await click('#menuToggle');await click('[data-notebook-view="map"]');};
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await waitText('#renderStatus','Ville 3D locale');await enableExtendedControls(page);
  await map();await waitText('#count','0 / 48');
  const stage=await page.locator('.stage').boundingBox(),drawer=await page.locator('#city-directory').boundingBox();
  assert(stage&&drawer&&stage.height>=100);
  assert(stage.x+stage.width<=drawer.x+1||drawer.x+drawer.width<=stage.x+1||
   stage.y+stage.height<=drawer.y+1||drawer.y+drawer.height<=stage.y+1,'directory overlaps actual scene');
  await page.locator('#search').fill('museum galerie');
  assert.equal(await page.locator('#directory li[data-place-id]').count(),1);
  assert.equal(await row.getAttribute('data-discovered'),'false');
  assert.equal(await row.locator('.notebook-place').count(),0);
  assert.equal(await page.locator(pin).getAttribute('aria-pressed'),'false');
  await click(pin);assert.equal(await page.locator(pin).getAttribute('aria-pressed'),'true');
  await click('#favoriteFilter');assert.equal(await page.locator('#favoriteFilter').getAttribute('aria-pressed'),'true');
  await page.locator('#search').fill('');
  assert.equal(await page.locator('#directory li[data-place-id]').count(),1);
  // Real favorite selection in a fresh guest, still without service access.
  await page.screenshot({path:resolve(dir,d.name+'-favorites.png'),timeout:120000});
  await click('#menuClose');
  await click('.play-more > summary');await page.locator('#qualityMode').selectOption('performance');await waitText('#qualityStatus','65 %');
  await click('.play-more > summary');
  await page.reload({waitUntil:'domcontentloaded'});await waitText('#renderStatus','Ville 3D locale');await enableExtendedControls(page);
  assert.equal(await page.locator('#qualityMode').inputValue(),'performance');
  await map();await click('#favoriteFilter');
  assert.equal(await page.locator('#directory li[data-place-id]').count(),1);
  assert.equal(await page.locator(pin).getAttribute('aria-pressed'),'true');
  await click('#directory li[data-place-id="museum"] .notebook-route');
  await page.locator('#city-directory').waitFor({state:'hidden',timeout:90000});
  await waitText('#navigationCue','Musée');
  assert(await page.locator('#serviceFrame').isHidden());
  assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0);
  await page.screenshot({path:resolve(dir,d.name+'-route.png'),timeout:120000});
  await map();await waitText('#count','0 / 48');
  assert.equal(await row.getAttribute('data-discovered'),'false');
  assert.equal(await row.getAttribute('data-route-current'),'true');
  await click('#clearRoute');await waitText('#waypoint','Aucune destination');
  await click('#favoriteFilter');
  assert.equal(await page.locator('#favoriteFilter').getAttribute('aria-pressed'),'false');
  await page.locator('#search').fill('museum galerie');await click(pin);
  assert.equal(await page.locator(pin).getAttribute('aria-pressed'),'false');
  assert.deepEqual(errors,[]);
  console.log('PASS',d.name,'search/favorite/filter/persistence/route/clear; guest remains locked');
  await ctx.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
