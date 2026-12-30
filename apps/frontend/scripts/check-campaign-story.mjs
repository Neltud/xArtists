/** Browser contract with an entirely synthetic story, including accessible fallback. */
import assert from 'node:assert/strict';
import {STORY_SCHEMA} from '../public/game/mission-campaign-story.mjs';
import {LOCATION_SCHEMA} from '../public/game/mission-campaign-location-atlas.mjs';
function storyFixture(){
 const fixture={schema:STORY_SCHEMA,id:'browser-story',title:'Browser fixture',atlas:{schema:LOCATION_SCHEMA,id:'browser-atlas',title:'Fixture map',locations:[{id:'one',title:'Test street',region:'Fixture region',archetype:'street',variant:0,anchor:{lat:48,lon:2}},{id:'two',title:'Test garden',region:'Not placed',archetype:'garden',variant:1,anchor:null}]},characters:[{id:'guide',name:'Fixture guide',palette:1,style:'short',height:1.75}],stages:[]};
 for(let i=0;i<2;i++)fixture.stages.push({id:'step-'+i,chapter:String(i+1),location:i?'two':'one',title:'Test stage '+i,period:'Fixture time',transition:{kind:i?'memory':'cut',label:'Fixture transition '+i},intro:'Fixture introduction',cast:['guide'],dialogue:[{speaker:'guide',text:'First fixture line'},{speaker:'player',text:'Second fixture line'}],mission:i?{kind:'choice',label:'Choose',note:'Choice note',question:'Which?',options:['Wrong','Right'],correct:1,feedback:'Try again.'}:{kind:'collect',label:'Collect',note:'Collected note'}});
 return fixture;
}
export async function checkCampaignStory(browser,origin){
 const fixture=storyFixture();
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),outbound=[],errors=[];
 await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:original.call(this,type,...args)}});
 await context.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();outbound.push(route.request().url());return route.abort()});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto(origin+'/game/mission-campaign-story.html');
  await page.locator('#manifest').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await page.locator('#progress').filter({hasText:'0 / 2'}).waitFor({state:'attached'});
  assert.equal(await page.locator('.stage-row').count(),2);assert.equal(await page.locator('.pin').count(),1);
  assert(await page.locator('#reader-action').isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('[data-step="1"]').tap();assert.match(await page.locator('#preview-status').innerText(),/Étape à venir/);assert.equal(await page.locator('#chapter').textContent(),'Scène 1 · Fixture time');
  for(let i=0;i<2;i++){
   await page.locator('#reader-action').tap();assert.equal(await page.locator('#line').innerText(),'First fixture line');
   await page.locator('#dialogue-next').tap();assert.equal(await page.locator('#line').innerText(),'Second fixture line');await page.locator('#dialogue-next').tap();
   await page.locator('#reader-action').tap();
   if(i){await page.getByRole('button',{name:'Wrong',exact:true}).tap();assert.equal(await page.locator('#choice-feedback').innerText(),'Try again.');await page.getByRole('button',{name:'Right',exact:true}).tap()}
   assert(await page.locator('#stage-done').isVisible());assert.match(await page.locator('#progress').innerText(),new RegExp((i+1)+' / 2'));await page.locator('#next-stage').tap();
  }
  assert.equal(await page.locator('#done-title').innerText(),'Campagne terminée');assert.equal(await page.locator('#journal article').count(),2);
  await page.locator('#restart').tap();assert.match(await page.locator('#progress').innerText(),/0 \/ 2/);
  await page.locator('#clear').tap();assert.equal(await page.locator('.stage-row').count(),0);
  fixture.characters.push({...fixture.characters[0],id:'partner',name:'Partner'});
  fixture.stages[0].cast.push('partner');
  fixture.adventure={version:1,beats:[{id:'step-0',prop:'key',favor:{request:'Find it',item:'Parcel',thanks:'Delivered'}},{id:'step-1',prop:'map'}]};
  await page.locator('#manifest').setInputFiles({name:'favor.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  for(let n=0;n<3;n++)await page.locator('#help-resident').tap();
  assert.match(await page.locator('#request').innerText(),/Delivered/);
  assert.match(await page.locator('#relation').innerText(),/Partner 1/);
  const downloaded=page.waitForEvent('download');
  await page.locator('#checkpoint-out').tap();
  const file=await downloaded;
  await page.locator('#restart').tap();
  assert.match(await page.locator('#relation').innerText(),/Partner 0/);
  await page.locator('#checkpoint-in').setInputFiles(await file.path());
  await page.locator('#checkpoint-note').filter({hasText:'Partie restaurée'}).waitFor();
  assert.match(await page.locator('#relation').innerText(),/Partner 1/);
  assert(await page.locator('#help-resident').isHidden());
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log('PASS private story browser: mobile reader, ordered dialogues, choices, stage transitions, journal, reset');
 }finally{await context.close()}
}

async function checkTouchWalk(browser,origin){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[],outbound=[];
 try{
  await context.route('**/*',route=>{
   if(new URL(route.request().url()).origin===origin)return route.continue();
   outbound.push(route.request().url());return route.abort();
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/game/mission-campaign-story.html');
  await page.locator('#manifest').setInputFiles({name:'walk.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(storyFixture()))});
  const forward=page.locator('button[data-key="forward"]:enabled');
  await forward.waitFor({state:'visible'});
  assert(await page.locator('#world').evaluate(c=>Boolean(c.getContext('webgl'))));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const cdp=await context.newCDPSession(page);
  async function approach(){
   const interact=page.locator('#interact');
   assert.match(await interact.textContent(),/Approcher/);
   await forward.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
   const box=await forward.boundingBox();
   assert(box&&box.width>0&&box.height>0);
   const touchPoints=[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}];
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
   try{
    await interact.filter({hasText:/^Interagir maintenant$/}).waitFor({state:'visible',timeout:60000});
   }finally{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   assert.equal(await forward.getAttribute('aria-pressed'),'false');
   await interact.tap();
  }
  await approach();
  assert.equal(await page.locator('#line').textContent(),'First fixture line');
  await page.locator('#dialogue-next').tap();
  await page.locator('#dialogue-next').tap();
  await approach();
  assert(await page.locator('#stage-done').isVisible());
  await page.locator('#next-stage').tap();
  assert.equal(await page.locator('#chapter').textContent(),'Scène 2 · Fixture time');
  assert.equal(await page.locator('#journal article').count(),1);
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log('PASS touch WebGL: sustained press and release, encounter, collection, travel and journal at 390x844');
 }finally{await context.close()}
}

export async function checkCampaignCinematics(browser,origin){
 await checkTouchWalk(browser,origin);
 const fixture=storyFixture();
 fixture.stages[0].direction={lighting:'dawn',framing:'intimate',expression:'hope',pace:'gentle',lineExpressions:['concern','resolve'],note:'Synthetic cinematic direction'};
 const context=await browser.newContext({viewport:{width:1150,height:850},reducedMotion:'no-preference'}),errors=[],outbound=[];
 await context.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();outbound.push(route.request().url());return route.abort()});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto(origin+'/game/mission-campaign-story.html');
  await page.locator('#manifest').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await page.locator('#skip-film').waitFor({state:'visible'});
  assert(await page.locator('#interact').isDisabled());assert.match(await page.locator('#progress').innerText(),/0 \/ 2/);
  await page.locator('#shot-label').filter({hasText:'Plan'}).waitFor({state:'attached'});
  assert.match(await page.locator('#direction-note').innerText(),/Aube dorée/);
  const initial=await page.locator('#world').screenshot();assert(initial.length>1500);
  await page.locator('#skip-film').click();assert(await page.locator('#interact').isEnabled());
  await page.locator('#replay-film').click();await page.locator('#skip-film').waitFor({state:'visible'});await page.locator('#skip-film').click();
  const timing=await page.evaluate(async()=>{
   const frames=[];
   for(let i=0;i<31;i++)frames.push(await new Promise(resolve=>requestAnimationFrame(resolve)));
   const ms=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
   return {fps:30000/(frames.at(-1)-frames[0]),p95ms:ms[28]};
  });
  assert(Number.isFinite(timing.fps)&&timing.fps>0);
  console.log('Story WebGL · 30 frame intervals',timing);
  await page.locator('#world').focus();await page.keyboard.down('ArrowUp');
  await page.locator('#interact').filter({hasText:/^Interagir maintenant$/}).waitFor({state:'attached',timeout:35000});
  await page.keyboard.up('ArrowUp');await page.locator('#interact').click();
  assert(await page.locator('#film-subtitle').isVisible());assert.equal(await page.locator('#subtitle-text').innerText(),'First fixture line');
  const portrait=await page.locator('#world').screenshot();assert(portrait.length>1500);assert.notDeepEqual(initial,portrait);
  await page.locator('#dialogue-next').click();assert.equal(await page.locator('#subtitle-text').innerText(),'Second fixture line');
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#cinema-toggle:disabled').waitFor({state:'attached'});
  assert(await page.locator('#film-subtitle').isHidden());assert.match(await page.locator('#progress').innerText(),/0 \/ 2/);
  await page.locator('#dialogue-next').click();assert.match(await page.locator('#task-count').innerText(),/1 \/ 2/);
  await page.locator('#reader-mode').click();await page.locator('#reader-action').click();assert(await page.locator('#stage-done').isVisible());
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log('PASS private story cinematic: GPU scene and portrait, skip/replay, subtitle, reduced motion and unchanged mission ordering');
 }finally{await context.close()}
}

// Synthetic silent MP3, no story or production recording.
const silentMP3='SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/4zjAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAEOABERERERERERFVVVVVVVVVVZmZmZmZmZmZ3d3d3d3d3d3eIiIiIiIiIiJmZmZmZmZmZqqqqqqqqqqqqu7u7u7u7u7vMzMzMzMzMzN3d3d3d3d3d3e7u7u7u7u7u//////////8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJARRAAAAAAAABDgOcoI5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4xjEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjEOwAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjEdgAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjEsQAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/4xjExAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
export async function checkCampaignWorldAudio(browser,origin){
 const fixture=storyFixture();
 fixture.atlas.locations[0].design={style:'metropolitan',motif:'arcade',ambience:'city',note:'Synthetic arcade detail'};
 fixture.atlas.locations[1].design={style:'garden',motif:'lattice',ambience:'nature',note:'Synthetic garden detail'};
 fixture.characters[0].appearance={outfit:'artisan',hair:'wavy',accessory:'satchel',facial:'stubble',accent:'ochre',note:'Synthetic wardrobe'};
 const clip=label=>({label,mime:'audio/mpeg',data:silentMP3,seconds:.65});
 const bank={schema:'xartists.private-ambient-bank.v1',clips:{city:clip('Fixture street'),nature:clip('Fixture nature')}};
 const context=await browser.newContext({viewport:{width:1150,height:850},reducedMotion:'reduce'}),outbound=[],errors=[];
 await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:original.call(this,type,...args)}});
 await context.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();outbound.push(route.request().url());return route.abort()});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto(origin+'/game/mission-campaign-story.html');
  await page.locator('#manifest').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await page.locator('#progress').filter({hasText:'0 / 2'}).waitFor({state:'attached'});
  assert.equal(await page.locator('#architecture-note').innerText(),'Synthetic arcade detail');
  await page.locator('#cast-box summary').click();assert.match(await page.locator('#cast-list').innerText(),/Synthetic wardrobe/);
  assert(await page.locator('#sound-toggle').isDisabled());
  await page.getByText('Banque sonore locale',{exact:true}).click();
  await page.locator('#sound-bank').setInputFiles({name:'fixture-audio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bank))});
  await page.locator('#sound-toggle:enabled').waitFor({state:'attached'});
  await page.locator('#sound-toggle').click();
  await page.locator('#sound-status').filter({hasText:/^Fixture street$/}).waitFor({state:'attached',timeout:35000});
  await page.locator('#reader-action').click();await page.locator('#dialogue-next').click();await page.locator('#dialogue-next').click();
  await page.locator('#reader-action').click();await page.locator('#next-stage').click();
  await page.locator('#sound-status').filter({hasText:/^Fixture nature$/}).waitFor({state:'attached',timeout:35000});
  assert.equal(await page.locator('#architecture-note').innerText(),'Synthetic garden detail');
  await page.locator('#sound-toggle').click();assert.equal(await page.locator('#sound-status').innerText(),'Son désactivé');
  await page.locator('#clear').click();assert(await page.locator('#sound-toggle').isDisabled());
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log('PASS private world architecture and actor design, gesture-activated local audio and scene transition');
 }finally{await context.close()}
}
