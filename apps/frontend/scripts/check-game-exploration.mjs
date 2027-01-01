import {enableExtendedControls,focusWorld,touchRect} from './check-game-hud-controls.mjs';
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
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(page,{map:true});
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

// Verify horizontal motion while airborne, including two independent touch pointers.
export async function checkMovingJump(browser,origin){
 for(const mobile of [false,true]){
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1200,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  try{
   const page=await ctx.newPage();await page.goto(origin+'/game/?place=academy',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(page,{map:true});
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   await waitForRead(()=>page.evaluate(()=>document.querySelector('#map').dataset.localZ!==undefined&&!document.querySelector('#jumpAction').disabled),v=>v,{label:'moving jump ready'});
   await page.evaluate(()=>{let a=[];window.jumpTrace=a;const map=document.querySelector('#map'),world=document.querySelector('#world');const tick=()=>{a.push({z:+map.dataset.localZ,h:+world.dataset.jumpHeight});if(a.length<1000)requestAnimationFrame(tick)};requestAnimationFrame(tick)});
   // With bounded acceleration and the HUD publishing at 10 Hz, four RAF
   // observations can still describe a single early telemetry sample. Keep
   // the actual movement control held until the complete jump has landed.
   const airborne=async()=>{
    await waitForRead(()=>page.evaluate(()=>window.jumpTrace.filter(x=>x.h>.1).length),v=>v>=4,{timeout:30000,label:'four observed airborne frames'});
    await waitForRead(()=>page.evaluate(()=>{const t=window.jumpTrace;return t.some(x=>x.h>.1)&&+document.querySelector('#world').dataset.jumpHeight===0&&!document.querySelector('#jumpAction').disabled}),v=>v,{timeout:30000,label:'moving jump landed while input still held'});
   };
   if(!mobile){await focusWorld(page);await page.keyboard.down('ArrowUp');try{await page.keyboard.down('Space');try{await waitForRead(()=>page.evaluate(()=>window.jumpTrace.filter(x=>x.h>.1).length),v=>v>=4,{timeout:30000,label:'four observed held-jump airborne frames'})}finally{await page.keyboard.up('Space')}await airborne()}finally{await page.keyboard.up('ArrowUp')}}
   else{await touchRect(page,'#moveJoystick');const jump=await touchRect(page,'#jumpAction'),joystick=await page.locator('#moveJoystick').boundingBox(),cdp=await ctx.newCDPSession(page);
    const stick={x:joystick.x+joystick.width/2,y:joystick.y+joystick.height*.18,id:1},button={x:jump.x+jump.width/2,y:jump.y+jump.height/2,id:2};
    assert.deepEqual(await page.evaluate(([stick,button])=>[document.elementFromPoint(stick.x,stick.y)?.closest('#moveJoystick')?.id,document.elementFromPoint(button.x,button.y)?.closest('#jumpAction')?.id],[stick,button]),['moveJoystick','jumpAction']);
    const initial=Number(await page.locator('#map').getAttribute('data-local-z'));
    try{
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick]});
     await waitForRead(()=>page.evaluate(()=>({active:document.querySelector('#moveJoystick').classList.contains('joystick-active'),z:+document.querySelector('#map').dataset.localZ})),v=>v.active&&Math.abs(v.z-initial)>.10,{label:'first finger starts real walking'});
     // CDP touchEnd requires an empty touchPoints array. A partial touchEnd
     // can cancel the first finger on some Chromium versions. Keep both
     // actual touches down throughout the jump, then release them together.
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick,button]});
     await airborne();
     assert(await page.locator('#moveJoystick').evaluate(el=>el.classList.contains('joystick-active')),'jump touch must not cancel the first finger');
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    await waitForRead(()=>page.locator('#moveJoystick').evaluate(el=>!el.classList.contains('joystick-active')),v=>v,{label:'both fingers released'});
   }
   const trace=await page.evaluate(()=>window.jumpTrace.filter(t=>t.h>.1));const spread=Math.max(...trace.map(t=>t.z))-Math.min(...trace.map(t=>t.z));assert(spread>.10,'player must advance while airborne; measured spread '+spread.toFixed(3)+' m');console.log('PASS simultaneous move and jump',mobile?'multitouch mobile':'keyboard desktop',spread.toFixed(2));
  }finally{await ctx.close()}
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkExploration(browser,origin);await checkMovingJump(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
