import {enableExtendedControls,touchRect} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {roads,blockedVehicle} from '../public/game/city-map.mjs';
import {electricFlightCorridor} from '../public/game/city-electric-flight.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(f));}
 catch{res.writeHead(404).end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const corridor=electricFlightCorridor(roads,blockedVehicle);
const initial={player:{x:-90,z:-85},car:{x:-93,z:-85,heading:Math.atan2(38,-6),speed:0},yaw:Math.PI/2};
assert(corridor(initial.car));
// A single legal pre-test guest checkpoint in the quiet north ring. Once
// loaded, all state changes and input are the actual guest game controls.
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1200,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await context.addInitScript(seed=>{if(!localStorage.getItem('culture-city-checkpoint-v1'))localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify(seed))},initial);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:45000});await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   const read=()=>page.evaluate(()=>{const d=document.querySelector('#world').dataset;return {phase:d.electricFlightMode,height:+d.electricFlightHeight,x:+d.electricFlightX,z:+d.electricFlightZ,speed:+d.electricFlightSpeed}});
   const wait=async fn=>{const start=Date.now();while(Date.now()-start<120000){const s=await read();if(fn(s))return s;await new Promise(r=>setTimeout(r,200));}throw Error('flight telemetry timeout '+JSON.stringify(await read())+' / '+(await page.locator('#near').textContent()))};
   const activate=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
   await activate('#vehicle');
   await page.locator('#electricFlightAction').waitFor({state:'visible'});
   if(mobile)await activate('#electricFlightAction');else await page.keyboard.press('r');
   let current=await wait(s=>s.phase==='climb'&&s.height>.05||s.phase==='cruise');
   assert.equal(await page.locator('#electricFlightAction').getAttribute('aria-pressed'),'true');
   await page.locator('#vehicle').waitFor({state:'visible'});assert(await page.locator('#vehicle').isDisabled());
   current=await wait(s=>s.phase==='cruise'&&s.height===5);
   const from=current;
   let cdp;
   if(mobile){const box=await touchRect(page,'#moveJoystick');assert(await page.evaluate(({x,y,width,height})=>document.elementFromPoint(x+width/2,y+height*.16)?.closest('#moveJoystick')?.id==='moveJoystick',box));cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height*.16}]});}
   else await page.keyboard.down('ArrowUp');
   try{current=await wait(s=>Math.hypot(s.x-from.x,s.z-from.z)>1.3);assert.equal(current.height,5);assert(corridor(current));}
   finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else await page.keyboard.up('ArrowUp');}
   current=await wait(s=>Math.abs(s.speed)<.001);assert(current.x>from.x);
   const savedAir=await page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')));
   assert(Math.hypot(savedAir.car.x-from.x,savedAir.car.z-from.z)<.02,'airborne movement cannot overwrite ground checkpoint');
   if(process.env.ELECTRIC_FLIGHT_SCREENSHOTS){
    await mkdir(process.env.ELECTRIC_FLIGHT_SCREENSHOTS,{recursive:true});
    await page.locator('#world').scrollIntoViewIfNeeded();
    const clip=await page.locator('#world').boundingBox();assert(clip&&clip.width>0&&clip.height>0);
    await page.screenshot({clip,timeout:90000,path:resolve(process.env.ELECTRIC_FLIGHT_SCREENSHOTS,(mobile?'mobile':'desktop')+'.png')});
   }
   if(mobile)await activate('#electricFlightAction');else await page.keyboard.press('r');
   await wait(s=>s.phase==='landing'||s.phase==='ground');
   current=await wait(s=>s.phase==='ground'&&s.height===0);
   assert(corridor(current));assert.equal(current.speed,0);
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')));
   assert(Math.hypot(saved.car.x-current.x,saved.car.z-current.z)<.02,'actual touchdown saved at accepted ground position');
   const button=page.locator('#electricFlightAction');await page.locator('#electricFlightAction[aria-pressed=false]').waitFor();await page.locator('#vehicle:not([disabled])').waitFor();
   await activate('#vehicle');await button.waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);
   console.log('PASS fictional electric flight',mobile?'mobile':'desktop','actual launch, held movement, occupied-car lock, landing, ground-only checkpoint and exit');
  }finally{await context.close()}
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
