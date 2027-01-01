import {enableExtendedControls} from './check-game-hud-controls.mjs';
// Real Chromium guest atlas proof. No state injection; the UI and the
// existing read-only accepted crowd snapshot are the only observations.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {readCheckpoint} from '../public/game/city-motion.mjs';
import {blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {installNpcAtlasObserver} from './npc-atlas-observer.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist'),output=resolve(process.env.NPC_ROUTINE_PROOF||'npc-routine-proof');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.mp3':'audio/mpeg','.wav':'audio/wav'};
const requestLog=[];
const server=createServer(async(req,res)=>{
 try{
  requestLog.push({method:req.method,url:req.url});
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
  let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();
  if((await stat(f)).isDirectory())f=resolve(f,'index.html');
  res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
  res.end(req.method==='HEAD'?undefined:await readFile(f));
 }catch{res.writeHead(404).end('not found')}
});
await mkdir(output,{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const initial=readCheckpoint(null);
assert(!blocked(initial.player.x,initial.player.z,.65));assert(!blockedVehicle(initial.car.x,initial.car.z,2.2));
const knownOptionalCoverage='https://xartists-access-api.onrender.com/v1/public/world-coverage';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const timeout=240000;
let browser;
async function snapshot(detail){
 // This attribute is written only while rendering the real selected atlas
 // actor. Its timestamp advances on newly observed engine snapshots, not
 // when the test happens to poll a stale DOM or when a menu is clicked.
 return detail.evaluate(el=>{
  const d=el.dataset;
  if(!d.residentId)return null;
  return {id:d.residentId,at:Number(d.observedAt),x:Number(d.observedX),z:Number(d.observedZ),
   moving:d.observedMoving==='true',trail:Number(d.observedTrailSize),text:el.textContent};
 });
}
function verifySample(sample,id,label){
 assert.equal(sample.id,id);
 assert([sample.at,sample.x,sample.z,sample.trail].every(Number.isFinite));
 assert(sample.trail>=0&&sample.trail<=24,'bounded real six-second trail');
 assert(sample.text.includes(label),'selected resident label must actually be shown');
 const m=sample.text.match(/ : X (-?\d+\.\d) \/ Z (-?\d+\.\d) · (en déplacement|immobile)$/);
 assert(m,'real visible coordinate and gait text missing: '+sample.text);
 assert(Math.abs(Number(m[1])-sample.x)<=.051&&Math.abs(Number(m[2])-sample.z)<=.051);
 assert.equal(m[3],sample.moving?'en déplacement':'immobile');
 assert(!blocked(sample.x,sample.z,.40),'map reported an actor inside collision geometry');
}
async function verifyCyanMarker(canvas){
 // The real 2D canvas draws the selected marker #8de7ff at the center
 // when following. Inspect native pixels, not a mock draw call or a CSS label.
 const result=await canvas.evaluate(c=>{
  const ctx=c.getContext('2d'),x=Math.floor(c.width/2),y=Math.floor(c.height/2);
  const a=ctx.getImageData(x-4,y-4,9,9).data;let cyan=0;
  for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-141)<12&&Math.abs(a[i+1]-231)<12&&a[i+2]>=243&&a[i+3]>=240)cyan++;
  const b=c.getBoundingClientRect();return {cyan,width:c.width,height:c.height,displayWidth:b.width,displayHeight:b.height};
 });
 assert(result.width>0&&result.height>0&&result.displayHeight>0&&result.displayWidth>0);
 assert(result.cyan>=15,'tracked marker is not really drawn in center: '+JSON.stringify(result));
 return result;
}
function verifyEvidence(proof,id,label){
 assert.deepEqual(proof.issues,[]);
 assert(proof.walkEvidence,'did not show actual walking displacement');
 assert(proof.restEvidence,'did not show a real observed pause');
 assert.equal(proof.captures.length,2);
 for(const [i,row] of proof.samples.entries()){
  verifySample(row,id,label);
  assert.equal(row.selected,id);assert(row.follow&&row.people);assert.match(row.summary,/simulation locale$/);
  if(i)assert(row.at>proof.samples[i-1].at,'native samples must be distinct and ordered');
 }
 const {walkEvidence:w,restEvidence:r}=proof;
 const group=e=>proof.samples.slice(e.firstIndex,e.lastIndex+1);
 for(const e of [w,r]){
  assert.deepEqual(proof.samples[e.firstIndex],e.first);assert.deepEqual(proof.samples[e.lastIndex],e.last);
  assert(e.firstIndex<e.lastIndex);
 }
 assert(group(w).every(p=>p.moving)&&distance(w.first,w.last)>=.35&&w.last.trail>=2);
 const rest=group(r);
 assert.equal(rest.length,r.observations);assert(rest.length>=3&&r.last.at-r.first.at>=550);
 assert(rest.every(p=>!p.moving&&distance(r.first,p)<=.025),'actual consecutive stationary positions changed');
 for(const phase of ['movement','pause']){
  const c=proof.captures.find(q=>q.phase===phase),e=phase==='movement'?w:r;
  assert(c,'missing synchronous '+phase+' canvas evidence');assert.deepEqual(c.sample,e.last);
  assert.deepEqual(c.after,c.sample,'observed state changed during synchronous canvas capture');
  assert(c.detailVisibility.visible,'actual detail was clipped or hidden at capture');
  assert(c.marker.cyan>=15&&c.marker.width>0&&c.marker.height>0&&c.marker.displayWidth>0&&c.marker.displayHeight>0);
  assert(c.png.startsWith('data:image/png;base64,'));
 }
}
async function collectObserved(page,detail,id,label,device){
 // Native DOM is observed in the page itself, even while the Playwright
 // driver is slow. Poll only compact completion status; never take a
 // compositor screenshot or scroll during the required motion/stop groups.
 await detail.scrollIntoViewIfNeeded();
 await page.evaluate(installNpcAtlasObserver,{id,label});
 const deadline=Date.now()+timeout;
 while(Date.now()<deadline){
  const status=await page.evaluate(()=>{const p=window.__npcAtlasObserver?.proof;return p?{finished:p.finished,count:p.samples.length,issues:p.issues}:null;});
  if(status?.finished)break;
  await delay(350);
 }
 const proof=await page.evaluate(()=>{const o=window.__npcAtlasObserver;if(!o)return null;o.stop();return o.proof;});
 assert(proof,'missing browser-side native observer');
 // Keep the entire observed evidence on disk before asserting; a failure
 // can be diagnosed without trying to recreate the motion.
 const metadata=()=>({...proof,captures:proof.captures.map(({png,...c})=>c)});
 await writeFile(resolve(output,device+'-observer.json'),JSON.stringify(metadata(),null,2));
 for(const c of proof.captures){
  if(c.png.startsWith('data:image/png;base64,')){
   await writeFile(resolve(output,device+'-'+c.phase+'-atlas.png'),Buffer.from(c.png.slice('data:image/png;base64,'.length),'base64'));
   await writeFile(resolve(output,device+'-'+c.phase+'-observation.json'),JSON.stringify({...c,png:undefined},null,2));
  }
 }
 verifyEvidence(proof,id,label);
 return metadata();
}
// A real full-window screenshot remains available for context only. It is
// explicitly phase-unclassified; compositor readback can outlive a pause.
async function rawContextScreenshot(page,detail,device){
 const before=await snapshot(detail);
 try{await page.screenshot({path:resolve(output,device+'-context-unclassified.png'),timeout:60000});
  return {file:device+'-context-unclassified.png',classification:'unclassified',before,after:await snapshot(detail)};
 }catch(e){return {file:null,classification:'unavailable',before,error:String(e?.message||e)};}
}

