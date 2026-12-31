import {enableExtendedControls} from './check-game-hud-controls.mjs';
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
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});await enableExtendedControls(page);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   const data=await waitForRead(()=>page.locator('#world').evaluate(c=>({ids:(c.dataset.genesisIds||'').split(',').filter(Boolean).map(Number),lods:(c.dataset.genesisLods||'').split(',').filter(Boolean),count:Number(c.dataset.genesisRendered)})),v=>v.ids.includes(character.index)&&v.count===v.ids.length&&v.lods.length===v.count&&v.lods.every(x=>x==='far'),{timeout:75000,label:'Genesis neighborhood '+id});
   assert(data.count>0&&data.count<=12);assert(packResponses.includes(200),'new resident asset did not load from the game origin: '+asset);assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
   await page.locator('#talk').click();const dialogue=page.locator('#talkDialog');await dialogue.waitFor({state:'visible'});
   assert.match(await page.locator('#talkMessage').textContent(),new RegExp(character.id));
   // Cinematic conversations fold the original artwork into a native disclosure.
   // Exercise the real summary, then verify every resident's actual source image.
   const artwork=page.locator('#talkArtworkDetails'),summary=artwork.locator('summary'),card=page.locator('#genesisPortraitCard');
   assert(await artwork.isVisible());assert.equal(await summary.textContent(),'Dessin original · Informations');
   const cinematic=await dialogue.evaluate(el=>el.classList.contains('cinematic-dialogue'));
   assert.equal(await artwork.evaluate(el=>el.open),!cinematic);
   if(cinematic){assert.equal(await card.isVisible(),false);await summary.click({timeout:30000});}
   assert.equal(await artwork.evaluate(el=>el.open),true);await card.waitFor({state:'visible',timeout:15000});
   assert.equal(await card.getAttribute('data-portrait-id'),character.id);
   assert.equal(await page.locator('#genesisPortraitTitle').textContent(),character.id+' · Dessin original de Nelson Tuduri');
   const portrait=page.locator('#genesisPortrait');await portrait.waitFor({state:'visible',timeout:15000});
   assert.equal(await portrait.getAttribute('aria-label'),'Portrait original '+character.id);
   assert(await portrait.evaluate(async(c,index)=>{
    const {genesisArtwork}=await import('./city-genesis-npc.mjs'),art=await genesisArtwork(index),w=c.width,h=c.height;if(w<=1||h<=1)return false;
    const actual=c.getContext('2d').getImageData(0,0,w,h).data;if(!actual.some((value,i)=>i%4===3&&value>0))return false;
    const matches=({bitmap,crop})=>{
     if(w!==(crop?crop[2]:bitmap.width)||h!==(crop?crop[3]:bitmap.height))return false;
     const reference=document.createElement('canvas');reference.width=w;reference.height=h;const context=reference.getContext('2d');
     if(crop)context.drawImage(bitmap,...crop,0,0,w,h);else context.drawImage(bitmap,0,0);
     const expected=context.getImageData(0,0,w,h).data;return actual.every((value,i)=>value===expected[i]);
    };
    if(art&&matches(art))return true;
    // During asynchronous mesh loading the displayed portrait may be its exact
    // atlas tile even though a full original has become available since then.
    if(w!==144||h!==144)return false;
    const n=index-1,tile=n%49,{default:encoded}=await import('./art/genesis-npc/roster-'+(Math.floor(n/49)+1)+'.mjs');
    const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))],{type:'image/webp'}));
    try{return bitmap.width===1008&&bitmap.height===1008&&matches({bitmap,crop:[tile%7*144,Math.floor(tile/7)*144,144,144]});}finally{bitmap.close();}
   },character.index),'visible canvas must match the resident’s decoded original artwork');
   assert.match(await page.locator('#genesisPortraitMotifs').textContent(),/Histoire du personnage : fiction\. Le statut physique et NFT n’est pas attesté par ce dialogue\./);
   await page.locator('#talkClose').click();await dialogue.waitFor({state:'hidden'});assert.deepEqual(errors,[]);
   console.log('PASS distinct local Genesis neighborhood',character.id,data.ids.join(','));
  }finally{await ctx.close()}
 }
}
