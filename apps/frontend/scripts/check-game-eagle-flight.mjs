import {enableExtendedControls} from './check-game-hud-controls.mjs';
import {waitForRead} from './check-game-poll.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
// Only landing needed a cadence-aware wait: slow software frames can each
// spend several seconds of wall time while advancing at most .1s of game time.
// This observer reads real rendered telemetry on genuine RAF callbacks. It
// never modifies the animation clock, presses a key or alters physics.
export function observeEagleLanding({step=1/120,frameCap=.1,simulationLimit=4.5,wallLimit=150000,stallLimit=20000}={}){
 return new Promise(resolve=>{
  let done=false,id=0,previous=null,simulated=0,carry=0,frames=0,best=Infinity,sawLanding=false,stallTimer=null,wallTimer=null;
  const start=performance.now(),read=()=>{const c=document.getElementById('world');return {altitude:Number(c?.dataset.flightHeight),mode:c?.dataset.flightMode||''}};
  let last=read();
  const finish=reason=>{if(done)return;done=true;cancelAnimationFrame(id);clearTimeout(stallTimer);clearTimeout(wallTimer);resolve({reason,...last,sawLanding,simulated,frames,wallMs:performance.now()-start});};
  const watchdog=()=>{clearTimeout(stallTimer);stallTimer=setTimeout(()=>finish('no landing progress for 20s'),stallLimit);};
  const inspect=()=>{
   last=read();if(last.mode==='landing')sawLanding=true;
   if(Number.isFinite(last.altitude)&&last.altitude<best-.01){best=last.altitude;watchdog();}
   if(sawLanding&&last.altitude===0&&last.mode==='ground'){finish('ground');return true;}
   return false;
  };
  const frame=now=>{
   if(done)return;frames++;
   if(previous!==null){const dt=Math.min(frameCap,Math.max(0,now-previous)/1000),total=Math.min(frameCap,Math.max(0,carry)+dt),steps=Math.floor((total+1e-10)/step);carry=Math.max(0,total-steps*step);simulated+=steps*step;}
   previous=now;if(inspect())return;
   if(simulated>=simulationLimit){finish('landing simulation time exceeded');return;}
   id=requestAnimationFrame(frame);
  };
  wallTimer=setTimeout(()=>finish('landing wall time exceeded'),wallLimit);watchdog();
  inspect();if(!done)id=requestAnimationFrame(frame);
 });
}
export async function waitForEagleLanding(page){
 // In the event the renderer blocks its own timers entirely, the host
 // still has a hard deadline; context cleanup aborts the observer on failure.
 let timer;try{
  const result=await Promise.race([page.evaluate(observeEagleLanding),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Landing observer host deadline exceeded')),150000);})]);
  assert.equal(result.reason,'ground','Landing failed: '+JSON.stringify(result));assert.equal(result.altitude,0);assert.equal(result.mode,'ground');assert(result.sawLanding);return result;
 }finally{clearTimeout(timer);}
}
export async function checkEagleFlight(browser,origin){
 for(const mobile of [false,true]){
  const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1200,height:900}});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await context.addInitScript(()=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x:0,z:0},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0})));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   await waitForRead(()=>page.locator('#eagleAction').isEnabled(),v=>v,{label:'flight enabled'});
   // The actual item catalogue is reachable without an account or payment.
   const activate=async selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
   await activate('#wardrobeOpen');await page.locator('#wardrobeDialog').waitFor({state:'visible'});
   assert.deepEqual(await page.locator('#equipmentCards [data-equipment]').evaluateAll(nodes=>nodes.map(el=>el.dataset.equipment)),['eagle-r01','culture-compass']);
   assert.match(await page.locator('#equipmentCards').textContent(),/aucun NFT associé ni en vente/);
   await activate('#equipmentEagle');
   assert.equal(await page.locator('#equipmentEagle').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#world').getAttribute('data-eagle-equipped'),'true');
   await activate('#wardrobeClose');await page.locator('#wardrobeDialog').waitFor({state:'hidden'});
   if(mobile)await page.locator('#eagleAction').tap();else{await page.locator('#world').click({position:{x:20,y:20}});await page.keyboard.press('h')}
   const altitude=()=>page.evaluate(()=>+document.querySelector('#world').dataset.flightHeight);
   await waitForRead(altitude,v=>v>.15,{label:'actual takeoff',timeout:30000});
   assert(await page.locator('#vehicle').isDisabled());
   // Hold the real control, rather than a synthetic loop or an injected pose.
   // On mobile Chromium CDP delivers an actual held touch contact.
   let touch=null;
   if(mobile){const box=await page.locator('#jumpAction').boundingBox();assert(box);touch=await context.newCDPSession(page);await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});}
   else await page.keyboard.down(' ');
   try{
    await waitForRead(altitude,v=>v>2,{label:'held flap ascent',timeout:30000});
    await waitForRead(()=>page.evaluate(()=>+document.querySelector('#world').dataset.eaglePower),v=>v>.5,{label:'actual flap effort',timeout:30000});
    await waitForRead(altitude,v=>v>=4.49,{label:'flight cap',timeout:30000});
    if(process.env.FLIGHT_SCREENSHOTS)await page.screenshot({path:process.env.FLIGHT_SCREENSHOTS+(mobile?'-mobile.png':'-desktop.png')});
   }finally{if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}else await page.keyboard.up(' ');}
   await waitForRead(altitude,v=>v<4.35&&v>0,{label:'released control glides down',timeout:30000});
   if(mobile)await page.locator('#eagleAction').tap();else await page.keyboard.press('h');
   await waitForEagleLanding(page);
   await waitForRead(()=>page.locator('#vehicle').isEnabled(),v=>v,{label:'vehicle restored'});
   await activate('#wardrobeOpen');await page.locator('#wardrobeDialog').waitFor({state:'visible'});
   await activate('#equipmentEagle');assert.equal(await page.locator('#world').getAttribute('data-eagle-equipped'),'false');
   const compass=await page.locator('#equipmentCompass').textContent();assert(compass.startsWith('Tracer vers '));
   await activate('#equipmentCompass');await page.locator('#wardrobeDialog').waitFor({state:'hidden'});
   assert((await page.locator('#waypoint').textContent()).includes(compass.slice('Tracer vers '.length)));
   if(!mobile){
    await activate('#wardrobeOpen');await activate('#equipmentBrowse');
    await page.locator('#serviceDialog').waitFor({state:'visible'});
    // The real market route is canonical; the legacy /marketplace is only an alias.
    assert.equal(await page.locator('#serviceFrame').getAttribute('src'),'/explore/market/?view=immersive&network=multiversx#xa-market-live-shelf');
    assert.equal(await page.locator('#serviceClassic').getAttribute('href'),'/explore/market/?view=page&network=multiversx#xa-market-live-shelf');
    await activate('#serviceClose');await page.locator('#serviceDialog').waitFor({state:'hidden'});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS eagle flight',mobile?'mobile':'desktop','takeoff, cap, landing and vehicle lock');
  }finally{await context.close()}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkEagleFlight(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
