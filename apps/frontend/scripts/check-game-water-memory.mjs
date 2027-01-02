import {enableExtendedControls,touchRect} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {antibesDateReady} from '../public/game/city-antibes-runtime.mjs';
import {waterMemoryPoint} from '../public/game/city-water-memory.mjs';

// Genuine browser input against the built game. No transactions or external requests.
export async function checkWaterMemory(browser,origin,{capture=async()=>{}}={}){
 const errors=[],writes=[],chunks=new Set(),context=await browser.newContext({viewport:{width:960,height:750}});
 try{
  await context.route('**/*',r=>{const req=r.request();if(req.method()!=='GET'){writes.push(req.url());return r.abort()}if(!req.url().startsWith(origin+'/'))return r.abort();if(req.url().includes('city-water-memory-pack'))chunks.add(req.url());return r.continue()});
  const page=await context.newPage();page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  async function ready({map=false}={}){await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page,{map});await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});}
  async function read(){return page.locator('#world').evaluate(c=>({u:Number(c.dataset.waterMemoryX),h:Number(c.dataset.waterMemoryGround)}));}
  async function walkUntil(pred){const end=Date.now()+150000;await page.locator('#world').click({position:{x:12,y:12}});await page.keyboard.down('ArrowUp');try{let p=await read();while(!pred(p)&&Date.now()<end){await page.waitForTimeout(100);p=await read();}assert(pred(p),'Water memory movement: '+JSON.stringify(p));return p;}finally{await page.keyboard.up('ArrowUp');}}
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await ready();
  await page.locator('#menuToggle').click();if(!await page.locator('#exhibitionRoutes').evaluate(e=>e.open))await page.locator('#exhibitionRoutes summary').click();await page.locator('#waterMemoryRoute').click();await page.locator('#waypoint').filter({hasText:/La mémoire des eaux.*(trajet|m)/}).waitFor({state:'attached'});
  // The Antibes clearance check consumes the same source vertices at startup.
  // Loading its verified data must never draw the distant canal in the city.
  const world=page.locator('#world');
  if(antibesDateReady()){
   await page.locator('#world[data-antibes-state="active"]').waitFor();
   const expected=['',...Array.from({length:11},(_,i)=>'-'+i)]
    .map(suffix=>origin+'/game/city-water-memory-pack'+suffix+'.mjs');
   assert.deepEqual([...chunks].sort(),expected.sort(),'exact Antibes clearance sources');
  }else{
   assert.equal(await world.getAttribute('data-antibes-state'),'locked');
   assert.equal(chunks.size,0,'distant artwork must remain lazy');
  }
  assert.equal(await world.getAttribute('data-water-memory-model'),null,'no distant canal rendering');
  chunks.clear();
  await page.goto(origin+'/game/?place=water-memory',{waitUntil:'domcontentloaded'});await ready({map:true});await page.locator('#world[data-water-memory-model="original"]').waitFor();await page.locator('#miniMapLabel').filter({hasText:'Canal'}).waitFor();assert(chunks.size>=12);await capture(page,'arrival');
  await page.locator('#world').click({position:{x:12,y:12}});await page.keyboard.down('ArrowUp');try{await page.locator('#near').filter({hasText:'Lire le livre des eaux'}).waitFor({timeout:150000});}finally{await page.keyboard.up('ArrowUp');}
  await page.locator('#enter').click();await page.locator('#waterMemoryDialog[open]').waitFor();assert.match(await page.locator('#waterMemoryDialog').textContent(),/Création 3D imaginaire, sans NFT, prix ni transaction/);await page.locator('#waterMemoryClose').click();
  const start=waterMemoryPoint(4.8,9.43);await page.addInitScript(player=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:Math.PI})),start);
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await ready();await page.locator('#world[data-water-memory-model="original"]').waitFor();assert((await read()).u>=4);
  const raised=await walkUntil(p=>p.h>2.25);assert(raised.h>2.25);await capture(page,'bridge');await walkUntil(p=>p.h>.3&&p.h<.55&&p.u<-4);
  assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
  console.log('PASS water memory: Carnet route, lazy original model, book, bridge traversal, minimap, zero writes');
 }finally{await context.close()}
 const fallback=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try{
  await fallback.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(origin+'/')&&!r.request().url().includes('city-water-memory-pack')?r.continue():r.abort());
  const page=await fallback.newPage();page.setDefaultTimeout(120000);await page.goto(origin+'/game/?place=water-memory',{waitUntil:'domcontentloaded'});await page.locator('#world[data-water-memory-model="fallback"]').waitFor();await page.locator('#district').filter({hasText:'La mémoire des eaux'}).waitFor();assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);await capture(page,'fallback');console.log('PASS water memory: mobile fallback if the detailed model is unavailable');
 }finally{await fallback.close()}
}

// Screenshot-reported regression: a real touch player must be able to cross the
// street north of the stadium, including the old mountain's collision footprint.
export async function checkWaterMemoryStreet(browser,origin,{capture=async()=>{}}={}){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}),errors=[],writes=[];
 try{
  await context.route('**/*',r=>{if(r.request().method()!=='GET'){writes.push(r.request().url());return r.abort()}return r.request().url().startsWith(origin+'/')?r.continue():r.abort()});
  const page=await context.newPage();page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x:-254,z:-50},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:Math.PI/2})));
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#world[data-water-memory-model="original"]').waitFor();await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
  await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')).player);const start=await read();assert(start.x<-250&&Math.abs(start.z+50)<.1);await capture(page,'street-before-walk');
  const touch=await context.newCDPSession(page),rect=await touchRect(page,'#moveJoystick');assert(rect);const center={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  assert(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.closest('#moveJoystick')?.id==='moveJoystick',center),'actual street joystick receives touch');
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:center.x,y:center.y-rect.height*.5}]});
  assert(await page.locator('#moveJoystick').evaluate(e=>e.classList.contains('joystick-active')),'actual street joystick active');
  let after=start;const deadline=Date.now()+150000;try{while(after.x>-284&&Date.now()<deadline){await page.waitForTimeout(100);after=await read();}}finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  assert(after.x<=-284&&Math.abs(after.z+50)<.6,'Old mountain street not traversed: '+JSON.stringify(after));assert.equal(await page.locator('#world').getAttribute('data-water-memory-model'),'original');await capture(page,'street-after-walk');
  assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);console.log('PASS water memory: genuine mobile touch clears former mountain street',start,after);
 }finally{await context.close()}
}
