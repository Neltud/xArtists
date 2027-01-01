import {enableExtendedControls,touchRect} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {stadiumGates,gateDirection,gateYaw,gateVector,gateLabel} from '../public/game/city-stadium-gates.mjs';
// Regression for the two newly accessible street sides using real touch input.
// A checkpoint fixtures only the starting approach; all transitions are physical.
export async function checkStadiumGates(browser,origin){
 const gates=stadiumGates(buildings.find(b=>b.id==='venues')).filter(g=>['N','O'].includes(gateDirection(g)));
 for(const g of gates){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}),errors=[],writes=[];
  try{
   await ctx.route('**/*',r=>{if(r.request().method()!=='GET'){writes.push(r.request().url());return r.abort()}return r.request().url().startsWith(origin+'/')?r.continue():r.abort()});
   const v=gateVector(g,0,1.3),player={x:g.door.x+v.x,z:g.door.z+v.z};
   await ctx.addInitScript(({player,yaw})=>{if(window!==window.top||sessionStorage.getItem('gates-fixture'))return;sessionStorage.setItem('gates-fixture','1');localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw}));},{player,yaw:gateYaw(g)});
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(150000);
   const wait=(sel,txt)=>page.locator(sel).filter({hasText:txt}).waitFor();
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait('#renderStatus','Ville 3D locale');await enableExtendedControls(page,{map:true});
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   await page.locator('#enter').tap();await wait('#mode','Intérieur');assert.equal(new URL(page.url()).searchParams.get('place'),'venues');
   await page.locator('#stadiumAction').waitFor({state:'visible'});await wait('#miniMapLabel',gateLabel(g));
   const r=await touchRect(page,'#moveJoystick');assert(r);const c={x:r.x+r.width/2,y:r.y+r.height/2},touch=await ctx.newCDPSession(page);assert(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.closest('#moveJoystick')?.id==='moveJoystick',c),'actual stadium joystick receives touch');await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[c]});
   try{await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x,y:c.y+r.height*.55}]});assert(await page.locator('#moveJoystick').evaluate(e=>e.classList.contains('joystick-active')),'actual stadium walking touch active');await wait('#mode','À pied');}finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}
   assert.equal(new URL(page.url()).searchParams.get('place'),null);const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')).player);
   assert(Math.hypot(p.x-g.door.x,p.z-g.door.z)<2,'return same gate '+JSON.stringify(p));assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl').getError()),0);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   console.log('PASS stadium cardinal gate',gateLabel(g),'real touch to foyer and return',p,'GL0, zero writes');
  }finally{await ctx.close()}
 }
}
