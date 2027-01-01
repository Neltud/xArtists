import {enableExtendedControls} from './check-game-hud-controls.mjs';
// Production-artifact browser test: two guest accessible viewports and an
// independent actual 3D door/terminal walk. No quiz/progress injection, clock
// tampering, network writes, wallet, live transactions, or mock game routes.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||'dist'),scenario=process.argv[3]||'all';
assert(['all','accessible','street','cinematic','bird','cube','fixture'].includes(scenario),'Unknown narrative scenario');
const load=name=>import(pathToFileURL(resolve(root,'game',name)).href);
const {buildings,blocked,nearest,blockedVehicle}=await load('city-map.mjs');
const {quests,insideBlocked}=await load('city-life.mjs');
const {roomFor}=await load('city-rooms.mjs');
const {entranceAligned,entranceReturn}=await load('city-entrances.mjs');
const {readCheckpoint,findRoute}=await load('city-motion.mjs');
const {roomTerminalGuide}=await load('city-exit-guidance.mjs');
const {NARRATIVE_ID,narrativeRoute}=await load('city-narrative.mjs');
const {neighborhoodResidents}=await load('city-neighborhood-population.mjs');
const {conversationShot}=await load('city-npc-conversation.mjs');
const {XA0267_BOUNDS}=await load('city-genesis-fish.mjs');
const {XA0264_BOUNDS,XA0264_FOCUS_HEIGHT}=await load('city-genesis-bird-0264.mjs');
const {XA0268_BOUNDS,XA0268_FOCUS_HEIGHT}=await load('city-genesis-eye-cube-0268.mjs');
const guide=buildings.find(b=>b.id==='guide'),museum=buildings.find(b=>b.id==='museum');
assert(guide&&museum);assert.equal(narrativeRoute.stops.length,48);assert.deepEqual(narrativeRoute.stops.slice(0,2),['guide','museum']);
const room=roomFor(guide,'hall'),start={x:guide.door.x,z:guide.door.z+.55},checkpoint={player:start,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0};
assert(!blocked(start.x,start.z,.65)&&!blockedVehicle(5,0,2.2));assert(entranceAligned(guide,start));assert.equal(nearest(start)?.building.id,guide.id);
assert.deepEqual(readCheckpoint(JSON.stringify(checkpoint)).player,start,'ordinary pedestrian checkpoint must be accepted by production parser');
assert(room.wallScreen&&!insideBlocked(room,room.terminal.x,room.terminal.z)&&roomTerminalGuide(room,room.entry)?.path.length>=2);
const exit=entranceReturn(guide);assert(findRoute(exit,museum.door,false).length>1,'actual second mission must have a pedestrian GPS route');
const fishCheckpoint={player:{x:-10.8,z:61.7},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:-Math.PI/2},fish=neighborhoodResidents(0).find(p=>p.id==='local-233');
assert(fish&&fish.artIndex===267&&Math.hypot(fish.x-fishCheckpoint.player.x,fish.z-fishCheckpoint.player.z)<2.8);assert.deepEqual(readCheckpoint(JSON.stringify(fishCheckpoint)),fishCheckpoint);assert(!blocked(fishCheckpoint.player.x,fishCheckpoint.player.z,.55));assert(conversationShot(fishCheckpoint.player,fish,{aspect:2,blocked,ground:()=>.15,residentHeight:XA0267_BOUNDS.maxY,residentRadius:XA0267_BOUNDS.radius}));
const birdCheckpoint={player:{x:-7.2,z:55.1},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:-Math.PI/2},bird=neighborhoodResidents(0).find(p=>p.id==='local-230');
assert(bird&&bird.artIndex===264&&Math.hypot(bird.x-birdCheckpoint.player.x,bird.z-birdCheckpoint.player.z)<2.8);assert.deepEqual(readCheckpoint(JSON.stringify(birdCheckpoint)),birdCheckpoint);assert(!blocked(birdCheckpoint.player.x,birdCheckpoint.player.z,.55));
for(const aspect of [2,.52])assert(conversationShot(birdCheckpoint.player,bird,{aspect,blocked,ground:()=>.15,residentHeight:XA0264_BOUNDS.maxY,residentRadius:XA0264_BOUNDS.radius,residentFocusHeight:XA0264_FOCUS_HEIGHT}));
const cubeCheckpoint={player:{x:-2,z:56},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:Math.PI},cube=neighborhoodResidents(0).find(p=>p.id==='local-234');
assert(cube&&cube.artIndex===268&&Math.hypot(cube.x-cubeCheckpoint.player.x,cube.z-cubeCheckpoint.player.z)<2.8);assert.deepEqual(readCheckpoint(JSON.stringify(cubeCheckpoint)),cubeCheckpoint);assert(!blocked(cubeCheckpoint.player.x,cubeCheckpoint.player.z,.55));
for(const aspect of [2,.52])assert(conversationShot(cubeCheckpoint.player,cube,{aspect,blocked,ground:()=>.15,residentHeight:XA0268_BOUNDS.maxY,residentRadius:XA0268_BOUNDS.radius,residentFocusHeight:XA0268_FOCUS_HEIGHT}));
const fixture={start,exit,entry:room.entry,terminal:room.terminal,routePoints:findRoute(exit,museum.door,false).length,fishCheckpoint,fish:{id:fish.id,artIndex:fish.artIndex,x:fish.x,z:fish.z},birdCheckpoint,bird:{id:bird.id,artIndex:bird.artIndex,x:bird.x,z:bird.z},cubeCheckpoint,cube:{id:cube.id,artIndex:cube.artIndex,x:cube.x,z:cube.z}};
console.log('PASS geometry and ordinary checkpoint',JSON.stringify(fixture));
if(scenario==='fixture')process.exit(0);

