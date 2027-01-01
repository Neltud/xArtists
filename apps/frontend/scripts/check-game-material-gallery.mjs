import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {stationPoints} from '../public/game/city-life.mjs';
export async function checkMaterialGallery(browser,origin){
 const context=await browser.newContext({viewport:{width:960,height:750}});
 try{
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);page.setDefaultNavigationTimeout(120000);
  await page.goto(origin+'/game/?place=museum&room=modern',{waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:120000});await enableExtendedControls(page);
  assert.match(await page.locator('#mode').textContent(),/Galerie des transformations/);
  assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
  await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
  await page.locator('#world').click({position:{x:12,y:12}});
  const r=roomFor(buildings.find(b=>b.id==='museum'),'modern'),station=stationPoints(r)[0];
  const pos=()=>page.locator('#map').evaluate(m=>({x:+m.dataset.localX,z:+m.dataset.localZ}));
  // Actual input, no injected coordinates. Fixed 3D clock may slow in CI;
  // allow a genuine approach while requiring the station's proximity gate.
  for(const [axis,target] of [['z',station.z],['x',station.x]]){
   const deadline=Date.now()+150000;let p=await pos();
   while(Math.abs(p[axis]-target)>.28&&Date.now()<deadline){
    const err=target-p[axis],key=axis==='z'?(err<0?'ArrowUp':'ArrowDown'):(err<0?'ArrowLeft':'ArrowRight');
    await page.keyboard.down(key);try{await page.waitForTimeout(Math.min(850,Math.max(120,Math.abs(err)*140)))}finally{await page.keyboard.up(key)}
    await page.waitForTimeout(120);p=await pos();
   }
   assert(Math.abs(p[axis]-target)<=.4,'Gallery path did not reach '+axis+': '+JSON.stringify(p));
  }
  await page.locator('#near').filter({hasText:'Confluence'}).waitFor({timeout:60000});
  await page.keyboard.press('e');await page.locator('#inspectionPanel').waitFor({timeout:60000});
  assert.match(await page.locator('#inspectionTitle').textContent(),/Confluence/);
  await page.locator('#inspectionClose').click();await page.locator('#leaveBuilding').waitFor({state:'visible',timeout:60000});
  assert.deepEqual(errors,[]);console.log('PASS original Galerie des transformations, real walk and marble sculpture examination');
 }finally{await context.close()}
}
