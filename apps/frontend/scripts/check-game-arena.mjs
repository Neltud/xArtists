import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {replayMatchProof,hashMatchProof} from '../public/game/arena-proof.mjs';
const allowLocal=(context,origin)=>context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
export async function checkGameArena(browser,origin){
 for(const [mobile,sport] of [[false,'football'],[true,'basketball']]){
  const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1280,height:900}});
  try{
   await allowLocal(context,origin);const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto(origin+'/game/arena.html',{waitUntil:'domcontentloaded'});
   await page.locator('#arena[data-render="webgl"]').waitFor({timeout:60000});await page.locator('#sport').selectOption(sport);
   assert.equal(await page.locator('#arena').getAttribute('data-athletes'),sport==='football'?'22':'10');assert.equal(await page.locator('#arena').getAttribute('data-engine-version'),sport==='football'?'xa-arena-football-v3':'xa-arena-match-v2');
   const stadium=page.locator('#arena');assert.equal(await stadium.getAttribute('data-stadium-pitch'),sport==='football'?'105×68':'28×16');assert.equal(await stadium.getAttribute('data-stadium-rows'),sport==='football'?'22':'10');assert.equal(await page.locator('#arena').getAttribute('data-engine-version'),sport==='football'?'xa-arena-football-v3':'xa-arena-match-v2');assert(Number(await stadium.getAttribute('data-stadium-seats'))>1000);
   for(const direction of ['north','east','south','west','overview']){await page.locator('#standView').click();assert.equal(await stadium.getAttribute('data-stadium-view'),direction);assert.equal(await stadium.getAttribute('data-tick'),'0');}
   assert.equal(await stadium.evaluate(c=>c.getContext('webgl').getError()),0);
   if(!mobile){
    await page.locator('#mode').click();await page.locator('#start').click();await stadium.click();
    const before=await stadium.evaluate(c=>({id:Number(c.dataset.playerId),x:Number(c.dataset.playerX)}));assert(Number.isFinite(before.x));
    await page.keyboard.down('ArrowRight');try{await page.waitForFunction(p=>{const c=document.getElementById('arena');return Number(c.dataset.playerId)===p.id&&Number(c.dataset.playerX)>p.x+.25},before,{timeout:20000})}finally{await page.keyboard.up('ArrowRight')}
    await page.locator('#start').click();await page.locator('#mode').click();await page.locator('#sport').selectOption('basketball');await page.locator('#sport').selectOption('football');assert.equal(await stadium.getAttribute('data-tick'),'0');
    console.log('PASS stadium football keyboard controls actual selected player and resets match');
   }
   await page.locator('#start').click();await page.locator('#arena[data-tick]:not([data-tick="0"])').waitFor({state:'attached',timeout:30000});
   if(!mobile)await page.locator('#arena[data-score]:not([data-score="0:0"])').waitFor({state:'attached',timeout:60000});
   else{await page.locator('#mode').tap();assert.equal(await page.locator('#mode').getAttribute('aria-pressed'),'true');await page.locator('#shoot').tap();}
   await page.locator('#start').click();assert.equal(await page.locator('#arena').getAttribute('data-render'),'webgl');
   assert.equal(await page.locator('#arena').evaluate(c=>c.getContext('webgl').getError()),0);assert.deepEqual(errors,[]);
   console.log('PASS arena '+sport+' '+(mobile?'mobile controls':'desktop NPC score')+' actual WebGL');
  }finally{await context.close()}
 }
 const city=await browser.newContext({viewport:{width:1280,height:900}});
 try{
  await allowLocal(city,origin);const page=await city.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/game/?place=venues',{waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:60000});
  await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
  await page.locator('#menuToggle').click();const trigger=page.locator('#notebookPlayArena');await trigger.waitFor({state:'visible',timeout:20000});await trigger.click();
  await page.locator('#serviceDialog[open]').waitFor({timeout:20000});assert.match(await page.locator('#serviceFrame').getAttribute('src'),/arena.html$/);
  const child=page.frameLocator('#serviceFrame');await child.locator('#arena[data-render="webgl"]').waitFor({timeout:60000});
  await child.locator('#start').click();await child.locator('#arena[data-tick]:not([data-tick="0"])').waitFor({state:'attached',timeout:30000});await child.locator('#start').click();
  await child.getByRole('link',{name:/Grand Prix automobile/}).click();await child.locator('#race[data-render="webgl"]').waitFor({timeout:60000});
  assert.equal(await child.locator('#race').getAttribute('data-cars'),'8');
  await child.getByRole('link',{name:/Arène/}).click();await child.locator('#arena[data-render="webgl"]').waitFor({timeout:60000});
  await page.locator('#serviceClose').click();await page.locator('#serviceDialog').waitFor({state:'hidden'});await trigger.waitFor({state:'visible'});assert(await trigger.evaluate(e=>document.activeElement===e));assert.deepEqual(errors,[]);
  console.log('PASS arena city venue → carnet → same-origin live match → return focus');
 }finally{await city.close()}
 const fallback=await browser.newContext({viewport:{width:900,height:700},acceptDownloads:true});
 try{
  await allowLocal(fallback,origin);await fallback.addInitScript(()=>{let testTime=0;window.requestAnimationFrame=cb=>setTimeout(()=>cb(testTime+=200),0);const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl'?null:original.call(this,t,...a)}});
  const page=await fallback.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/game/arena.html',{waitUntil:'domcontentloaded'});await page.locator('#fallback').waitFor({state:'visible'});await page.locator('#start').click();await page.locator('#start:disabled').waitFor({timeout:30000});
  assert.equal(await page.locator('#start').innerText(),'Terminé');assert.equal(await page.locator('#proof').isEnabled(),true);
  const downloaded=page.waitForEvent('download');await page.locator('#proof').click();const download=await downloaded;const receipt=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.match(receipt.sha256,/^[a-f0-9]{64}$/);assert.equal(receipt.proof.result.tick,2700);assert.equal(receipt.proof.version,'xa-arena-football-v3');assert.deepEqual(replayMatchProof(receipt.proof),receipt.proof.result);assert.equal(await hashMatchProof(receipt.proof),receipt.sha256);assert.deepEqual(errors,[]);
  console.log('PASS arena accelerated 2D test clock → full match → receipt independently replayed and hashed');
 }finally{await fallback.close()}
}
