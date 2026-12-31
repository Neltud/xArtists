import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {setTimeout as delay} from 'node:timers/promises';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
export async function checkGameInterface(browser,origin){
 for(const [width,height] of [[1200,900],[390,844],[320,720]]){
  const mobile=width<500,ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  if(mobile)await ctx.addInitScript(()=>{
   const nativeStart=AudioBufferSourceNode.prototype.start,loops=[];
   Object.defineProperty(window,'__mobileAmbientLoops',{value:loops});
   AudioBufferSourceNode.prototype.start=function(...args){
    const res=nativeStart.apply(this,args);if(this.loop)loops.push(this.context);return res;
   };
  });
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});
   await page.evaluate(()=>document.fonts.ready);
   const result=await page.evaluate(()=>{
    const box=e=>e.getBoundingClientRect();
    const stage=box(document.querySelector('.stage')),head=box(document.querySelector('.hud')),dock=box(document.querySelector('.play-dock'));
    const interactive=[...document.querySelectorAll('.hud-actions button,.play-core button')].filter(e=>e.getClientRects().length).map(e=>[box(e).width,box(e).height]);
    return {loaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),height:stage.height/innerHeight,noOverflow:document.documentElement.scrollWidth<=innerWidth,headClear:head.bottom<=stage.top,dockClear:stage.bottom<=dock.top,interactive};
   });
   assert(result.loaded.includes('Manrope')&&result.loaded.includes('Space Grotesk'));assert(result.noOverflow&&result.headClear&&result.dockClear);
   assert(result.height>(mobile?.43:.60),'scene too short '+result.height);assert(result.interactive.every(([w,h])=>w>=43&&h>=43));
   const options=page.locator('.play-more>summary');
   if(mobile){
    assert.equal(await page.locator('#ambientToggle').getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>window.__mobileAmbientLoops.length),0,'mobile must not play without gesture');
    await enableExtendedControls(page);await options.tap();
    const limit=performance.now()+15000;let audio;
    do{audio=await page.evaluate(()=>window.__mobileAmbientLoops.map(c=>c.state));if(audio.includes('running'))break;await delay(50)}while(performance.now()<limit);
    assert.deepEqual(audio,['running'],'first real touch starts exactly one native ambience context');
   }else{await enableExtendedControls(page);await options.click();}
   await page.locator('#qualityStatus').waitFor({state:'visible'});
   await page.locator('.play-more>summary').click();
   await page.locator('#menuToggle').click();assert(await page.locator('#city-directory').isVisible());
   const a=await page.locator('.stage').boundingBox(),b=await page.locator('#city-directory').boundingBox();
   assert(a.x+a.width<=b.x+1||a.y+a.height<=b.y+1,'drawer covers scene');
   // A new guest can choose a real destination immediately; no discovery
   // or service opening is inferred from looking at its route.
   assert.match(await page.locator('#notebookLocation').textContent(),/Tu es ici/);
   assert.equal(await page.locator('#directory li[data-place-id]').count(),0);
   await page.locator('#notebookFind').click();
   const focused=await page.evaluate(()=>{const e=document.getElementById('search'),panel=document.getElementById('city-directory'),head=panel.querySelector('.drawer-head'),r=e.getBoundingClientRect(),p=panel.getBoundingClientRect(),h=head.getBoundingClientRect();return {focused:e===document.activeElement,visible:r.top>=h.bottom-1&&r.bottom<=p.bottom+1,hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===e}});
   assert(focused.focused&&focused.visible&&focused.hit,'search must be genuinely visible beneath sticky header');
   assert.equal(await page.locator('#directory li[data-place-id]').count(),48);
   await page.locator('#navigationAvailability').selectOption('undiscovered');
   await page.locator('#search').fill('academie sfumato');
   const row=page.locator('#directory li[data-place-id="academy"]');
   assert.equal(await page.locator('#directory li[data-place-id]').count(),1);
   assert.equal(await row.getAttribute('data-discovered'),'false');assert.equal(await row.locator('.notebook-place').count(),0);
   assert.match(await row.textContent(),/service verrouillé/);
   const before=page.url();await row.getByRole('button',{name:'Itinéraire vers Académie Sfumato',exact:true}).click();
   await page.locator('#city-directory').waitFor({state:'hidden'});assert.equal(page.url(),before);
   assert.match(await page.locator('#navigationCue').textContent(),/Académie Sfumato/);assert.match(await page.locator('#progress').textContent(),/0\/48 lieux/);
   assert.equal(await page.locator('#serviceDialog').isVisible(),false);
   await page.locator('#menuToggle').click();assert.equal(await page.locator('#directory li[data-place-id="academy"]').getAttribute('data-route-current'),'true');
   await page.locator('#menuClose').click();assert.deepEqual(errors,[]);
   console.log('PASS readable self-hosted fonts, game-first HUD, separate drawer',width,result.height.toFixed(2));
  }finally{await ctx.close()}
 }
 await checkGameFootfall(browser,origin);
}
export async function checkGameFootfall(browser,origin){
 // Observe native one-shot scheduling in the test browser only. The wrapper
 // always calls the original Web Audio method first; no mocked context, no
 // game-state injection or production telemetry is used.
 const ctx=await browser.newContext({viewport:{width:1200,height:900},deviceScaleFactor:1});
 await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await ctx.addInitScript(()=>{
  const nativeStart=AudioBufferSourceNode.prototype.start;
  const records=[],contexts=new Set();
  Object.defineProperty(window,'__testFootfall',{value:{records,contexts}});
  AudioBufferSourceNode.prototype.start=function(...args){
   const result=nativeStart.apply(this,args);
   const record={loop:this.loop,duration:this.buffer?.duration??0,state:this.context.state,at:this.context.currentTime,ended:false};
   records.push(record);contexts.add(this.context);this.addEventListener('ended',()=>{record.ended=true},{once:true});
   return result;
  };
 });
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const sound=()=>page.evaluate(()=>{
  const p=window.__testFootfall;
  return {loops:p.records.filter(r=>r.loop),steps:p.records.filter(r=>!r.loop),contexts:[...p.contexts].map(c=>({state:c.state,time:c.currentTime}))};
 });
 const position=()=>page.locator('#map').evaluate(e=>({x:Number(e.dataset.localX),z:Number(e.dataset.localZ),zone:e.dataset.localZone}));
 // The game's CSP deliberately disallows unsafe-eval. Playwright's
 // waitForFunction invokes an eval-based predicate inside this CSP, so keep
 // predicate polling in Node and fetch only real browser observations.
 const until=async(label,check,timeout=30000)=>{
  const deadline=performance.now()+timeout;
  do{
   if(await check())return;
   await delay(50);
  }while(performance.now()<deadline);
  assert.fail('Timed out waiting for '+label);
 };
 const travel=async(key,from,minimum,stepCount=0)=>{
  await page.keyboard.down(key);
  try{
   await until('accepted movement and native step starts',async()=>{
    const p=await position();
    return p.zone===from.zone&&Math.hypot(p.x-from.x,p.z-from.z)>=minimum&&(await sound()).steps.length>=stepCount;
   },65000);
  }finally{await page.keyboard.up(key)}
 };
 const settled=async()=>{
  // At least six *actual* browser rAF samples and 500 ms of stable local
  // position, so a held/stale DOM value on a slow runner cannot masquerade
  // as movement or an idle interval. The browser only supplies observations;
  // the stability predicate and its state live here in Node.
  let rest=null;
  await until('six stable animation-frame observations across 500 ms',async()=>{
   const p=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(now=>{
    const d=document.getElementById('map').dataset;
    resolve({x:Number(d.localX),z:Number(d.localZ),zone:d.localZone,now});
   })));
   if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||!p.zone)return false;
   if(!rest||rest.zone!==p.zone||Math.hypot(p.x-rest.x,p.z-rest.z)>.002){rest={...p,frames:1};return false}
   rest.frames++;return rest.frames>=6&&p.now-rest.now>=500;
  },45000);
 };
 try{
  await page.goto(origin+'/game/?place=editions',{waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});
  const firstPosition=await position();assert.equal(firstPosition.zone,'hall');assert(Number.isFinite(firstPosition.x)&&Number.isFinite(firstPosition.z));
  const tools=page.locator('.play-more>summary'),toggle=page.locator('#ambientToggle');
  assert.equal(await toggle.getAttribute('aria-pressed'),'true','ambient preference defaults to on');
  assert.deepEqual(await sound(),{loops:[],steps:[],contexts:[]},'sound must not autoplay before a trusted gesture');
  await enableExtendedControls(page);await tools.click();
  await until('native AudioContext running on first trusted gesture without toggling',async()=>
   await toggle.getAttribute('aria-pressed')==='true'&&(await sound()).contexts.some(c=>c.state==='running'));
  let actual=await sound();assert.equal(actual.loops.length,1);assert.equal(actual.contexts.length,1);assert.equal(actual.contexts[0].state,'running');
  await tools.click();await settled();
  assert.equal((await sound()).steps.length,0,'no native footfalls while idle after opt-in');
  const start=await position();await travel('ArrowUp',start,1.55,2);await settled();
  const end=await position();assert.equal(end.zone,start.zone);assert(Math.hypot(end.x-start.x,end.z-start.z)>=1.55);
  actual=await sound();assert(actual.steps.length>=2&&actual.steps.every(x=>x.state==='running'&&x.duration>.18&&x.duration<=.191&&Number.isFinite(x.at)),'require real indoor step-buffer starts');
  const count=actual.steps.length,time=actual.contexts[0].time;
  await until('native audio clock advances while at rest',async()=>(await sound()).contexts[0]?.time>=time+.35,10000);
  assert.equal((await sound()).steps.length,count,'no additional footfalls after accepted walking stops');
  assert((await sound()).steps.some(x=>x.ended),'require a real completed one-shot audio source');
  await tools.click();await toggle.click();
  await until('native AudioContext closed after mute',async()=>{
   const {contexts}=await sound();
   return await toggle.getAttribute('aria-pressed')==='false'&&contexts.length===1&&contexts.every(c=>c.state==='closed');
  });
  await tools.click();
  const mutedStart=await position();await travel('ArrowDown',mutedStart,.85,0);await settled();
  assert.equal((await sound()).steps.length,count,'accepted movement while muted must not schedule new sound');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});
  assert.equal(await toggle.getAttribute('aria-pressed'),'false','mute survives reload');
  await enableExtendedControls(page);await tools.click();await settled();assert.deepEqual(await sound(),{loops:[],steps:[],contexts:[]},'stored mute blocks audio on first gesture');
  await toggle.click();await until('native AudioContext running after explicit re-enable',async()=>(await sound()).contexts.some(c=>c.state==='running'));
  assert.equal((await sound()).loops.length,1,'no duplicate ambience loops');
  assert.deepEqual(errors,[]);
  console.log('PASS default-on native footfalls after gesture, accepted library walking, idle, persistent mute and re-enable',count);
 }finally{await ctx.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkGameInterface(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
