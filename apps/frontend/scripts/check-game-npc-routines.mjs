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
async function waitForSnapshot(detail,id,previousAt=-Infinity,deadline=Date.now()+timeout){
 while(Date.now()<deadline){
  const sample=await snapshot(detail);
  if(sample?.id===id&&sample.at>previousAt)return sample;
  await delay(120);
 }
 throw Error('Timed out waiting for a fresh accepted atlas sample '+id+' after '+previousAt);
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
async function capturePhase(page,canvas,detail,name,expectedMoving,id,label){
 // Preserve UI evidence: actual selected detail (full window for movement,
 // clipped DOM for rest), and an actual rendered atlas canvas image.
 // Bracket the detail screenshot with real observations, so a phase change
 // during slow software capture is never mislabeled as movement or pause.
 await detail.scrollIntoViewIfNeeded();
 const panel=page.locator('#cityAtlasPanel'),dr=await detail.boundingBox(),pr=await panel.boundingBox();
 assert(dr&&pr&&dr.y>=pr.y-2&&dr.y+dr.height<=pr.y+pr.height+2,'selected detail is clipped');
 const before=await snapshot(detail);
 if(!before||before.id!==id||before.moving!==expectedMoving)return null;
 verifySample(before,id,label);
 // A clipped, actual DOM screenshot reduces raster readback while retaining
 // the entire selected-detail UI. Capture rest on first observation (below),
 // not after its third sample, so a short pause is not spent on screenshot work.
 if(expectedMoving)await page.screenshot({path:resolve(output,name+'-detail.png'),timeout:90000});
 else await detail.screenshot({path:resolve(output,name+'-detail.png'),timeout:90000});
 const after=await snapshot(detail);
 if(!after||after.id!==id||after.moving!==expectedMoving)return null;
 verifySample(after,id,label);
 if(!expectedMoving&&distance(before,after)>.025)return null;
 // Preserve actual rendered canvas pixels directly, independently of slow
 // full-window compositor readback. For pause evidence, check the selected
 // actor again while taking those pixels; never label a moving image as rest.
 await canvas.scrollIntoViewIfNeeded();
 const cr=await canvas.boundingBox(),ar=await panel.boundingBox();
 assert(cr&&ar&&cr.y>=ar.y-2&&cr.y+cr.height<=ar.y+ar.height+2,'tracked atlas canvas is clipped');
 const marker=await verifyCyanMarker(canvas);
 if(expectedMoving)await canvas.screenshot({path:resolve(output,name+'-atlas.png'),timeout:90000});
 else{
  const shot=await canvas.evaluate(c=>({png:c.toDataURL('image/png'),state:document.getElementById('cityAtlasDetail').dataset.observedMoving,id:document.getElementById('cityAtlasDetail').dataset.residentId,x:Number(document.getElementById('cityAtlasDetail').dataset.observedX),z:Number(document.getElementById('cityAtlasDetail').dataset.observedZ)}));
  if(shot.state!=='false'||shot.id!==id||distance(before,shot)>.025)return null;
  assert(shot.png.startsWith('data:image/png;base64,'));
  await writeFile(resolve(output,name+'-atlas.png'),Buffer.from(shot.png.slice('data:image/png;base64,'.length),'base64'));
 }
 return {name,before,after,marker};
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
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();
   await page.locator('#world[data-population-permanent="288"]').waitFor({state:'attached'});
   // Normal guest start, no storage/clock/actor seed. Change graphics
   // through the actual public settings menu, solely for software runner.
   const settings=page.locator('.play-more>summary');
   await click(settings);await page.locator('#qualityMode').selectOption('performance');
   assert.equal(await page.locator('#qualityMode').inputValue(),'performance');await click(settings);
   // Independent of the pending HDR/render lot: use existing native quality
   // control and actual render status, not a feature-specific shader flag.
   await page.locator('#qualityStatus').filter({hasText:/65 % · mesure locale/}).waitFor({state:'attached'});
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
   const deadline=Date.now()+timeout;
   let last=-Infinity,previous=null,walkStart=null,restStart=null,restSamples=0,walkEvidence=null,restEvidence=null,restCapture=null;
   while(Date.now()<deadline&&(!walkEvidence||!restEvidence)){
    const row=await waitForSnapshot(detail,wanted,last,deadline);last=row.at;verifySample(row,wanted,label);
    assert.equal(await selector.inputValue(),wanted,'tracked resident disappears or changes identity');
    assert(await follow.isChecked(),'follow unexpectedly disengaged');
    assert.match(await summary.textContent(),/simulation locale$/,'atlas must observe an active simulation');
    samples.push(row);
    if(row.moving){
     if(!previous?.moving)walkStart=row;
     else walkStart??=previous;
     restStart=null;restSamples=0;restCapture=null;
     if(!walkEvidence&&walkStart&&distance(row,walkStart)>=.35&&row.trail>=2){
      const capture=await capturePhase(page,canvas,detail,device+'-movement',true,wanted,label);
      if(capture){walkEvidence={first:walkStart,last:row,displacement:distance(row,walkStart)};captures.push(capture);}
     }
    }else{
     walkStart=null;
     if(!restStart||distance(row,restStart)>.025){restStart=row;restSamples=1;restCapture=null}
     else restSamples++;
     // Start capture as soon as the real actor stops. Only accept it after
     // three distinct fresh observations at the same position, over 550ms.
     // Screenshot before/after states also have to agree with the rest group.
     if(!restEvidence&&!restCapture){
      const capture=await capturePhase(page,canvas,detail,device+'-pause',false,wanted,label);
      if(capture&&distance(capture.before,restStart)<=.025&&distance(capture.after,restStart)<=.025)restCapture=capture;
     }
     if(!restEvidence&&restCapture&&restStart&&restSamples>=3&&row.at-restStart.at>=550){
      restEvidence={first:restStart,last:row,observations:restSamples,displacement:distance(row,restStart)};captures.push(restCapture);
     }
    }
    previous=row;
   }
   assert(walkEvidence,device+' did not show actual walking displacement');assert(restEvidence,device+' did not show a real observed pause');
   assert(samples.some(r=>r.moving)&&samples.some(r=>!r.moving));
   assert(captures.length===2);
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
   await writeFile(resolve(output,device+'-proof.json'),JSON.stringify({device,passed,actor:wanted,label,walkEvidence,restEvidence,samples,captures,external,writes,errors},null,2));
  }finally{
   if(!passed){
    if(page)await page.screenshot({path:resolve(output,device+'-failure.png'),timeout:20000}).catch(()=>{});
    await writeFile(resolve(output,device+'-failed-proof.json'),JSON.stringify({device,passed,samples,captures,external,writes,errors},null,2));
   }
   await context.close();
  }
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
