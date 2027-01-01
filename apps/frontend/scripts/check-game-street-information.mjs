import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {buildings,blocked} from '../public/game/city-map.mjs'
import {streetInformationPanels} from '../public/game/city-street-information.mjs'

// Standalone real WebGL regression. Only deterministic same-origin published artifact fixtures.
// GDELT existing separate coverage requests are blocked here, as are all third-party providers.
export async function checkStreetInformation(browser,origin,{capture=async()=>{}}={}){
 const validator=await fetch(origin+'/game/verified-daily-archive.mjs').then(r=>{assert(r.ok);return r.text()});
 assert.equal(validator,await readFile(new URL('../src/lib/dailyArchive.mjs',import.meta.url),'utf8'));
 // The editions building has its own new Library plot, not the old guide plaza.
 // Verify each physical panel type at its own walkable checkpoint; do not broaden the
 // panel radius or expect editorial and press to be visible from unrelated locations.
 const editions=buildings.find(b=>b.id==='editions');
 assert(editions,'missing canonical editions building');
 const libraryApproach={x:editions.door.x,z:editions.door.z+3.85};
 const desktop={width:960,height:750},phone={width:390,height:844};
 const scenarios=[
  {name:'prices',viewport:desktop,player:{x:44.5,z:-27.5},kind:'prices',
   expected:'EGLD · 12,34 USD',checks:[/TRO \/ MEX \/ HTM · indisponibles/,/MultiversX economics · pas en temps réel/]},
  {name:'daily-mobile',viewport:phone,player:libraryApproach,kind:'editorial',
   expected:'Aucune édition vérifiée publiée',checks:[/Archive éditoriale vide/,/xArtists DAILY · publication contrôlée/]},
  {name:'journal-mobile',viewport:phone,player:{x:-92.75,z:35},kind:'journal',
   expected:'Édition témoin',checks:[/xOrus DAILY · journal en lecture seule/,/Édition (?:publiée|archivée) ·/]}
 ];
 for(const {name,viewport,player,kind,expected,checks} of scenarios){
  assert(!blocked(player.x,player.z,.55),name+' invalid pedestrian checkpoint');
  // Use the same first <45m selection and panel derivation as drawMarketScreens.
  const places=buildings.filter(b=>Math.hypot(b.x-player.x,b.z-player.z)<45);
  assert(streetInformationPanels(places,player).some(p=>p.street===kind),name+' missing nearby '+kind);
  const mobile=name.includes('mobile'),context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   const external=[],errors=[];const collected=Date.now(),dayStart=Date.parse(new Date(collected).toISOString().slice(0,10)+'T00:00:00.000Z');
   const at=Math.max(collected-60000,dayStart),iso=new Date(at).toISOString();
   const news={version:2,updatedAt:new Date(collected).toISOString(),items:[{id:'egld-'+at,timestamp:iso.slice(11,16),source:'EGLD',title:'Cotation publique · $12.34 (API MultiversX economics)',link:'https://explorer.multiversx.com/'}]};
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
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
   await page.locator('#world[data-street-panel-count]:not([data-street-panel-count="0"])').waitFor();
   const details=page.locator('#street-info');await details.locator('summary').click();
   await page.locator('#street-readout').filter({hasText:expected}).waitFor();
   const completeReadout=await page.locator('#street-readout').textContent();
   for(const check of checks)assert.match(completeReadout,check);
   if(kind==='journal'){
    const browserDate=await page.evaluate(()=>new Date().toISOString().slice(0,10));
    assert.match(completeReadout,browserDate===iso.slice(0,10)?/Édition publiée ·/:/Édition archivée ·/);
   }
   await details.locator('summary').click();
   await capture(page,name);
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('PASS real street information',name,await page.locator('#world').getAttribute('data-street-panel-count'));
  }finally{await context.close();}
 }
}
