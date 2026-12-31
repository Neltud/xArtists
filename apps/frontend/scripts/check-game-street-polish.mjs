import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
// Exercise the actual city shader, not a stand-alone shader mock. The garden
// checkpoint simply provides a reproducible street view; no motion is injected.
export async function checkStreetPolish(browser,origin,{capture=async()=>{}}={}){
 for(const reduced of [false,true]){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference'}),errors=[],writes=[];
  try{
   await context.route('**/*',r=>{if(r.request().method()!=='GET'){writes.push(r.request().url());return r.abort()}return r.request().url().startsWith(origin+'/')?r.continue():r.abort()});
   const page=await context.newPage();page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x:-112,z:-72},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:Math.PI})));
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   async function wind(){return page.locator('#world').evaluate(c=>{const gl=c.getContext('webgl'),p=gl?.getParameter(gl.CURRENT_PROGRAM),loc=p&&gl.getUniformLocation(p,'vegetationWind');return loc?Array.from(gl.getUniform(p,loc)):null;});}
   const until=async(pred)=>{const end=Date.now()+90000;let v=await wind();while(!pred(v)&&Date.now()<end){await page.waitForTimeout(100);v=await wind()}assert(pred(v),'Missing real vegetation wind: '+JSON.stringify(v));return v};
   const a=await until(v=>v?.length===4&&v.every(Number.isFinite)&&(reduced?v.every(n=>n===0):v[3]===1));
   if(!reduced){const b=await until(v=>v?.length===4&&v[3]===1&&Math.hypot(v[0]-a[0],v[1]-a[1])>1e-4);assert(b[3]===1);await capture(page,'garden-wind');}
   else{await page.waitForTimeout(250);assert.deepEqual(await until(v=>v?.every(n=>n===0)),[0,0,0,0]);}
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl').getError()),0);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   console.log('PASS actual mobile city vegetation wind',reduced?'reduced motion':'changing gusts',a);
  }finally{await context.close()}
 }
}
