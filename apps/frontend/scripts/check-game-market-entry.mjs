import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';

export async function checkGameMarketEntry(browser,origin){
 for(const viewport of [{width:390,height:844},{width:760,height:400}])await checkThumbMarket(browser,origin,viewport);
}

async function checkThumbMarket(browser,origin,viewport){
 const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true});
 try {
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));let popups=0;ctx.on('page',()=>popups++);
  const b=buildings.find(b=>b.id==='market');
  await page.addInitScript(door=>{if(window!==window.top)return;localStorage.setItem('culture-city-checkpoint-v1',
   JSON.stringify({player:door,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))},b.door);
  const wait=(sel,txt)=>page.locator(sel).filter({hasText:txt}).waitFor({state:'visible',timeout:45000});
  const stick=page.locator('#moveJoystick'),touch=await ctx.newCDPSession(page);
  async function walk(work,end='touchEnd'){
   await stick.scrollIntoViewIfNeeded();
   const rect=await stick.boundingBox();
   assert(rect,'visible thumbstick');
   const center={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
   try{
    // Check capture before movement: crossing into the hall clears the stick by design.
    await page.waitForFunction(()=>document.querySelector('#moveJoystick').classList.contains('joystick-active'),null,{timeout:3000});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:center.x,y:center.y-rect.height*.55}]});
    await work();
   }finally{
    await touch.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]});
    assert(await stick.evaluate(el=>{
     const thumb=el.querySelector('.joystick-thumb');
     return !el.classList.contains('joystick-active')&&thumb.style.getPropertyValue('--joystick-x')==='0px'&&thumb.style.getPropertyValue('--joystick-z')==='0px';
    }),'thumbstick did not return to center');
   }
  }
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await wait('#renderStatus','Ville 3D locale');
  await wait('#near','porte fermée');
  await walk(()=>page.waitForTimeout(1000),'touchCancel');
  assert.equal(new URL(page.url()).search,'','a closed door must block entry');
  await page.locator('#menuToggle').tap();
  assert.equal(await page.locator('#directory button').count(),0);
  await page.locator('#menuClose').tap();
  await page.locator('#enter').tap();
  await wait('#near','avance pour entrer');
  assert.equal(new URL(page.url()).search,'','opening must not teleport');
  await walk(()=>wait('#mode','Intérieur'));
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  await walk(()=>wait('#near','Guide et terminal'));
  await page.locator('#enter').tap();
  await page.locator('#serviceOpen').tap();
  const compact=await page.locator('#world').evaluate(canvas=>canvas.clientWidth<480);
  const frame=compact?'#serviceFrame':'#screenLive';
  const surface=compact?'#serviceDialog[open]':'#screenToolbar';
  await page.locator(surface).waitFor();
  assert.equal(await page.locator(frame).getAttribute('src'),b.path+'/?view=immersive');
  await page.frameLocator(frame).locator('[data-immersive="true"]').waitFor({timeout:30000});
  await page.locator(compact?'#serviceClose':'#screenClose').tap();
  await page.locator(surface).waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.activeElement?.id==='enter');
  await wait('#mode','Intérieur');
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  await page.locator('#menuToggle').tap();
  assert.deepEqual(await page.locator('#directory button').evaluateAll(nodes=>nodes.map(el=>el.id)),['notebook-market']);
  const menu=await page.locator('#city-directory').boundingBox(),stage=await page.locator('.stage').boundingBox();
  assert(menu&&stage&&stage.height>100&&
    (stage.y+stage.height<=menu.y+1||stage.x+stage.width<=menu.x+1||menu.x+menu.width<=stage.x+1),
  'journal overlays the scene');
  await page.locator('#menuClose').tap();
  await page.locator('#leaveBuilding').tap();
  await wait('#mode','À pied');
  await wait('#near','porte fermée');
  assert.equal(new URL(page.url()).search,'','leaving must return to the street');
  await page.locator('#enter').tap();
  await wait('#near','avance pour entrer');
  assert.equal(new URL(page.url()).search,'','reopening must not teleport');
  await walk(()=>wait('#mode','Intérieur'));
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  await page.locator('#menuToggle').tap();
  assert.deepEqual(await page.locator('#directory button').evaluateAll(nodes=>nodes.map(el=>el.id)),['notebook-market']);
  assert.equal(popups,0);
  assert.deepEqual(errors,[]);
  console.log(`PASS Marketplace thumb-only door, embedded terminal, carnet, street exit and reentry at ${viewport.width}×${viewport.height}`);
 } finally {await ctx.close()}
}
