import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict'
export async function checkGameIntro(browser,origin,{capture=async()=>{}}={}){
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:960,height:750},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'})
  try{
   const external=[],errors=[];
   await context.route('**/*',route=>{
    const url=route.request().url();
    if(route.request().method()!=='GET'){external.push('write '+url);return route.abort()}
    if(url.startsWith(origin+'/'))return route.continue()
    if(!url.includes('/v1/public/world-coverage'))external.push(url);
    return route.abort()
   });
   const page=await context.newPage();page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
   const before=await page.evaluate(()=>({checkpoint:localStorage.getItem('culture-city-checkpoint-v1'),progress:document.querySelector('#progress').textContent}));
   await page.locator('#introOpen').click();
   await page.locator('#world[data-intro-scene="city"]').waitFor();
   for(const id of ['museum','academy','trading','staking','dao']){
    await page.locator('#introNext').click();await page.locator('#world[data-intro-scene="'+id+'"]').waitFor();
    assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
    if(['museum','dao'].includes(id))await capture(page,id+(mobile?'-mobile':'-desktop'));
   }
   if(mobile)await page.locator('#introSkip').click();else await page.keyboard.press('Escape');
   await page.locator('#introStrip').waitFor({state:'hidden'});
   assert.equal(await page.locator('#progress').textContent(),before.progress);
   assert.equal(await page.evaluate(()=>localStorage.getItem('culture-city-checkpoint-v1')),before.checkpoint);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  }finally{await context.close()}
 }
}
