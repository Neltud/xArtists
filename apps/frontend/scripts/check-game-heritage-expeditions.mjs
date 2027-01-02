import {enableExtendedControls} from './check-game-hud-controls.mjs';
import {assertAtlasCatalogueDOM,assertBucegiAtlasLink} from './check-game-atlas-catalogue.mjs';
import {createServer} from 'node:http';import {readFile,stat,writeFile,mkdir} from 'node:fs/promises';import {resolve,extname,sep} from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist'),out=resolve(process.env.HERITAGE_PROOF_DIR||'heritage-browser-proof');await mkdir(out,{recursive:true});const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf','.glb':'model/gltf-binary'};const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];const results=[];
try{for(const width of [390,960]){const mobile=width<500,b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args});const c=await b.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,locale:'fr-FR'});const errors=[],writes=[],external=[],clicks=[];try{await c.route('**/*',r=>{const q=r.request();if(!['GET','HEAD'].includes(q.method())){writes.push(q.url());return r.abort()}if(!q.url().startsWith(origin+'/')){external.push(q.url());return r.abort()}return r.continue()});await c.addInitScript(()=>{localStorage.setItem('culture-city-graphics-v1','performance')});const p=await c.newPage();p.setDefaultTimeout(90000);console.log('START',width);p.on('pageerror',e=>errors.push(e.message));// Playwright visibility is layout visibility, not viewport reachability. The
// notebook and expedition frame are intentionally scrollable. Use their real
// scrolling behavior, then require an actionable element and an in-viewport
// centre before dispatching real touch/mouse input (never force or DOM click).
const reach=async(el)=>{
 await el.waitFor({state:'visible'});
 const before=await el.boundingBox();assert(before&&before.width>0&&before.height>0);
 await el.scrollIntoViewIfNeeded();
 if(mobile)await el.tap({trial:true});else await el.click({trial:true});
 const box=await el.boundingBox();assert(box&&box.width>0&&box.height>0);
 const x=box.x+box.width/2,y=box.y+box.height/2;
 assert(x>=0&&x<width&&y>=0&&y<(mobile?844:900),JSON.stringify({target:el.toString(),before,box}));
 clicks.push({target:el.toString(),before,box});
 return {x,y};
};
const click=async(el)=>{await reach(el);if(mobile)await el.tap();else await el.click();};
// Exercise the two built artistic trails on both viewports.
for(const site of ['teotihuacan','sacsayhuaman']){
 await p.goto(origin+'/game/heritage/world-atlas/?lang=fr&experience=exploration');
 await p.locator('#atlasTrails a[href*="site='+site+'"]').click();
 const world=p.locator('#world[data-ready="true"]');
 await world.waitFor();
 assert.equal(await world.evaluate(el=>el.getContext('webgl2').getError()),0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await p.screenshot({path:out+'/'+site+'-trail-'+width+'.png'});
 await p.keyboard.down('ArrowUp');
 try{await p.waitForFunction(()=>document.querySelector('#task').textContent.includes('1/3'))}
 finally{await p.keyboard.up('ArrowUp')}
 const lost=await world.evaluate(el=>{
  const ext=el.getContext('webgl2').getExtension('WEBGL_lose_context');
  if(ext)ext.loseContext();
  return !!ext;
 });
 if(lost){
  await p.locator('#world[data-renderer="canvas"]').waitFor();
  assert.match(await p.locator('#task').innerText(),/1\/3/);
 }
 await p.locator('#back').click();
 await p.locator('#atlasTrails').waitFor();
 console.log('TRAIL PASS',site,width);
}
// Exercise the real bundle on devices where a GL context cannot be created.
const lite=await c.newPage();
try{
 lite.on('pageerror',e=>errors.push(e.message));
 await lite.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
   return kind==='webgl2'?null:original.call(this,kind,...args);
  };
 });
 for(const site of ['teotihuacan','sacsayhuaman']){
  await lite.goto(origin+'/game/heritage/trails/?site='+site+'&lang=fr');
  await lite.locator('#world[data-renderer="canvas"][data-ready="true"]').waitFor();
  await lite.screenshot({path:out+'/'+site+'-canvas-'+width+'.png'});
  const pad=await lite.locator('#stick').boundingBox();
  await lite.mouse.move(pad.x+pad.width/2,pad.y+7);
  await lite.mouse.down();
  try{await lite.waitForFunction(()=>document.querySelector('#task').textContent.includes('1/3'))}
  finally{await lite.mouse.up()}
  const activate=async target=>mobile?target.tap():target.click();
  const go=lite.locator('#go');
  for(const id of ['left','right','go']){
   const rect=await lite.locator('#'+id).boundingBox();
   assert(rect.width>=44&&rect.height>=44&&rect.y+rect.height<=(mobile?844:900));
  }
  await activate(lite.locator('#right'));
  await activate(go);
  await lite.locator('#task').filter({hasText:'2/3'}).waitFor();
  await activate(go);
  await lite.locator('#seal').waitFor();
  const sequence=await lite.locator('#sequence span').allTextContents();
  assert.equal(sequence.length,3);
  for(const sign of sequence)await activate(lite.locator('#choices button').filter({hasText:sign}));
  await lite.locator('#next').waitFor();
  await activate(lite.locator('#again'));
  await lite.locator('#task').filter({hasText:'0/3'}).waitFor();
  console.log('PUZZLE PASS',site,width);
  await lite.locator('#back').click();
  await lite.locator('#atlasTrails').waitFor();
  console.log('CANVAS PASS',site,width);
 }
}finally{await lite.close()}
await p.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await p.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:60000});
if(mobile){
 for(const id of ['moveJoystick','brake','jumpAction']){
  const control=p.locator('#'+id);
  await control.waitFor({state:'visible',timeout:15000});
  const rect=await control.boundingBox();
  assert(rect.width>=44&&rect.height>=44&&rect.y>=0&&rect.y+rect.height<=844,id+' within reach');
  await control.tap({trial:true});
 }
 await p.screenshot({path:out+'/city-touch.png'});
}
await enableExtendedControls(p);assert.match(await p.locator('#progress').innerText(),/0\/48 lieux/);console.log('CITY READY',width);assert.equal(await p.locator('#qualityMode').inputValue(),'performance');console.log('MENU',width);await click(p.locator('#menuToggle'));console.log('MENU CLICKED',width);await p.locator('#city-directory').waitFor({state:'visible'});await click(p.locator('[data-notebook-view="map"]'));console.log('MAP CLICKED',width);await click(p.locator('#heritageAtlasOpen'));console.log('HERITAGE CLICKED',width);await p.locator('#serviceDialog').waitFor({state:'visible'});const f=p.frameLocator('#serviceFrame');await f.locator('#sites .site').first().waitFor({timeout:30000});await assertAtlasCatalogueDOM(f,c.request,origin);await assertBucegiAtlasLink(f,click);console.log('ATLAS READY',width,await p.locator('#serviceFrame').boundingBox(),await f.locator('#bretagne').boundingBox());await f.locator('#bretagne').waitFor({state:'visible'});if(mobile)await click(f.locator('#bretagne'));else await f.locator('#bretagne').press('Enter');assert.equal(await f.locator('#sites .site').count(),9);const link=f.locator('#details a').filter({hasText:'Explorer le relief'});await link.scrollIntoViewIfNeeded();await click(link);console.log('RELIEF CLICKED',width);await f.locator('#state').waitFor({state:'visible',timeout:90000});console.log('SURVEY STATE',width,await f.locator('#state').innerText());await f.locator('#terrain[data-site="gavrinis"]').waitFor({state:'attached',timeout:90000}).catch(async e=>{console.log('SURVEY LOAD FAILURE',width,await f.locator('#state').innerText().catch(()=>''),errors);throw e});const canvas=f.locator('#terrain');console.log('RELIEF READY',width);assert.equal(await canvas.getAttribute('data-triangles'),'3200');const start=JSON.parse(await canvas.getAttribute('data-position'));assert.equal(start.cameraMode,'walk');assert.equal(await canvas.getAttribute('data-photo-mode'),'ign-georeferenced-photo');if(mobile){const stick=f.locator('#heritageJoystick'),center=await reach(stick),box=await stick.boundingBox();assert(box&&box.width>=85&&box.width<=110);const client=await c.newCDPSession(p);await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:center.x,y:center.y-box.height*.38}]});await new Promise(r=>setTimeout(r,1400));await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await client.detach()}else {await canvas.focus();await p.keyboard.down('ArrowUp');await new Promise(r=>setTimeout(r,1400));await p.keyboard.up('ArrowUp')};let end=JSON.parse(await canvas.getAttribute('data-position'));const dist=Math.hypot(end.x-start.x,end.z-start.z);assert(dist>.05&&end.y===end.ground,JSON.stringify({start,end}));assert.equal(await canvas.getAttribute('data-gl-error'),'0');await p.screenshot({path:out+'/gavrinis-'+width+'.png',timeout:90000});await f.locator('#site').selectOption('locmariaquer');await f.locator('#terrain[data-site="locmariaquer"]').waitFor({state:'attached',timeout:90000});assert.equal(await canvas.getAttribute('data-triangles'),'5000');assert.match(await f.locator('#name').innerText(),/monuments/);assert.equal(await canvas.getAttribute('data-photo-mode'),'ign-georeferenced-photo');assert.equal(await canvas.getAttribute('data-gl-error'),'0');await p.screenshot({path:out+'/locmariaquer-'+width+'.png',timeout:90000});await click(p.locator('#serviceClose'));await p.locator('#serviceDialog').waitFor({state:'hidden'});await p.locator('#serviceFrame:not([src])').waitFor({state:'attached',timeout:15000});await p.locator('#heritageAtlasOpen:focus').waitFor({state:'attached',timeout:15000});assert.equal(await p.locator('#serviceFrame').getAttribute('src'),null);assert.match(await p.locator('#progress').innerText(),/0\/48 lieux/);assert.equal(await p.evaluate(()=>document.activeElement?.id),'heritageAtlasOpen');assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);assert(external.every(u=>u==='https://xartists-access-api.onrender.com/v1/public/world-coverage'),'unexpected external requests');results.push({width,dist,start,end,errors,writes,external,clicks,progress:await p.locator('#progress').innerText()});console.log('PASS',width,dist);await writeFile(out+'/evidence.json',JSON.stringify(results,null,2));}finally{await c.close();await b.close()}}}finally{server.close()}
