import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';

export async function checkGameMarketEntry(browser,origin){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 try {
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));let popups=0;ctx.on('page',()=>popups++);
  const b=buildings.find(b=>b.id==='market');
  await page.addInitScript(door=>{if(window!==window.top)return;localStorage.setItem('culture-city-checkpoint-v1',
   JSON.stringify({player:door,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))},b.door);
  const wait=(sel,txt)=>page.locator(sel).filter({hasText:txt}).waitFor({state:'visible',timeout:45000});
  async function walkUntil(sel,txt){
   await page.keyboard.down('ArrowUp');
   try{await wait(sel,txt)}finally{await page.keyboard.up('ArrowUp')}
  }
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await wait('#renderStatus','Ville 3D locale');
  await wait('#near','porte fermée');
  await page.keyboard.down('ArrowUp');await page.waitForTimeout(1000);await page.keyboard.up('ArrowUp');
  assert.equal(new URL(page.url()).search,'','a closed door must block entry');
  await page.locator('#menuToggle').tap();
  assert.equal(await page.locator('#directory button').count(),0);
  await page.locator('#menuClose').tap();
  await page.locator('#enter').tap();
  await wait('#near','avance pour entrer');
  assert.equal(new URL(page.url()).search,'','opening must not teleport');
  await walkUntil('#mode','Intérieur');
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  await walkUntil('#near','Guide et terminal');
  await page.locator('#enter').tap();
  await page.locator('#serviceOpen').tap();
  await page.locator('#serviceDialog[open]').waitFor();
  assert.equal(await page.locator('#serviceFrame').getAttribute('src'),b.path+'/?view=immersive');
  await page.frameLocator('#serviceFrame').locator('[data-immersive="true"]').waitFor({timeout:30000});
  await page.locator('#serviceClose').tap();
  await page.locator('#serviceDialog').waitFor({state:'hidden'});
  await wait('#mode','Intérieur');
  assert.equal(new URL(page.url()).searchParams.get('place'),'market');
  await page.locator('#menuToggle').tap();
  assert.deepEqual(await page.locator('#directory button').evaluateAll(nodes=>nodes.map(el=>el.id)),['notebook-market']);
  const menu=await page.locator('#city-directory').boundingBox(),stage=await page.locator('.stage').boundingBox();
  assert(menu&&stage&&stage.height>100&&stage.y+stage.height<=menu.y+1,'journal overlays the scene');
  assert.equal(popups,0);
  assert.deepEqual(errors,[]);
  console.log('PASS Marketplace door blocks a guest, opens without teleport, then the hall, embedded service and progressive notebook work in touch portrait');
 } finally {await ctx.close()}
}
