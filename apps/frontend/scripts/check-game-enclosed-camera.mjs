import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
export async function checkEnclosedCamera(browser,origin){
 for(const [place,room,viewport] of [['museum','hall',{width:960,height:580}],['academy','upper',{width:390,height:844}]]){
  const context=await browser.newContext({viewport});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/game/?place='+place+'&room='+room,{waitUntil:'domcontentloaded',timeout:120000});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:120000});await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   const world=page.locator('#world');
   // First-person is the intended new default; the same real quick control
   // selects the legacy follow-camera framing before exercising both modes.
   await page.locator('#world[data-camera-mode="eyes"]').waitFor({timeout:60000});
   const initialEye=page.locator('#eyeView');await initialEye.waitFor({state:'visible',timeout:60000});assert(await initialEye.isEnabled());assert.equal(await initialEye.getAttribute('aria-pressed'),'true');
   await initialEye.click();await page.locator('#world[data-camera-mode="follow"]').waitFor({timeout:60000});assert.equal(await initialEye.getAttribute('aria-pressed'),'false');
   await world.click({position:{x:12,y:12}});
   await page.locator('#world[data-camera-mode="follow"]').waitFor({timeout:60000});
   const start=await world.getAttribute('data-camera-eye');
   if(place==='museum')await page.keyboard.press('c');
   else{
    // Eye mode is a direct quick-navigation control, not a settings control.
    // Opening Settings intentionally pauses the camera input handler.
    assert.equal(await page.locator('.play-more').getAttribute('open'),null);
    assert.equal(await page.locator('.play-help').getAttribute('open'),null);
    const eyeButton=page.locator('#eyeView');
    await eyeButton.waitFor({state:'visible',timeout:60000});assert(await eyeButton.isEnabled());
    await eyeButton.click();
    await page.locator('#eyeView[aria-pressed="true"]').waitFor({timeout:60000});
    await world.click({position:{x:12,y:12}});
   }
   await page.locator('#world[data-camera-mode="eyes"]').waitFor({timeout:60000});
   const eye=await world.getAttribute('data-camera-eye');assert.notEqual(eye,start);
   assert.equal(await page.locator('#eyeView').getAttribute('aria-pressed'),'true');
   const [x,y,z]=eye.split(',').map(Number);assert(Math.abs(y-1.72)<.02);
   await page.keyboard.down('ArrowUp');try{
    const stop=Date.now()+45000;let moved=false;
    while(Date.now()<stop){const p=(await world.getAttribute('data-camera-eye')).split(',').map(Number);if(Math.hypot(p[0]-x,p[2]-z)>.25){moved=true;break}await page.waitForTimeout(100);}
    assert(moved,'eye-level camera follows real keyboard-driven movement');
   }finally{await page.keyboard.up('ArrowUp')}
   await page.keyboard.press('c');await page.locator('#world[data-camera-mode="follow"]').waitFor({timeout:60000});
   assert.equal(await page.locator('#eyeView').getAttribute('aria-pressed'),'false');
   assert.equal(await world.evaluate(c=>c.getContext('webgl').getError()),0);
   assert.deepEqual(errors,[]);
   console.log('PASS '+place+' '+room+' '+viewport.width+'×'+viewport.height+' real movement, eyes/follow control and WebGL');
  }finally{await context.close()}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkEnclosedCamera(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
