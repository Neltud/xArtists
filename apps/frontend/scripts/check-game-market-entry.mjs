import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {approachTerminal} from './check-game-terminal-approach.mjs';

// The compact HUD deliberately removes its detail strip in short landscape.
// Renderer readiness is not the visibility of that optional diagnostic label.
export async function waitForCityRenderer(page,viewport,timeout=45000){
 const deadline=Date.now()+timeout,remaining=()=>Math.max(1,deadline-Date.now());
 const status=page.locator('#renderStatus[data-status-key="rendered"]').filter({hasText:'Ville 3D locale'});
 await status.waitFor({state:'attached',timeout:remaining()});
 const world=page.locator('#world[data-camera-mode][data-genesis-state]');
 await world.waitFor({state:'visible',timeout:remaining()});
 assert(await page.locator('#fallbackStage').isHidden(),'accessible fallback must not replace the 3D scene');
 const stage=await page.locator('.stage').boundingBox(),canvas=await world.boundingBox();
 assert(stage&&canvas&&stage.height>100&&canvas.width>100&&canvas.height>100,'actual playable 3D canvas');
 assert(await world.evaluate(el=>{const gl=el.getContext('webgl');return el.width>0&&el.height>0&&!!gl&&!gl.isContextLost()}),'live WebGL context and backing canvas');
 if(viewport.width>viewport.height&&viewport.height<=500){
  assert(await page.locator('#city-play').evaluate(el=>el.classList.contains('compact-hud')),'short landscape starts with compact HUD');
  assert(await status.isVisible(),'compact HUD preserves the genuine renderer status');
  assert(await page.locator('#cityHudToolsSummary').isVisible(),'real game menu remains accessible');
  assert.equal(await page.locator('#cityHudExtraActions').getAttribute('aria-pressed'),'false','extended controls remain off by default');
 }else await status.waitFor({state:'visible',timeout:remaining()});
}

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
    await page.locator('#moveJoystick.joystick-active').waitFor({timeout:4000});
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
  await waitForCityRenderer(page,viewport);await enableExtendedControls(page);
  await wait('#near','avance pour entrer');
  assert.equal(new URL(page.url()).search,'','automatic opening must not discover or enter the hall');
  await page.locator('#menuToggle').tap();
  assert.equal(await page.locator('#directory .notebook-place').count(),0);
  await page.locator('#menuClose').tap();
  await wait('#near','avance pour entrer');
  assert.equal(new URL(page.url()).search,'','opening must not teleport');
  await walk(()=>wait('#mode','Intérieur'));
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  let active=false;
  await approachTerminal(page,page,roomFor(b,'hall'),{focus:false,fromDoor:true,drive:async ({x,z})=>{
   if(!x&&!z){if(active){await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});active=false;
    assert(await stick.evaluate(el=>!el.classList.contains('joystick-active')&&el.querySelector('.joystick-thumb').style.getPropertyValue('--joystick-x')==='0px'&&el.querySelector('.joystick-thumb').style.getPropertyValue('--joystick-z')==='0px'),'thumbstick did not return to center')}return;}
   const rect=await stick.boundingBox();assert(rect,'visible thumbstick');const center={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
   if(!active){await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});active=true;await page.locator('#moveJoystick.joystick-active').waitFor({timeout:4000})}
   await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:center.x+x*.44*rect.width,y:center.y+z*.44*rect.height}]});
  }});
  await page.locator('#enter').tap();
  await page.locator('#serviceOpen').tap();
  // Both portrait and short landscape need the readable in-game service host.
  const frame='#serviceFrame';
  const surface='#serviceDialog[open]';
  await page.locator(surface).waitFor();
  assert.equal(await page.locator(frame).getAttribute('src'),b.path+'/?view=immersive');
  await page.frameLocator(frame).locator('[data-immersive="true"]').waitFor({timeout:30000});
  await page.locator('#serviceClose').tap();
  await page.locator(surface).waitFor({state:'hidden'});
  await page.locator('#enter:focus').waitFor();
  await wait('#mode','Intérieur');
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  await page.locator('#menuToggle').tap();
  assert.deepEqual(await page.locator('#directory .notebook-place').evaluateAll(nodes=>nodes.map(el=>el.id)),['notebook-market']);
  const menu=await page.locator('#city-directory').boundingBox(),stage=await page.locator('.stage').boundingBox();
  assert(menu&&stage&&stage.height>100&&
    (stage.y+stage.height<=menu.y+1||stage.x+stage.width<=menu.x+1||menu.x+menu.width<=stage.x+1),
  'journal overlays the scene');
  await page.locator('#menuClose').tap();
  await page.locator('#leaveBuilding').tap();
  await wait('#mode','À pied');
  await wait('#near','avance pour entrer');
  assert.equal(new URL(page.url()).search,'','leaving and reopening must return to the street without discovery');
  await page.locator('#enter').tap();
  await wait('#mode','Intérieur');
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  await page.locator('#menuToggle').tap();
  assert.deepEqual(await page.locator('#directory .notebook-place').evaluateAll(nodes=>nodes.map(el=>el.id)),['notebook-market']);
  assert.equal(popups,0);
  assert.deepEqual(errors,[]);
  console.log(`PASS Marketplace automatic door, real thumb crossing, assisted reentry, embedded terminal, carnet, street exit and reentry at ${viewport.width}×${viewport.height}`);
 } finally {await ctx.close()}
}