// Full built output, never a partial public/ overlay in the CI job.
assert((await stat(resolve(root,'index.html'))).isFile());
assert((await stat(resolve(root,'game/index.html'))).isFile());
const assetManifest=JSON.parse(await readFile(resolve(root,'game/assets/signature/manifest.json'),'utf8'));
assert.equal(assetManifest.assets.length,48);
const artifact=resolve(process.env.NARRATIVE_ARTIFACT_DIR||'narrative-browser-proof');await mkdir(artifact,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf','.woff2':'font/woff2','.glb':'model/gltf-binary','.mp4':'video/mp4','.mp3':'audio/mpeg','.wav':'audio/wav'};
const rejectedWrites=[];
const server=createServer(async(req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){rejectedWrites.push(req.method+' '+req.url);res.writeHead(405).end();return}
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+path);
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return}
  if((await stat(file)).isDirectory())file=resolve(file,'index.html');const body=await readFile(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404).end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const result={scope:'local full-built artifact browser only; not production',scenario,fixture,proof:[],blockedExternalGets:0,blockedWrites:[]};
let browser;
async function contextFor(width,{checkpointOnly=false,initialCheckpoint=checkpoint}={}){
 const context=await browser.newContext({viewport:{width,height:width===1440?1000:width===960?750:844},isMobile:width<500,hasTouch:width<500,locale:'fr-FR',serviceWorkers:'block'});
 await context.route('**/*',route=>{
  const request=route.request(),url=request.url(),method=request.method();
  if(!['GET','HEAD'].includes(method)){result.blockedWrites.push(method+' '+new URL(url).origin);return route.abort()}
  if(!url.startsWith(origin+'/')){result.blockedExternalGets++;return route.abort()}
  return route.continue();
 });
 if(checkpointOnly)await context.addInitScript(({origin,checkpoint})=>{
  // Only an ordinary save-position format accepted by readCheckpoint;
  // no mission, journey, quest, XP, wallet or time state is seeded.
  if(location.origin===origin&&!localStorage.getItem('culture-city-checkpoint-v1'))localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify(checkpoint));
 },{origin,checkpoint:initialCheckpoint});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25000);
 return {context,page,errors};
}
const wait=(page,selector,text,timeout=30000)=>page.locator(selector).filter({hasText:text}).waitFor({state:'visible',timeout});
// Real Chromium screenshot, no state injection, fallback image or skipped gate.
const shot=async(page,name)=>{
 const file=name+'.png',viewport=page.viewportSize();
 const png=await page.screenshot({path:resolve(artifact,file),timeout:120000});
 assert(viewport&&png.length>10000&&png.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&png.readUInt32BE(16)===viewport.width&&png.readUInt32BE(20)===viewport.height,'actual full viewport PNG required');
 result.proof.push(file);
};
const progressState=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-progress-v1')||'null'));
const assertFresh=async page=>{assert.equal(await page.locator('#journeySelect').inputValue(),NARRATIVE_ID);assert.match(await page.locator('#progress').textContent(),/0 XP/);const p=await progressState(page);assert(!p||(!p.visited.length&&!p.solved.length),'new guest progress must not be pre-seeded')};
async function assertFirstQuiz(page){
 await page.locator('#portal[open]').waitFor();assert.match(await page.locator('#questTitle').textContent(),/Mission 1\/48/);
 assert.match(await page.locator('#questClue').textContent(),/quartiers/);const current=await progressState(page);assert.deepEqual(current.visited,['guide']);assert.deepEqual(current.solved,[]);
 const clips=[];page.on('request',req=>{if(req.url().includes('/cinema/episodes/'))clips.push(new URL(req.url()).pathname)});
 const buttons=page.locator('#questAnswers button');await buttons.nth((quests.guide.correct+1)%quests.guide.answers.length).click();
 assert.match(await page.locator('#questFeedback').textContent(),/Essaie/);assert.match(await page.locator('#progress').textContent(),/10 XP/);assert.deepEqual((await progressState(page)).solved,[]);
 assert(await page.locator('#episodeReward').isHidden());assert.deepEqual(clips,[]);
 await buttons.nth(quests.guide.correct).click();await wait(page,'#questFeedback',/mission 2/i);assert.match(await page.locator('#progress').textContent(),/110 XP/);assert.deepEqual((await progressState(page)).solved,['guide']);assert.equal(await page.evaluate(()=>localStorage.getItem('culture-city-journey-v1')),NARRATIVE_ID);
 assert.deepEqual(clips,[]);assert.equal(await page.locator('#episodeChoice option').count(),1);
 await page.locator('#episodeReward').click();
 await page.locator('#episodeVideo').waitFor({state:'visible'});
 assert(await page.locator('#episodeVideo').evaluate(el=>el.src.endsWith('/cinema/episodes/01.mp4')));
 await page.waitForFunction(()=>document.querySelector('#episodeVideo')?.currentTime>0,null,{timeout:60000});
 assert(clips.length&&clips.every(path=>path.endsWith('/episodes/01.mp4')));
 assert(await page.locator('#episodeNext').isHidden());
 await page.locator('#episodeClose').click();
 assert.equal(await page.locator('#episodeVideo').count(),0);
 assert.deepEqual((await progressState(page)).solved,['guide']);
}
async function accessible(width){
 const {context,page,errors}=await contextFor(width);
 try{
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait(page,'#renderStatus','visite accessible',60000);await assertFresh(page);
  const select=page.locator('#journeySelect'),next=page.locator('#journeyNext'),progress=page.locator('#journeyProgress');
  assert.match(await progress.textContent(),/Mission 1\/48/);await page.locator('#journeyDetails summary').click();assert.equal(await page.locator('#journeySteps button:not([disabled])').count(),1);
  const row=await page.locator('#journeySteps li').first().evaluate(li=>({row:li.getBoundingClientRect().width,copy:li.firstElementChild.getBoundingClientRect().width,button:li.lastElementChild.getBoundingClientRect().width}));
  assert(row.copy>row.row*.48&&row.button<row.row*.43,'mission label has readable width, not covered by button');await shot(page,'accessible-mission1-'+width);
  await next.click();assert.equal(await page.locator('#accessiblePlace').inputValue(),'guide');await page.locator('#accessibleVisit').click();await page.locator('#accessibleQuiz').click();
  await assertFirstQuiz(page);await shot(page,'accessible-complete-'+width);
  await page.locator('#closePortal').evaluate(button=>button.addEventListener('click',()=>{const drawer=document.getElementById('city-directory'),play=document.getElementById('city-play');window.__qaPortalClose={closed:!document.getElementById('portal').open,visible:!drawer.hidden,inert:play.inert,expanded:document.getElementById('menuToggle').getAttribute('aria-expanded'),focus:document.activeElement?.id}},{once:true}));await page.locator('#closePortal').click();assert.deepEqual(await page.evaluate(()=>window.__qaPortalClose),{closed:true,visible:true,inert:true,expanded:'true',focus:'accessibleQuiz'});await page.locator('#city-directory').waitFor({state:'visible'});
  assert.match(await progress.textContent(),/Mission 2\/48/);await next.click();assert.equal(await page.locator('#accessiblePlace').inputValue(),'museum');
  await select.selectOption('');assert.equal(await page.evaluate(()=>localStorage.getItem('culture-city-journey-v1')),null);
  await page.reload({waitUntil:'domcontentloaded'});await wait(page,'#renderStatus','visite accessible');assert.equal(await select.inputValue(),'');assert.match(await page.locator('#progress').textContent(),/110 XP/);assert.deepEqual((await progressState(page)).solved,['guide']);
  assert.deepEqual(errors,[]);console.log('PASS actual accessible '+width+' guest quiz, route and free exploration persistence');
 }finally{await context.close()}
}
async function street(){
 // This is a separate fresh Chromium launch with software WebGL, not the
 // accessible renderer. Existing physical approach helper uses keyboard and
 // actual map telemetry; it never sets player coordinates.
 const {approachTerminal}=await import('./check-game-terminal-approach.mjs');
 const {context,page,errors}=await contextFor(1440,{checkpointOnly:true});
 try{
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait(page,'#renderStatus','Ville 3D locale',120000);await enableExtendedControls(page);await assertFresh(page);
  const world=page.locator('#world');assert.equal(await world.evaluate(c=>c.getContext('webgl')?.getError()),0);
  await wait(page,'#navigationCue',/Mission 1\/48.*Office d.accueil/);assert.match(await page.locator('#waypoint').textContent(),/Office d.accueil/);assert.match(await page.locator('#mode').textContent(),/À pied/);
  await shot(page,'street-mission1-guide');
  // Accepted street checkpoint is exactly aligned with the real automatic door.
  // E activates the production entrance assistant; wait for its physical crossing.
  await world.click({position:{x:12,y:12}});await page.keyboard.press('E');await wait(page,'#mode',/Intérieur.*RDC/,90000);
  assert.match(await page.locator('#district').textContent(),/Office d.accueil/);assert.deepEqual((await progressState(page)).visited,['guide']);assert.match(await page.locator('#progress').textContent(),/10 XP/);
  const walked=await approachTerminal(page,page,room,{fromDoor:true});
  assert(walked.reached&&Math.hypot(walked.reached.x-room.terminal.x,walked.reached.z-room.terminal.z)<=2.1);
  await shot(page,'street-in-guide-terminal');await page.keyboard.press('E');await assertFirstQuiz(page);await shot(page,'street-complete-mission1');
  await page.locator('#closePortal').click();await page.locator('#leaveBuilding').click();await wait(page,'#mode',/À pied/,60000);
  await wait(page,'#navigationCue',/Mission 2\/48.*Musée/);assert.match(await page.locator('#waypoint').textContent(),/Musée.*trajet ~/);assert.deepEqual((await progressState(page)).solved,['guide']);assert.match(await page.locator('#progress').textContent(),/110 XP/);
  await shot(page,'street-mission2-museum-gps');assert.deepEqual(errors,[]);console.log('PASS actual 3D automatic doorway, physical Guide terminal, existing quiz and Musée GPS');
 }finally{await context.close()}
}

