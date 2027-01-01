import {enableExtendedControls,focusWorld} from './check-game-hud-controls.mjs';
// Real local-build browser proof: actual public start, controls and walk.
// No position/clock injection, CSS hiding, fake data attributes or external writes.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist'),output=resolve(process.env.SKY_SHADOW_SCREENSHOTS||'sky-shadow-proof');
const scenario=process.argv[3]||'all',cases={
 'desktop-day':['day-quality-static-depth','day-desktop-performance-fallback'],
 'desktop-canal':['canal-night-real-stars','canal-night-cloud-catalog'],
 mobile:['day-mobile-performance-fallback','canal-mobile-performance-stars'],
};
assert(scenario==='all'||Object.hasOwn(cases,scenario),'Unknown sky-shadow scenario: '+scenario);
const includes=name=>scenario==='all'||scenario===name;
const expectedRecords=scenario==='all'?Object.values(cases).flat():cases[scenario];
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
 try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(f));}
 catch{res.writeHead(404).end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
await mkdir(output,{recursive:true});
const records=[];let browser;
async function contextFor(mobile=false){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:960},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'no-preference'});
 const writes=[];await context.route('**/*',r=>{if(r.request().method()!=='GET'){writes.push(r.request().url());return r.abort()}return r.request().url().startsWith(origin+'/')?r.continue():r.abort()});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(150000);
 return {context,page,errors,writes};
}
async function graphics(page,mode,weather){
 await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
 const menu=page.locator('.play-more'),summary=menu.locator('summary');
 if(await menu.getAttribute('open')===null)await summary.click();
 await page.locator('#qualityMode').selectOption(mode);
 await page.locator('#skyMode').selectOption(weather);
 if(await menu.getAttribute('open')!==null)await summary.click();
}
const world=page=>page.locator('#world');
async function telemetry(page){
 const keys=['star-sky','star-sky-count','sky-weather','sky-daylight','sky-cloud','sky-haze','solar-shadow','solar-shadow-triangles','canal-reflection','water-memory-model','player-speed','camera-elevation','render-scale'];
 return world(page).evaluate((c,names)=>Object.fromEntries(names.map(k=>[k,c.getAttribute('data-'+k)])),keys);
}
async function until(page,predicate,ms=150000,label='render telemetry'){
 const start=Date.now();let last=null;while(Date.now()-start<ms){last=await telemetry(page);if(predicate(last))return last;await page.waitForTimeout(100)}
 throw Error(label+' '+JSON.stringify(last));
}
async function capture(c,name){
 const {page,errors,writes}=c,clip=await world(page).boundingBox();assert(clip&&clip.width>0&&clip.height>0);
 const state=await telemetry(page);
 await page.screenshot({clip,timeout:120000,path:resolve(output,name+'.png')});
 const glError=await world(page).evaluate(el=>el.getContext('webgl')?.getError());assert.equal(glError,0);
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 records.push({name,state,glError,clip});console.log('PASS '+name+' '+JSON.stringify(state));
}
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 if(includes('desktop-day')){
 const c=await contextFor(false);
 try{
  await c.page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await graphics(c.page,'quality','clear');
  await until(c.page,s=>s['solar-shadow']==='static-depth-pcf'&&Number(s['solar-shadow-triangles'])>0&&s['star-sky']==='daylight'&&s['star-sky-count']==='0'&&Number(s['sky-daylight'])>.42,150000,'Real daylight quality shadow pass');
  await capture(c,'day-quality-static-depth');
  await graphics(c.page,'performance','clear');
  await until(c.page,s=>s['solar-shadow']==='analytic'&&s['solar-shadow-triangles']==='0'&&s['star-sky']==='daylight',150000,'Explicit Performance fallback');
  await capture(c,'day-desktop-performance-fallback');
 }finally{await c.context.close()}
 }
 if(includes('desktop-canal')){
 const c=await contextFor(false);
 try{
  const {page}=c;
  await page.goto(origin+'/game/?place=water-memory',{waitUntil:'domcontentloaded'});
  await graphics(page,'quality','clear');
  await until(page,s=>s['water-memory-model']==='original'&&s['star-sky']==='hyg-v41-mag6'&&s['star-sky-count']==='5070'&&Number(s['sky-daylight'])<.42&&s['canal-reflection']==='planar-static',150000,'Actual authored canal night and real star catalog');
  await focusWorld(page);await page.keyboard.press('PageUp');
  await until(page,s=>Number(s['camera-elevation'])>12&&s['star-sky-count']==='5070',150000,'Actual upward camera');
  await capture(c,'canal-night-real-stars');
  // The authored canal freezes weather at its arrival point. To test actual
  // cloud attenuation, walk back on the legal quay approach until the real
  // shader cloud uniform becomes positive, without leaving the night band.
  await graphics(page,'quality','cloud');
  await until(page,s=>s['sky-weather']==='Nuageux',150000,'Actual selected cloudy weather');
  await focusWorld(page);await page.keyboard.down('ArrowDown');
  try{await until(page,s=>Number(s['sky-cloud'])>=.07&&Number(s['sky-daylight'])<.42&&s['star-sky-count']==='5070',360000,'Physical canal weather transition')}
  finally{await page.keyboard.up('ArrowDown')}
  await until(page,s=>Number(s['player-speed'])<.04&&Number(s['sky-cloud'])>=.05&&Number(s['sky-daylight'])<.42&&s['star-sky-count']==='5070'&&s['sky-weather']==='Nuageux',150000,'Braked actual cloudy night');
  await capture(c,'canal-night-cloud-catalog');
  assert.equal(await page.locator('a[href="./assets/stars/NOTICE.txt"]').count(),1);
 }finally{await c.context.close()}
 }
 if(includes('mobile')){
 const c=await contextFor(true);
 try{
  await c.page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await graphics(c.page,'performance','clear');
  await until(c.page,s=>s['solar-shadow']==='analytic'&&s['solar-shadow-triangles']==='0'&&s['star-sky']==='daylight',150000,'Mobile daylight fallback');
  await capture(c,'day-mobile-performance-fallback');
  await c.page.goto(origin+'/game/?place=water-memory',{waitUntil:'domcontentloaded'});await graphics(c.page,'performance','clear');
  await until(c.page,s=>s['water-memory-model']==='original'&&s['star-sky']==='hyg-v41-mag6'&&s['star-sky-count']==='5070'&&s['solar-shadow']==='analytic'&&s['solar-shadow-triangles']==='0'&&s['canal-reflection']==='analytic',150000,'Mobile actual star catalog plus analytic render fallback');
  await capture(c,'canal-mobile-performance-stars');
 }finally{await c.context.close()}
 }
 assert.deepEqual(records.map(r=>r.name),expectedRecords,'Every selected native sky case must be captured');
 await writeFile(resolve(output,'proof.json'),JSON.stringify({usable:true,scenario,records,note:'Actual built public game start and UI selection, legal canal walk; no clock/position injection, no runtime FPS claim.'},null,2));
} catch(error){
 await writeFile(resolve(output,'proof.json'),JSON.stringify({usable:false,scenario,records,error:String(error)},null,2));throw error;
} finally{await browser?.close();await new Promise(r=>server.close(r))}
