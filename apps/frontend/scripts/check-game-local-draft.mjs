import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
export async function checkLocalDraft(browser,origin){
 const ctx=await browser.newContext({viewport:{width:1280,height:900}});
 await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await ctx.addInitScript(()=>{if(window.top!==window||sessionStorage.getItem('draft-browser-seeded'))return;sessionStorage.setItem('draft-browser-seeded','1');localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x:-40,z:57},car:{x:5,z:0,heading:1.57,speed:0},yaw:0}))});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));const frame=p.frameLocator('#serviceFrame');
 try{
  await p.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await p.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(p);
  await p.locator('#enter').filter({hasText:'Concevoir'}).click();await frame.locator('#parcelId').waitFor();
  await frame.locator('#saveDraft').waitFor();await frame.locator('.draft-card').first().getByRole('textbox').fill('Original 291');
  await frame.locator('.draft-card').first().locator('select').selectOption('product');
  await frame.locator('.draft-card').first().getByRole('spinbutton').fill('19.50');await frame.locator('#saveDraft').click();
  await frame.locator('#draftStatus').filter({hasText:'Maquette visible'}).waitFor();
  await p.locator('#serviceClose').click();await p.locator('#world[data-local-draft="parcel-free-1"]').waitFor();
  assert(Number(await p.locator('#world').getAttribute('data-local-draft-triangles'))>100);
  await p.locator('#enter').filter({hasText:'Atelier privé'}).waitFor();
  assert.equal(await p.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.locator('#enter').filter({hasText:'Atelier privé'}).click();
  await frame.locator('#draftStatus').filter({hasText:'Brouillon local restauré'}).waitFor();
  assert.equal(await frame.locator('.draft-card').first().getByRole('textbox').inputValue(),'Original 291');
  assert.equal(await frame.locator('.draft-card').first().getByRole('spinbutton').inputValue(),'19.5');
  await frame.locator('#clearDraft').click();await p.locator('#serviceClose').click();
  await p.locator('#world[data-local-draft=""]').waitFor();assert.deepEqual(errors,[]);
  console.log('PASS private parcel building, product draft, doorstep, reload and removal; no transactions');
 }finally{await ctx.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkLocalDraft(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
