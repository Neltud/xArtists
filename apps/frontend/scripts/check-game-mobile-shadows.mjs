import {enableExtendedControls} from './check-game-hud-controls.mjs';
// Actual full built-dist mobile browser review, no synthetic gameplay or GL data.
// Uses the same pinned Playwright mechanism as the existing sky/depth review.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist'),output=resolve(process.env.MOBILE_SHADOW_SCREENSHOTS||'mobile-shadow-proof');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const sha=data=>createHash('sha256').update(data).digest('hex');
await mkdir(output,{recursive:true});
const records=[],requests=[],built={};let browser,server,origin;
async function preflight(){
 assert((await stat(resolve(root,'index.html'))).isFile(),'full built application missing');
 assert((await stat(resolve(root,'game/index.html'))).isFile(),'built standalone game missing');
 for(const name of ['city.mjs','city-visuals.mjs','city-ground-shadow.mjs']){
  const actual=await readFile(resolve(root,'game',name)),source=await readFile(resolve('public/game',name));
  assert.equal(sha(actual),sha(source),'built renderer differs from checked source: '+name);
  built[name]={sha256:sha(actual),bytes:actual.length};
 }
}
async function contextFor(){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',serviceWorkers:'block'});
 const writes=[],externalReads=[],pageErrors=[],assetFailures=[];
 await context.route('**/*',r=>{
  const q=r.request(),url=q.url();
  if(!['GET','HEAD'].includes(q.method())){writes.push({method:q.method(),url});return r.abort();}
  if(!url.startsWith(origin+'/')){externalReads.push(url);return r.abort();}
  return r.continue();
 });
 const page=await context.newPage();page.on('pageerror',e=>pageErrors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin+'/'))assetFailures.push({status:r.status(),path:new URL(r.url()).pathname});});
 page.setDefaultTimeout(150000);
 return {context,page,writes,externalReads,pageErrors,assetFailures};
}
const world=page=>page.locator('#world');
async function telemetry(page){
 // Actual read-only uniforms of the GL program bound by the renderer, not
 // invented telemetry. getUniform reads the per-caster positions and heights.
 return world(page).evaluate(el=>{
  const d=el.dataset,gl=el.getContext('webgl'),p=gl?.getParameter(gl.CURRENT_PROGRAM);
  let shader=null;
  if(gl&&p){
   const ground=gl.getUniformLocation(p,'shadowGroundY'),first=gl.getUniformLocation(p,'shadowCasters[0]');
   if(ground!==null&&first!==null){
    const slots=[];for(let i=0;i<8;i++){const u=gl.getUniformLocation(p,'shadowCasters['+i+']');if(u===null)break;slots.push(Array.from(gl.getUniform(p,u)));}
    shader={groundY:gl.getUniform(p,ground),slots,solarReady:gl.getUniform(p,gl.getUniformLocation(p,'solarShadowReady')),detail:gl.getUniform(p,gl.getUniformLocation(p,'detailLevel'))};
   }
  }
  return {status:d.groundShadow,casters:Number(d.groundShadowCasters),solar:d.solarShadow,solarTriangles:Number(d.solarShadowTriangles),weather:d.skyWeather,daylight:Number(d.skyDaylight),cloud:Number(d.skyCloud),haze:Number(d.skyHaze),camera:String(d.cameraEye||'').split(',').map(Number),cameraMode:d.cameraMode,cameraRequested:d.cameraRequested,speed:Number(d.playerSpeed),renderWidth:el.width,renderHeight:el.height,cssWidth:el.clientWidth,cssHeight:el.clientHeight,shader,glError:gl?.getError()};
 });
}
const finiteCamera=s=>s.camera.length===3&&s.camera.every(Number.isFinite);
function validState(s,mode){
 const cap=mode==='performance'||s.shader?.detail<.5?4:8;
 return s.status==='analytic-soft'&&s.solar==='analytic'&&s.solarTriangles===0&&s.weather==='Ciel dégagé'&&s.daylight>.42&&s.cameraMode==='follow'&&s.cameraRequested==='follow'&&finiteCamera(s)&&s.speed<.04&&s.shader?.slots.length===8&&s.shader.solarReady===0&&Number.isInteger(s.casters)&&s.casters>=1&&s.casters<=cap&&s.renderWidth>0&&s.renderHeight>0&&(mode!=='performance'||s.shader.detail<.5);
}
async function until(page,predicate,label,ms=150000){
 const started=Date.now();let last=null;while(Date.now()-started<ms){last=await telemetry(page);if(predicate(last))return last;await page.waitForTimeout(100);}
 throw Error(label+' '+JSON.stringify(last));
}
async function settings(page,mode){
 await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
 const menu=page.locator('.play-more'),summary=menu.locator('summary');
 if(await menu.getAttribute('open')===null)await summary.click();
 await page.locator('#qualityMode').selectOption(mode);
 await page.locator('#skyMode').selectOption('clear');
 if(await menu.getAttribute('open')!==null)await summary.click();
 assert.equal(await page.locator('#qualityMode').inputValue(),mode);
 assert.equal(await page.locator('#skyMode').inputValue(),'clear');
}
async function rafIntervals(page){
 // Observations only, never a pass/fail frame-rate threshold on CI software GL.
 return page.evaluate(()=>new Promise(resolve=>{
  const times=[];let ended=false;const finish=()=>{if(ended)return;ended=true;resolve(times.slice(1).map((v,i)=>v-times[i]));};
  setTimeout(finish,20000);
  function frame(t){if(ended)return;times.push(t);if(times.length===5)finish();else requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
 }));
}
async function capture(c,scene,mode,reference){
 const {page,pageErrors,writes,assetFailures}=c;
 const name=scene+'-'+mode,state=await until(page,s=>validState(s,mode),'Actual mobile shadow shader '+name);
 const clip=await world(page).boundingBox();assert(clip&&clip.width>0&&clip.height>0);
 const screenshot=resolve(output,name+'.png');await page.screenshot({clip,timeout:120000,path:screenshot});
 const after=await telemetry(page),clock=await page.locator('#clock').innerText(),district=await page.locator('#district').innerText();
 const intervals=await rafIntervals(page);
 const record={name,state,after,clock,district,clip,intervals,screenshotSha256:sha(await readFile(screenshot))};records.push(record);
 assert(validState(after,mode),'render changed before screenshot: '+JSON.stringify(after));
 assert.equal(state.glError,0);assert.equal(after.glError,0);
 for(const current of [state,after]){
  const slots=current.shader.slots,active=slots.filter(q=>q[2]>0);
  assert(slots.every(q=>q.length===4&&q.every(Number.isFinite)),'invalid actual GL caster uniforms');
  assert.equal(active.length,current.casters,'UI telemetry does not match actual shader caster slots');
  assert(active.some(q=>q[3]<0),'real player/contact caster missing');
  assert(active.some(q=>q[3]>0),'real architecture caster missing');
  assert(Number.isFinite(current.shader.groundY),'real receiver elevation missing');
  if(mode==='performance')assert(slots.slice(4).every(q=>q.every(v=>v===0)),'Fluidité used fifth or higher actual caster uniform');
 }
 const cameraDelta=Math.hypot(...state.camera.map((n,i)=>n-after.camera[i]));assert(cameraDelta<=.03,'camera drift during stationary screenshot');
 if(reference){assert.equal(state.cameraMode,reference.cameraMode);assert(Math.hypot(...state.camera.map((n,i)=>n-reference.camera[i]))<=.03,'different actual camera between user graphics modes');}
 assert.deepEqual(pageErrors,[]);assert.deepEqual(writes,[]);
 // Full built-dist must supply every runtime module. Optional media/data
 // failures are recorded separately rather than pretending they were fetched.
 assert.deepEqual(assetFailures.filter(x=>/\.(?:mjs|js|css)$/.test(x.path)),[],'missing built runtime modules');
 console.log('PASS '+name+' '+JSON.stringify({clock,district,camera:state.camera,daylight:state.daylight,weather:state.weather,casters:state.casters,shader:state.shader,intervals}));
 return state;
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
 for(const scene of [{id:'street',url:'/game/'},{id:'lunar',url:'/game/?place=silver-moon'}]){
  const c=await contextFor(),{page}=c;
  try{
   await page.goto(origin+scene.url,{waitUntil:'domcontentloaded'});
   await settings(page,'auto');
    // Keep the original shadow screenshot's third-person framing by using
    // the actual visible player control, never changing camera state directly.
    const eye=page.locator('#eyeView');await eye.waitFor({state:'visible',timeout:60000});
    await page.locator('#world[data-camera-requested="eyes"]').waitFor({state:'attached',timeout:60000});
    if(scene.id==='street')await page.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-street-framing="walk"]').waitFor({state:'attached',timeout:60000});
    assert.equal(await eye.getAttribute('aria-pressed'),'true');await eye.click();
    await page.locator('#world[data-camera-requested="follow"][data-camera-mode="follow"][data-camera-fallback="false"]').waitFor({state:'attached',timeout:60000});assert.equal(await eye.getAttribute('aria-pressed'),'false');
   const reference=await capture(c,scene.id,'auto');
   await settings(page,'performance');
   await capture(c,scene.id,'performance',reference);
  }catch(error){try{await page.screenshot({timeout:30000,path:resolve(output,scene.id+'-failure.png')});}catch{}throw error;}
  finally{requests.push({scene:scene.id,pageErrors:c.pageErrors,writes:c.writes,blockedExternalReads:c.externalReads,assetFailures:c.assetFailures});await c.context.close();}
 }
 await writeFile(resolve(output,'proof.json'),JSON.stringify({usable:true,built,records,requests,note:'Real built-dist mobile UI, actual shader uniforms and raw PNG captures. Same stationary camera per scene, no clock/player/shader-state injection or FPS claim. Existing desktop Quality-only solar depth workflow remains unchanged.'},null,2));
}catch(error){await writeFile(resolve(output,'proof.json'),JSON.stringify({usable:false,built,records,requests,error:String(error)},null,2));throw error;}
finally{await browser?.close();if(server)await new Promise(r=>server.close(r));}
