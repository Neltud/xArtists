import {enableExtendedControls} from './check-game-hud-controls.mjs';
import {saveVehicleEvidence} from './check-game-native-frame-proof.mjs'
import {reviewFacadeCase} from './check-game-facade-frame-proof.mjs'
import {shoppingSites} from '../public/game/city-shopping.mjs'
// Real browser smoke against the exact built artifact; no wallet, no external API, no transactions.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,stat,writeFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {buildings,gardenSites,gardenShops,blocked,districtAt} from '../public/game/city-map.mjs'
import {museumWorld} from '../public/game/city-museum-world.mjs'
import {checkGameTerminalQuotes} from './check-game-terminal-quotes.mjs'
import {checkStreetInformation} from './check-game-street-information.mjs'
import {checkInteriorInformation} from './check-game-interior-information.mjs'
import {checkStreetPolish} from './check-game-street-polish.mjs'
import {checkGameImpacts} from './check-game-impacts.mjs'
import {checkGameObservation} from './check-game-observation.mjs'
import {checkGameMarketEntry} from './check-game-market-entry.mjs'
import {checkCityActivities} from './check-game-city-activities.mjs'
import {checkGenesis} from './check-game-genesis.mjs'
import {checkGenesisNeighborhoods} from './check-game-genesis-neighborhoods.mjs'
import {checkExploration,checkMovingJump} from './check-game-exploration.mjs'
import {checkModuleFloors} from './check-game-module-floors.mjs'
import {checkEnclosedCamera} from './check-game-enclosed-camera.mjs'
import {checkLocalDraft} from './check-game-local-draft.mjs'
import {checkEagleFlight} from './check-game-eagle-flight.mjs'
import {checkGameInterface} from './check-game-interface.mjs'
import {checkGameArena} from './check-game-arena.mjs'
import {checkGameRace} from './check-game-race.mjs'
import {checkMaterialGallery} from './check-game-material-gallery.mjs'
import {checkStadium} from './check-game-stadium.mjs'
import {checkStadiumGates} from './check-game-stadium-gates.mjs'
import {checkWaterMemory,checkWaterMemoryStreet} from './check-game-water-memory.mjs'
import {checkCulturalAtlas,checkDailyArtLab} from './check-game-cultural-atlas.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'
import {approachTerminal} from './check-game-terminal-approach.mjs'
import {roomTerminalGuide,interiorSegmentClear} from '../public/game/city-exit-guidance.mjs'
import {insideBlocked} from '../public/game/city-life.mjs'
import {walkRoomAxis,walkMuseumHallAxis,sampleSoftwareFrameBudget,walkShopThreshold,roomAxisTimeout} from './check-game-room-walk.mjs'
import {treasureSpot} from '../public/game/city-treasure.mjs'
import {quests,pedestrians,nearbyCitizen,citizenDialogue} from '../public/game/city-life.mjs'
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href)
const root=resolve(process.argv[2]||'dist')
const scenario=process.argv[3]||'all';assert(['all','core','core-desktop','core-desktop-exterior','core-desktop-halls','core-desktop-interiors','core-desktop-persistence','core-mobile','core-services','core-services-discovery','core-services-book','core-services-rest','expansion','expansion-navigation','expansion-world','expansion-venues','vehicle-timing','facade-review'].includes(scenario),'Unknown ART HUNTER test scenario')
const facadeCase=process.argv[4]||'all';assert(process.argv.length<=5&&(scenario==='facade-review'?['all','noon-baseline','noon-candidate','night-baseline','night-candidate'].includes(facadeCase):facadeCase==='all'),'Unknown or misplaced ART HUNTER facade case');
const mime={'.glb':'model/gltf-binary','.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf'}
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  let file=resolve(root,'.'+path);if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return}
  if((await stat(file)).isDirectory())file=resolve(file,'index.html')
  const body=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body)
 }catch{res.writeHead(404).end('not found')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const assets=await fetch(origin+'/game/assets/manifest.json').then(r=>{assert(r.ok);return r.json()})
 assert.equal(assets.assets.length,5)
 for(const asset of assets.assets){const res=await fetch(origin+'/game/assets/'+asset.file);assert(res.ok);assert.equal(res.headers.get('content-type'),'model/gltf-binary');const data=Buffer.from(await res.arrayBuffer());assert.equal(data.length,asset.bytes);assert.equal(data.readUInt32LE(0),0x46546c67)}
 console.log('PASS production build contains five actual GLB binary assets')
 const signature=await fetch(origin+'/game/assets/signature/manifest.json').then(r=>{assert(r.ok);return r.json()});assert.equal(signature.assets.length,48);
 assert.deepEqual(signature.assets.map(a=>a.id).sort(),buildings.map(b=>b.id).sort());
 for(const a of signature.assets){const res=await fetch(origin+'/game/assets/signature/'+a.file);assert(res.ok);const data=Buffer.from(await res.arrayBuffer());assert.equal(data.length,a.bytes);assert.equal(data.readUInt32LE(0),0x46546c67);assert.equal(data.readUInt32LE(8),a.bytes);assert(a.triangles<=2500)}
 const avatarResponse=await fetch(origin+'/game/assets/signature/avatar.glb');assert(avatarResponse.ok);const avatarBytes=Buffer.from(await avatarResponse.arrayBuffer());assert.equal(avatarBytes.length,signature.avatar.bytes);const avatarJson=JSON.parse(avatarBytes.subarray(20,20+avatarBytes.readUInt32LE(12)).toString());assert.equal(avatarJson.skins[0].joints.length,17);assert.deepEqual(avatarJson.animations.map(a=>a.name),['Idle','Walk','Run']);
 console.log('PASS all 48 original Signature architecture GLB models and skinned avatar in build')
 if(['all','expansion','expansion-navigation'].includes(scenario)){
 await checkExploration(browser,origin)
 await checkMovingJump(browser,origin)
 await checkModuleFloors(browser,origin)
 await checkEnclosedCamera(browser,origin)
 }
 if(['all','expansion','expansion-world'].includes(scenario)){
 await checkLocalDraft(browser,origin)
 await checkEagleFlight(browser,origin)
 await checkGameInterface(browser,origin)
 await checkGenesis(browser,origin)
 await checkGenesisNeighborhoods(browser,origin)
 }
 if(['all','expansion','expansion-venues'].includes(scenario)){
 await checkCityActivities(browser,origin)
 await checkCulturalAtlas(browser,origin)
 await checkDailyArtLab(browser,origin)
 await checkGameArena(browser,origin)
 await checkGameRace(browser,origin)
 await checkMaterialGallery(browser,origin)
 await checkStadium(browser,origin)
 await checkWaterMemory(browser,origin)
 }
 const wait=async(root,selector,text)=>{
  try{await root.locator(selector).filter({hasText:text}).waitFor({timeout:selector==='#renderStatus'?60000:20000})}
  catch(error){if(selector==='#renderStatus')console.error('Renderer startup state:',await root.locator(selector).textContent().catch(()=>null));throw error}
 }
 async function separatedFromScene(page,selector){
  const scene=await page.locator('.stage').boundingBox(),panel=await page.locator(selector).boundingBox()
  assert(scene&&panel&&scene.height>=100,'stage must remain visible with '+selector)
  assert(scene.x+scene.width<=panel.x+1||panel.x+panel.width<=scene.x+1||
   scene.y+scene.height<=panel.y+1||panel.y+panel.height<=scene.y+1,selector+' overlaps the stage')
 }
 // Real software WebGL frame timings; comparison at identical viewport and
 // explicit quality. The baseline intercept is confined to this local test.
 async function sampleVehicleFrames(page){
  return page.evaluate(()=>new Promise(resolve=>{
   let last=null,id=0,done=false;const samples=[];
   const finish=()=>{if(done)return;done=true;cancelAnimationFrame(id);clearTimeout(timer);resolve(samples)};
   const timer=setTimeout(finish,24000);
   const frame=now=>{const count=Number(document.querySelector('#world')?.dataset.heroVehicles??-1);if(last!==null)samples.push({ms:now-last,heroCount:count});last=now;if(samples.length>=12)finish();else id=requestAnimationFrame(frame)};
   id=requestAnimationFrame(frame);
  }))
 }
 const summarizeVehicleFrames=(samples,enabled)=>{const eligible=samples.filter(s=>Number.isFinite(s.ms)&&s.ms>0&&(enabled?s.heroCount===1:s.heroCount===0)).map(s=>s.ms).sort((a,b)=>a-b);return {samples,eligible:eligible.length,p50Ms:eligible.length?eligible[Math.floor((eligible.length-1)*.5)]:null,p95Ms:eligible.length?eligible[Math.ceil(eligible.length*.95)-1]:null}};
 async function compareVehicleFrames(browser){
  async function measure(enabled){
   const context=await browser.newContext({viewport:{width:1440,height:1000}});
   try{
    await context.route('**/*',route=>{const url=route.request().url();if(!url.startsWith(origin+'/'))return route.abort();if(!enabled&&url===origin+'/game/city-vehicle-hero.mjs')return route.fulfill({contentType:'text/javascript',body:"export const heroVehicleTargets=()=>new Set();export const vehicleHeroMesh=()=>{throw new Error('disabled for benchmark')};"});return route.continue()});
    const test=await context.newPage();await test.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait(test,'#renderStatus','Ville 3D locale');await enableExtendedControls(test);
    await test.locator('.play-more > summary').click();await test.locator('#qualityMode').selectOption('quality');await wait(test,'#qualityStatus','100 %');
    await test.locator(enabled?'#world[data-hero-vehicles="1"]':'#world[data-hero-vehicles="0"]').waitFor({state:'attached',timeout:30000});
    return summarizeVehicleFrames(await sampleVehicleFrames(test),enabled);
   }finally{await context.close()}
  }
  const old=await measure(false),hero=await measure(true);
  const proof={renderer:'chromium swiftshader software; not hardware FPS',viewport:{width:1440,height:1000},mode:'quality 100%',baseline:old,hero,medianRatio:old.p50Ms&&hero.p50Ms?hero.p50Ms/old.p50Ms:null};
  await writeFile('vehicle-frame-timings.json',JSON.stringify(proof,null,2));console.log('VEHICLE FRAME PROOF '+JSON.stringify(proof));
  assert(old.eligible>=3&&hero.eligible>=3,'insufficient real rendered frame samples');
 }
 // Test-only fixed solar time + same camera. Baseline disables only the
 // new pane material selection. The true renderer and geometry stay intact.
 async function reviewFacadeGlass(){
  const evidence=[];
  for(const [label,seconds] of [['noon',60],['night',180]])for(const enabled of [false,true]){
   const key=label+'-'+(enabled?'candidate':'baseline');if(facadeCase!=='all'&&facadeCase!==key)continue;
   const output='facade-review-'+key+'.png';
   evidence.push(await reviewFacadeCase({chromium,origin,label,seconds,enabled,output,executablePath:process.env.CHROMIUM_EXECUTABLE}));
  }
  assert(evidence.length===(facadeCase==='all'?4:1)&&evidence.every(v=>v.triangles===evidence[0].triangles),'geometry changed or facade evidence incomplete during review');
  const proof={renderer:'Chromium SwiftShader software only; not hardware FPS',mode:'quality 100%',testOnlyFixedSolarTime:true,evidence};
  if(facadeCase!=='all'){assert(/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA||''),'exact CI source SHA required for a sharded facade receipt');assert(/^\d+$/.test(process.env.GITHUB_RUN_ID||''),'exact CI run ID required for a sharded facade receipt');proof.case=facadeCase;proof.sourceSha=process.env.GITHUB_SHA;proof.sourceRunId=process.env.GITHUB_RUN_ID;}
  await writeFile('facade-review-proof.json',JSON.stringify(proof,null,2));console.log('FACADE REVIEW '+JSON.stringify(proof));
 }
 if(scenario==='facade-review'){await browser.close();browser=null;await reviewFacadeGlass();}
 // Run vehicle timing in its own browser process, not before the spatial smoke.
 if(scenario==='vehicle-timing')await compareVehicleFrames(browser);
 const fullDesktop=['all','core','core-desktop'].includes(scenario)
 if(fullDesktop||['core-desktop-exterior','core-desktop-halls','core-desktop-interiors','core-desktop-persistence'].includes(scenario)){
 // React uses the browser locale; the stand-alone game defaults to French.
 const desktop=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US'})
 await desktop.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const errors=[];const openDesktopPage=async()=>{const p=await desktop.newPage();p.on('pageerror',error=>errors.push(error.message));return p};let page=await openDesktopPage()
 const studio=buildings.find(b=>b.id==='studio')
 const readPosition=()=>page.locator('#map').evaluate(map=>{
  const {localX,localZ,localZone}=map.dataset;
  if(!localZone||localX===undefined||localZ===undefined)return null;
  const x=Number(localX),z=Number(localZ);return Number.isFinite(x)&&Number.isFinite(z)?{x,z}:null;
 })
 const moveAxis=(axis,goal,read=readPosition)=>walkRoomAxis(page,read,axis,goal)
 try{
 if(fullDesktop||scenario==='core-desktop-exterior'){
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'})
 await page.locator('.mode-home').waitFor({state:'visible'})
 assert.equal(new URL(page.url()).pathname,'/')
 // Keep this suite's existing French City assertions without changing the
 // en-US browser preference for later dApp checks. The localized chooser URL
 // is a supported direct entry; only a real Game click starts the scene.
 await page.goto(origin+'/?lang=fr',{waitUntil:'domcontentloaded'})
 const gameChoice=page.locator('.mode-home-game')
 await gameChoice.waitFor({state:'visible'})
 assert.equal(await gameChoice.getAttribute('href'),'/game/?lang=fr')
 await gameChoice.click()
 await page.waitForURL(origin+'/game/?lang=fr')
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 assert.equal(await page.locator('#city-directory').isVisible(),false)
 assert.equal(await page.locator('.xa-app').count(),0)
 assert(await page.locator('body').evaluate(el=>el.scrollHeight<=innerHeight+2))
 // Actual exterior vehicle proof requires the genuine follow camera, selected
 // through the new default-eyes player control (no camera mutation).
 const vehicleEye=page.locator('#eyeView');await vehicleEye.waitFor({state:'visible',timeout:60000});
 await page.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-street-framing="walk"]').waitFor({state:'attached',timeout:60000});assert.equal(await vehicleEye.getAttribute('aria-pressed'),'true');
 await vehicleEye.click();await page.locator('#world[data-camera-requested="follow"][data-camera-mode="follow"][data-camera-fallback="false"][data-camera-street-framing="walk"]').waitFor({state:'attached',timeout:60000});assert.equal(await vehicleEye.getAttribute('aria-pressed'),'false');
 // Actual exterior frame: explicit quality selects at most one near-camera meshes.
 await page.locator('.play-more > summary').click();await page.locator('#qualityMode').selectOption('performance');await wait(page,'#qualityStatus','65 %');
 await page.locator('#world[data-hero-vehicles="0"]').waitFor({state:'attached',timeout:30000});
 await page.locator('#qualityMode').selectOption('quality');await wait(page,'#qualityStatus','100 %');
 await page.locator('#world[data-hero-vehicles="1"]').waitFor({state:'attached',timeout:30000});
 assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0);
 // SwiftShader can stall locator screenshot's animation-frame stability wait.
 // The canvas is already visible in a fixed viewport; capture its actual
 // measured rectangle without waiting for a second element-stability frame.
 const vehicleCanvas=page.locator('#world');assert(await vehicleCanvas.isVisible());
 const vehicleClip=await vehicleCanvas.boundingBox(),vehicleViewport=page.viewportSize();
 assert(vehicleClip&&vehicleViewport&&vehicleClip.width>=1400&&vehicleClip.height>=450&&
  vehicleClip.x>=0&&vehicleClip.y>=0&&vehicleClip.x+vehicleClip.width<=vehicleViewport.width+1&&
  vehicleClip.y+vehicleClip.height<=vehicleViewport.height+1,'desktop vehicle canvas must be fully in view');
 const vehicleEvidence=await saveVehicleEvidence(page,vehicleClip);console.log('VEHICLE FRAME PROOF '+JSON.stringify(vehicleEvidence));
 await page.locator('#qualityMode').selectOption('auto',{timeout:120000});await page.locator('.play-more > summary').click({timeout:120000});
 console.log('PASS actual desktop WebGL vehicle hero LOD: explicit quality, at most one, performance zero');
 // Retire the heavy WebGL document, not its browser context or saved state.
 await page.close({runBeforeUnload:false});page=await openDesktopPage();
 await page.goto(origin+'/?view=page',{waitUntil:'domcontentloaded',timeout:120000})
 await page.locator('.xa-first-hero').waitFor({state:'visible',timeout:120000})
 console.log('PASS root chooser explicit Game enters fullscreen game; classic home remains explicit')
 await page.goto(origin+'/game/',{waitUntil:'domcontentloaded',timeout:120000})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await page.locator('#menuToggle').click()
 const exhibitions=page.locator('#exhibitionRoutes')
 await exhibitions.locator('summary').click()
 assert.deepEqual(await exhibitions.locator('button[data-exhibition-route]').evaluateAll(nodes=>nodes.map(node=>node.dataset.exhibitionRoute)),['N','S','E','O'])
 assert.equal(await exhibitions.locator('button').count(),7)
 assert.equal(await exhibitions.locator('#waterMemoryRoute').count(),1)
 assert.deepEqual(await exhibitions.locator('button[data-civic-landmark]').evaluateAll(nodes=>nodes.map(node=>node.dataset.civicLandmark)),['orthodox-church','heritage-barracks'])
 await exhibitions.locator('[data-exhibition-route="N"]').click()
 await wait(page,'#navigationCue','Courants de lumière')
 await page.locator('#city-directory').waitFor({state:'hidden'})
 await page.locator('#menuToggle').click()
 await wait(page,'#waypoint','trajet')
 await page.locator('#clearRoute').click()
 await wait(page,'#waypoint','Aucune destination')
 console.log('PASS four exhibition routes are selectable and clearable without covering the city')
 await page.goto(origin+'/art-hunter/index.html',{waitUntil:'domcontentloaded'})
 await page.locator('.culture-city-link').click()
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await page.locator('#menuToggle').click()
 // Observe the actual notification at emission, even if a slow software
 // renderer hides it again before the browser driver finishes the click.
 assert.equal(await page.locator('html').getAttribute('lang'),'fr');
 const guidedToast='Creator Studio · suis le tracé sur le plan';
 await page.locator('#discoveryToast').evaluate((node,expected)=>{
  const observer=new MutationObserver(()=>{
   if(!node.hidden&&node.lang==='fr'&&node.textContent===expected){
    node.dataset.testJourneyToast=node.textContent;observer.disconnect();
   }
  });
  observer.observe(node,{attributes:true,childList:true,characterData:true,subtree:true});
 },guidedToast)
 await page.locator('[data-start-journey="artiste"]').click()
 await page.locator('#discoveryToast[data-test-journey-toast]').waitFor({state:'attached',timeout:20000})
 assert.equal(await page.locator('#discoveryToast').getAttribute('data-test-journey-toast'),guidedToast)
 assert.equal(await page.locator('#journeySelect').inputValue(),'artiste')
 assert.match(await page.locator('#waypoint').textContent(), /Creator Studio/)
 await wait(page,'#navigationCue','prochain passage')
 assert.match(await page.locator('#navigationCue').textContent(),/^[↑↗→↘↓↙←↖] .+ · \d+ m jusqu’au prochain passage · Creator Studio$/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('culture-city-journey-v1')),'artiste');
 await page.locator('#city-directory').waitFor({state:'hidden'})
 await page.locator('#menuToggle').click()
 await page.locator('#notebookRoutes').click()
 assert(await page.locator('#journeySelect').evaluate(el=>el===document.activeElement))
 await page.locator('#journeySelect').selectOption('crypto')
 await wait(page,'#journeyLesson','Aucun portefeuille requis')
 await wait(page,'#journeyProgress','Maison xPortal')
 await page.locator('#journeyNext').click()
 await wait(page,'#navigationCue','Maison xPortal')
 await page.reload({waitUntil:'domcontentloaded'})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await wait(page,'#navigationCue','Maison xPortal')
 assert.equal(await page.locator('#journeySelect').inputValue(),'crypto')
 assert.equal(await page.evaluate(()=>localStorage.getItem('culture-city-journey-v1')),'crypto');
 assert.equal(await page.locator('#directory li').count(),0)
 assert.equal(await page.locator('#city-directory').isVisible(),false)
 console.log('PASS theme explains the crypto route and gives a named direction without opening a service')
 const stage=await page.locator('.stage').boundingBox();assert(stage&&stage.height>450&&stage.width>=1430);assert(await page.locator('body').evaluate(el=>el.scrollHeight<=innerHeight+2));
 console.log('PASS legacy link opens the guided city route and fullscreen viewport')
 await page.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-street-framing="walk"][data-camera-elevation="0"]').waitFor({state:'visible'});
 await page.locator('#skyLook').click()
 await page.locator('#world[data-camera-elevation="85"]').waitFor({state:'visible'})
 await page.locator('#skyLook').click()
 await page.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-elevation="0"]').waitFor({state:'visible'})
 const skyBox=await page.locator('#world').boundingBox();assert(skyBox)
 await page.mouse.move(skyBox.x+skyBox.width*.5,skyBox.y+skyBox.height*.75);await page.mouse.down();await page.mouse.move(skyBox.x+skyBox.width*.5,skyBox.y+skyBox.height*.12,{steps:10});await page.mouse.up()
 await page.locator('#world[data-camera-elevation="85"]').waitFor({state:'visible'})
 await page.keyboard.press('Home');await page.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-elevation="0"]').waitFor({state:'visible'})
 console.log('PASS direct sky button and actual vertical mouse drag')
 await page.locator('.play-more > summary').click()
 await page.locator('#skyMode').selectOption('mist')
 await page.locator('#world[data-sky-weather="Brume légère"]').waitFor({state:'visible'})
 assert.equal(await page.locator('body').evaluate(()=>localStorage.getItem('culture-city-sky-mode-v1')),'mist')
 assert.equal(await page.locator('#world').evaluate(canvas=>canvas.getContext('webgl')?.getError()??-1),0)
 await page.locator('#skyMode').selectOption('clear')
 await page.locator('#world[data-sky-weather="Ciel dégagé"]').waitFor({state:'visible'})
 await page.locator('#skyMode').selectOption('auto')
 await page.locator('.play-more > summary').click()
 console.log('PASS exterior simulated sky selection and clear restoration on desktop')
 // Release the desktop WebGL scene before the independent mobile context.
 const skyReturn=page.url();await page.goto('about:blank');
 const skyMobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 await skyMobile.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const skyMobilePage=await skyMobile.newPage();await skyMobilePage.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
 await wait(skyMobilePage,'#renderStatus','Ville 3D locale');await enableExtendedControls(skyMobilePage);
 await skyMobilePage.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-street-framing="walk"][data-camera-elevation="0"]').waitFor({state:'visible'});
 await skyMobilePage.locator('#skyLook').tap()
 await skyMobilePage.locator('#world[data-camera-elevation="85"]').waitFor({state:'visible'})
 await skyMobilePage.locator('#skyLook').tap()
 await skyMobilePage.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-elevation="0"]').waitFor({state:'visible'})
 const touchBox=await skyMobilePage.locator('#world').boundingBox();assert(touchBox)
 // The control overlay reserves the lower corners for real input buttons.
 // Exercise exactly the same vertical drag distance through a genuine clear
 // canvas lane instead of starting on a visible action button.
 const skyTouch=await skyMobile.newCDPSession(skyMobilePage),sy=Math.round(touchBox.y+touchBox.height*.85),ey=Math.round(touchBox.y+touchBox.height*.10)
 const skyLane=await skyMobilePage.evaluate(({box,sy,ey})=>{
  const center=Math.round(box.x+box.width*.5),ys=Array.from({length:9},(_,i)=>Math.round(sy+(ey-sy)*i/8))
  const onCanvas=x=>ys.every(y=>document.elementFromPoint(x,y)===document.getElementById('world'))
  const ranges=[]
  for(let x=Math.ceil(box.x+box.width*.20);x<=Math.floor(box.x+box.width*.80);x++){
   if(!onCanvas(x))continue
   const last=ranges.at(-1);if(last&&last[1]===x-1)last[1]=x;else ranges.push([x,x])
  }
  const eligible=ranges.filter(([a,b])=>b-a+1>=44).sort((a,b)=>Math.abs((a[0]+a[1])/2-center)-Math.abs((b[0]+b[1])/2-center))
  const x=eligible.length?Math.round((eligible[0][0]+eligible[0][1])/2):null
  return {x,ranges,allCanvas:x!==null&&onCanvas(x),startAtCenter:document.elementFromPoint(center,sy)?.id||null,ys}
 },{box:touchBox,sy,ey})
 assert(skyLane.allCanvas&&Number.isFinite(skyLane.x),'Mobile camera needs a clear 44 px lane for all nine real touch samples: '+JSON.stringify(skyLane))
 const sx=skyLane.x
 console.log('Mobile sky touch lane',JSON.stringify(skyLane))
 await skyTouch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]})
 for(let i=1;i<=8;i++)await skyTouch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx,y:Math.round(sy+(ey-sy)*i/8),id:1}]})
 await skyTouch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await skyMobilePage.locator('#world[data-camera-elevation="85"]').waitFor({state:'visible'})
 await skyMobilePage.locator('#skyLook').tap();await skyMobilePage.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-elevation="0"]').waitFor({state:'visible'})
 await skyTouch.detach();console.log('PASS mobile sky button and actual vertical touch drag')
 await skyMobilePage.locator('.play-more > summary').tap()
 await skyMobilePage.locator('#skyMode').selectOption('cloud')
 await skyMobilePage.locator('#world[data-sky-weather="Nuageux"]').waitFor({state:'visible'})
 await skyMobilePage.reload({waitUntil:'domcontentloaded'})
 await wait(skyMobilePage,'#renderStatus','Ville 3D locale');await enableExtendedControls(skyMobilePage);
 await skyMobilePage.locator('#world[data-sky-weather="Nuageux"]').waitFor({state:'visible'})
 assert.equal(await skyMobilePage.locator('#skyMode').inputValue(),'cloud')
 console.log('PASS mobile sky choice survives reload')
 await skyMobile.close()
 // Test fixture starts near a deterministic local citizen, without external services.
 const resident=pedestrians(0).find(p=>!p.moving&&!blocked(p.x,p.z,.65)&&Array.from({length:33},(_,i)=>nearbyCitizen(p,i/4)?.id===p.id).every(Boolean))
 assert(resident,'A resident must remain within dialogue range during initial browser frames')
 const tip=citizenDialogue(districtAt(resident.x,resident.z).id)
 await page.addInitScript(({x,z})=>{if(location.protocol==='about:'||window.top!==window||sessionStorage.getItem('npc-fixture-used'))return;sessionStorage.setItem('npc-fixture-used','1');localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x,z},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))},{x:resident.x,z:resident.z})
 await page.goto(skyReturn,{waitUntil:'domcontentloaded'})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 // Software WebGL runners can take >12 wall seconds to hit-test this visible,
 // enabled button after the sky scenes. Preserve the real click and dialog/route
 // assertions; allow the same bounded 60s used for renderer startup.
 await page.locator('#talk').click({timeout:60000})
 await wait(page,'#talkMessage',tip.role)
 await page.locator('#talkDialog[open]').waitFor()
 await page.locator('#talkRoute').click({timeout:60000})
 await page.locator('#talkDialog').waitFor({state:'hidden'})
 await page.locator('#menuToggle').click()
 await wait(page,'#waypoint',buildings.find(b=>b.id===tip.destination).name)
 await page.locator('#menuClose').click()
 await page.locator('.play-more > summary').click()
 await page.locator('#reset').click()
 await page.reload({waitUntil:'domcontentloaded'})
 await page.locator('#menuToggle').click()
 await wait(page,'#waypoint','Aucune destination')
 assert.equal(await page.locator('#journeySelect').inputValue(),'')
 await page.locator('#menuClose').click()
 console.log('PASS proximity NPC dialogue and explicit local route suggestion')

 // New independent fixture: approach the mysterious resident, talk twice after
 // reload, and confirm the local memory changes without a network service.
 // Release the previous WebGL scene before the independent SwiftShader run.
 // The next pilot navigates this same page back to the game.
 await page.goto('about:blank')
 const mysteryContext=await browser.newContext({viewport:{width:1280,height:850}});
 await mysteryContext.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const mysteryPage=await mysteryContext.newPage(),mysteryErrors=[]
 mysteryPage.on('pageerror',error=>mysteryErrors.push(error.message))
 await mysteryPage.addInitScript(()=>{if(sessionStorage.getItem('mystery-fixture'))return;sessionStorage.setItem('mystery-fixture','1');localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:{x:-4,z:-7.1},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))})
 await mysteryPage.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
 await wait(mysteryPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(mysteryPage);
 await mysteryPage.locator('#talk').click({timeout:30000})
 await wait(mysteryPage,'#talkMessage','Archiviste des Brumes')
 await wait(mysteryPage,'#talkMessage','laboratoire')
 await mysteryPage.locator('#talkClose').click()
 await mysteryPage.reload({waitUntil:'domcontentloaded'})
 await wait(mysteryPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(mysteryPage);
 await mysteryPage.locator('#talk').click({timeout:30000})
 await wait(mysteryPage,'#talkMessage','Nous nous retrouvons')
 assert.equal(await mysteryPage.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-mystery-memory-v1')).encounters),2)
 assert.deepEqual(mysteryErrors,[])
 await mysteryContext.close()
 console.log('PASS contextual mysterious NPC and persistent local memory')

 const pilots=['studio','nft-factory','market','dao','wallet']
 for(const id of pilots){
  await page.goto(origin+'/game/?place='+id,{waitUntil:'domcontentloaded'})
  await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
  await wait(page,'#navigationCue','Écran mural')
  if(id==='studio'){
   // Default eyes is now intentional. Select actual follow before the original
   // third-person zoom/wheel/overview checks; keep every original predicate.
   await page.locator('#world[data-camera-mode="eyes"]').waitFor({timeout:60000});
   const initialEye=page.locator('#eyeView');await initialEye.waitFor({state:'visible',timeout:60000});assert(await initialEye.isEnabled());assert.equal(await initialEye.getAttribute('aria-pressed'),'true');await initialEye.click();await page.locator('#world[data-camera-mode="follow"]').waitFor({timeout:60000});assert.equal(await initialEye.getAttribute('aria-pressed'),'false');
   assert.equal(await page.locator('.play-more').getAttribute('open'),null)
   await page.locator('.play-more > summary').click()
   await wait(page,'#cameraStatus','3e personne · 100 %')
   await page.locator('#zoomIn').click();await wait(page,'#cameraStatus','117 %')
   await page.locator('#zoomOut').click();await wait(page,'#cameraStatus','100 %')
   await page.locator('#cameraView').click();await wait(page,'#cameraStatus','Vue large')
   await page.locator('#cameraView').click();await wait(page,'#cameraStatus','3e personne')
   // Settings intentionally pause scene input; close them for real canvas wheel zoom.
   await page.locator('.play-more > summary').click()
   assert.equal(await page.locator('.play-more').getAttribute('open'),null)
   // The readout is live but deliberately hidden in the closed Settings panel.
   // Observe actual wheel state without waiting for the hidden node to become visible.
   const wheelStatus=page.locator('#cameraStatus')
   assert(await wheelStatus.isHidden())
   const waitWheelStatus=async expected=>{
    await wheelStatus.filter({hasText:expected}).waitFor({state:'attached',timeout:20000})
    assert.equal((await wheelStatus.textContent()).trim(),expected)
    assert(await wheelStatus.isHidden())
   }
   await page.locator('#world').hover({position:{x:12,y:12}})
   await page.mouse.wheel(0,-120);await waitWheelStatus('3e personne · 117 %')
   await page.mouse.wheel(0,120);await waitWheelStatus('3e personne · 100 %')
   await page.locator('.play-more > summary').click()
   assert.notEqual(await page.locator('.play-more').getAttribute('open'),null)
   await wait(page,'#cameraStatus','3e personne · 100 %')
   console.log('PASS default eyes, explicit follow camera, overview and wheel/button zoom')
   await page.locator('#qualityMode').selectOption('performance');await wait(page,'#qualityStatus','65 %')
   const size=await page.locator('#world').evaluate(c=>({w:c.width,h:c.height}));assert(size.w<=1920&&size.h<=1200)
   await page.locator('#qualityMode').selectOption('quality');await wait(page,'#qualityStatus','100 %')
   assert.equal(await page.locator('#ambientToggle').getAttribute('aria-pressed'),'true')
   await wait(page,'#ambientToggle','Ambiance sonore · activée')
   assert.equal(await page.locator('#world').evaluate(canvas=>canvas.getContext('webgl')?.getError()??-1),0)
   await page.locator('#qualityMode').selectOption('auto');console.log('PASS graphics presets, luxury shader and bounded render size; ambient sound starts after a trusted gesture')
   const traffic=page.locator('#trafficMode');
   assert.deepEqual(await traffic.locator('option').evaluateAll(options=>options.map(o=>o.value)),['auto','calm','normal','dense']);
   await traffic.selectOption('dense');
   assert.equal(await traffic.inputValue(),'dense');
   assert.equal(await page.locator('body').evaluate(()=>localStorage.getItem('culture-city-traffic-mode-v1')),'dense');
   // Resume real movement before approaching the terminal.
   await page.locator('.play-more > summary').click()
   assert.equal(await page.locator('.play-more').getAttribute('open'),null)
  }
  if(id==='nft-factory'){
   await page.locator('.play-more > summary').click()
   assert.equal(await page.locator('#trafficMode').inputValue(),'dense')
   await page.locator('#trafficMode').selectOption('auto')
   await page.locator('.play-more > summary').click()
   assert.equal(await page.locator('.play-more').getAttribute('open'),null)
   console.log('PASS traffic mode selector and persistence across scene navigation')
  }
  // Same actual walk and terminal proximity, bounded by the authored hall
  // distance and observed forward movement under software rendering.
  const b=buildings.find(b=>b.id===id)
  await approachTerminal(page,page,roomFor(b,'hall'))
  // Wall screens may be off-axis from the walking camera. The existing physical guide opens the same projected service.
  await page.locator('#enter').click();await page.locator('#serviceOpen').click()
  await page.locator('#screenLive').waitFor({state:'visible'})
  assert(await page.locator('.controls.play-dock').evaluate(el=>el.inert))
  assert.equal(await page.locator('#screenLive').getAttribute('src'),b.path+'/?view=immersive')
  await page.frameLocator('#screenLive').locator('[data-immersive="true"]').waitFor({timeout:30000})
  await page.locator('#screenExpand').click()
  assert((await page.locator('#worldScreen').getAttribute('class')).includes('expanded'))
  await page.locator('#screenClose').click()
  assert(!await page.locator('.controls.play-dock').evaluate(el=>el.inert))
  assert.equal(await page.locator('#screenLive').getAttribute('src'),null)
  await page.reload({waitUntil:'domcontentloaded'})
  await wait(page,'#district',b.name)
  console.log('PASS projected terminal:',id)
 }
 }
 if(fullDesktop||scenario==='core-desktop-halls'){
 // All 48 physical addresses must load the correct room, wall screen and
 // a visible collision-checked cue. A side-facing screen can legitimately
 // be outside the camera at the doorway; it must not open before the walk.
 for(const b of buildings){
  const room=roomFor(b,'hall'),guide=roomTerminalGuide(room,room.entry)
  assert(room.wallScreen&&guide?.path.length>=2,'missing actual wall route for '+b.id)
  for(let i=1;i<guide.path.length;i++)assert(interiorSegmentClear(guide.path[i-1],guide.path[i],(x,z)=>!insideBlocked(room,x,z)),'blocked route '+b.id)
  await page.goto(origin+'/game/?place='+b.id,{waitUntil:'domcontentloaded'})
  await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
  await wait(page,'#district',b.name)
  await wait(page,'#navigationCue','Écran mural')
  await page.locator('#screenName').filter({hasText:b.name}).waitFor({state:'attached',timeout:20000})
  const map=page.locator('#map[data-local-zone="hall"][data-local-x][data-local-z]')
  await map.waitFor({state:'attached',timeout:20000})
  const start=await map.evaluate(el=>({x:Number(el.dataset.localX),z:Number(el.dataset.localZ)}))
  assert(Math.hypot(start.x-room.entry.x,start.z-room.entry.z)<.30,'address did not enter the actual hall '+b.id)
  assert(await page.locator('#screenLive').isHidden())
  assert.equal(await page.locator('#screenLive').getAttribute('src'),null)
  assert.equal(await page.locator('#serviceDialog').getAttribute('open'),null)
 }
 console.log('PASS all 48 actual hall addresses, physical wall routes, visible cues and closed services before walking')
 }
 if(fullDesktop||scenario==='core-desktop-interiors'){
 // Walk around the actual Studio furniture and use an observation point.
 await page.goto(origin+'/game/?place=studio',{waitUntil:'domcontentloaded'})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await page.locator('#world').click({position:{x:12,y:12}})
 // Bypass the terminal and easel via the left perimeter; approach the station
 // from its unobstructed inward side. Use feedback, not fixed key timings.
 await moveAxis('x',-6.1)
 await moveAxis('z',-3.55)
 await moveAxis('x',-2.15)
 await moveAxis('z',-1.7)
 await wait(page,'#near','Chevalet de création')
 await page.keyboard.press('e')
 await page.locator('#inspectionPanel').waitFor({state:'visible'})
 await wait(page,'#inspectionTitle','Chevalet de création')
 await page.locator('#inspectionZoomIn').click();await wait(page,'#inspectionZoomStatus','115 %')
 assert(await page.locator('.controls').evaluate(el=>el.inert))
 await page.keyboard.press('Escape')
 await page.locator('#inspectionPanel').waitFor({state:'hidden'})
 assert(!await page.locator('.controls').evaluate(el=>el.inert))
 console.log('PASS object proximity, inspection lens and return to existing scene')
 await page.goto(origin+'/game/?place=studio',{waitUntil:'domcontentloaded'})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await page.locator('#world').click({position:{x:12,y:12}})
 await moveAxis('x',-5.4)
 await wait(page,'#near','Atelier des matières')
 await page.keyboard.press('e')
 await wait(page,'#mode','Atelier des matières')
 assert(new URL(page.url()).searchParams.get('room')==='wing')
 await wait(page,'#near','Retour à l’accueil')
 await page.keyboard.press('e')
 // The hall now has its own editorial title, but the canonical room is still hall.
 await wait(page,'#mode',/^Intérieur · RDC · Atelier des œuvres$/)
 await page.locator('#map[data-local-zone="hall"]').waitFor({state:'attached',timeout:20000})
 assert.equal(new URL(page.url()).searchParams.get('room'),null)
 await page.goto(origin+'/game/?place=studio&room=upper',{waitUntil:'domcontentloaded'})
 await wait(page,'#mode','Étage 1')
 await page.reload({waitUntil:'domcontentloaded'})
 await wait(page,'#mode','Salon des projets')
 console.log('PASS physical portal interaction and upper-room deep link')
 // The museum uses a single spatial frame. Follow real keyboard movement
 // using the navigation HUD's read-only coordinates, not injected positions.
 const museum=buildings.find(b=>b.id==='museum'),museumPlan=museumWorld(museum),upperLink=museumPlan.links.upper;
 await page.goto(origin+'/game/?place=museum',{waitUntil:'domcontentloaded'})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await page.locator('.play-more > summary').click()
 await page.locator('#qualityMode').selectOption('performance')
 await page.locator('.play-more > summary').click()
 await page.locator('#world').click({position:{x:12,y:12}})
 const readMuseum=()=>page.locator('#map').evaluate(map=>{
  const {worldX,worldZ,worldY,zone}=map.dataset;
  if(!zone)return null;
  return {x:Number(worldX),z:Number(worldZ),y:Number(worldY),zone};
 })
 const walkMuseum=async(goal,axis,zone)=>{
  // The fixed-step clock intentionally slows on overloaded software WebGL
  // runners. Give a long physical crossing more wall time, but fail if
  // telemetry stops making forward progress. Do not inject positions.
  const started=Date.now(),initial=await readMuseum();
  assert(initial&&Number.isFinite(initial[axis]),'Museum stair telemetry unavailable');
  const initialDistance=Math.abs(initial[axis]-goal);
  const ceiling=360000;
  let deadline=started+Math.max(90000,roomAxisTimeout(initialDistance,{frameBudgetMs:museumFrameBudget,maxTimeoutMs:ceiling}));
  let p,best=Infinity,progressAt=started;
  while(Date.now()<deadline){
   p=await readMuseum();if(!p){await page.waitForTimeout(100);continue}
   const approachTolerance=axis==='z'?.29:.18;
   if(zone?p.zone===zone:Math.abs(p[axis]-goal)<approachTolerance)return p;
   const remaining=Math.abs(p[axis]-goal);
   if(remaining<best-.05){
    best=remaining;progressAt=Date.now();
    // Calibrate only after real monotonic progress; the slope may be slower
    // than the flat hall. Keep the 18s stall guard and hard six-minute cap.
    const advanced=initialDistance-remaining;
    if(advanced>=2){
     const measured=Math.min(ceiling,Math.ceil((progressAt-started)/advanced*initialDistance*1.35+20000));
     deadline=Math.max(deadline,started+measured);
    }
   }
   assert(Date.now()-progressAt<18000,'Museum route stopped progressing toward '+(zone||axis+'='+goal)+' from '+JSON.stringify(p));
   // Recenter laterally on the stair lane before advancing; real keyboard input only.
   const lateral=axis==='x'&&zone&&p.zone==='passage:upper'&&Math.abs(p.z-upperLink.vestibules[0].z)>.22;
   const error=lateral?upperLink.vestibules[0].z-p.z:goal-p[axis],activeAxis=lateral?'z':axis;
   const key=activeAxis==='x'?(error<0?'ArrowLeft':'ArrowRight'):(error<0?'ArrowUp':'ArrowDown');
   // Hold a real key across rendered frames. Sub-frame taps can miss the
   // fixed-step update on a software renderer (observed near x20.527).
   // Stop at the actual zone or coordinate, not elapsed simulated movement.
   const aim=lateral?upperLink.vestibules[0].z:goal,limit=activeAxis==='z'?.21:.14,sign=Math.sign(error);
   await page.keyboard.down(key)
   try{
    const holdUntil=Math.min(deadline,Date.now()+5000);
    while(Date.now()<holdUntil){
     const probe=await readMuseum();
     if(probe&&(zone&&!lateral?probe.zone===zone:sign*(aim-probe[activeAxis])<=limit))break;
     await page.waitForTimeout(100);
    }
   }finally{await page.keyboard.up(key)}
   await page.waitForTimeout(100)
  }
  assert.fail('Museum route did not reach '+(zone||axis+'='+goal)+' from '+JSON.stringify(p))
 }
 const [lower,upper]=upperLink.vestibules
 const museumFrameBudget=await sampleSoftwareFrameBudget(page)
 await walkMuseumHallAxis(page,readMuseum,'z',lower.z,museumFrameBudget)
 await walkMuseumHallAxis(page,readMuseum,'x',lower.x,museumFrameBudget);
 await wait(page,'#near','Franchir');
 assert.equal((await readMuseum()).zone,'hall');
 await walkMuseum(upper.x,'x','passage:upper')
 const ascent=await walkMuseum(upper.x,'x','upper')
 assert(Math.abs(ascent.y-4.8)<1e-8)
 assert.equal(new URL(page.url()).searchParams.get('room'),'upper')
 await page.locator('#menuToggle').click()
 await page.locator('#journeySelect').selectOption('finance')
 await wait(page,'#journeyProgress','Observatoire du marché')
 await page.locator('#journeyNext').click()
 await page.locator('#city-directory').waitFor({state:'hidden'})
 await page.locator('#map[data-exit-guide="hall"]').waitFor({state:'attached'})
 await wait(page,'#navigationCue','Retour au hall')
 assert.equal((await readMuseum()).zone,'upper')
 await walkMuseum(lower.x,'x','passage:upper')
 await page.locator('#map[data-exit-guide="connector"]').waitFor({state:'attached'})
 const descent=await walkMuseum(lower.x,'x','hall')
 assert(Math.abs(descent.y)<1e-8)
 assert.equal(new URL(page.url()).searchParams.get('room'),null)
 await page.locator('#map[data-exit-guide="street"]').waitFor({state:'attached'})
 await wait(page,'#navigationCue','Sortie vers la rue')
 console.log('PASS continuous museum staircase ascends and descends via actual keyboard movement, with floor-aware exit guidance')
 }
 if(fullDesktop||scenario==='core-desktop-persistence'){
  // The preceding museum stage selects the persistent performance preset.
  // Reproduce that preference through the actual UI for this isolated stage.
  // No checkpoint, reward, visit or storage is pre-seeded.
  if(!fullDesktop){
   await page.goto(origin+'/game/?place=museum',{waitUntil:'domcontentloaded'})
   await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
   await page.locator('.play-more > summary').click()
   await page.locator('#qualityMode').selectOption('performance')
   await page.locator('.play-more > summary').click()
  }
 // A chest requires its key; walk to both locations, answer the authored
 // riddle, and verify that reload cannot produce a second local reward.
 async function approachTreasure(zone){
  await page.goto(origin+'/game/?place=studio&room='+zone,{waitUntil:'domcontentloaded'})
  await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
  await page.locator('#world').click({position:{x:12,y:12}})
  await moveAxis('x',treasureSpot(roomFor(studio,zone)).x)
  await wait(page,'#near',zone==='wing'?'Énigme':'Coffre')
  await page.keyboard.press('e')
  await page.locator('#treasureDialog').waitFor({state:'visible'})
 }
 await approachTreasure('upper')
 await wait(page,'#treasurePrompt','Trouve la clé')
 assert.equal(await page.locator('#treasureActions button').count(),0)
 await page.locator('#treasureClose').click()
 await approachTreasure('wing')
 const correct=quests.studio.correct
 await page.locator('#treasureActions button').nth((correct+1)%3).click()
 await wait(page,'#treasureStatus','Essaie')
 await page.locator('#treasureActions button').nth(correct).click()
 await wait(page,'#treasureStatus','Clé obtenue')
 await page.locator('#treasureClose').click()
 await approachTreasure('upper')
 await page.getByRole('button',{name:'Récupérer la relique',exact:true}).click()
 await wait(page,'#treasureStatus','Relique récupérée')
 await page.locator('#treasureClose').click()
 await approachTreasure('upper')
 await wait(page,'#treasurePrompt','Relique déjà')
 assert.equal(await page.locator('#treasureActions button').count(),0)
 await page.locator('#treasureClose').click()
 console.log('PASS local key puzzle, locked chest, once-only relic and reload persistence')
 // Save, reload and erase an actual local mural using only in-game controls.
 await page.goto(origin+'/game/?place=studio',{waitUntil:'domcontentloaded'})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await page.locator('#leaveBuilding').click()
 await page.locator('#muralOpen').click()
 await page.locator('#artEditor').waitFor({state:'visible'})
 await page.locator('#tagText').fill('ART 2056')
 await page.locator('#tagColor').selectOption('cyan')
 await page.locator('#tagSave').click()
 await wait(page,'#tagFeedback','Fresque enregistrée')
 await page.reload({waitUntil:'domcontentloaded'})
 await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
 await page.locator('#muralOpen').click()
 assert.equal(await page.locator('#tagText').inputValue(),'ART 2056')
 await page.locator('#tagErase').click()
 await wait(page,'#tagFeedback','Mur effacé')
 await page.locator('#closePortal').click()
 console.log('PASS all 48 rooms and mural persistence')
 await page.goto(origin+'/game/studio.html?parcel=parcel-free-1',{waitUntil:'domcontentloaded'})
 await page.locator('#parcelId').waitFor()
 assert.equal(await page.locator('#parcelId').inputValue(),'parcel-free-1')
 const setRange=async(id,value)=>page.locator('#'+id).evaluate((el,value)=>{el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}))},value)
 await setRange('width',20);await setRange('depth',8)
 assert(await page.locator('#saveDraft').isDisabled())
 await setRange('width',8)
 await page.locator('#materials').selectOption('wood')
 await page.locator('#style').selectOption('classic')
 assert(await page.locator('#saveDraft').isEnabled())
 await page.locator('#saveDraft').click()
 await wait(page,'#draftStatus','Brouillon enregistré')
 await page.goto(origin+'/game/studio.html',{waitUntil:'domcontentloaded'})
 assert.equal(await page.locator('#parcelId').inputValue(),'parcel-free-1')
 assert.equal(await page.locator('#materials').inputValue(),'wood')
 assert.equal(await page.locator('#style').inputValue(),'classic')
 assert(await page.locator('#export').isEnabled())
 await page.locator('#clearDraft').click()
 await wait(page,'#draftStatus','Brouillon local effacé')
 console.log('PASS community architecture draft fit, persistence and export availability')
 await page.goto(origin+'/create/studio/',{waitUntil:'domcontentloaded'})
 await page.locator('html[lang="en"]').waitFor({state:'attached'})
 const city=page.frameLocator('.xa-spatial-frame'),spatialFrame=page.locator('.xa-spatial-frame')
 await spatialFrame.waitFor({state:'visible'})
 assert.equal(await spatialFrame.getAttribute('src'),'/game/?place=studio&embed=page&lang=en')
 await city.locator('html[data-game-locale="en"]').waitFor({state:'attached'})
 await wait(city,'#renderStatus',/^Local 3D city · no transaction$/);await enableExtendedControls(city);
 assert.equal(await city.locator('#renderStatus').getAttribute('data-status-key'),'rendered')
 assert.equal(await city.locator('#renderStatus').getAttribute('lang'),'en')
 assert.equal(await city.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0)
 const before=await spatialFrame.evaluate(el=>{el.dataset.testIdentity='same';return el.getBoundingClientRect().height})
 await page.getByRole('button',{name:/Agrandir la scène|Expand scene/}).click()
 assert(await spatialFrame.evaluate(el=>el.dataset.testIdentity==='same'))
 assert((await spatialFrame.evaluate(el=>el.getBoundingClientRect().height))>=before)
 await page.getByRole('button',{name:/Réduire la scène|Reduce scene/}).click()
 assert(await spatialFrame.evaluate(el=>el.dataset.testIdentity==='same'))
 console.log('PASS expanded native scene without replacing iframe')
 await approachTerminal(city,page,roomFor(buildings.find(b=>b.id==='studio'),'hall'),{lang:'en'})
 await city.locator('#enter').click();await city.locator('#serviceOpen').click()
 await page.locator('.xa-spatial-service-open').waitFor()
 await page.keyboard.press('Escape')
 await page.locator('.xa-spatial-service-open').waitFor({state:'hidden'})
 assert(await page.locator('.xa-spatial-service-link').evaluate(el=>el===document.activeElement))
 await page.goto(origin+'/create/studio/?view=page',{waitUntil:'domcontentloaded'})
 await page.locator('.xa-spatial-place').waitFor()
 assert.equal(await page.locator('.xa-spatial-frame').count(),0)
 }
 assert.deepEqual(errors,[])
 }finally{await desktop.close()}
 if(fullDesktop||scenario==='core-desktop-persistence')console.log('PASS native parent service and classic fallback')
 }
 if(['all','core','core-mobile'].includes(scenario)){
 // The same notebook works without WebGL; a menu selection is a visit, not permission to transact.
 const accessible=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 await accessible.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const aw=await accessible.newPage()
 await aw.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.toLowerCase().includes('webgl')?null:original.call(this,type,...args)}})
 await aw.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
 await wait(aw,'#renderStatus','WebGL indisponible')
 assert(await aw.locator('#accessibleTour').getAttribute('open')!==null)
 assert.equal(await aw.locator('#exhibitionRoutes').isVisible(),false)
 assert.equal(await aw.locator('#directory li').count(),0)
 assert.equal(await aw.locator('#towerNotebook').isVisible(),false)
 await aw.locator('#accessiblePlace').selectOption('lia')
 await aw.locator('#accessibleVisit').tap()
 assert.equal(await aw.locator('#directory li .notebook-place').count(),1)
 await aw.locator('#accessibleQuiz').tap()
 await wait(aw,'#questTitle','oracle')
 await aw.locator('#questAnswers button').nth(quests.lia.correct).tap()
 await wait(aw,'#questFeedback','100 XP')
 await aw.locator('#closePortal').tap()
 await aw.locator('#city-directory').waitFor({state:'visible'})
 assert(await aw.locator('#accessibleQuiz').evaluate(el=>el===document.activeElement))
 await aw.locator('#dailyJournalOpen').tap()
 const journalFrame=aw.locator('#serviceFrame')
 const journalReader=journalFrame.contentFrame()
 const issueUrl=origin+'/game/journal/2026-12-16.html'
 const archiveLink=journalReader.locator('a[href="./2026-12-16.html"]')
 await archiveLink.waitFor({state:'visible'})
 const issueFrame=await (await journalFrame.elementHandle()).contentFrame()
 assert(issueFrame,'the journal must open inside the game frame')
 // The archive and the issue can share a headline; wait for navigation of this frame.
 await Promise.all([
  issueFrame.waitForURL(issueUrl,{waitUntil:'domcontentloaded',timeout:20000}),
  archiveLink.click(),
 ])
 await journalReader.getByRole('heading',{level:1,name:'Une industrie fragile, une IA en pleine expansion',exact:true}).waitFor()
 await journalReader.locator('time[datetime="2026-12-16"]').waitFor()
 assert.match(await journalFrame.getAttribute('src'),/journal\/index\.html$/)
 await aw.locator('#serviceClose').tap()
 await aw.locator('#city-directory').waitFor({state:'visible'})
 assert(await aw.locator('#dailyJournalOpen').evaluate(el=>el===document.activeElement))
 assert.equal(new URL(aw.url()).searchParams.get('place'),'lia')
 const vaultTrigger=aw.locator('#dailyVaultOpen')
 const towerUrl=aw.url()
 const pagesBeforeVault=accessible.pages().length
 await vaultTrigger.tap()
 const vault=aw.frameLocator('#serviceFrame')
 await vault.getByRole('heading',{name:'xVault',exact:true}).waitFor()
 assert.match(await aw.locator('#serviceFrame').getAttribute('src'),/vault\/index\.html$/)
 for(const symbol of ['Lune','Soleil','Étoile'])await vault.getByRole('button',{name:symbol,exact:true}).tap()
 await vault.getByRole('status').filter({hasText:'Succès symbolique'}).waitFor()
 await aw.locator('#serviceClose').tap()
 await aw.locator('#city-directory').waitFor({state:'visible'})
 assert(await vaultTrigger.evaluate(el=>el===document.activeElement))
 assert.equal(aw.url(),towerUrl)
 assert.equal(accessible.pages().length,pagesBeforeVault)
 await aw.reload({waitUntil:'domcontentloaded'})
 await wait(aw,'#count','1 / 48')
 assert.equal(await aw.locator('#directory .notebook-place').count(),1)
 await aw.locator('#journeySelect').selectOption('crypto')
 await aw.locator('#journeyNext').tap()
 assert.equal(await aw.locator('#accessiblePlace').inputValue(),'wallet')
 await aw.locator('#accessibleVisit').tap()
 await aw.locator('#accessibleQuiz').tap()
 await aw.locator('#questAnswers button').nth(quests.wallet.correct).tap()
 await wait(aw,'#questFeedback','100 XP')
 await aw.locator('#closePortal').tap()
 await aw.reload({waitUntil:'domcontentloaded'})
 await wait(aw,'#renderStatus','WebGL indisponible')
 await wait(aw,'#journeyProgress','NFT Factory')
 assert.equal(await aw.locator('#accessiblePlace').inputValue(),'nft-factory')
 assert.equal(await aw.locator('#directory .notebook-place').count(),2)
 await accessible.close()
 console.log('PASS progressive notebook, accessible visit, journal archive and xVault mission return with focus')
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 await mobile.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const m=await mobile.newPage();await m.goto(origin+'/create/studio/',{waitUntil:'domcontentloaded'})
 await m.locator('.xa-creator-studio').waitFor({timeout:30000})
 assert.equal(await m.locator('.xa-spatial-frame').count(),0)
 await m.locator('.xa-spatial-actions button').click()
 await m.frameLocator('.xa-spatial-frame').locator('#world').waitFor()
 assert(new URL(m.url()).searchParams.get('world')==='3d')
 // Fresh guest: approaching the museum does not unlock it; entering via the
 // street does. Exercise the real read-only module and focus return on touch.
 const museumDoor=buildings.find(b=>b.id==='museum').door
 await m.addInitScript(door=>{
  if(window.top!==window||sessionStorage.getItem('notebook-street-fixture'))return;
  sessionStorage.setItem('notebook-street-fixture','1');
  localStorage.removeItem('culture-city-progress-v1');
  localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:door,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}));
 },museumDoor)
 await m.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
 await wait(m,'#renderStatus','Ville 3D locale');await enableExtendedControls(m);
 await m.locator('#menuToggle').tap()
 await wait(m,'#count','0 / 48')
 await separatedFromScene(m,'#city-directory')
 assert.equal(await m.locator('#directory li').count(),0)
 await m.locator('#menuClose').tap()
 await m.locator('#muralOpen').tap()
 await m.locator('#artEditor').waitFor({state:'visible'})
 assert.equal(await m.locator('#directory li').count(),0)
 assert(await m.locator('#moduleLink').isHidden())
 await m.locator('#closePortal').tap()
 await m.locator('#portal').waitFor({state:'hidden'})
 await m.locator('#enter').tap()
 await wait(m,'#mode','Couloir des galeries')
 const museumUrl=m.url()
 await m.locator('#menuToggle').tap()
 await wait(m,'#count','1 / 48')
 const museumEntry=m.locator('#notebook-museum')
 assert.equal(await m.locator('#directory li .notebook-place').count(),1)
 await museumEntry.tap()
 await m.frameLocator('#serviceFrame').locator('[data-immersive="true"]').waitFor({timeout:40000})
 await m.locator('#serviceClose').tap()
 await m.locator('#city-directory').waitFor({state:'visible'})
 assert(await museumEntry.evaluate(el=>el===document.activeElement))
 assert.equal(m.url(),museumUrl)
 await m.reload({waitUntil:'domcontentloaded'})
 await wait(m,'#renderStatus','Ville 3D locale');await enableExtendedControls(m);
 await m.locator('#menuToggle').tap()
 await wait(m,'#count','1 / 48')
 await m.locator('#journeySelect').selectOption('finance')
 await wait(m,'#journeyProgress','Observatoire du marché')
 await m.locator('#journeyNext').tap()
 await m.locator('#city-directory').waitFor({state:'hidden'})
 assert.equal(m.url(),museumUrl)
 await wait(m,'#navigationCue','après la sortie : Observatoire du marché')
 await wait(m,'#navigationCue','Sortie vers la rue')
 await m.locator('#map[data-exit-guide="street"]').waitFor({state:'attached'})
 assert(Number(await m.locator('#map').getAttribute('data-exit-guide-points'))>=2)
 assert.equal(m.url(),museumUrl)
 console.log('PASS external destination keeps the player inside and displays a physical exit route')
 console.log('PASS touch: direct museum entry, separate mural, service returns to the same place and focus, reload persists')
 await m.goto(origin+'/game/?place=market',{waitUntil:'domcontentloaded'})
 await wait(m,'#renderStatus','Ville 3D locale');
 assert.equal(await m.locator('#cityHudExtraActions').getAttribute('aria-pressed'),'false','compact HUD is default');
 const mobileErrors=[];m.on('pageerror',e=>mobileErrors.push(e.message))
 const joystick=m.locator('#moveJoystick')
 for(const width of [320,390,430]){
  await m.setViewportSize({width,height:844})
  assert.equal(await m.locator('.play-more').getAttribute('open'),null)
  assert.equal(await m.locator('.play-help').getAttribute('open'),null)
  assert.deepEqual(await m.locator('.play-core button').evaluateAll(nodes=>nodes.map(node=>node.id)),['vehicle','electricFlightAction','flightTrialAction','brake','jumpAction','eagleAction','leaveBuilding','talk','enter','galleryWorkshop','cityCommerce','stadiumAction','parcelOfferButton','muralOpen']);assert.equal(await m.locator('#cityHudTools #leaveBuilding').count(),0,'actual compact exit is direct, not hidden in tools');assert.equal(await m.locator('.play-core #leaveBuilding').count(),1);assert.equal(await m.locator('#leaveBuilding').count(),1);assert(await m.locator('#leaveBuilding').isVisible(),'actual direct compact exit must be visible')
  assert(await m.locator('#electricFlightAction').isHidden(),'flight control cannot occupy the touch row indoors')
  assert(await m.locator('#flightTrialAction').isHidden(),'flight trial cannot occupy the touch row indoors')
  assert.equal(await m.locator('.play-primary .pad').count(),0)
  const stickBox=await joystick.boundingBox()
  assert(stickBox&&stickBox.width>=88&&Math.abs(stickBox.width-stickBox.height)<=1,'compact joystick must be a comfortable circular 88px touch target')
  for(const control of await m.locator('.play-primary button:visible').all()){
   const rect=await control.boundingBox();assert(rect&&rect.height>=44&&rect.width>=44,'touch target below 44px')
  }
  const brand=m.locator('.city-hud-brand img')
  assert(await brand.evaluate(img=>img.complete&&img.naturalWidth>0),'X Dimension failed to load at '+width)
  const markRect=await brand.boundingBox(),sceneRect=await m.locator('.stage').boundingBox()
  assert(markRect&&sceneRect&&markRect.y+markRect.height<=sceneRect.y,'X Dimension covers the scene at '+width)
  const overlay=await m.locator('#city-play').evaluate(el=>el.classList.contains('compact-controls-overlay'))
  if(overlay){
   // The intentional translucent touch overlay must stay in the lower-left,
   // not intercept the central camera or overlap other controls / minimap.
   const within=(a,b)=>a.x>=b.x-1&&a.y>=b.y-1&&a.x+a.width<=b.x+b.width+1&&a.y+a.height<=b.y+b.height+1
   const overlap=(a,b)=>a.x<b.x+b.width-1&&b.x<a.x+a.width-1&&a.y<b.y+b.height-1&&b.y<a.y+a.height-1
   assert(within(stickBox,sceneRect)&&stickBox.x+stickBox.width<=sceneRect.x+sceneRect.width*.48&&stickBox.y+stickBox.height>=sceneRect.y+sceneRect.height-16,'joystick not safely in lower-left scene corner at '+width)
   const miniBox=await m.locator('#miniMapPanel').boundingBox()
   if(miniBox)assert(!overlap(stickBox,miniBox),'joystick covers minimap at '+width)
   for(const action of await m.locator('.play-primary button:visible').all()){
    const rect=await action.boundingBox();assert(rect&&within(rect,sceneRect)&&!overlap(stickBox,rect),'action overlaps joystick or leaves scene at '+width)
    if(miniBox)assert(!overlap(rect,miniBox),'action covers minimap at '+width)
   }
   assert(await m.locator('#world').evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.45)===el}),'central camera touch is blocked at '+width)
  }else assert(stickBox.y>=sceneRect.y+sceneRect.height-1,'docked joystick covers the scene at '+width)
  assert(await m.locator('body').evaluate(el=>el.scrollWidth<=innerWidth+2),'mobile HUD overflow '+width)
 }
 await enableExtendedControls(m);
 assert(await m.locator('#leaveBuilding').isVisible(),'actual exit restored in extended mode');const expandedStick=await joystick.boundingBox();assert(expandedStick&&expandedStick.width>=100&&Math.abs(expandedStick.width-expandedStick.height)<=1,'extended joystick remains a 100px circle');
 for(const [width,height] of [[320,650],[390,690],[430,844],[760,400]]){
  await m.setViewportSize({width,height})
  await m.locator('.play-more > summary').tap()
  await separatedFromScene(m,'.play-more')
  assert(await m.locator('#qualityMode').isVisible())
  assert(await m.locator('#trafficMode').isVisible())
  assert(await m.locator('#skyMode').isVisible())
  await m.locator('.play-more > summary').tap()
 }
 await m.setViewportSize({width:390,height:844})
 await m.locator('.play-more > summary').tap()
 await m.locator('#zoomIn').tap();await wait(m,'#cameraStatus','117 %')
 await m.locator('#zoomOut').tap();await wait(m,'#cameraStatus','100 %')
 await m.locator('.play-more > summary').tap()
 await m.locator('.play-help > summary').tap()
 assert(await m.locator('.play-help p').isVisible())
 await m.locator('.play-help > summary').tap()
 assert(!await m.locator('.play-help p').isVisible())
 console.log('PASS compact mobile HUD at 320/390/430px, docked options never cover the scene, working touch zoom')

 const touch=await mobile.newCDPSession(m)
 async function startJoystick(horizontal,vertical){
  await joystick.scrollIntoViewIfNeeded()
  const rect=await joystick.boundingBox()
  assert(rect)
  const center={x:rect.x+rect.width/2,y:rect.y+rect.height/2}
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]})
  const dragged={x:center.x+rect.width*horizontal,y:center.y+rect.height*vertical}
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[dragged]})
  assert(await joystick.evaluate(el=>el.classList.contains('joystick-active')))
 }
 async function endJoystick(type){
  await touch.send('Input.dispatchTouchEvent',{type,touchPoints:[]})
  assert(await joystick.evaluate(el=>{
   const thumb=el.querySelector('.joystick-thumb')
   return !el.classList.contains('joystick-active')&&thumb.style.getPropertyValue('--joystick-x')==='0px'&&thumb.style.getPropertyValue('--joystick-z')==='0px'
  }),'joystick must return to center')
 }
 let terminalTouch=false;
 await approachTerminal(m,m,roomFor(buildings.find(b=>b.id==='market'),'hall'),{focus:false,drive:async ({x,z})=>{
  if(!x&&!z){if(terminalTouch){await endJoystick('touchEnd');terminalTouch=false}return;}
  if(!terminalTouch){await startJoystick(x*.44,z*.44);terminalTouch=true;return}
  const rect=await joystick.boundingBox();assert(rect)
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rect.x+rect.width/2+x*.44*rect.width,y:rect.y+rect.height/2+z*.44*rect.height}]})
 }});
 await m.locator('#enter').tap();await m.locator('#serviceOpen').tap()
 await m.locator('#serviceDialog').waitFor({state:'visible'})
 await m.locator('#serviceClose').click()
 await m.locator('#serviceDialog').waitFor({state:'hidden'})

 await m.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
 await wait(m,'#renderStatus','Ville 3D locale');await enableExtendedControls(m);

 await m.locator('.play-more > summary').tap()
 await m.locator('#reset').tap()
 assert.equal(await m.locator('.play-more').getAttribute('open'),null)
 await m.locator('#vehicle').tap()
 await wait(m,'#mode','Véhicule · 0 km/h')
 await wait(m,'#brake','Frein')
 const electricControl=m.locator('#electricFlightAction');await electricControl.waitFor({state:'visible'})
 const electricRect=await electricControl.boundingBox();assert(electricRect&&electricRect.width>=44&&electricRect.height>=44,'electric flight touch target below 44px')
 await startJoystick(.25,-.55)
 try{await wait(m,'#mode',/Véhicule · [1-9]\d* km\/h/)}finally{await endJoystick('touchCancel')}
 await wait(m,'#mode','Véhicule · 0 km/h')
 await m.locator('.play-more > summary').tap();await m.locator('#qualityMode').selectOption('performance');await wait(m,'#qualityStatus','65 %');
 await m.locator('#world[data-hero-vehicles="0"]').waitFor({state:'attached',timeout:30000});
 await m.locator('#qualityMode').selectOption('quality');await wait(m,'#qualityStatus','100 %');
 await m.locator('#world[data-hero-vehicles="1"]').waitFor({state:'attached',timeout:30000});
 assert.equal(await m.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0);
 await m.locator('#world').screenshot({path:'vehicle-review-mobile.png'});
 await m.locator('#qualityMode').selectOption('auto');await m.locator('.play-more > summary').tap();
 console.log('PASS actual touch driving hero LOD on mobile, quality explicit and performance unchanged');
 assert.deepEqual(mobileErrors,[])
 console.log('PASS touch joystick moves the player, accelerates the car and recenters after release and cancellation')
 await mobile.close()
 await checkStadiumGates(browser,origin)
 }
 // Keep the all/core/core-services command exhaustive. CI launches independent
 // discovery, native Book, and remaining service shards in fresh Chromium processes.
 const fullServices=['all','core','core-services'].includes(scenario)
 if(fullServices||scenario==='core-services-discovery'){
 await checkWaterMemoryStreet(browser,origin)
 // The public build shows unavailable panels without contacting a price provider.
 const markets=await browser.newContext({viewport:{width:1280,height:900}})
 const externalMarketRequests=[]
 const worldCoverageUrl='https://xartists-access-api.onrender.com/v1/public/world-coverage'
 const coverageSource={name:'GDELT',url:'https://www.gdeltproject.org/'}
 const freshItems=[{code:'all',count:12},{code:'statement',count:2},{code:'cooperation',count:3},{code:'conflict',count:4}]
 let worldCoverageCalls=0,staleWorldCoverage=false
 await markets.route('**/*',route=>{
  const url=route.request().url()
  if(url.startsWith(origin+'/'))return route.continue()
  if(url===worldCoverageUrl&&route.request().method()==='GET'){
   worldCoverageCalls++
   const observedAt=new Date(Date.now()-(staleWorldCoverage?60:1)*60_000).toISOString()
   return route.fulfill({json:{status:'live',source:coverageSource,observedAt,items:freshItems},
    headers:{'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store'}})
  }
  externalMarketRequests.push(url)
  return route.abort()
 })
 const marketPage=await markets.newPage(),marketErrors=[]
 marketPage.on('pageerror',e=>marketErrors.push(e.message))
 marketPage.on('console',m=>{if(m.type()==='error'&&m.text().includes('Content Security Policy'))marketErrors.push(m.text())})
 await marketPage.goto(origin+'/game/?place=trading',{waitUntil:'domcontentloaded'})
 await wait(marketPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(marketPage);
 // Navigation can consume more than one 9s tick on software WebGL.
 // Pause the currently visible item, then verify every category below.
 const coverageCycle=['12 événements recensés dans les médias','2 déclarations recensées','3 événements de coopération recensés','4 événements de conflit recensés'];
 await wait(marketPage,'#worldCoverageLine',/\S/)
 assert.equal(await marketPage.locator('#worldCoverage a').getAttribute('href'),coverageSource.url)
 await marketPage.locator('#worldCoveragePause').click()
 assert.equal(await marketPage.locator('#worldCoveragePause').getAttribute('aria-pressed'),'true')
 // The genuine nine-second ticker may advance during slow software frames
 // before Pause is accepted. Read its actual paused category and use the real
 // Next control, checking every cyclic successor, to return to the first item.
 const currentCoverage=()=>marketPage.locator('#worldCoverageLine').innerText();
 let coverageText=await currentCoverage(),coverageIndex=coverageCycle.findIndex(text=>coverageText.startsWith(text));assert(coverageIndex>=0,'actual paused ticker category '+coverageText);
 for(let hops=0;coverageIndex!==0&&hops<3;hops++){const expected=(coverageIndex+1)%coverageCycle.length;await marketPage.locator('#worldCoverageNext').click();await wait(marketPage,'#worldCoverageLine',coverageCycle[expected]);coverageText=await currentCoverage();assert(coverageText.startsWith(coverageCycle[expected]));assert.equal(await marketPage.locator('#worldCoveragePause').getAttribute('aria-pressed'),'true');coverageIndex=expected;}
 assert.equal(coverageIndex,0,'paused real ticker returned to first category within three steps');
 await marketPage.locator('#worldCoverageNext').click()
 await wait(marketPage,'#worldCoverageLine','2 déclarations recensées');assert((await currentCoverage()).startsWith(coverageCycle[1]));
 for(const i of [2,3,0,1]){
  await marketPage.locator('#worldCoverageNext').click();
  await wait(marketPage,'#worldCoverageLine',coverageCycle[i]);
  assert((await currentCoverage()).startsWith(coverageCycle[i]));
  assert.equal(await marketPage.locator('#worldCoveragePause').getAttribute('aria-pressed'),'true');
 }
 assert.equal(worldCoverageCalls,1)
 await marketPage.locator('#market-info summary').click()
 await wait(marketPage,'#market-readout','MEX : indisponible')
 assert.deepEqual(externalMarketRequests,[])
 assert.equal(await marketPage.locator('#marketRefresh').count(),0)
 await wait(marketPage,'#market-info','Les cotations ne sont pas activées.')
 await marketPage.locator('#market-info summary').click()
 await marketPage.locator('#market-info summary').click()
 await wait(marketPage,'#market-readout','MEX : indisponible')
 assert.deepEqual(externalMarketRequests,[])
 staleWorldCoverage=true
 const staleResponse=marketPage.waitForResponse(worldCoverageUrl)
 await marketPage.reload({waitUntil:'domcontentloaded'})
 await staleResponse
 await marketPage.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 assert.equal(await marketPage.locator('#worldCoverage').isVisible(),false)
 assert.equal(worldCoverageCalls,2)
 assert.deepEqual(externalMarketRequests,[])
 assert.deepEqual(marketErrors,[])
 await markets.close()
 console.log('PASS market screens make zero provider requests; attributed news can pause and hides stale data')
 // Exercise the real read-only contract verifier against deterministic fixtures.
 // No live provider or signed transaction is contacted by this test.
 const reader=await fetch(origin+'/game/verified-marketplace.mjs').then(r=>{assert(r.ok);return r.text()})
 assert.equal(reader,await readFile(new URL('../src/lib/verifiedMarketplaceBuy.mjs',import.meta.url),'utf8'))
 const artContext=await browser.newContext({viewport:{width:1440,height:1000}})
 const artCalls=[],artErrors=[];let multiArtFixture=false
 const contract='erd1qqqqqqqqqqqqqpgqx0araa285cdepdsfe8s23mer30r3dh9lvhxqq8txmm'
 const uint=(n,size)=>{const b=Buffer.alloc(size);let v=BigInt(n);for(let i=size-1;i>=0;i--){b[i]=Number(v&255n);v>>=8n}return b}
 const token='ART-abcdef',identifier=token+'-01',t=Buffer.from(token),price=uint('250000000000000001',8)
 const listing=Buffer.concat([Buffer.alloc(32,1),uint(t.length,4),t,uint(1,8),uint(price.length,4),price,uint(200,2),Buffer.alloc(32),uint(1,1)]).toString('base64')
 const fixtureId=n=>token+'-'+n.toString(16).padStart(2,'0')
 const fixtureListing=n=>Buffer.concat([Buffer.alloc(32,1),uint(t.length,4),t,uint(n,8),uint(price.length,4),price,uint(200,2),Buffer.alloc(32),uint(1,1)]).toString('base64')
 const fixtureRows=()=>Array.from({length:multiArtFixture?6:1},(_,i)=>i+1)
 const media='https://media.multiversx.com/nfts/asset/test-art'
 await artContext.route('**/*',route=>{
  const req=route.request(),url=req.url();if(url.startsWith(origin+'/'))return route.continue()
  artCalls.push({url,method:req.method()})
  const json=value=>route.fulfill({status:200,headers:{'access-control-allow-origin':'*'},json:value})
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type'}})
  if(url===media){assert.equal(req.method(),'GET');return route.fulfill({status:200,contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==','base64')})}
  if(url==='https://api.multiversx.com/accounts/'+contract)return json({address:contract,codeHash:'8TTszCmNyPZXjrzQ/fSKXX8+QzW7wFtCfdmiKsZBgFc=',isPayable:true,code:'abcd'})
  if(url==='https://api.multiversx.com/accounts/'+contract+'/nfts?size=100')return json(fixtureRows().map(n=>({identifier:fixtureId(n),collection:token,balance:'1',nonce:n,name:'Œuvre vérifiée de test '+n,media:[{url:media}]})))
  if(url.startsWith('https://api.multiversx.com/accounts/'+contract+'/transactions?function=listNft'))return json(fixtureRows().map(n=>({status:'success',function:'listNft',sender:'erd1'+'q'.repeat(58),logs:{events:[{address:contract,identifier:'listNft',topics:['bGlzdA==',uint(n,8).toString('base64'),Buffer.alloc(32).toString('base64')]}]}})))
  if(url==='https://gateway.multiversx.com/vm-values/query'||url==='https://api.multiversx.com/query'){
   assert.equal(req.method(),'POST');const body=req.postDataJSON();assert.equal(body.scAddress,contract);assert(['isPaused','getFeeBps','getListing'].includes(body.funcName))
   const data=body.funcName==='isPaused'?['']:body.funcName==='getFeeBps'?['ZA==']:[multiArtFixture?fixtureListing(Number.parseInt(body.args[0],16)):listing]
   return json(url.includes('gateway.')?{code:'successful',data:{data:{ReturnCode:0,ReturnData:data}}}:{returnCode:0,returnData:data})
  }
  return route.abort()
 })
 const artPage=await artContext.newPage();artPage.on('pageerror',e=>artErrors.push(e.message))
 await artPage.goto(origin+'/game/?place=market',{waitUntil:'domcontentloaded'})
 await wait(artPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(artPage);
 await artPage.locator('#artWallButton').click()
 await wait(artPage,'#artWallStatus','1 annonce vérifiée')
 await wait(artPage,'#artWallItems','0.250000000000000001 EGLD')
 assert.equal(await artPage.locator('#artWallItems a[href^="https://explorer.multiversx.com/"]').getAttribute('href'),'https://explorer.multiversx.com/nfts/'+identifier)
 assert(artCalls.some(x=>x.url===media))
 assert(artCalls.filter(x=>x.method==='POST').every(x=>x.url.endsWith('/query')))
 const offer=artPage.locator('#artWallItems a[href^="/marketplace/"]')
 const href=new URL(await offer.getAttribute('href'),origin)
 assert.equal(href.searchParams.get('view'),'page')
 assert.equal(href.searchParams.get('network'),'multiversx')
 assert.match(href.searchParams.get('cityListing'),/^[1-9]\d*\.ART-abcdef-01$/)
 assert.equal(href.hash,'#xa-market-live-shelf')
 assert.equal(await offer.getAttribute('target'),'_blank')
 const budget=artPage.locator('#artBudget')
 await budget.fill('0,25')
 await wait(artPage,'#artWallStatus','Aucune œuvre dans ce budget')
 assert.equal(await offer.count(),0)
 await budget.fill('0,250000000000000001')
 await wait(artPage,'#artWallStatus','1 / 1 dans le budget')
 await wait(artPage,'#artWallItems','0.250000000000000001 EGLD')
 assert.equal(await offer.count(),1)
 await budget.fill('1e3')
 await wait(artPage,'#artWallStatus','Montant invalide')
 assert.equal(await budget.getAttribute('aria-invalid'),'true')
 assert.equal(await offer.count(),0)
 await artPage.locator('#artBudgetReset').click()
 await wait(artPage,'#artWallStatus','1 annonce vérifiée')
 assert.equal(await budget.getAttribute('aria-invalid'),'false')
 assert.equal(await offer.count(),1)
 await artPage.locator('#artWallClose').click()
 for(const id of ['museum','maison','gallery-builder','collective-gallery']){
  await artPage.goto(origin+'/game/?place='+id,{waitUntil:'domcontentloaded'})
  await wait(artPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(artPage);
  await artPage.locator('#artWallButton').click()
  await wait(artPage,'#artWallStatus','1 annonce vérifiée')
  await wait(artPage,'#artWallItems','0.250000000000000001 EGLD')
  await artPage.locator('#artWallClose').click()
  assert.equal(await artPage.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0)
 }
 await artPage.goto(origin+'/game/#cityMarket',{waitUntil:'domcontentloaded'})
 await wait(artPage,'#renderStatus','Ville 3D locale');
 // This direct link opens the real modal immediately. Keep its original
 // Escape/focus proof without clicking a background HUD control first.
 await artPage.locator('#artWallDialog').waitFor({state:'visible'})
 await wait(artPage,'#artWallStatus','1 annonce vérifiée')
 await wait(artPage,'#artWallItems','0.250000000000000001 EGLD')
 await artPage.keyboard.press('Escape')
 await artPage.locator('#artWallDialog').waitFor({state:'hidden'})
 // Native dialog close dispatches its close handler asynchronously after hiding.
 await artPage.locator('#cityMarket:focus').waitFor({state:'attached',timeout:20000})
 assert.equal(await artPage.locator('#cityMarket').evaluate(el=>el===document.activeElement),true)
 assert.deepEqual(artErrors,[])
 assert(artCalls.filter(x=>x.method==='POST').every(x=>x.url.endsWith('/query')))
 // Separate synthetic six-listing fixture tests pagination, not actual mainnet stock.
 multiArtFixture=true
 await artPage.goto(origin+'/game/?place=market',{waitUntil:'domcontentloaded'})
 await wait(artPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(artPage);
 await artPage.locator('#artWallButton').click()
 await wait(artPage,'#artWallStatus','6 annonces vérifiées')
 await wait(artPage,'#artWallPage','Page 1 / 2')
 assert.equal(await artPage.locator('#artWallItems article').count(),4)
 assert.equal(await artPage.locator('#artWallItems').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2)
 const offerColors=await artPage.locator('#artWallItems a[href^="/marketplace/"]').first().evaluate(e=>({fg:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor}))
 assert.deepEqual(offerColors,{fg:'rgb(23, 19, 13)',bg:'rgb(201, 174, 126)'})
 assert((await artPage.locator('#artWallPrev').boundingBox()).y<(await artPage.locator('#artWallItems').boundingBox()).y)
 assert(await artPage.locator('#artWallPrev').isDisabled())
 await artPage.locator('#artWallNext').click()
 await wait(artPage,'#artWallPage','Page 2 / 2')
 assert.equal(await artPage.locator('#artWallItems article').count(),2)
 const nextOffers=await artPage.locator('#artWallItems a[href^="/marketplace/"]').evaluateAll(links=>links.map(a=>new URL(a.href).searchParams.get('cityListing')))
 assert.deepEqual(nextOffers,['5.ART-abcdef-05','6.ART-abcdef-06'])
 assert(await artPage.locator('#artWallNext').isDisabled())
 await artPage.locator('#artWallPrev').click()
 await wait(artPage,'#artWallPage','Page 1 / 2')
 await artPage.setViewportSize({width:390,height:844})
 assert.equal(await artPage.locator('#artWallItems').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1)
 await artPage.locator('#artBudget').fill('0,25')
 await wait(artPage,'#artWallPage','Aucune page')
 assert.equal(await artPage.locator('#artWallItems article').count(),0)
 assert.deepEqual(artErrors,[])
 assert(artCalls.filter(x=>x.method==='POST').every(x=>x.url.endsWith('/query')))
 await artContext.close()
 console.log('PASS verified art-wall listing, exact EGLD price and budget, notebook route, real shared verifier and read-only requests')
 const gardenContext=await browser.newContext({viewport:{width:1440,height:1000}})
 await gardenContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const gardenPage=await gardenContext.newPage(),gardenErrors=[],site=gardenSites[0];gardenPage.on('pageerror',e=>gardenErrors.push(e.message))
 await gardenPage.addInitScript(p=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:p,car:{x:5,z:0,speed:0,heading:0},yaw:0})),site.approach)
 await gardenPage.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
 await wait(gardenPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(gardenPage);await wait(gardenPage,'#near',site.name)
 await gardenPage.locator('#enter').click();await gardenPage.locator('#portal').waitFor({state:'visible'})
 await wait(gardenPage,'#buildingName',site.name)
 assert.equal(await gardenPage.locator('#moduleLink').getAttribute('href'),buildings.find(b=>b.id===site.service).path+'/?view=page')
 assert(await gardenPage.locator('#visitInterior').isHidden())
 await gardenPage.locator('#closePortal').click()
 assert.deepEqual(gardenErrors,[]);await gardenContext.close()
 console.log('PASS accessible garden kiosk links to the existing service without a transaction')
 }
 if(fullServices||scenario==='core-services-book'||scenario==='core-services-rest'){
 const shopContext=await browser.newContext({viewport:{width:1440,height:1000}})
 try{
  await shopContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
  for(const [i,shop] of shoppingSites.entries()){
   // Filter by authoritative site identity, retaining the original index/threshold
   // and every assertion (including the genuine native exit click).
   if(scenario==='core-services-book'&&shop.id!=='book-hall'||scenario==='core-services-rest'&&shop.id==='book-hall')continue;
   const page=await shopContext.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
   const spawn=i===0?{x:shop.x,z:shop.z+shop.depth/2+1.5}:shop.door
   await page.addInitScript(p=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:p,car:{x:5,z:0,speed:0,heading:0},yaw:0})),spawn)
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
   await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);await wait(page,'#near',shop.name)
   if(i===0){
    await page.locator('#menuToggle').click()
    await page.locator('#cityShops summary').click()
    assert.equal(await page.locator('#shopChoice option').count(),16)
    await page.locator('#shopChoice').selectOption(shop.id)
    await page.locator('#shopGuide').click()
    assert((await page.locator('#waypoint').textContent()).includes(shop.name))
    assert(await page.locator('#city-directory').isHidden())
   }
   if(i===0){
    const threshold=shop.z+shop.depth/2+.92
    const frameBudget=await sampleSoftwareFrameBudget(page)
    await walkShopThreshold(page,spawn.z-threshold,frameBudget)
   }
   else await page.locator('#enter').click()
   if(shop.id==='book-hall'){
    // Native Book intentionally replaces the generic HUD. The physical walking
    // threshold above must mount the actual rendered room, not a legacy fallback.
    await wait(page,'#premiumTitle','LIBRAIRIE HORIZON')
    await page.locator('#premiumBookshopCanvas[data-three-revision="170"]').waitFor({state:'visible',timeout:20000})
    const native=await page.locator('#premiumBookshopCanvas').evaluate(c=>{const gl=c.getContext('webgl2');return {renderer:!!gl,lost:gl?.isContextLost(),error:gl?.getError(),triangles:Number(c.dataset.triangles),actor:c.dataset.actorState}})
    assert(native.renderer&&!native.lost&&native.error===0&&native.triangles>0&&native.actor==='verified-textured-rig','Native Book render: '+JSON.stringify(native))
    assert.equal(await page.locator('#world').getAttribute('data-premium-room'),'book-hall')
    assert.equal(await page.locator('#world').getAttribute('data-camera-mode'),'eyes')
    assert(await page.locator('#mode').isHidden())
    assert(await page.locator('#district').isHidden())
    assert(await page.locator('#leaveBuilding').isHidden())
    await wait(page,'#premiumCount','0/3')
    // Plan reveals the same canonical map without invoking hidden generic HUD.
    await page.locator('#premiumMapToggle').click()
    assert.equal(await page.locator('#premiumMapToggle').getAttribute('aria-expanded'),'true')
    await page.locator('#miniMapPanel').waitFor({state:'visible'})
    await page.locator('#miniMap').waitFor({state:'visible'})
    assert.equal(await page.locator('#miniMapPanel').evaluate(e=>e.parentElement.className),'stage')
    assert.equal(await page.locator('#miniMapPanel').count(),1)
    await page.locator('#map[data-local-zone="hall"]').waitFor({state:'attached',timeout:20000})
    const arrival=await page.locator('#map').evaluate(m=>({zone:m.dataset.localZone,x:Number(m.dataset.localX),z:Number(m.dataset.localZ),presentation:m.dataset.presentation}))
    assert.equal(arrival.presentation,'editions:room');assert(Math.abs(arrival.x)<.1&&Math.abs(arrival.z-3.72)<.5,'Book entrance must arrive in its physical hall: '+JSON.stringify(arrival))
    await page.locator('#premiumMapToggle').click()
    assert.equal(await page.locator('#premiumMapToggle').getAttribute('aria-expanded'),'false')
    assert(await page.locator('#miniMapPanel').isHidden())
   }else if(shop.id==='stage-hall'){
    // The existing Forum now occupies the rear wing of the Galerie des Horizons.
    // Its entrance opens onto the atrium, not the old generic boutique HUD.
    await wait(page,'#district','Galerie des Horizons');await wait(page,'#mode','RDC · Atrium marchand')
    assert.equal(await page.locator('#district').textContent(),'Galerie des Horizons')
    assert.equal(await page.locator('#mode').textContent(),'RDC · Atrium marchand')
    // HUD and both maps must reflect the accepted position even before the next WebGL frame.
    await page.locator('#map[data-local-zone="hall"]').waitFor({state:'attached',timeout:20000})
    const arrival=await page.locator('#map').evaluate(m=>({zone:m.dataset.localZone,x:Number(m.dataset.localX),z:Number(m.dataset.localZ)}))
    assert.equal(arrival.zone,'hall');assert(Math.abs(arrival.x)<.1&&Math.abs(arrival.z-15.8)<.1,'Mall entrance must arrive in its physical atrium: '+JSON.stringify(arrival))
   }else{await wait(page,'#district',shop.name);await wait(page,'#mode','Intérieur')}
   const exitControl=shop.id==='book-hall'?'#premiumEmergencyExit':'#leaveBuilding'
   assert(await page.locator(exitControl).isVisible())
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0)
   await page.locator(exitControl).click()
   await wait(page,'#near',shop.name);
   if(shop.id==='book-hall'){
    await page.locator('#premiumBookshopCanvas').waitFor({state:'detached'})
    await page.locator('#premiumBookshopHud').waitFor({state:'detached'})
    assert.equal(await page.locator('body').getAttribute('data-premium-bookshop'),null)
    assert.equal(await page.locator('#map').getAttribute('data-local-zone'),null)
    assert.equal(await page.locator('#map').getAttribute('data-presentation'),'street')
    assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0)
    const position=await page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-checkpoint-v1')).player)
    assert(Math.abs(position.x-shop.door.x)<.1&&Math.abs(position.z-shop.door.z)<.1,'Book exit must restore the physical shop doorway: '+JSON.stringify(position))
    console.log('PASS native Book walk-in, real WebGL2 renderer, local Plan, visible exit and physical street restoration')
   }
   if(shop.id==='stage-hall'){
    assert.equal(await page.locator('#map').getAttribute('data-local-zone'),null,'Leaving the atrium must clear its local coordinates');
    assert.equal(await page.locator('#map').getAttribute('data-presentation'),'street');
    assert.equal(await page.locator('#miniMapPanel').isVisible(),true);
   }
   assert.deepEqual(errors,[]);await page.close()
  }
 }finally{await shopContext.close()}
 console.log(fullServices?'PASS four walk-in shops, walking threshold, return to street and WebGL':scenario==='core-services-book'?'PASS native Book walk-in shop, walking threshold, return to street and WebGL':'PASS three other walk-in shops, return to street and WebGL')
 }
 if(fullServices||scenario==='core-services-rest'){
 const retailContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 try{
  await retailContext.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
  for(const id of ['art-bookshop','community-stage']){
   const shop=gardenShops.find(s=>s.shopId===id),retailPage=await retailContext.newPage(),retailErrors=[]
   retailPage.on('pageerror',e=>retailErrors.push(e.message))
   await retailPage.addInitScript(p=>localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:p,car:{x:5,z:0,speed:0,heading:0},yaw:0})),shop.approach)
   await retailPage.goto(origin+'/game/',{waitUntil:'domcontentloaded'})
   await wait(retailPage,'#renderStatus','Ville 3D locale');await enableExtendedControls(retailPage);
   await wait(retailPage,'#near',shop.name)
   await retailPage.locator('#enter').tap()
   await wait(retailPage,'#buildingName',shop.name)
   assert.equal(await retailPage.locator('#moduleLink').getAttribute('href'),buildings.find(b=>b.id===shop.service).path+'/?view=page')
   assert(await retailPage.locator('#serviceOpen').isVisible())
   assert(await retailPage.locator('#visitInterior').isHidden())
   await retailPage.locator('#closePortal').tap()
   assert.equal(await retailPage.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()??-1),0)
   assert.deepEqual(retailErrors,[])
   await retailPage.close()
  }
 }finally{await retailContext.close()}
 console.log('PASS two new mobile storefronts, correct services, collision-compatible geometry and no transaction')
 console.log('PASS service storefront fixtures')
 await checkStreetInformation(browser,origin)
 await checkInteriorInformation(browser,origin)
 await checkStreetPolish(browser,origin)
 await checkGameTerminalQuotes(browser,origin)
 await checkGameImpacts(browser,origin)
 await checkGameObservation(browser,origin)
 await checkGameMarketEntry(browser,origin)
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
