import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
export async function checkStadium(browser,origin,{screenshots=false,mobiles=[false,true]}={}){
 const b=buildings.find(x=>x.id==='venues');
 for(const mobile of mobiles){const width=mobile?390:960,ctx=await browser.newContext({viewport:{width,height:mobile?844:750},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());await ctx.addInitScript(p=>{if(window!==window.top)return;if(sessionStorage.getItem('stadium-fixture'))return;sessionStorage.setItem('stadium-fixture','1');localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:p,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))},{x:b.door.x,z:b.door.z+8});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);page.setDefaultNavigationTimeout(120000);
   const wait=(sel,txt)=>page.locator(sel).filter({hasText:txt}).waitFor();
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait('#renderStatus','Ville 3D locale');await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl').getError()),0);
   if(screenshots)await page.screenshot({path:'/tmp/qa-city-stadium-exterior-'+width+'.png',timeout:120000});
   const walk=async(dir,until)=>{if(!mobile){await page.locator('#world').click({position:{x:12,y:12}});await page.keyboard.down(dir<0?'ArrowUp':'ArrowDown');try{await until()}finally{await page.keyboard.up(dir<0?'ArrowUp':'ArrowDown')};return}// Focus is on the footer launcher, but the mobile primary controls may
    // still be inert until the next layout refresh after closing the iframe.
    // Wait for the actual stable, hittable joystick before the real touch.
    // Direct evaluate avoids waitForFunction's string-eval polling under
    // the production script-src 'self' CSP. Bound the total readiness wait.
    let r=null,before=null;const deadline=Date.now()+120000;
    const joystick=page.locator('#moveJoystick');
    // Extended mobile controls are ordinary scrollable content below the tall
    // camera. Scroll the actual control into view before the same strict touch
    // hit/readiness checks; do not activate or force any gameplay state.
    const diagnose=async()=>{let timer;try{const data=await Promise.race([joystick.evaluate(el=>{const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,t=document.elementFromPoint(x,y),map=document.querySelector('#map');return {rect:{x:b.x,y:b.y,w:b.width,h:b.height},viewport:{w:innerWidth,h:innerHeight},center:{x,y},hit:!!t&&(t===el||el.contains(t)),target:t?.id||t?.tagName||null,inert:!!el.closest('[inert]'),hidden:el.hidden,scroll:document.scrollingElement?.scrollTop,dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.id),focus:document.activeElement?.id,zone:map?.dataset.localZone,worldX:map?.dataset.worldX,worldZ:map?.dataset.worldZ,localX:map?.dataset.localX,localZ:map?.dataset.localZ}}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('diagnostic read unavailable')),1500)})]);console.warn('Stadium joystick readiness diagnostic',JSON.stringify(data))}catch(err){console.warn('Stadium joystick diagnostic unavailable',String(err))}finally{clearTimeout(timer)}};
    try{await joystick.scrollIntoViewIfNeeded({timeout:Math.max(1,deadline-Date.now())})}catch(err){await diagnose();throw err}
    while(Date.now()<deadline){
     let watchdog;const after=await Promise.race([
      page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(frame=>{
       const el=document.querySelector('#moveJoystick');if(!el||el.closest('[inert]')||el.hidden||document.querySelector('dialog[open]'))return resolve(null);
       const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,target=document.elementFromPoint(x,y);
       if(b.width<44||b.height<44||x<0||y<0||x>=innerWidth||y>=innerHeight||!target||!(target===el||el.contains(target)))return resolve(null);
       resolve({x,y,w:b.width,h:b.height,frame});
      }))),
      new Promise((_,reject)=>{watchdog=setTimeout(()=>reject(new Error('Joystick readiness timeout')),Math.max(1,deadline-Date.now()))})
     ]).catch(async err=>{await diagnose();throw err}).finally(()=>clearTimeout(watchdog));
     if(after&&before&&after.frame>before.frame&&['x','y','w','h'].every(k=>Math.abs(before[k]-after[k])<.5)){r=after;break}
     before=after;
    }
    if(!r)await diagnose();assert(r,'Joystick never became a stable, hittable control');const c={x:r.x,y:r.y},touch=await ctx.newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[c]});try{
     // The actual pointerdown handler must have accepted capture; don't send
     // movement to an inert element or retry a missed touch.
     await page.locator('#moveJoystick.joystick-active').waitFor({state:'attached',timeout:120000});
     await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x,y:c.y+dir*r.h*.55}]});await until()
    }finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach()}};
   await walk(-1,()=>wait('#mode','Intérieur'));assert.equal(new URL(page.url()).searchParams.get('place'),'venues');
   const action=page.locator('#stadiumAction');await action.waitFor({state:'visible'});assert.match(await page.locator('#district').textContent(),/Stade des Trois Lunes/);
   if(screenshots)await page.screenshot({path:'/tmp/qa-city-stadium-foyer-'+width+'.png',timeout:120000});
   await action.click();await page.locator('#serviceDialog[open]').waitFor();const frame=page.frameLocator('#serviceFrame');await frame.locator('#arena[data-render="webgl"]').waitFor();
   await frame.locator('#start').click();await frame.locator('#arena[data-tick]:not([data-tick="0"])').waitFor({state:'attached'});await frame.locator('#start').click();
   await page.locator('#serviceClose').click();await page.locator('#serviceDialog').waitFor({state:'hidden'});await page.locator('#stadiumAction:focus').waitFor({state:'attached'});assert.equal(await page.locator('#serviceFrame').getAttribute('src'),null);assert(await action.evaluate(e=>document.activeElement===e));
   await walk(1,()=>wait('#mode','À pied'));assert.equal(new URL(page.url()).searchParams.get('place'),null);assert(await action.isHidden());assert.deepEqual(errors,[]);
   console.log('PASS stadium landmark, automatic exterior entry, foyer → live local game → return → physical exit',width);
  }finally{await ctx.close()}
 }
}
