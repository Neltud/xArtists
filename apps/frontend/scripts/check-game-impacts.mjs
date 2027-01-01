import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {waitForRead} from './check-game-poll.mjs';
export async function checkGameImpacts(browser,origin,{preview=false}={}){
 const cases=[
  {name:'parked',player:{x:0,z:0},car:{x:5,z:0}},
  {name:'driver',player:{x:51,z:0},car:{x:52,z:0}},
  {name:'street',player:{x:-96,z:-4},car:{x:0,z:0}},
  {name:'late',player:{x:-96,z:-4},car:{x:0,z:0}}
 ];
 for(const item of cases){
  const ctx=await browser.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  try{
   await ctx.route('**/*',r=>{
    const url=r.request().url();
    if(!url.startsWith(origin+'/'))return r.abort();
    // Isolate the unavoidable-contact path: only this test removes advance
    // warning. The swept contact, falling mesh, clinic and exit stay real.
    if(item.name==='late'&&url.endsWith('/game/city-crossing.mjs'))
     return r.fulfill({contentType:'text/javascript',body:'export function anticipateCrossingBrake(){return null}'});
    return r.continue();
   });
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const useShortcut=preview&&item.name==='driver';
   await page.addInitScript(seed=>{
    if(window!==window.top)return;
    if(!seed.useShortcut)localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:seed.player,car:{...seed.car,heading:Math.PI/2},yaw:0}));
    addEventListener('DOMContentLoaded',()=>{const el=document.querySelector('#qualityMode');if(!el)return;el.value='performance';el.dispatchEvent(new Event('change'))});
   },{...item,useShortcut});
   await page.goto(origin+(useShortcut?'/':'/game/'),{waitUntil:'domcontentloaded'});
   if(useShortcut)await page.locator(item.name==='driver'?'#collisionStart':'#collisionOnFoot').tap();
   const wait=(selector,text)=>page.locator(selector).filter({hasText:text}).waitFor({timeout:45000});
   await wait('#renderStatus','Ville 3D locale');await enableExtendedControls(page);
   if(item.name==='parked'){
    await page.keyboard.down('ArrowRight');
    try{await waitForRead(
     ()=>page.locator('body').evaluate(()=>JSON.parse(localStorage.getItem('culture-city-checkpoint-v1'))?.player?.x),
     x=>x>2&&x<2.6,{label:'pedestrian stopped at the parked car',timeout:40000}
    )}
    finally{await page.keyboard.up('ArrowRight')}
    assert.equal(await page.locator('#impactHud').isVisible(),false);
   }else if(item.name==='driver'){
    await page.locator('#vehicle').tap();
    await wait('#mode','Véhicule');
    const before=(await page.locator('#impactIntegrity').textContent()).split(' · ')[0];
    const joystick=page.locator('#moveJoystick'),touch=await ctx.newCDPSession(page);
    await joystick.scrollIntoViewIfNeeded();
    const box=await joystick.boundingBox();
    assert(box,'visible driving thumbstick');
    const center={x:box.x+box.width/2,y:box.y+box.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
    try{
     await page.locator('#moveJoystick.joystick-active').waitFor({timeout:4000});
     await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:center.x,y:center.y-box.height*.52}]});
     await wait('#impactStatus','Carrosserie −');
    }finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    const line=await page.locator('#impactIntegrity').textContent();
    const [health,body]=line.split(' · ');
    assert.equal(health,before,'driving collision must not apply the pedestrian penalty');
    assert.match(body,/^Carrosserie (?:6[0-9]|7[0-9]|8[0-9]|9[0-9]) %$/);
    await wait('#mode','0 km/h');
   }else if(item.name==='street'){
    await wait('#near','un véhicule te laisse passer');
    assert.equal(await page.locator('#impactHud').isVisible(),false);
   }else{
    const progress=await page.locator('#progress').textContent();
    await wait('#mode','Salle de réveil');
    await wait('#district','Hôpital de quartier');
    assert.equal(await page.locator('#progress').textContent(),progress);
    await page.locator('#enter').tap();
    await wait('#mode','À pied');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS City vehicle contact: '+item.name);
  }finally{await ctx.close()}
 }
}
