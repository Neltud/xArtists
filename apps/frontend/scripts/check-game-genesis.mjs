import {enableExtendedControls} from './check-game-hud-controls.mjs';
import {waitForRead} from './check-game-poll.mjs';
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {buildings} from '../public/game/city-map.mjs'

export async function checkGenesis(browser,origin){
 const door=buildings.find(b=>b.id==='museum').door;
 for(const device of ['desktop','mobile']){
  const ctx=await browser.newContext(device==='desktop'?{viewport:{width:1440,height:1000}}:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await ctx.addInitScript(({door})=>{
   localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x:door.x+2.35,z:door.z+1.9},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}));
  },{door});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(device,'console',m.text().slice(0,320))});
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(page);
  if(device==='mobile')await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
  else await page.locator('#qualityMode').evaluate(e=>{e.value='quality';e.dispatchEvent(new Event('change'))});
  // The earlier state may still be a quality-tier frame from before the mode switch.
  // Read count and LODs atomically and wait for an actual frame in the requested tier.
  const snapshot=()=>page.locator('#world').evaluate(c=>({count:Number(c.dataset.genesisRendered),lods:(c.dataset.genesisLods||'').split(',').filter(Boolean)}));
  let rendered;
  try{rendered=await waitForRead(snapshot,v=>v.count===6&&v.lods.length===6&&(device!=='mobile'||v.lods.every(x=>x==='far')),{timeout:75000,label:'Genesis render and LOD tier'})}catch(e){console.log(device,'state',await page.locator('#world').evaluate(c=>({...c.dataset})));throw e}
  const lods=rendered.lods.join(',');assert(rendered.lods.filter(x=>x==='near').length<=3);
  const error=await page.locator('#world').evaluate(c=>c.getContext('webgl').getError());assert.equal(error,0,'WebGL renderer error');
  if(device==='desktop'){
   const roster=await page.evaluate(async()=>{const {genesisArtwork}=await import('./city-genesis-npc.mjs');const rows=[];for(const id of [1,50,99,148,197,291]){const art=await genesisArtwork(id);rows.push(!!art&&art.bitmap.width===1008&&art.crop?.length===4)}return rows});
   assert(roster.every(Boolean),'all six original-art atlases decode');
  }
  if(process.env.GENESIS_SCREEN_DIR){await page.locator('#menuToggle').click({timeout:30000});await page.locator('#city-directory').waitFor({state:'visible'});await page.locator('#world').screenshot({path:process.env.GENESIS_SCREEN_DIR+'/genesis-'+device+'.png',timeout:60000}).catch(e=>console.log('optional scene capture:',e.message));await page.locator('#menuClose').click({timeout:30000});}
  // Existing resident interaction remains authoritative. Cinematic framing
  // intentionally folds the artwork into a real disclosure; inspect it using
  // the same visible summary that a player uses, without forcing any DOM state.
  await page.locator('#talk').click({timeout:30000});
  const dialogue=page.locator('#talkDialog');await dialogue.waitFor({state:'visible'});
  const resident=(await page.locator('#talkMessage').textContent()).match(/XA-0032|XA-0037|XA-0054|XA-0095|XA-0136|XA-0176/)?.[0];assert(resident,'conversation must identify the actual Genesis resident');
  const artwork=page.locator('#talkArtworkDetails'),summary=artwork.locator('summary'),card=page.locator('#genesisPortraitCard');
  assert(await artwork.isVisible(),'original artwork disclosure is available');
  assert.equal(await summary.textContent(),'Dessin original · Informations');
  const cinematic=await dialogue.evaluate(el=>el.classList.contains('cinematic-dialogue'));
  assert.equal(await artwork.evaluate(el=>el.open),!cinematic,'cinematic conversation initially folds artwork only');
  if(cinematic){assert.equal(await card.isVisible(),false);await summary.click({timeout:30000});}
  assert.equal(await artwork.evaluate(el=>el.open),true);
  await card.waitFor({state:'visible',timeout:15000});
  assert.equal(await card.getAttribute('data-portrait-id'),resident);
  assert.equal(await page.locator('#genesisPortraitTitle').textContent(),resident+' · Dessin original de Nelson Tuduri');
  const portrait=page.locator('#genesisPortrait');await portrait.waitFor({state:'visible',timeout:15000});
  assert.equal(await portrait.getAttribute('aria-label'),'Portrait original '+resident);
  assert(await portrait.evaluate(c=>c.width>1&&c.height>1&&c.getContext('2d').getImageData(0,0,1,1).data[3]>0));
  assert.match(await page.locator('#genesisPortraitMotifs').textContent(),/Histoire du personnage : fiction\. Le statut physique et NFT n’est pas attesté par ce dialogue\./);
  if(process.env.GENESIS_SCREEN_DIR)await page.screenshot({path:process.env.GENESIS_SCREEN_DIR+'/genesis-dialog-'+device+'.png',timeout:60000}).catch(e=>console.log('optional dialogue capture:',e.message));
  await page.locator('#talkClose').click();assert.equal(await page.locator('#talkDialog').isVisible(),false);
  assert.deepEqual(errors,[]);console.log('PASS Genesis '+device+': six real skinned meshes, '+lods+', artwork conversation, no WebGL/page errors');await ctx.close()
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href)
 const root=resolve(process.argv[2]||'dist')
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}
 const server=createServer(async(req,res)=>{try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+path);
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return}
  if((await stat(file)).isDirectory())file=resolve(file,'index.html');
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(file))
 }catch{res.writeHead(404).end('not found')}})
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port
 let browser
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkGenesis(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
