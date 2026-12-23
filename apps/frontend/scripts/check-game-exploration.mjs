import {waitForRead} from './check-game-poll.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
export async function checkExploration(browser,origin){
 for(const mobile of [false,true]){
  const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1200,height:900}});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await context.addInitScript(()=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x:0,z:0},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0})));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   await page.locator('#miniMapPanel').waitFor({state:'visible'});
   const panel=await page.locator('#miniMapPanel').boundingBox(),stage=await page.locator('.stage').boundingBox();
   assert(panel.width<=stage.width*.36&&panel.height<=stage.height*.42);
   assert(panel.x>=stage.x&&panel.y>=stage.y&&panel.x+panel.width<=stage.x+stage.width+1&&panel.y+panel.height<=stage.y+stage.height+1);
   await waitForRead(()=>page.locator('#jumpAction').isEnabled(),v=>v,{label:'jump enabled'});
   await page.locator('#world').evaluate(c=>{window.jumpPeak=0;new MutationObserver(()=>{window.jumpPeak=Math.max(window.jumpPeak,+c.dataset.jumpHeight||0)}).observe(c,{attributes:true,attributeFilter:['data-jump-height']})});
   if(mobile)await page.locator('#jumpAction').tap();else{await page.locator('#world').click({position:{x:20,y:20}});await page.keyboard.press('Space')}
   await waitForRead(()=>page.evaluate(()=>window.jumpPeak),v=>v>.3,{label:'jump height'});
   await waitForRead(()=>page.evaluate(()=>+document.querySelector('#world').dataset.jumpHeight===0&&!document.querySelector('#jumpAction').disabled),v=>v,{label:'grounded'});
   assert((await page.evaluate(()=>window.jumpPeak))<=.91);
   await page.locator('#vehicle').click();await waitForRead(()=>page.locator('#jumpAction').isDisabled(),v=>v,{label:'car jump disabled'});
   await page.locator('#world').click({position:{x:15,y:15}});await page.keyboard.press('Space');
   assert.equal(await page.locator('#world').getAttribute('data-jump-height'),'0.000');
   assert.deepEqual(errors,[]);
   console.log('PASS exploration',mobile?'mobile':'desktop','overlay, ballistic jump, landing, car brake protection');
  }finally{await context.close()}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkExploration(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
