import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(path!==root&&!path.startsWith(root+sep))return res.writeHead(403).end();
  if((await stat(path)).isDirectory())path=resolve(path,'index.html');
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(path));
 }catch{res.writeHead(404).end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 // This is a mobile viewport and deliberate renderer fallback, not an installed
 // iPhone/Android device or a wallet test. Guest reachability must work anyway.
 browser=await chromium.launch({headless:true,args:['--disable-webgl','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'allow'});
 await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const page=await context.newPage();
 await page.goto(origin+'/game/',{waitUntil:'load'});
 await page.locator('#fallbackStage').waitFor({state:'visible',timeout:45000});
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/service-worker.js'),{},{timeout:45000});
 const state=await page.evaluate(async()=>{
  const reg=await navigator.serviceWorker.getRegistration('/');
  const m=await fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json());
  return {scope:reg.scope,active:reg.active.scriptURL,id:m.id,display:m.display,start:m.start_url,play:m.shortcuts[0].url};
 });
 assert.deepEqual(state,{scope:origin+'/',active:origin+'/service-worker.js',id:'/',display:'standalone',start:'/',play:'/game/'});
 console.log('PASS direct standalone guest document is controlled by the existing root service worker');
 const profile=async p=>{
  // The accessible renderer opens the directory automatically. In the 3D
  // state it is closed. Follow the actual visible UI rather than clicking
  // the toggle behind an already-open modal.
  if(!await p.locator('#city-directory').isVisible())await p.locator('#menuToggle').click();
  await p.locator('#city-directory').waitFor({state:'visible'});
  if(!await p.locator('#playerProgressPanel').evaluate(el=>el.open))await p.locator('#playerProgressPanel > summary').click();
  await p.locator('#playerNickname').waitFor({state:'visible'});
 };
 await profile(page);
 await page.locator('#playerNickname').fill('PWA QA');
 await page.locator('#playerNicknameForm button').click();
 await page.locator('#playerNicknameStatus').filter({hasText:'enregistré sur cet appareil'}).waitFor();
 await page.close();
 const reopened=await context.newPage();
 // The installed root start URL is the explicit mode chooser now. Keep the
 // previous worker controlling the app, but do not register another before choice.
 await reopened.addInitScript(()=>{window.__pwaHomeNewRegistrations=0;const proto=ServiceWorkerContainer.prototype,register=proto.register;proto.register=function(...args){window.__pwaHomeNewRegistrations++;return Reflect.apply(register,this,args)}});
 await reopened.goto(origin+state.start,{waitUntil:'domcontentloaded'});
 await reopened.locator('.mode-home').waitFor({state:'visible',timeout:60000});
 assert.equal(new URL(reopened.url()).pathname,'/');
 await reopened.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/service-worker.js'),{},{timeout:45000});
 const beforeChoice=await reopened.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration('/');return{scope:reg.scope,active:reg.active.scriptURL,newRegistrations:window.__pwaHomeNewRegistrations}});
 assert.deepEqual(beforeChoice,{scope:state.scope,active:state.active,newRegistrations:0});
 const gameChoice=reopened.locator('.mode-home-game');const href=await gameChoice.getAttribute('href');
 assert.match(href,/^\/game\/\?lang=(fr|en|es|de|ru|uk|zh|ar)$/);
 await gameChoice.tap();
 await reopened.waitForURL(new URL(href,origin).href,{timeout:60000});
 await reopened.locator('#fallbackStage').waitFor({state:'visible',timeout:45000});
 await reopened.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/service-worker.js'),{},{timeout:45000});
 await profile(reopened);
 assert.equal(await reopened.locator('#playerNickname').inputValue(),'PWA QA');
 console.log('PASS direct guest game registers first-party worker, stable manifest, root chooser preserves worker, explicit Game choice reopens game and local profile persists in mobile Chromium emulation. No native installation or signing proof.');
 await context.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
