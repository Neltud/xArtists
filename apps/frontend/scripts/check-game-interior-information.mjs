import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict'
import {approachTerminal} from './check-game-terminal-approach.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'
// Browser fixtures only: no external request or transaction is permitted.
export async function checkInteriorInformation(browser,origin,{capture=async()=>{}}={}){
 for(const [id,mobile,expected] of [['trading',false,'xARTISTS EXCHANGE'],['liquidity',false,'EGLD · 12,34 USD'],['daily',true,'Aucune édition vérifiée publiée'],['trading',true,'xARTISTS EXCHANGE']]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:960,height:750},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,locale:'fr-FR'});
  try{
   const external=[],errors=[],at=Date.now()-60000,iso=new Date(at).toISOString();
   await context.route('**/*',route=>{
    const url=route.request().url();
    if(route.request().method()!=='GET'){external.push('write '+url);return route.abort()}
    if(url===origin+'/data/live_news.json')return route.fulfill({json:{version:2,updatedAt:new Date(at+100).toISOString(),items:[{id:'egld-'+at,timestamp:iso.slice(11,16),source:'EGLD',title:'Cotation publique · $12.34 (API MultiversX economics)',link:'https://explorer.multiversx.com/'}]}});
    if(url===origin+'/data/daily/editions.json')return route.fulfill({json:[]});
    if(url===origin+'/game/journal/index.html')return route.fulfill({contentType:'text/html',body:'<span>xORUS DAILY / xARTISTS PRESS</span><time datetime="'+iso+'">Édition</time><h1>Édition témoin</h1>'});
    if(url.startsWith(origin+'/'))return route.continue();
    if(!url.includes('/v1/public/world-coverage'))external.push(url);
    return route.abort();
   });
   const page=await context.newPage();page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/game/?place='+id,{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
   await page.locator('#world[data-interior-panel-count="1"]').waitFor();
   await page.locator('#street-info summary').filter({hasText:'Données du lieu'}).click();
   await page.locator('#street-readout').filter({hasText:expected}).waitFor();
   const action=page.locator('#street-action');
   await action.filter({hasText:'Terminal vert (E)'}).waitFor();
   assert.match(await action.textContent(),/À faire ici/);
   assert.doesNotMatch(await action.textContent(),/Consulter les informations du module/);
   if(id==='trading'){
    const text=await page.locator('#street-readout').textContent();
    assert.match(text,/Routes en recherche.*Aucune transaction disponible/);
    assert.doesNotMatch(text,/12,34|USD|TRO \/ MEX/);
    assert.match(await action.textContent(),/aucune cotation d’échange, signature ni opération active/);
   }
   await capture(page,id==='trading'&&mobile?'trading-mobile':id);
   await page.locator('#street-info summary').click();
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
   if(id==='trading'&&mobile){
    // Use real walking and the existing terminal, not a direct service injection.
    const placeLabel=await page.locator('#mode').innerText();
    await approachTerminal(page,page,roomFor(buildings.find(b=>b.id===id),'hall'));
    await page.locator('#enter').tap();await page.locator('#serviceOpen').tap();
    const frame=page.frameLocator('#serviceFrame');
    const card=frame.locator('#xa-exchange-overview');
    await card.waitFor({state:'visible'});
    // The embedded React service uses the same licensed local fonts as the
    // game. Check loaded faces and the actual visible text, not font names
    // alone. The external-request assertion below remains strict.
    const typography=await card.evaluate(async el=>{
     const doc=el.ownerDocument;await doc.fonts.ready;
     return {loaded:[...doc.fonts].filter(f=>f.status==='loaded').map(f=>f.family),
      body:doc.defaultView.getComputedStyle(el.querySelector('[role=status]')).fontFamily,
      heading:doc.defaultView.getComputedStyle(el.querySelector('#xa-exchange-title')).fontFamily,
      headingWeight:doc.defaultView.getComputedStyle(el.querySelector('#xa-exchange-title')).fontWeight};
    });
    assert(typography.loaded.includes('Manrope')&&typography.body.startsWith('Manrope'),'Bourse body must use loaded local Manrope');
    assert(typography.loaded.includes('Space Grotesk')&&typography.heading.includes('Space Grotesk')&&Number(typography.headingWeight)>=600,'Bourse heading must use loaded local Space Grotesk');
    assert.match(await card.textContent(),/RECHERCHE · lecture seule · aucune transaction disponible/);
    assert.equal(await card.locator('form,input,button').count(),0);
    const bridge=card.locator('[data-exchange-operation="bridge"]');
    await bridge.locator('summary').click();assert.notEqual(await bridge.getAttribute('open'),null);
    assert.match(await bridge.textContent(),/ne garantit pas la réception finale/);
    assert.equal(await card.getByRole('link',{name:/Marketplace NFT · service distinct/}).getAttribute('href'),'/explore/market/?view=page&network=multiversx');
    assert.match(await frame.locator('#xa-paper-desk-title').textContent(),/paper uniquement/);
    await page.locator('#serviceClose').tap();
    await page.locator('#serviceDialog').waitFor({state:'hidden'});
    assert.equal(await page.locator('#mode').innerText(),placeLabel);
    await page.locator('#serviceFrame[src]').waitFor({state:'detached'});
   }
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('PASS contextual interior information',id,await page.locator('#world').getAttribute('data-interior-panel-count'));
  }finally{await context.close()}
 }
}
