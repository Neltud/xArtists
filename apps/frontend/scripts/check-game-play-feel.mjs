import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {physicsPractice} from '../public/game/city-practice-physics.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(f));}
 catch{res.writeHead(404).end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const initial={player:{x:0,z:0},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0};
assert(!blocked(initial.player.x,initial.player.z,2.1));assert(!blockedVehicle(initial.car.x,initial.car.z,2.2));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1200,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await context.addInitScript(seed=>{if(!localStorage.getItem('culture-city-checkpoint-v1'))localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify(seed))},initial);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+(mobile?'/game/?place=academy':'/game/'),{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:45000});await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   await page.locator('#jumpAction:not([disabled])').waitFor();
   // Observe rendered telemetry only, with no simulation/state injection.
   await page.evaluate(()=>{window.__feelFrames=[];const sample=()=>{const d=document.querySelector('#world').dataset;window.__feelFrames.push({height:+d.jumpHeight,speed:+d.playerSpeed});if(window.__feelFrames.length>3000)window.__feelFrames.shift();requestAnimationFrame(sample)};requestAnimationFrame(sample)});
   const frames=()=>page.evaluate(()=>window.__feelFrames.slice());
   const reset=()=>page.evaluate(()=>{window.__feelFrames=[]});
   const wait=async fn=>{const start=Date.now();while(Date.now()-start<120000){const s=await frames();if(fn(s))return s;await new Promise(r=>setTimeout(r,150));}throw Error('play-feel telemetry timeout '+JSON.stringify((await frames()).slice(-8)))};
   const landed=s=>s.some(q=>q.height>.15)&&s.at(-1)?.height===0;
   if(!mobile){
    await reset();await page.keyboard.press('Space');
    const short=await wait(landed),tapPeak=Math.max(...short.map(q=>q.height));
    assert(tapPeak>.15&&tapPeak<.6,'short jump: '+tapPeak);
    await reset();await page.keyboard.down('Space');
    try{const full=await wait(s=>s.some(q=>q.height>.78));assert(Math.max(...full.map(q=>q.height))>tapPeak+.20);}
    finally{await page.keyboard.up('Space');}
    await wait(landed);
    await reset();await page.keyboard.down('ArrowUp');await page.keyboard.down('Shift');
    try{await wait(s=>s.some(q=>q.speed>4.6));}
    finally{await page.keyboard.up('Shift');await page.keyboard.up('ArrowUp');}
    await wait(s=>s.at(-1)?.speed<.1&&s.some(q=>q.speed>4.6));
    console.log('PASS desktop short/full jump; short peak',tapPeak,'; responsive sprint and stop');
   }else{
    await page.locator('#moveJoystick').scrollIntoViewIfNeeded();
    await page.locator('#jumpAction').scrollIntoViewIfNeeded();
    const j=await page.locator('#moveJoystick').boundingBox(),b=await page.locator('#jumpAction').boundingBox();assert(j&&b&&b.height>=44);
    const cdp=await context.newCDPSession(page);
    const stick={x:j.x+j.width/2,y:j.y+j.height*.16,id:1},hop={x:b.x+b.width/2,y:b.y+b.height/2,id:2};
    await reset();
    try{
     const hits=await page.evaluate(([stick,hop])=>[document.elementFromPoint(stick.x,stick.y)?.closest('#moveJoystick')?.id,document.elementFromPoint(hop.x,hop.y)?.closest('#jumpAction')?.id],[stick,hop]);
     assert.deepEqual(hits,['moveJoystick','jumpAction'],'both physical touch targets must be hit-testable');
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick]});
     await wait(s=>s.some(q=>q.speed>.55));
     assert(await page.locator('#moveJoystick').evaluate(el=>el.classList.contains('joystick-active')),'first finger starts real walking');
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick,hop]});
     await wait(s=>s.some(q=>q.speed>.55&&q.height>.25));
     await wait(landed);
     assert(await page.locator('#moveJoystick').evaluate(el=>el.classList.contains('joystick-active')),'second finger must not cancel movement');
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach();}
    console.log('PASS mobile concurrent joystick and jump; touch release and landing');
   }
   await wait(s=>s.at(-1)?.speed<.1);
   if(process.env.PLAY_FEEL_SCREENSHOTS){
    await mkdir(process.env.PLAY_FEEL_SCREENSHOTS,{recursive:true});
    const clip=await page.locator('#world').boundingBox();assert(clip&&clip.width>0&&clip.height>0);
    await page.screenshot({clip,timeout:90000,path:resolve(process.env.PLAY_FEEL_SCREENSHOTS,(mobile?'mobile':'desktop')+'.png')});
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close()}
 }
 // A fresh test guest starts beside the real sculpture-garden pad. The
 // only seeded state is position; target scoring must follow actual contact.
 const context=await browser.newContext({viewport:{width:1200,height:900},deviceScaleFactor:1});
 try{
  const seed={...initial,player:{x:physicsPractice.x-1.6,z:physicsPractice.z},yaw:0};
  assert(!blocked(seed.player.x,seed.player.z,.65));
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await context.addInitScript(seed=>{if(!localStorage.getItem('culture-city-checkpoint-v1'))localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify(seed))},seed);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:45000});await enableExtendedControls(page);
  await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
  const waitBall=async predicate=>{
   const deadline=Date.now()+120000;
   let b;
   while(Date.now()<deadline){
    b=await page.locator('#world').evaluate(e=>JSON.parse(e.dataset.practicePhysics||'null'));
    if(b&&predicate(b))return b;
    await new Promise(r=>setTimeout(r,150));
   }
   throw Error('practice challenge telemetry timeout '+JSON.stringify(b));
  };
  const still=await waitBall(b=>b.bounces>0&&Math.abs(b.vy)<.01&&b.challenge===0);
  assert.equal(still.contacts,0);
  await page.keyboard.down('ArrowRight');
  try{await waitBall(b=>b.contacts>0);}finally{await page.keyboard.up('ArrowRight');}
  const scored=await waitBall(b=>b.challenge===1);
  assert(scored.contacts>0&&scored.travel>.15);
  assert.match(await page.locator('#near').textContent(),/Cible 2\/3/);
  if(process.env.PLAY_FEEL_SCREENSHOTS){
   const clip=await page.locator('#world').boundingBox();assert(clip);
   await page.screenshot({clip,timeout:90000,path:resolve(process.env.PLAY_FEEL_SCREENSHOTS,'practice-challenge.png')});
  }
  await page.keyboard.press('e');
  await waitBall(b=>b.challenge===0&&b.contacts===0);
  assert.deepEqual(errors,[]);
  console.log('PASS practice challenge: genuine keyboard push scored target 1 and E restarted');
 }finally{await context.close()}
}finally{await browser?.close();await new Promise(r=>server.close(r))}
