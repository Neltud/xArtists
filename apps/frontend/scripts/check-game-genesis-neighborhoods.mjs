import assert from 'node:assert/strict';
import {ambientResidents} from '../public/game/city-ambient-life.mjs';
import {blocked} from '../public/game/city-map.mjs';
import {genesisCharacter} from '../public/game/city-genesis-npc.mjs';
import {waitForRead} from './check-game-poll.mjs';
export async function checkGenesisNeighborhoods(browser,origin,{ids=['social-0','social-2','social-4','social-6','social-8','social-9','social-10','social-11','social-12']}={}){
 const residents=ambientResidents(0);
 for(const id of ids){
  const resident=residents.find(p=>p.id===id),character=genesisCharacter(id);assert(resident&&character);
  // Approach the requested resident from their free side, not through
  // their conversation partner (the odd-numbered residents stand opposite).
  const clearance=p=>Math.min(...residents.filter(q=>q.id!==id).map(q=>Math.hypot(p.x-q.x,p.z-q.z)));
  const spawn=[{x:resident.x-1.6,z:resident.z},{x:resident.x+1.6,z:resident.z},{x:resident.x,z:resident.z-1.6},{x:resident.x,z:resident.z+1.6}].filter(p=>!blocked(p.x,p.z,.65)&&clearance(p)>1.85).sort((a,b)=>clearance(b)-clearance(a))[0];assert(spawn);
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await ctx.addInitScript(p=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:p,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0})),spawn);
  const page=await ctx.newPage(),errors=[],packResponses=[];page.on('pageerror',e=>errors.push(String(e)));
  const asset='/game/art/genesis-npc/xa-'+String(character.index).padStart(4,'0')+'.mjs';page.on('response',r=>{if(new URL(r.url()).pathname===asset)packResponses.push(r.status())});
  try{
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   const data=await waitForRead(()=>page.locator('#world').evaluate(c=>({ids:(c.dataset.genesisIds||'').split(',').filter(Boolean).map(Number),lods:(c.dataset.genesisLods||'').split(',').filter(Boolean),count:Number(c.dataset.genesisRendered)})),v=>v.ids.includes(character.index)&&v.count===v.ids.length&&v.lods.length===v.count&&v.lods.every(x=>x==='far'),{timeout:75000,label:'Genesis neighborhood '+id});
   assert(data.count>0&&data.count<=12);assert(packResponses.includes(200),'new resident asset did not load from the game origin: '+asset);assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
   await page.locator('#talk').click();await page.locator('#talkDialog').waitFor({state:'visible'});
   await page.locator('#genesisPortraitCard').waitFor({state:'visible'});assert.match(await page.locator('#talkMessage').textContent(),new RegExp(character.id));
   await page.locator('#genesisPortrait').waitFor({state:'visible',timeout:15000});
   await page.locator('#talkClose').click();assert.deepEqual(errors,[]);
   console.log('PASS distinct local Genesis neighborhood',character.id,data.ids.join(','));
  }finally{await ctx.close()}
 }
}