try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const mobile of [false,true]){
  const device=mobile?'mobile':'desktop',context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1200,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,locale:'fr-FR',serviceWorkers:'block',reducedMotion:'no-preference',acceptDownloads:false});
  const external=[],writes=[],errors=[],samples=[],captures=[];
  let page,passed=false;
  try{
   await context.route('**/*',async r=>{
    const req=r.request(),url=req.url(),method=req.method();
    if(!['GET','HEAD'].includes(method)){writes.push({url,method});return r.abort();}
    if(!url.startsWith(origin+'/')){external.push({url,method,aborted:true});return r.abort();}
    return r.continue();
   });
   page=await context.newPage();page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));
   const click=async target=>mobile?target.tap():target.click();
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page,{map:true});
   await page.locator('#world[data-population-permanent="288"]').waitFor({state:'attached'});
   // Normal guest start, no storage/clock/actor seed. Change graphics
   // through the actual public settings menu, solely for software runner.
   const settings=page.locator('.play-more>summary');
   await click(settings);await page.locator('#qualityMode').selectOption('performance');
   assert.equal(await page.locator('#qualityMode').inputValue(),'performance');await click(settings);
   // Actual native Fluidité preset and local raster status, not the old
   // pre-HD wording. Verify both displayed dimensions against real backing
   // stores and the WebGL drawing buffer; keep the exact 65% governor gate.
   const fluidStatus=/^Fluidité · (\d+) × (\d+) px · libellés (\d+) × (\d+) px · échelle 65 %(?: · \d+ i\/s mesurées)?$/;
   await page.locator('#world[data-render-mode="performance"]').waitFor({state:'attached'});
   await page.locator('#qualityStatus').filter({hasText:fluidStatus}).waitFor({state:'attached'});
   const resolution=await page.locator('#world').evaluate(c=>{const labels=document.getElementById('labels'),gl=c.getContext('webgl');return {status:document.getElementById('qualityStatus').textContent,world:[c.width,c.height],labels:[labels.width,labels.height],worldPixels:c.dataset.renderPixels,labelPixels:c.dataset.labelPixels,mode:c.dataset.renderMode,gl:gl?[gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getError()]:null};});
   const reported=resolution.status.match(fluidStatus);assert(reported,'real Fluidité status changed');
   assert.equal(resolution.mode,'performance');assert.deepEqual(resolution.world,reported.slice(1,3).map(Number));assert.deepEqual(resolution.labels,reported.slice(3,5).map(Number));
   assert.deepEqual(resolution.gl,[...resolution.world,0]);assert.equal(resolution.worldPixels,resolution.world.join('x'));assert.equal(resolution.labelPixels,resolution.labels.join('x'));
   assert.match(await page.locator('#mode').innerText(),/À pied/);
   assert.match(await page.locator('#progress').innerText(),/0\/48 lieux/);
   const mini=page.locator('#cityAtlasOpen'),panel=page.locator('#cityAtlasPanel'),canvas=page.locator('#cityAtlasCanvas'),detail=page.locator('#cityAtlasDetail');
   await mini.waitFor({state:'visible'});await click(mini);await panel.waitFor({state:'visible'});
   const summary=page.locator('#cityAtlasSummary');
   await summary.filter({hasText:/48 bâtiments · [1-9]\d* PNJ observés · simulation locale/}).waitFor();
   const stageBox=await page.locator('.stage').boundingBox(),panelBox=await panel.boundingBox();
   assert(stageBox&&panelBox&&stageBox.height>0&&stageBox.y+stageBox.height<=panelBox.y+1,'atlas must not cover the playable scene');
   const selector=page.locator('#cityAtlasResident');
   const wanted=mobile?'local-124':'local-120';
   await selector.locator('option[value="'+wanted+'"]').waitFor({state:'attached'});
   const label=(await selector.locator('option[value="'+wanted+'"]').textContent()).trim();
   assert(label,'real selected actor label');
   await selector.selectOption(wanted);
   const follow=page.locator('#cityAtlasFollow');
   await follow.scrollIntoViewIfNeeded();await follow.check();
   assert(await follow.isChecked());
   const people=page.locator('#cityAtlasPeople');assert(await people.isChecked());
   // Zoom using the public in-flow controls, while preserving follow mode.
   const zoom=page.locator('#cityAtlasZoomIn');await click(zoom);await click(zoom);
   assert(await follow.isChecked(),'zoom does not cancel actual tracking');
   await canvas.scrollIntoViewIfNeeded();await verifyCyanMarker(canvas);
   const observed=await collectObserved(page,detail,wanted,label,device);
   samples.push(...observed.samples);captures.push(...observed.captures);
   const {walkEvidence,restEvidence}=observed;
   const contextScreenshot=await rawContextScreenshot(page,detail,device);
   await click(page.locator('#cityAtlasClose'));await panel.waitFor({state:'hidden'});
   assert.equal(await detail.getAttribute('data-resident-id'),null,'closed map must clear prior observed identity');
   assert.equal(await follow.isChecked(),false);
   await mini.waitFor({state:'visible'});await page.locator('#world').waitFor({state:'visible'});
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   assert(external.every(r=>r.url===knownOptionalCoverage&&r.method==='GET'&&r.aborted),'unexpected external request '+JSON.stringify(external.filter(r=>r.url!==knownOptionalCoverage)));
   assert(requestLog.every(r=>['GET','HEAD'].includes(r.method)));
   passed=true;
   console.log('PASS actual '+device+' atlas '+wanted+' '+label+' movement '+walkEvidence.displacement.toFixed(3)+'m, real stationary update samples '+restEvidence.observations);
   await writeFile(resolve(output,device+'-proof.json'),JSON.stringify({device,passed,actor:wanted,label,walkEvidence,restEvidence,samples,captures,contextScreenshot,external,writes,errors},null,2));
  }finally{
   if(!passed){
    if(page)await page.screenshot({path:resolve(output,device+'-failure.png'),timeout:20000}).catch(()=>{});
    await writeFile(resolve(output,device+'-failed-proof.json'),JSON.stringify({device,passed,samples,captures,external,writes,errors},null,2));
   }
   await context.close();
  }
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
