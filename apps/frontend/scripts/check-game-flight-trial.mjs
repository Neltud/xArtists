import {enableExtendedControls} from './check-game-hud-controls.mjs';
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
const initial={player:{x:2,z:0},car:{x:5,z:0,heading:Math.PI/2+Math.atan(3/28),speed:0},yaw:Math.PI/2};
assert(corridor(initial.car));
let browser;
try {
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1200,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await context.addInitScript(seed=>{if(!localStorage.getItem('culture-city-checkpoint-v1'))localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify(seed))},initial);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:45000});await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   await page.locator('#trafficMode').evaluate(e=>{e.value='calm';e.dispatchEvent(new Event('change'))});
   const read=()=>page.evaluate(()=>{const d=document.querySelector('#world').dataset;return {phase:d.electricFlightMode,height:+d.electricFlightHeight,x:+d.electricFlightX,z:+d.electricFlightZ,speed:+d.electricFlightSpeed,trial:d.flightTrialPhase,count:+d.flightTrialCount}});
   const wait=async fn=>{const start=Date.now();while(Date.now()-start<120000){const s=await read();if(fn(s))return s;await new Promise(r=>setTimeout(r,150));}throw Error('trial telemetry timeout '+JSON.stringify(await read())+' / '+(await page.locator('#near').textContent()))};
   const activate=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
   await activate('#vehicle');await activate('#flightTrialAction');await wait(s=>s.trial==='ready');
   const toggle=()=>mobile?activate('#electricFlightAction'):page.keyboard.press('r');
   // The HUD is synchronous with the action handler; render telemetry is
   // not. Never issue another toggle merely because a captured canvas frame
   // still reports ground. That can undo an accepted climb on a slow GPU.
   const flightButton=page.locator('#electricFlightAction'),trialButton=page.locator('#flightTrialAction');
   // Software rendering can leave traffic unchanged across many wall-clock
   // retries. Wait for a rendered frame before trying the real input again.
   const takeoffDeadline=Date.now()+120000;
   let hint='';
   for(let i=0;Date.now()<takeoffDeadline;i++){
    if(await flightButton.getAttribute('aria-pressed')==='true')break;
    assert.equal(await trialButton.textContent(),'Quitter le défi','challenge must still be armed before each real takeoff request');
    await toggle();
    const pressed=await flightButton.getAttribute('aria-pressed'),st=await read();
    hint=await page.locator('#near').textContent();
    console.log('takeoff request',mobile?'mobile':'desktop',i,'HUD',pressed,'telemetry',JSON.stringify(st),'hint',hint);
    if(pressed==='true')break;
    assert.equal(await trialButton.textContent(),'Quitter le défi','refused takeoff must retain the armed challenge');
    assert.deepEqual(errors,[]);
    const remaining=takeoffDeadline-Date.now();
    if(remaining<=0)break;
    await page.waitForFunction(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(true))),null,{timeout:remaining});
    await page.waitForTimeout(700);
   }
   assert.equal(await flightButton.getAttribute('aria-pressed'),'true','actual HUD accepted takeoff / '+hint);
   await wait(s=>s.phase==='cruise'&&s.height===5&&s.trial==='flying');
   const screenshot=async suffix=>{if(!process.env.FLIGHT_TRIAL_SCREENSHOTS)return;await mkdir(process.env.FLIGHT_TRIAL_SCREENSHOTS,{recursive:true});await page.locator('#world').scrollIntoViewIfNeeded();const clip=await page.locator('#world').boundingBox();assert(clip&&clip.width>0&&clip.height>0);await page.screenshot({clip,timeout:90000,path:resolve(process.env.FLIGHT_TRIAL_SCREENSHOTS,(mobile?'mobile':'desktop')+'-'+suffix+'.png')});};
   await screenshot('gate');
   // Real keyboard or touch joystick controls only. Release throttle ahead
   // of the finish, then use measured position to approach the final circle.
   const driveUntil=async (reverse,predicate)=>{let cdp;const key=reverse?'ArrowDown':'ArrowUp';
    if(mobile){const box=await page.locator('#moveJoystick').boundingBox();assert(box);cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height*(reverse ? .84 : .16)}]});}else await page.keyboard.down(key);
    try{return await wait(predicate);}finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else await page.keyboard.up(key);}
   };
   await driveUntil(false,s=>s.x>=14.0);let q=await wait(s=>Math.abs(s.speed)<.001);assert(q.count>=2);
   // Full throttle, even after release, can coast past the finish on a
   // slow touch renderer. Use the actual analogue joystick for the final
   // correction, not a shorter simulated interval or an injected position.
   // At 18% magnitude maximum forward speed is 1.8 m/s (reverse .81 m/s);
   // normal 8m/s² release plus a bounded frame is under 0.4m.
   const fineDriveUntil=async(reverse,predicate)=>{
    const stick=page.locator('#moveJoystick'),box=await stick.boundingBox(),thumb=await stick.locator('.joystick-thumb').boundingBox();
    assert(box&&thumb,'joystick precision control must be visible');
    const radius=Math.max(1,(box.width-thumb.width)/2-4),travel=.14+.86*.18;
    const x=box.x+box.width/2,y=box.y+box.height/2+(reverse?1:-1)*radius*travel;
    let cdp;
    if(mobile){cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});}
    else{await page.mouse.move(x,y);await page.mouse.down();}
    try{
     await page.locator('#moveJoystick.joystick-active').waitFor({state:'visible',timeout:15000});
     return await wait(predicate);
    }finally{
     if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
     else await page.mouse.up();
    }
   };
   console.log('actual stopped approach',mobile?'mobile':'desktop',JSON.stringify(q));
   for(let i=0;i<5&&(q.count!==3||Math.hypot(q.x-18,q.z-18*3/28)>1.8);i++){
    if(q.count<3){
     // The final gate needs a genuine forward crossing of x=18, not merely
     // a stop within the circle's radius. If we overshot without scoring,
     // physically back up first and retry the forward crossing.
     if(q.x>=18)await fineDriveUntil(true,s=>s.x<=17.55);
     else await fineDriveUntil(false,s=>s.x>=18.05);
    }else if(q.x>18.3){await fineDriveUntil(true,s=>s.x<=18.3);}
    else if(q.x<17.7){await fineDriveUntil(false,s=>s.x>=17.7);}
    else break;
    q=await wait(s=>Math.abs(s.speed)<.001);
    console.log('actual stopped precision correction',i,JSON.stringify(q));
   }
   assert.equal(q.count,3);assert(corridor(q));assert(Math.hypot(q.x-18,q.z-18*3/28)<=1.8,'within real finish circle '+JSON.stringify(q));
   await screenshot('finish');
   for(let i=0;i<25;i++){
    if(await flightButton.getAttribute('aria-pressed')==='false')break;
    const st=await read(),label=await flightButton.textContent();
    // Only the synchronous HUD may authorize a landing toggle: an earlier
    // cruise frame cannot undo a descent already accepted by the handler.
    if(label==='Atterrir · R'&&st.phase==='cruise'&&Math.abs(st.speed)<.001){await toggle();console.log('landing request',i,await flightButton.textContent(),JSON.stringify(await read()));}
    await page.waitForTimeout(600);
   }
   q=await wait(s=>s.phase==='ground'&&s.height===0&&s.trial==='complete');assert.equal(q.count,3);assert.equal(q.speed,0);assert(corridor(q));
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')));assert(Math.hypot(saved.car.x-q.x,saved.car.z-q.z)<.02);
   assert.deepEqual(errors,[]);await screenshot('landed');console.log('PASS actual three airborne gates and accepted touchdown',mobile?'mobile':'desktop');
  }finally{await context.close()}
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
