import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {roads,blockedVehicle} from '../public/game/city-map.mjs';
import {electricFlightCorridor} from '../public/game/city-electric-flight.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep))return res.writeHead(403).end();if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(f));}
 catch{res.writeHead(404).end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const corridor=electricFlightCorridor(roads,blockedVehicle);
const initial={player:{x:-90,z:-85},car:{x:-93,z:-85,heading:Math.atan2(38,-6),speed:0},yaw:Math.PI/2};
assert(corridor(initial.car));
const output=process.env.RENDER_360_SCREENSHOTS;
let browser;
async function contextFor(mobile=false){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:920,height:760},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'no-preference'});
 const writes=[];
 await context.route('**/*',r=>{if(r.request().method()!=='GET'){writes.push(r.request().url());return r.abort()}return r.request().url().startsWith(origin+'/')?r.continue():r.abort()});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(150000);
 return {context,page,errors,writes};
}
async function graphics(page,mode){
 await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
 await page.locator('#qualityMode').evaluate((e,mode)=>{e.value=mode;e.dispatchEvent(new Event('change'))},mode);
}
async function capture(page,name){
 if(!output)return;await mkdir(output,{recursive:true});
 const clip=await page.locator('#world').boundingBox();assert(clip&&clip.width>0&&clip.height>0);
 await page.screenshot({clip,timeout:120000,path:resolve(output,name+'.png')});
}
async function noErrors(page,errors,writes){
 assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
}
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const street=await contextFor(false);
 try{
  const {context,page,errors,writes}=street;
  await context.addInitScript(seed=>{if(!localStorage.getItem('culture-city-checkpoint-v1'))localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify(seed))},initial);
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await graphics(page,'quality');
  await page.locator('#world[data-hdr-environment="rgbm-procedural"][data-surface-pack="normal-roughness-ao"][data-player-vehicle-style="roadster-original"]').waitFor({state:'attached'});
  await capture(page,'street-hdr-roadster');
  await page.locator('#vehicle').click();await page.locator('#electricFlightAction').waitFor({state:'visible'});
  await page.evaluate(()=>{window.__wheelFrames=[];const sample=()=>{const d=document.querySelector('#world').dataset;window.__wheelFrames.push({phase:d.electricFlightMode,speed:+d.electricFlightSpeed,tracks:+d.playerWheelSpawnTracks,particles:+d.playerWheelSpawnParticles,drawn:+d.wheelFxTriangles});if(window.__wheelFrames.length>3000)window.__wheelFrames.shift();requestAnimationFrame(sample)};requestAnimationFrame(sample)});
  const frames=()=>page.evaluate(()=>window.__wheelFrames.slice());
  const wait=async predicate=>{const end=Date.now()+150000;while(Date.now()<end){const f=await frames();if(predicate(f))return f;await new Promise(r=>setTimeout(r,150));}throw Error('wheel FX telemetry '+JSON.stringify((await frames()).slice(-12)))};
  await page.keyboard.down('ArrowUp');
  try{await wait(f=>f.some(q=>q.phase==='ground'&&q.speed>6&&q.particles>0&&q.drawn>0));}
  finally{await page.keyboard.up('ArrowUp');}
  await page.keyboard.down('Shift');
  try{await wait(f=>f.some(q=>q.phase==='ground'&&q.tracks>0&&q.drawn>0));}
  finally{await page.keyboard.up('Shift');}
  await capture(page,'wheel-contacts');
  await wait(f=>f.at(-1)?.speed<.1);
  await noErrors(page,errors,writes);
  console.log('PASS HDR RGBM + texture map + roadster + actual accepted ground wheel particles and marks');
 }finally{await street.context.close()}
 for(const [name,query,mobile] of [['canal-planar','',false],['canal-analytic','&canalReflection=off',false],['canal-mobile-performance','',true]]){
  const c=await contextFor(mobile);
  try{
   const {page,errors,writes}=c;
   await page.goto(origin+'/game/?place=water-memory'+query,{waitUntil:'domcontentloaded'});
   await graphics(page,mobile?'performance':'quality');
   await page.locator('#world[data-water-memory-model="original"]').waitFor({state:'attached'});
   const wanted=name==='canal-planar'?'planar-static':'analytic';
   await page.locator(`#world[data-canal-reflection="${wanted}"]`).waitFor({state:'attached'});
   if(mobile)await page.locator('#world[data-hdr-environment="analytic"][data-surface-pack="analytic"]').waitFor({state:'attached'});
   await capture(page,name);
   await noErrors(page,errors,writes);console.log('PASS '+name+' original authored pack; actual rendering state '+wanted);
  }finally{await c.context.close()}
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
