/** Browser contract for the importable atlas: synthetic fixture only, no story data. */
import assert from 'node:assert/strict';
import {LOCATION_SCHEMA} from '../public/game/mission-campaign-location-atlas.mjs';

export async function checkCampaignLocationAtlas(browser,origin){
 const fixture={schema:LOCATION_SCHEMA,id:'browser-fixture',title:'Fixture map',locations:[
  {id:'fixture-street',title:'Rue de test',region:'Région fictive',archetype:'street',variant:0,anchor:{lat:48,lon:2}},
  {id:'fixture-garden',title:'Jardin de test',region:'Région fictive',archetype:'garden',variant:1,anchor:{lat:48,lon:2}},
  {id:'fixture-cave',title:'Galerie de test',region:'Non situé',archetype:'cave',variant:2,anchor:null}
 ]};
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:{width:mobile?390:1100,height:mobile?844:850},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  const errors=[],outbound=[];
  await context.route('**/*',route=>{
   if(new URL(route.request().url()).origin===origin)return route.continue();
   outbound.push(route.request().url());return route.abort();
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
  try{
   await page.goto(origin+'/game/mission-campaign-location-atlas.html');
   await page.locator('#manifest').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
   await page.waitForFunction(()=>document.querySelector('#counts').textContent.includes('3 lieux'));
   assert.equal(await page.locator('.pin').count(),1);
   assert.equal(await page.locator('.loc').count(),3);
   assert(await page.locator('#observe').isEnabled(),'WebGL location preview unavailable');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'location atlas horizontal overflow');
   await page.locator('.pin').focus();await page.keyboard.press('Enter');
   assert.equal(await page.locator('.loc').count(),2);
   await page.locator('#filter').fill('Galerie');
   assert.equal(await page.locator('.loc').count(),1);
   await page.locator('#all').click();
   await page.locator('[data-location="fixture-street"]').click();
   await page.locator('#world').scrollIntoViewIfNeeded();
   // Verify that the actual canvas contains rendered pixels rather than a blank fallback.
   const pixels=await page.locator('#world').screenshot();
   assert(pixels.length>1500,'location canvas missing visual geometry');
   if(mobile){
    const button=page.locator('[data-key="forward"]');await button.scrollIntoViewIfNeeded();
    const rect=await button.boundingBox(),cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
    await page.waitForFunction(()=>document.querySelector('#observe').textContent==='Observer maintenant',{},{timeout:35000});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.locator('#observe').tap();
   }else{
    await page.locator('#world').focus();await page.keyboard.down('ArrowUp');
    await page.waitForFunction(()=>document.querySelector('#observe').textContent==='Observer maintenant',{},{timeout:35000});
    await page.keyboard.up('ArrowUp');await page.locator('#observe').click();
   }
   assert.match(await page.locator('#scene-status').innerText(),/Lieu exploré !/);
   assert.match(await page.locator('#counts').innerText(),/1 explorés/);
   await page.locator('#manifest').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
   await page.waitForFunction(()=>document.querySelector('#load-status').textContent.startsWith('Import refusé'));
   assert.equal(await page.locator('.loc').count(),0);assert.equal(await page.locator('.pin').count(),0);
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   console.log('PASS private campaign atlas: '+(mobile?'mobile touch':'desktop keyboard')+', map grouping, original 3D, local import and reset');
  }finally{await context.close()}
 }
}
