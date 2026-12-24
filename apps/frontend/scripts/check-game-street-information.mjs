import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Standalone real WebGL regression. Only deterministic same-origin published artifact fixtures.
// GDELT existing separate coverage requests are blocked here, as are all third-party providers.
export async function checkStreetInformation(browser,origin,{capture=async()=>{}}={}){
 const validator=await fetch(origin+'/game/verified-daily-archive.mjs').then(r=>{assert(r.ok);return r.text()});
 assert.equal(validator,await readFile(new URL('../src/lib/dailyArchive.mjs',import.meta.url),'utf8'));
 for(const [name,viewport,player] of [
  ['prices',{width:960,height:750},{x:44.5,z:-27.5}],
  ['daily-mobile',{width:390,height:844},{x:-92.75,z:35}]
 ]){
  const mobile=name.includes('mobile'),context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   const external=[],errors=[];const at=Date.now()-60000,iso=new Date(at).toISOString();
   const news={version:2,updatedAt:new Date(at+100).toISOString(),items:[{id:'egld-'+at,timestamp:iso.slice(11,16),source:'EGLD',title:'Cotation publique · $12.34 (API MultiversX economics)',link:'https://explorer.multiversx.com/'}]};
   await context.route('**/*',route=>{
    const url=route.request().url();
    if(route.request().method()!=='GET'){external.push('write '+url);return route.abort();}
    if(url===origin+'/data/live_news.json')return route.fulfill({json:news});
    if(url===origin+'/data/daily/editions.json')return route.fulfill({json:[]});
    if(url===origin+'/game/journal/index.html')return route.fulfill({contentType:'text/html',body:'<span>xORUS DAILY / xARTISTS PRESS</span><time datetime="'+iso+'">Édition</time><h1>Édition témoin · ville et culture</h1>'});
    if(url.startsWith(origin+'/'))return route.continue();
    if(!url.includes('/v1/public/world-coverage'))external.push(url);
    return route.abort();
   });
   const page=await context.newPage();page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(p=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:p,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0})),player);
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();
   await page.locator('#world[data-street-panel-count]:not([data-street-panel-count="0"])').waitFor();
   const details=page.locator('#street-info');await details.locator('summary').click();
   await page.locator('#street-readout').filter({hasText:mobile?'Aucune édition vérifiée publiée':'EGLD · 12,34 USD'}).waitFor();
   const readout=await page.locator('#street-readout').textContent();
   if(mobile){await page.locator('#street-readout').filter({hasText:'Édition témoin'}).waitFor();}
   const completeReadout=await page.locator('#street-readout').textContent();
   assert.match(completeReadout,mobile?/xOrus DAILY · journal en lecture seule/:/TRO \/ MEX \/ HTM · indisponibles/);
   assert.match(completeReadout,mobile?/Édition publiée ·/:/MultiversX economics · pas en temps réel/);
   await details.locator('summary').click();
   await capture(page,name);
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('PASS real street information',name,await page.locator('#world').getAttribute('data-street-panel-count'));
  }finally{await context.close();}
 }
}