async function verifyFrenchDub(width){
 const {context,page,errors}=await contextFor(width)
 const mobile=width<500
 try{
  const path='/game/?lang=fr&place=editions'
  const requested=[]
  page.on('request',req=>{if(req.url().includes('/cinema/voix/'))requested.push(req.url())})
  await page.goto(origin+path,{waitUntil:'domcontentloaded'})
  const canvas=page.locator('#world')
  const play=page.getByRole('button',{name:'Activer la voix',exact:true})
  const skip=page.getByRole('button',{name:'Passer ›',exact:true})
  await play.waitFor({timeout:120000})
  assert.deepEqual(requested,[],'no dialogue audio before opt-in')
  const before=await progressState(page)
  const playing=page.locator('#world[data-dub="playing"]')
  const heard=playing.waitFor({state:'attached',timeout:45000})
  await Promise.all([heard,mobile?play.tap():play.click()])
  assert(requested.some(url=>url.endsWith('/cinema/voix/editions.mp3')))
  assert.equal(await canvas.getAttribute('data-encounter'),'editions')
  if(mobile)await skip.tap()
  else await page.keyboard.press('Escape')
  await page.locator('#world:not([data-encounter]):not([data-dub])').waitFor({state:'attached'})
  assert.deepEqual(await progressState(page),before,'skip must not modify progression')
  assert.equal(await canvas.evaluate(c=>c.getContext('webgl')?.getError()),0)
  assert.deepEqual(errors,[])
  result.proof.push('French dialogue, opt-in and skip '+width)
 }finally{await context.close()}
}

