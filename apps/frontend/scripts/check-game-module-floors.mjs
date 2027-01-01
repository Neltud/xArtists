import {enableExtendedControls} from './check-game-hud-controls.mjs';
import {waitForRead} from './check-game-poll.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {buildings} from '../public/game/city-map.mjs';
import {moduleWorld} from '../public/game/city-museum-world.mjs';
import {continuousModules} from '../public/game/city-rooms.mjs';
export async function checkModuleFloors(browser,origin){
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.setDefaultNavigationTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
 const wait=async(selector,text)=>page.locator(selector).filter({hasText:text}).waitFor({timeout:120000});
 const read=()=>page.locator('#map').evaluate(m=>{const {worldX,worldY,worldZ,zone}=m.dataset;return zone?{x:+worldX,y:+worldY,z:+worldZ,zone}:null});
 try{
  // Observe the actual HUD and minimap in the same mutation delivery. There
  // must be no frame with the Archives HUD and an old/missing map, or the
  // street HUD and the old interior map. This does not control movement.
  await page.addInitScript(()=>{
   const transitions={};window.__testAcademyMapTransitions=transitions;
   const observer=new MutationObserver(()=>{
    const mode=document.querySelector('#mode'),district=document.querySelector('#district'),map=document.querySelector('#map'),mini=document.querySelector('#miniMapPanel');
    if(!mode||!district||!map||!mini)return;
    const snapshot=()=>({zone:map.dataset.zone||null,localZone:map.dataset.localZone||null,worldY:map.dataset.worldY??null,presentation:map.dataset.presentation||null,miniHidden:mini.hidden,label:document.querySelector('#miniMapLabel')?.textContent});
    if(!transitions.arrival&&district.textContent==='Académie Sfumato'&&mode.textContent.includes('Archives des civilisations'))transitions.arrival=snapshot();
    if(transitions.arrival&&!transitions.exit&&mode.textContent==='À pied'){transitions.exit=snapshot();observer.disconnect()}
   });
   observer.observe(document,{subtree:true,attributes:true,childList:true,characterData:true});
  });
  // All four different room maps load at their real upper world height.
  for(const id of continuousModules){
   const b=buildings.find(b=>b.id===id),plan=moduleWorld(b);
   await page.goto(origin+'/game/?place='+id+'&room=upper',{waitUntil:'domcontentloaded'});
   await wait('#renderStatus','Ville 3D locale');await enableExtendedControls(page);
   await waitForRead(()=>page.locator('#map').getAttribute('data-zone'),v=>v==='upper',{label:'upper floor'});
   const info=await read();assert.equal(info.zone,'upper');assert(Math.abs(info.y-plan.rooms.upper.y)<1e-8);
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl').getError()),0);
   if(id==='academy'){
    assert.match(await page.locator('#mode').textContent(),/Archives des civilisations/);
    const arrival=await page.evaluate(()=>window.__testAcademyMapTransitions.arrival);
    assert.deepEqual(arrival,{zone:'upper',localZone:'upper',worldY:String(plan.rooms.upper.y),presentation:'academy:shared',miniHidden:false,label:'Académie Sfumato · Étage 1'});
    assert(await page.locator('body').evaluate(el=>el.hasAttribute('data-archive-room')));
    // Real keyboard approach and isolated educational object, not injected coordinates.
    await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
    await page.locator('#world').click({position:{x:12,y:12}});
    await page.keyboard.down('ArrowUp');try{await page.locator('#near').filter({hasText:'Manuscrit enluminé'}).waitFor({timeout:90000})}finally{await page.keyboard.up('ArrowUp')}
    await page.keyboard.press('e');await page.locator('#inspectionPanel').waitFor({timeout:60000});
    assert.match(await page.locator('#inspectionTitle').textContent(),/Manuscrit enluminé/);
    await page.locator('#inspectionClose').click();await page.locator('#leaveBuilding').waitFor({state:'visible',timeout:60000});
    // Use real pointer input; a history.replaceState transition can leave
    // Playwright waiting for a navigation during the first slow street draw.
    const leave=page.locator('#leaveBuilding');assert(await leave.isVisible());
    // Inspection close clears the parent panel immediately; the mobile input
    // coordinator can retain its own inert attribute until the next RAF.
    // Visible is not yet a real pointer target. Wait for the same real control
    // to become enabled, unobscured and within the viewport, then click it.
    await leave.scrollIntoViewIfNeeded();
    const button=await waitForRead(()=>leave.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return{x,y,width:r.width,height:r.height,ready:r.width>0&&r.height>0&&!el.disabled&&!el.closest('[inert]')&&x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&(hit===el||el.contains(hit))}}),v=>v.ready,{timeout:60000,label:'Academy real exit pointer ready'});
    await page.mouse.click(button.x,button.y);await wait('#mode','À pied');
    const exit=await page.evaluate(()=>window.__testAcademyMapTransitions.exit);
    assert.equal(exit.zone,null);assert.equal(exit.localZone,null);assert.equal(exit.worldY,null);
    assert.equal(exit.presentation,'street');assert.equal(exit.miniHidden,false);assert.equal(exit.label,'Quartier de la création · N ↑');
    assert.equal(new URL(page.url()).searchParams.get('place'),null);
    console.log('PASS original Archives room, actual manuscript examination and immediate map synchronization on entry/exit');
   }
  }
  // Academy: traverse the actual animated door and staircase in both directions via keyboard, no injected coordinates.
  const id='academy',b=buildings.find(b=>b.id===id),plan=moduleWorld(b),link=plan.links.upper,[lower,upper]=link.vestibules;
  await page.goto(origin+'/game/?place='+id,{waitUntil:'domcontentloaded'});
  await wait('#renderStatus','Ville 3D locale');await enableExtendedControls(page);
  await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
  await page.locator('#world').click({position:{x:12,y:12}});
  const walk=async(goal,axis,zone)=>{
   const deadline=Date.now()+150000;let p,best=Infinity,progressAt=Date.now();
   while(Date.now()<deadline){
    p=await read();if(!p){await page.waitForTimeout(100);continue}
    const tol=axis==='z'?.29:.18;if(zone?p.zone===zone:Math.abs(p[axis]-goal)<tol)return p;
    const remaining=Math.abs(p[axis]-goal);if(remaining<best-.05){best=remaining;progressAt=Date.now()}
    assert(Date.now()-progressAt<45000,'Module stair progress stalled: '+JSON.stringify(p));
    const lateral=axis==='x'&&zone&&p.zone==='passage:upper'&&Math.abs(p.z-lower.z)>.22;
    const error=lateral?lower.z-p.z:goal-p[axis],active=lateral?'z':axis;
    const key=active==='x'?(error<0?'ArrowLeft':'ArrowRight'):(error<0?'ArrowUp':'ArrowDown');
    // Hold a real key across rendered frames. Brief wall-clock taps can miss
    // every frame under software WebGL/CI contention; stop at the live zone or
    // coordinate, with the original finite path and stall assertions intact.
    const aim=lateral?lower.z:goal,limit=active==='z'?.21:.14,sign=Math.sign(error);
    await page.keyboard.down(key);try{
     // Read actual DOM coordinates via the existing locator evaluation. Unlike
     // page.waitForFunction on CI's Chromium, this respects the site's CSP.
     const holdUntil=Date.now()+5000;
     while(Date.now()<holdUntil){const probe=await read();if(probe&&(zone&&!lateral?probe.zone===zone:sign*(aim-probe[active])<=limit))break;await page.waitForTimeout(100);}
    }finally{await page.keyboard.up(key)}
    await page.waitForTimeout(100);
   }
   assert.fail('Failed module stair route '+JSON.stringify(p));
  };
  // Approach one metre before the authored vestibule: the door sensor is
  // already active here, while keyboard release can still coast ~0.8 m.
  // Stop before the physical threshold, then align laterally and observe
  // the fully open door before the actual ascent. No positions are injected.
  await walk(lower.z,'z');await walk(lower.x-1,'x');await walk(lower.z,'z');
  assert.equal((await read()).zone,'hall','Academy approach must remain inside the hall');
  try{await wait('#near','Franchir')}catch(error){throw new Error('Academy open-door approach '+JSON.stringify(await read())+' / '+await page.locator('#near').textContent(),{cause:error})}
  await walk(upper.x,'x','passage:upper');const asc=await walk(upper.x,'x','upper');assert(Math.abs(asc.y-link.rise)<1e-8);
  assert.equal(new URL(page.url()).searchParams.get('room'),'upper');
  await walk(lower.x,'x','passage:upper');const desc=await walk(lower.x,'x','hall');assert(Math.abs(desc.y)<1e-8);
  assert.equal(new URL(page.url()).searchParams.get('room'),null);assert.deepEqual(errors,[]);
  console.log('PASS 4 actual differentiated module upper maps, physical Academy door/stair ascent and descent');
 }finally{await context.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkModuleFloors(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
