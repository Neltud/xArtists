import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict'
// Browser DOM test with mock media only: no sound or network media is generated.
export async function checkOriginalMusic(browser,origin){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 try{
  const catalog={version:1,credit:'Nelson Tuduri',tracks:[{id:'elixir',title:'Elixir',file:'elixir.mp3'},{id:'start',title:'Start',file:'start.mp3'}]};
  const errors=[],writes=[],external=[];
  await context.route('**/*',route=>{
   const url=route.request().url();
   if(route.request().method()!=='GET'){writes.push(url);return route.abort()}
   if(url===origin+'/game/audio/nelson-tuduri/manifest.json')return route.fulfill({json:catalog});
   if(url.startsWith(origin+'/game/audio/nelson-tuduri/')){external.push('unexpected media '+url);return route.abort()}
   if(url.startsWith(origin+'/'))return route.continue()
   if(!url.includes('/v1/public/world-coverage'))external.push(url);
   return route.abort()
  });
  const page=await context.newPage();page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.__mockOriginalAudio=[];
   window.Audio=class extends EventTarget{
    paused=true;currentTime=0;duration=180;src='';volume=1;plays=0;
    constructor(){super();window.__mockOriginalAudio.push(this)}
    play(){this.paused=false;this.plays++;this.dispatchEvent(new Event('play'));return Promise.resolve()}
    pause(){this.paused=true;this.dispatchEvent(new Event('pause'))}
    removeAttribute(){this.src=''}
    load(){}
   };
  });
  await page.goto(origin+'/game/?place=museum',{waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor();await enableExtendedControls(page);
  await page.locator('#musicSummary').filter({hasText:'Musique · Nelson Tuduri'}).click();
  await page.locator('#musicStatus').filter({hasText:'2 titre(s) disponible(s)'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__mockOriginalAudio.length),0);
  await page.locator('#musicPlay').click();await page.locator('#musicStatus').filter({hasText:'En écoute · Elixir'}).waitFor();
  await page.locator('#musicNext').click();await page.locator('#musicStatus').filter({hasText:'En écoute · Start'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__mockOriginalAudio.length),1);
  await page.locator('#musicPlay').click();await page.locator('#musicStatus').filter({hasText:'En pause'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__mockOriginalAudio[0].paused),true);
  assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);assert.deepEqual(external,[]);
 }finally{await context.close()}
}