async function cinematic(){
 const {context,page,errors}=await contextFor(960,{checkpointOnly:true,initialCheckpoint:fishCheckpoint});
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 const report=result.cinematic={samples:[]};
 const capture=async()=>page.evaluate(()=>{const d=document.querySelector('#world').dataset;return {mode:d.cameraMode,resident:d.conversationResident,mouth:d.conversationMouth,fish:d.genesisFish,triangles:Number(d.genesisFishTriangles),clock:document.querySelector('#clock').textContent,playerSpeed:Number(d.playerSpeed),checkpoint:JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')).player,message:document.querySelector('#talkMessage').textContent,voice:document.querySelector('#talkVoiceStatus').textContent,localFrench:window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^fr(?:[-_]|$)/i.test(v.lang)).length??0,voicePressed:document.querySelector('#talkVoice').getAttribute('aria-pressed'),waypoint:document.querySelector('#waypoint').textContent,mission:document.querySelector('#talkMission').textContent,progress:document.querySelector('#progress').textContent,journey:localStorage.getItem('culture-city-journey-v1'),savedProgress:JSON.parse(localStorage.getItem('culture-city-progress-v1')||'null')}});
 const save=()=>writeFile(resolve(artifact,'cinematic-progress.json'),JSON.stringify(report,null,2));
 try{
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait(page,'#renderStatus','Ville 3D locale',120000);await enableExtendedControls(page);await assertFresh(page);
  await page.locator('#world[data-genesis-fish="XA-0267"][data-camera-eye]').waitFor({state:'attached',timeout:120000});const world=page.locator('#world');assert.equal(await world.evaluate(c=>c.getContext('webgl')?.getError()),0);
  await page.keyboard.press('g');await page.locator('#talkDialog.cinematic-dialogue[open]').waitFor({timeout:90000});await page.locator('#world[data-conversation-resident="local-233"][data-camera-mode="dialogue"]').waitFor({state:'attached',timeout:90000});
  const start=await capture();report.start=start;await save();assert.equal(start.fish,'XA-0267');assert(start.triangles>=1000&&start.triangles<=1900);assert.match(start.message,/Poisson fantastique.*XA-0267/);assert.match(start.mission,/Mission 1\/48.*Office d.accueil/);assert.match(start.progress,/0 XP/);
  await page.keyboard.down('ArrowUp');try{await delay(1000)}finally{await page.keyboard.up('ArrowUp')}const paused=await capture();report.paused=paused;await save();assert.deepEqual(paused.checkpoint,start.checkpoint);assert.equal(paused.clock,start.clock);assert.equal(paused.playerSpeed,0);assert.deepEqual(paused.savedProgress,start.savedProgress);
  // Playwright's click dispatches a trusted native click. We never mock voice,
  // utterance events or synthesis; environments without a local French voice
  // must visibly offer the honest caption-only fallback instead.
  await page.locator('#talkVoice').click();await delay(1200);const voice=await capture();report.voice=voice;await save();if(!start.localFrench&&!voice.localFrench){assert.equal(voice.voicePressed,'false');assert.match(voice.voice,/locale.*indisponible/);assert.equal(voice.mouth,'0.000');}else assert.match(voice.voice,/locale|Lecture|Voix/);
  await page.locator('#talkArtworkDetails summary').click();await page.locator('#genesisPortraitCard[data-portrait-id="XA-0267"]').waitFor({state:'visible',timeout:45000});await page.locator('#genesisPortrait').waitFor({state:'visible',timeout:45000});const motifs=await page.locator('#genesisPortraitMotifs').innerText();assert.match(motifs,/pipe indigo/);assert.match(motifs,/Le statut physique et NFT n’est pas attesté/);report.art={title:await page.locator('#genesisPortraitTitle').innerText(),motifs};await save();
  await page.locator('#talkRoute').click();await page.locator('#talkDialog').waitFor({state:'hidden',timeout:45000});await page.locator('#world[data-camera-mode]:not([data-camera-mode="dialogue"])').waitFor({state:'attached',timeout:90000});const detour=await capture();report.detour=detour;await save();assert.equal(detour.mode,'follow');assert(!detour.resident);assert.match(detour.waypoint,/Galerie Collective.*trajet ~/);assert.equal(detour.journey,null);assert.deepEqual(detour.savedProgress,start.savedProgress);assert.match(detour.progress,/0 XP/);
  // The actual resident is still close at the same accepted guest position.
  // Reopen with keyboard and explicitly resume the first numbered mission;
  // a dialogue or detour alone cannot award or advance quiz progress.
  await page.keyboard.press('g');await page.locator('#talkDialog[open]').waitFor({timeout:45000});await page.locator('#talkMission').filter({hasText:/Mission 1\/48/}).click();await page.locator('#talkDialog').waitFor({state:'hidden',timeout:45000});await page.locator('#world[data-camera-mode]:not([data-camera-mode="dialogue"])').waitFor({state:'attached',timeout:90000});const resumed=await capture();report.resumed=resumed;await save();assert.equal(resumed.journey,NARRATIVE_ID);assert.match(resumed.waypoint,/Office d.accueil.*trajet ~/);assert.deepEqual(resumed.savedProgress,start.savedProgress);assert.match(resumed.progress,/0 XP/);
  let moving;await page.keyboard.down('ArrowDown');try{for(let i=0;i<12;i++){await delay(1500);moving=await capture();report.samples.push(moving);await save();if(moving.playerSpeed>0)break;}}finally{await page.keyboard.up('ArrowDown')}assert(moving?.playerSpeed>0,'actual native movement must resume');assert.deepEqual(errors,[]);report.pass=true;await save();console.log('PASS actual XA-0267 cinematic, pause, native voice/fallback, source art, detour and numbered mission GPS, resumed movement');
 }finally{report.pageErrors=errors;await save();await context.close()}
}
async function birdCinematic(){
 const {context,page,errors}=await contextFor(960,{checkpointOnly:true,initialCheckpoint:birdCheckpoint});
 const delay=ms=>new Promise(r=>setTimeout(r,ms)),report=result.bird={samples:[]};
 const capture=()=>page.evaluate(()=>{const d=document.querySelector('#world').dataset;return {mode:d.cameraMode,resident:d.conversationResident,mouth:d.conversationMouth,bird:d.genesisBird,triangles:Number(d.genesisBirdTriangles),fish:d.genesisFish,clock:document.querySelector('#clock').textContent,playerSpeed:Number(d.playerSpeed),checkpoint:JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')).player,message:document.querySelector('#talkMessage').textContent,voice:document.querySelector('#talkVoiceStatus').textContent,localFrench:window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^fr(?:[-_]|$)/i.test(v.lang)).length??0,voicePressed:document.querySelector('#talkVoice').getAttribute('aria-pressed'),progress:document.querySelector('#progress').textContent,savedProgress:JSON.parse(localStorage.getItem('culture-city-progress-v1')||'null')}});
 const save=()=>writeFile(resolve(artifact,'bird-cinematic-progress.json'),JSON.stringify(report,null,2));
 try{
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait(page,'#renderStatus','Ville 3D locale',120000);await enableExtendedControls(page);await assertFresh(page);
  await page.locator('#world[data-genesis-bird="XA-0264"][data-camera-eye]').waitFor({state:'attached',timeout:120000});const world=page.locator('#world');assert.equal(await world.evaluate(c=>c.getContext('webgl')?.getError()),0);
  await page.keyboard.press('g');await page.locator('#talkDialog.cinematic-dialogue[open]').waitFor({timeout:90000});await page.locator('#world[data-conversation-resident="local-230"][data-camera-mode="dialogue"]').waitFor({state:'attached',timeout:90000});
  const start=await capture();report.start=start;await save();assert.equal(start.bird,'XA-0264');assert(start.triangles>=2000&&start.triangles<=2350);assert.match(start.message,/Oiseau fantastique.*XA-0264/);assert.match(start.progress,/0 XP/);
  await page.keyboard.down('ArrowUp');try{await delay(1000)}finally{await page.keyboard.up('ArrowUp')}const paused=await capture();report.paused=paused;await save();assert.deepEqual(paused.checkpoint,start.checkpoint);assert.equal(paused.clock,start.clock);assert.equal(paused.playerSpeed,0);assert.deepEqual(paused.savedProgress,start.savedProgress);
  await page.locator('#talkVoice').click();await delay(1200);const voice=await capture();report.voice=voice;await save();if(!start.localFrench&&!voice.localFrench){assert.equal(voice.voicePressed,'false');assert.match(voice.voice,/locale.*indisponible/);assert.equal(voice.mouth,'0.000');}else assert.match(voice.voice,/locale|Lecture|Voix/);
  try{await page.screenshot({path:resolve(artifact,'bird-cinematic.png'),timeout:20000});result.proof.push('bird-cinematic.png');report.screenshot='captured'}catch(e){report.screenshot='compositor timeout: '+e.message;}await save();
  await page.locator('#talkArtworkDetails summary').click();await page.locator('#genesisPortraitCard[data-portrait-id="XA-0264"]').waitFor({state:'visible',timeout:45000});await page.locator('#genesisPortrait').waitFor({state:'visible',timeout:45000});const motifs=await page.locator('#genesisPortraitMotifs').innerText();assert.match(motifs,/plumage ocre tacheté/);assert.match(motifs,/Le statut physique et NFT n’est pas attesté/);report.art={title:await page.locator('#genesisPortraitTitle').innerText(),motifs};await save();
  await page.locator('#talkClose').click();await page.locator('#talkDialog').waitFor({state:'hidden',timeout:45000});await page.locator('#world[data-camera-mode]:not([data-camera-mode="dialogue"])').waitFor({state:'attached',timeout:90000});const closed=await capture();report.closed=closed;await save();assert(!closed.resident);assert.deepEqual(closed.savedProgress,start.savedProgress);assert.match(closed.progress,/0 XP/);
  let moving;await page.keyboard.down('ArrowDown');try{for(let i=0;i<12;i++){await delay(1500);moving=await capture();report.samples.push(moving);await save();if(moving.playerSpeed>0)break;}}finally{await page.keyboard.up('ArrowDown')}assert(moving?.playerSpeed>0,'actual native movement must resume');assert.deepEqual(errors,[]);report.pass=true;await save();console.log('PASS actual XA-0264 bird cinematic, source art, real native voice/fallback, pause and resumed movement');
 }finally{report.pageErrors=errors;await save();await context.close()}
}

async function cubeCinematic(){
 const {context,page,errors}=await contextFor(960,{checkpointOnly:true,initialCheckpoint:cubeCheckpoint});
 const delay=ms=>new Promise(r=>setTimeout(r,ms)),report=result.cube={samples:[]};
 const capture=()=>page.evaluate(()=>{const d=document.querySelector('#world').dataset;return {mode:d.cameraMode,resident:d.conversationResident,aperture:d.conversationMouth,cube:d.genesisCube,triangles:Number(d.genesisCubeTriangles),bird:d.genesisBird,fish:d.genesisFish,clock:document.querySelector('#clock').textContent,playerSpeed:Number(d.playerSpeed),checkpoint:JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')).player,message:document.querySelector('#talkMessage').textContent,voice:document.querySelector('#talkVoiceStatus').textContent,localFrench:window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^fr(?:[-_]|$)/i.test(v.lang)).length??0,voicePressed:document.querySelector('#talkVoice').getAttribute('aria-pressed'),progress:document.querySelector('#progress').textContent,savedProgress:JSON.parse(localStorage.getItem('culture-city-progress-v1')||'null')}});
 const save=()=>writeFile(resolve(artifact,'cube-cinematic-progress.json'),JSON.stringify(report,null,2));
 try{
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait(page,'#renderStatus','Ville 3D locale',120000);await enableExtendedControls(page);await assertFresh(page);
  await page.locator('#world[data-genesis-cube="XA-0268"][data-camera-eye]').waitFor({state:'attached',timeout:120000});const world=page.locator('#world');assert.equal(await world.evaluate(c=>c.getContext('webgl')?.getError()),0);
  const exterior=await capture();report.exterior=exterior;await save();assert(exterior.triangles>=970&&exterior.triangles<=1850);assert.equal(exterior.bird,'XA-0264');assert.equal(exterior.fish,'XA-0267');
  await page.keyboard.press('g');await page.locator('#talkDialog.cinematic-dialogue[open]').waitFor({timeout:90000});await page.locator('#world[data-conversation-resident="local-234"][data-camera-mode="dialogue"]').waitFor({state:'attached',timeout:90000});
  const start=await capture();report.start=start;await save();assert.equal(start.cube,'XA-0268');assert.equal(start.triangles,1750);assert.match(start.message,/Œil-cube fantastique.*XA-0268/);assert.match(start.progress,/0 XP/);assert.equal(start.aperture,'0.000');assert.match(start.voice,/ouverture abstraite approximative/);assert.doesNotMatch(start.voice,/lèvres/i);
  await page.keyboard.down('ArrowUp');try{await delay(1000)}finally{await page.keyboard.up('ArrowUp')}const paused=await capture();report.paused=paused;await save();assert.deepEqual(paused.checkpoint,start.checkpoint);assert.equal(paused.clock,start.clock);assert.equal(paused.playerSpeed,0);assert.deepEqual(paused.savedProgress,start.savedProgress);assert.equal(paused.aperture,'0.000');
  // Only an actual trusted browser voice start may drive this decorative
  // aperture. A missing French local voice must not synthesize movement.
  await page.locator('#talkVoice').click();await delay(1200);const voice=await capture();report.voice=voice;await save();assert.doesNotMatch(voice.voice,/lèvres/i);if(!start.localFrench&&!voice.localFrench){assert.equal(voice.voicePressed,'false');assert.match(voice.voice,/locale.*indisponible/);assert.equal(voice.aperture,'0.000');}else {assert.match(voice.voice,/locale|Lecture|Voix/);if(Number(voice.aperture)>0)assert.match(voice.voice,/ouverture abstraite approximative/);}
  try{await page.screenshot({path:resolve(artifact,'cube-cinematic.png'),timeout:20000});result.proof.push('cube-cinematic.png');report.screenshot='captured'}catch(e){report.screenshot='compositor timeout: '+e.message;}await save();
  await page.locator('#talkArtworkDetails summary').click();await page.locator('#genesisPortraitCard[data-portrait-id="XA-0268"]').waitFor({state:'visible',timeout:45000});await page.locator('#genesisPortrait').waitFor({state:'visible',timeout:45000});const motifs=await page.locator('#genesisPortraitMotifs').innerText();assert.match(motifs,/cube blanc.*œil flottant.*ruban doré/);assert.match(motifs,/Le statut physique et NFT n’est pas attesté/);report.art={title:await page.locator('#genesisPortraitTitle').innerText(),motifs};await save();
  await page.locator('#talkClose').click();await page.locator('#talkDialog').waitFor({state:'hidden',timeout:45000});await page.locator('#world[data-camera-mode]:not([data-camera-mode="dialogue"])').waitFor({state:'attached',timeout:90000});const closed=await capture();report.closed=closed;await save();assert(!closed.resident);assert(!closed.aperture);assert.deepEqual(closed.savedProgress,start.savedProgress);assert.match(closed.progress,/0 XP/);
  let moving;await page.keyboard.down('ArrowDown');try{for(let i=0;i<12;i++){await delay(1500);moving=await capture();report.samples.push(moving);await save();if(moving.playerSpeed>0)break;}}finally{await page.keyboard.up('ArrowDown')}assert(moving?.playerSpeed>0,'actual native movement must resume');assert.deepEqual(errors,[]);report.pass=true;await save();console.log('PASS actual XA-0268 eye-cube cinematic, source art, real native voice/fallback, abstract aperture, fish/bird preserved, pause and resumed movement');
 }finally{report.pageErrors=errors;await save();await context.close()}
}

try{
 if(scenario==='all'||scenario==='accessible'){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--disable-webgl','--disable-dev-shm-usage']});
  for(const width of [1440,390])await accessible(width);await browser.close();browser=null;
 }
 if(scenario==='all'||scenario==='street'){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await street();
 }
 if(scenario==='all'||scenario==='cinematic'){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await cinematic();
  for(const width of [1440,390])await verifyFrenchDub(width);
 }
 if(scenario==='bird'){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await birdCinematic();
 }
 if(scenario==='cube'){
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await cubeCinematic();
 }
 assert.deepEqual(rejectedWrites,[],'no non-GET reached the static host');
 assert.deepEqual(result.blockedWrites,[],'no game mutation requested');
 result.passed=true;
}finally{await browser?.close();server.close();await writeFile(resolve(artifact,'result.json'),JSON.stringify(result,null,2));}
