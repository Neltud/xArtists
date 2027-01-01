import {enableExtendedControls} from './check-game-hud-controls.mjs';
// Full built-dist Studio interior contact proof; actual UI and accepted guest walk.
// No position/time injection, no CSS hiding, no GL-state writes, no external traffic.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist'),output=resolve(process.env.INTERIOR_SHADOW_SCREENSHOTS||'interior-shadow-proof');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const sha=data=>createHash('sha256').update(data).digest('hex');
const built={},records=[],pageErrors=[],writes=[],blockedExternalReads=[],assetFailures=[],movement=[];
let browser,server,context,page,origin;
await mkdir(output,{recursive:true});
async function preflight(){
 assert((await stat(resolve(root,'index.html'))).isFile(),'full built application missing');
 assert((await stat(resolve(root,'game/index.html'))).isFile(),'built standalone game missing');
 for(const name of ['city.mjs','city-visuals.mjs','city-interior-contact.mjs','city-architectural-light.mjs']){
  const actual=await readFile(resolve(root,'game',name)),source=await readFile(resolve('public/game',name));
  assert.equal(sha(actual),sha(source),'built renderer differs from checked source: '+name);
  built[name]={sha256:sha(actual),bytes:actual.length};
 }
}
const world=()=>page.locator('#world');
async function telemetry(){
 // Read actual current program uniform values, not just displayed dataset.
 return world().evaluate(el=>{
  const d=el.dataset,gl=el.getContext('webgl'),p=gl?.getParameter(gl.CURRENT_PROGRAM);
  let shader=null;
  if(gl&&p){
   const read=name=>{const loc=gl.getUniformLocation(p,name);if(loc===null)return null;const v=gl.getUniform(p,loc);return typeof v==='number'?v:Array.from(v);};
   const ready=read('interiorContactReady');
   if(ready!==null)shader={ready,inside:read('interior'),groundY:read('shadowGroundY'),detail:read('detailLevel'),solarReady:read('solarShadowReady'),slots:Array.from({length:8},(_,i)=>read('shadowCasters['+i+']')),lights:Array.from({length:4},(_,i)=>read('architecturalLights['+i+']'))};
  }
  return {status:d.groundShadow,casters:Number(d.groundShadowCasters),solar:d.solarShadow,solarTriangles:Number(d.solarShadowTriangles),camera:String(d.cameraEye||'').split(',').map(Number),cameraMode:d.cameraMode,speed:Number(d.playerSpeed),ceiling:d.ceilingVisible,renderWidth:el.width,renderHeight:el.height,cssWidth:el.clientWidth,cssHeight:el.clientHeight,shader,glError:gl?.getError()};
 });
}
const finiteCamera=s=>s.camera.length===3&&s.camera.every(Number.isFinite);
const finite4=q=>Array.isArray(q)&&q.length===4&&q.every(Number.isFinite);
function valid(s,mode){
 const sh=s.shader,cap=mode==='performance'||sh?.detail<.5?4:8;
 return s.status==='interior-contact-soft'&&s.solar==='analytic'&&s.solarTriangles===0&&s.cameraMode==='follow'&&finiteCamera(s)&&s.speed<.04&&s.ceiling==='true'&&sh?.ready===1&&sh.inside===1&&sh.groundY===0&&sh.solarReady===0&&sh.slots.length===8&&sh.slots.every(finite4)&&sh.lights.length===4&&sh.lights.every(finite4)&&Number.isInteger(s.casters)&&s.casters>=1&&s.casters<=cap&&s.renderWidth>0&&s.renderHeight>0&&(mode!=='performance'||sh.detail<.5)&&(mode!=='quality'||sh.detail>.5);
}
async function until(predicate,label,ms=150000){
 const started=Date.now();let last=null;while(Date.now()-started<ms){last=await telemetry();if(last.glError!=null&&last.glError!==0)throw Error('Observed real WebGL error '+last.glError);if(predicate(last))return last;await page.waitForTimeout(100);}
 throw Error(label+' '+JSON.stringify(last));
}
async function settings(mode){
 await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
 const menu=page.locator('.play-more'),summary=menu.locator('summary');
 if(await menu.getAttribute('open')===null)await summary.click();
 await page.locator('#qualityMode').selectOption(mode);
 if(await menu.getAttribute('open')!==null)await summary.click();
 assert.equal(await page.locator('#qualityMode').inputValue(),mode);
}
async function rafIntervals(){
 // No device performance inference from hosted software GL. Keep samples for investigation.
 return page.evaluate(()=>new Promise(resolve=>{
  const times=[];let ended=false;const finish=()=>{if(ended)return;ended=true;resolve(times.slice(1).map((v,i)=>v-times[i]));};
  setTimeout(finish,20000);
  function frame(t){if(ended)return;times.push(t);if(times.length===5)finish();else requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
 }));
}
function assertActualStudioSlots(s,mode){
 assert.equal(s.glError,0);
 const {slots,lights}=s.shader,active=slots.filter(q=>q[2]>0),actors=active.filter(q=>q[3]<0),objects=active.filter(q=>q[3]>0);
 assert.equal(active.length,s.casters,'UI telemetry differs from actual GL slot count');
 assert(actors.length>=1,'real avatar floor contact missing');
 assert(objects.length>=1,'real furniture floor contact missing');
 assert.equal(lights.filter(q=>q[1]>2&&Math.abs(q[3])>.01).length,4,'actual ceiling fixture light slots missing');
 const authored=[[-4.2,-1.7],[4.2,-2.1],[0,-6.4]];
 for(const q of objects)assert(authored.some(([x,z])=>Math.hypot(q[0]-x,q[1]-z)<=.131),'contact does not align with an actual Studio object base');
 if(mode==='performance'){
  assert.equal(active.length,4,'Studio Fluidité must use exactly four active real casters');
  assert(slots.slice(4).every(q=>q.every(v=>v===0)),'Fluidité used fifth or higher actual uniform slot');
 }
 if(mode==='quality'){
  // Studio hall has 3 real objects, one guide, one stationary player.
  assert.equal(active.length,5,'Quality did not retain all 5 actual Studio scene contacts');
  assert.equal(actors.length,2);assert.equal(objects.length,3);
  assert(slots.slice(5).every(q=>q.every(v=>v===0)),'unexpected Quality caster outside actual Studio scene');
 }
}
async function capture(name,mode,reference){
 const state=await until(s=>valid(s,mode),'Actual Studio contact shader '+name);
 const clip=await world().boundingBox();assert(clip&&clip.width>0&&clip.height>0);
 const screenshot=resolve(output,name+'.png');await page.screenshot({clip,timeout:120000,path:screenshot});
 const after=await telemetry(),clock=await page.locator('#clock').innerText(),district=await page.locator('#district').innerText();
 const intervals=await rafIntervals();
 records.push({name,mode,state,after,clock,district,clip,intervals,screenshotSha256:sha(await readFile(screenshot))});
 assert(valid(after,mode),'render changed before screenshot: '+JSON.stringify(after));
 assertActualStudioSlots(state,mode);assertActualStudioSlots(after,mode);
 assert(Math.hypot(...state.camera.map((n,i)=>n-after.camera[i]))<=.03,'camera drift during stationary screenshot');
 if(reference)assert(Math.hypot(...state.camera.map((n,i)=>n-reference.camera[i]))<=.03,'different actual camera between graphics modes');
 assert.deepEqual(pageErrors,[]);assert.deepEqual(writes,[]);
 assert.deepEqual(assetFailures.filter(x=>/\.(?:mjs|js|css)$/.test(x.path)),[],'missing built runtime modules');
 console.log('PASS '+name+' '+JSON.stringify({clock,district,camera:state.camera,casters:state.casters,shader:state.shader,intervals}));
 return state;
}
async function closeFloorWalk(){
 const start=await telemetry();assert(valid(start,'performance'));
 // Same accepted keyboard route as the local Studio walk. No baseline pose
 // mutation or exact scripted coordinates; observe the actual following camera.
 await world().click({position:{x:30,y:270}});
 await page.keyboard.down('ArrowUp');
 try{await until(s=>finiteCamera(s)&&s.camera[2]<=5.65,'Actual accepted Studio aisle walk',180000);}
 finally{await page.keyboard.up('ArrowUp');}
 const end=await until(s=>valid(s,'performance')&&s.camera[2]>=4.55&&s.camera[2]<=5.65,'Actual braked close floor framing',120000);
 assert(start.camera[2]-end.camera[2]>3,'camera did not move along real floor');
 movement.push({start:start.camera,end:end.camera,speed:end.speed,method:'real ArrowUp and brake at observed camera threshold; no position injection'});
 return end;
}
try{
 await preflight();
 server=createServer(async(req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
   let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();if((await stat(f)).isDirectory())f=resolve(f,'index.html');
   const bytes=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
   if(req.method==='HEAD')return res.end();res.end(bytes);
  }catch{res.writeHead(404).end('not found');}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',serviceWorkers:'block'});
 await context.route('**/*',r=>{
  const q=r.request(),url=q.url();
  if(!['GET','HEAD'].includes(q.method())){writes.push({method:q.method(),url});return r.abort();}
  if(!url.startsWith(origin+'/')){blockedExternalReads.push(url);return r.abort();}
  return r.continue();
 });
 page=await context.newPage();page.on('pageerror',e=>pageErrors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin+'/'))assetFailures.push({status:r.status(),path:new URL(r.url()).pathname});});
 page.setDefaultTimeout(150000);
 await page.goto(origin+'/game/?place=studio',{waitUntil:'domcontentloaded'});
 await settings('auto');
 // Keep the intended legacy follow-camera shader composition, selected by the real player control.
 await page.locator('#eyeView').click();await page.locator('#world[data-camera-mode="follow"]').waitFor({state:'attached'});
 const entry=await capture('studio-entry-auto','auto');
 await settings('performance');
 await capture('studio-entry-performance','performance',entry);
 await closeFloorWalk();
 const close=await capture('studio-close-performance','performance');
 await settings('quality');
 await capture('studio-close-quality','quality',close);
 await writeFile(resolve(output,'proof.json'),JSON.stringify({usable:true,built,records,movement,pageErrors,writes,blockedExternalReads,assetFailures,note:'Actual built-dist mobile Studio entry and accepted floor walk; same stationary camera per graphics comparison, real shader uniforms, exact Fluidité4/Quality5 actual contacts, four actual ceiling fixtures, no static depth pass indoors. No player/clock/GL injection or real-device FPS claim.'},null,2));
}catch(error){
 try{await page?.screenshot({timeout:30000,path:resolve(output,'failure.png')});}catch{}
 await writeFile(resolve(output,'proof.json'),JSON.stringify({usable:false,built,records,movement,pageErrors,writes,blockedExternalReads,assetFailures,error:String(error)},null,2));throw error;
}finally{await context?.close();await browser?.close();if(server)await new Promise(r=>server.close(r));}
