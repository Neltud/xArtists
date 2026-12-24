import assert from 'node:assert/strict';
const allow=(context,origin)=>context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
export async function checkGameRace(browser,origin){
 for(const [mobile,circuit] of [[false,'coast'],[true,'heights']]){
  const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:960,height:750}});
  try{
   await allow(context,origin);const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto(origin+'/game/arena.html',{waitUntil:'domcontentloaded'});
   await page.getByRole('link',{name:/Grand Prix automobile/}).click();await page.locator('#race[data-render="webgl"]').waitFor({timeout:60000});
   await page.locator('#circuit').selectOption(circuit);assert.equal(await page.locator('#race').getAttribute('data-circuit'),circuit);
   assert.equal(await page.locator('#race').getAttribute('data-cars'),'8');assert.equal(await page.locator('#results tr').count(),8);
   await page.locator('#camera').click();await page.locator('#follow').selectOption('2');
   await page.locator('#speed').click();await page.locator('#speed').click();await page.locator('#speed').click();
   await page.locator('#start').click();await page.locator('#race[data-tick]:not([data-tick="0"])').waitFor({state:'attached',timeout:60000});
   await page.locator('#start').click();const tick=await page.locator('#race').getAttribute('data-tick');await page.waitForTimeout(300);assert.equal(await page.locator('#race').getAttribute('data-tick'),tick);
   assert.equal(await page.locator('#race').evaluate(c=>c.getContext('webgl').getError()),0);
   if(mobile){await page.locator('#camera').tap();assert.match(await page.locator('#camera').textContent(),/aérienne/);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
   assert.deepEqual(errors,[]);console.log('PASS race '+circuit+' '+(mobile?'mobile':'desktop')+' real WebGL, controls and pause');
  }finally{await context.close()}
 }
 const fallback=await browser.newContext({viewport:{width:900,height:700}});
 try{
  await allow(fallback,origin);await fallback.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return k==='webgl'?null:orig.call(this,k,...a)}});
  const page=await fallback.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/game/race.html',{waitUntil:'domcontentloaded'});await page.locator('#fallback').waitFor({state:'visible'});
  await page.locator('#speed').click();await page.locator('#speed').click();await page.locator('#speed').click();await page.locator('#start').click();
  await page.locator('#race[data-finished="true"]').waitFor({state:'attached',timeout:180000});assert.equal(await page.locator('#race').getAttribute('data-arrived'),'8');
  assert.match(await page.locator('#event').textContent(),/Drapeau à damier/);assert.equal(await page.locator('#crewScores .crew-card').count(),4);assert.deepEqual(errors,[]);
  console.log('PASS race 2D actual 8× speed full competition, eight measured arrivals, four crew standings');
 }finally{await fallback.close()}
}
