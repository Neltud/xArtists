import {enableExtendedControls} from './check-game-hud-controls.mjs';
import {createServer} from 'node:http';import {readFile,stat,mkdir} from 'node:fs/promises';import {resolve,extname,sep} from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {buildings,blocked} from '../public/game/city-map.mjs';import {adRectangles,exteriorSignagePanels} from '../public/game/city-exterior-signage.mjs';import {roomFor} from '../public/game/city-rooms.mjs';import {approachTerminal} from './check-game-terminal-approach.mjs'; const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
// Usage: node qa-wall-screen-browser.mjs [full built public root]. No game state
// injection; actual deep-linked rooms, input, visible UI and route only.
const root=resolve(process.argv[2]||'dist');const proof=resolve(process.env.WAYFINDING_PROOF_DIR||'wayfinding-proof'); await mkdir(proof,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===1440?1000:844},isMobile:width<500,hasTouch:width<500,locale:'fr-FR'});await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const ready=async()=>{await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:60000});await enableExtendedControls(page);assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);await page.locator('#leaveBuilding').waitFor()};
  for(const [place,room] of [['museum','modern'],['market','hall'],['dao','wing'],['editions','hall']]){
   await page.goto(origin+'/game/?place='+place+'&room='+room,{waitUntil:'domcontentloaded'});await ready();await page.screenshot({path:resolve(proof,'proof-'+place+'-'+room+'-'+width+'.png'),timeout:120000});
  }
  // Use the same routed, position-observed physical input as the integration suite.
  // The new mural is 30 m from the entry; never replace the actual walk with a teleport.
  const library=roomFor(buildings.find(b=>b.id==='editions'),'hall');
  const approached=await approachTerminal(page,page,library);console.log('PASS actual library walk',width,JSON.stringify(approached));
  await page.screenshot({path:resolve(proof,'proof-library-approach-'+width+'.png'),timeout:120000});
  await page.keyboard.press('E');await page.locator('#serviceOpen').click();
  const surface=page.locator('#screenLive:not([hidden]), #serviceDialog[open] #serviceFrame');await surface.waitFor({timeout:30000});
  const target=buildings.find(b=>b.id==='editions').path+'/?view=immersive';assert.equal(await surface.getAttribute('src'),target);
  await page.frameLocator('#screenLive:not([hidden]), #serviceDialog[open] #serviceFrame').locator('[data-immersive="true"]').waitFor({timeout:30000});
  await page.screenshot({path:resolve(proof,'proof-library-service-'+width+'.png'),timeout:120000});assert.deepEqual(errors,[]);await context.close();console.log('PASS',width,'4 rooms and actual library approach/service');
  const ads=buildings.find(b=>b.id==='ads'),ad=adRectangles(ads)[0];const seeds=[5,7,9,12].map(offset=>({x:ad.x,z:ad.z+offset}));const spawn=seeds.find(p=>!blocked(p.x,p.z,.65));assert(spawn,'legal street sign approach');assert(exteriorSignagePanels(buildings,[],[spawn.x,2,spawn.z]).some(x=>x.signage.kind==='ad-placeholder'));
  const street=await browser.newContext({viewport:{width,height:width===1440?1000:844},isMobile:width<500,hasTouch:width<500,locale:'fr-FR'});await street.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());await street.addInitScript(({spawn})=>{localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:spawn,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))},{spawn});const sp=await street.newPage(),errs=[];sp.on('pageerror',e=>errs.push(e.message));await sp.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await sp.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:60000});await enableExtendedControls(sp);await sp.locator('#world').click({position:{x:10,y:10}});await sp.keyboard.press('PageUp');if(width<500)await sp.keyboard.press('PageUp');await sp.locator('#world[data-exterior-signage-visible*="sign-placeholder-0"]').waitFor({timeout:60000});assert.equal(await sp.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);await sp.screenshot({path:resolve(proof,'proof-exterior-'+width+'.png'),timeout:120000});assert.deepEqual(errs,[]);await street.close();console.log('PASS actual advertisement board drawn and projected in view',width);
 }
}finally{await browser?.close();server.close()}
