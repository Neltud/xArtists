import assert from 'node:assert/strict';
import {enableExtendedControls,focusWorld} from './check-game-hud-controls.mjs';
import {waitForRead} from './check-game-poll.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {museumWorld,fromMuseum} from '../public/game/city-museum-world.mjs';
import {stationPoints} from '../public/game/city-life.mjs';
import {waveMission} from '../public/game/city-observation.mjs';

export async function checkGameObservation(browser,origin){
 for(const accessible of [true,false]){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try {
   // No external service, and verify that the accessible path works even if the image is unavailable.
   await context.route('**/*',r=>!r.request().url().startsWith(origin+'/')||(accessible&&r.request().url().endsWith('/hokusai-jp1847.webp'))?r.abort():r.continue());
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   if(accessible)await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.toLowerCase().includes('webgl')?null:original.call(this,type,...args)}});
   const wait=(selector,value)=>page.locator(selector).filter({hasText:value}).waitFor({timeout:40000});
   await page.goto(origin+(accessible?'/game/':'/game/?place=museum&room=wing'),{waitUntil:'domcontentloaded'});
   await wait('#renderStatus',accessible?'WebGL indisponible':'Ville 3D locale');
   let trigger;
   if(accessible){
    await page.locator('#accessiblePlace').selectOption('museum');
    await page.locator('#accessibleVisit').tap();
    trigger=page.locator('#accessibleObservation');
   }else{
    // Choose the software-rendering quality in the harness, not through the feature under test.
    await page.locator('#qualityMode').evaluate(el=>{el.value='performance';el.dispatchEvent(new Event('change'))});
    await enableExtendedControls(page);
    await focusWorld(page);
    assert.equal(new URL(page.url()).searchParams.get('room'),'wing');
    const frame=museumWorld(buildings.find(b=>b.id==='museum')).rooms.wing;
    const goal=stationPoints(frame.room).find(s=>s.id===waveMission.station);
    const nearby=page.locator('#near').filter({hasText:waveMission.title});
    const deadline=Date.now()+65000;
    while(!(await nearby.isVisible())&&Date.now()<deadline){
     const d=await page.locator('#map').evaluate(m=>({worldX:m.dataset.worldX,worldZ:m.dataset.worldZ}));
     if(d.worldX===undefined){await page.waitForTimeout(100);continue}
     const pos=fromMuseum(frame,{x:Number(d.worldX),z:Number(d.worldZ)});
     const dz=goal.z-pos.z,dx=goal.x-pos.x;
     // Take the right-hand aisle; the guide desk blocks a straight walk down the centre.
     const alongX=Math.abs(dx)>.55;
     const key=alongX?(dx<0?'ArrowLeft':'ArrowRight'):(dz<0?'ArrowUp':'ArrowDown');
     await page.keyboard.down(key);
     try{await page.waitForTimeout(Math.min(600,Math.max(75,Math.abs(alongX?dx:dz)*120)))}finally{await page.keyboard.up(key)}
     await page.waitForTimeout(140);
    }
    assert(await nearby.isVisible(), 'Cartel Hokusai non atteint : '+await page.locator('#near').innerText());
    trigger=page.locator('#enter');
   }
   const samePlace=page.url();
   await trigger.tap();
   await wait('#inspectionTitle',waveMission.title);
   const img=page.locator('#observationImage');
   assert.match(await img.getAttribute('alt'),/sommet triangulaire/);
   if(!accessible){
    await img.scrollIntoViewIfNeeded();
    await waitForRead(()=>img.evaluate(el=>el.naturalWidth),width=>width===600,{label:'locally hosted Hokusai artwork loaded'});
    assert.equal(await page.locator('.play-dock').isVisible(),false,'inert movement controls should not take space during inspection');
    const [stage,panel]=await Promise.all([page.locator('.stage').boundingBox(),page.locator('#inspectionPanel').boundingBox()]);
    assert(stage&&panel&&stage.height>60&&stage.y+stage.height<=panel.y+1,'the mission covers the gameplay view');
   }
   await page.getByRole('button',{name:'Le mont Asama',exact:true}).tap();
   await wait('#observationFeedback','petit triangle');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),waveMission.storageKey),null);
   await page.getByRole('button',{name:'Le mont Fuji',exact:true}).tap();
   await wait('#observationFeedback','Mission réussie');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),waveMission.storageKey),'1');
   await page.locator('#inspectionClose').tap();
   await page.locator('#inspectionPanel').waitFor({state:'hidden'});
   assert.equal(page.url(),samePlace);
   assert(await trigger.evaluate(el=>el===document.activeElement));
   if(!accessible)assert.equal(await page.locator('.play-dock').isVisible(),true,'movement controls must return after inspection');
   if(accessible){
    await page.reload({waitUntil:'domcontentloaded'});
    await wait('#renderStatus','WebGL indisponible');
    await page.locator('#accessiblePlace').selectOption('museum');
    await page.locator('#accessibleVisit').tap();
    await trigger.tap();
    await wait('#observationFeedback','Mission terminée');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS Hokusai mission: '+(accessible?'accessible without the image, completion survives reload':'3D room station, artwork and same-place return'));
  }finally{await context.close()}
 }
}
