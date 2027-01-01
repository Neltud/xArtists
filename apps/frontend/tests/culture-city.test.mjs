import {Window} from 'happy-dom';
import {mountMobileControls} from '../public/game/city-mobile-controls.mjs';
import {addActivityFurniture,activityFurnitureControl,activityFurnitureMotion} from '../public/game/city-activity-furniture.mjs';
import {completeLearningRoutes,routeFromPage} from '../public/game/city-orientation.mjs';
import {mountGameLocale,localizeGameHref} from '../public/game/city-locale.mjs';
import {applyCityChrome,chromeText,setChromeText,chromeDirection,localizedIndoorCue} from '../public/game/city-chrome-locale.mjs';
import {surfaceLabel,setSurface,originalSurface,electricNoticeSurface,applySurfaceLocale} from '../public/game/city-hud-surface-locale.mjs';
import {createMuseumSession} from '../public/game/city-museum-session.mjs';
import * as wallTerminal from '../public/game/city-wall-terminal.mjs';
import * as exteriorSignage from '../public/game/city-exterior-signage.mjs';
import * as mall from '../public/game/city-mall.mjs';
import * as library from '../public/game/city-library.mjs';
import * as museumPremium from '../public/game/city-museum-premium.mjs';
import * as marketplaceHall from '../public/game/city-marketplace-hall.mjs';
import * as gameEquipment from '../public/game/city-game-equipment.mjs';
import * as practicePhysics from '../public/game/city-practice-physics.mjs';
import {createArchivesPbrBridge,archivePbrEligible,archiveMeshFrame} from '../public/game/city-archives-pbr-bridge.mjs';
import {addSecretPath} from '../public/game/city-secret-path-geometry.mjs';
import {addOutdoorArtWalk} from '../public/game/city-outdoor-art-geometry.mjs';
import {addHatomArchitecture} from '../public/game/city-hatom-architecture.mjs';
import {immersiveRoomCamera} from '../public/game/city-camera.mjs';
import {addInteriorFloorFinish,usesNewFloorFinish,addInteriorCeiling,ceilingVisible} from '../public/game/city-interior-finishes.mjs';
import {addInnerDoorFrame} from '../public/game/city-inner-doors.mjs';
import * as eagle from "../public/game/city-eagle-flight.mjs";
import * as electric from "../public/game/city-electric-flight.mjs";
import * as flightTrialHelpers from "../public/game/city-flight-trial.mjs";
import {addStreetGatherings} from "../public/game/city-street-gatherings.mjs";
import {addRealRoads,addUrbanDistrictGround} from "../public/game/city-road-detail.mjs";
import {addStadiumPlace,addStadiumGatePlaces} from '../public/game/city-stadium-place.mjs';
import * as gates from '../public/game/city-stadium-gates.mjs';
import {civicLandmarks,civicLandmarkNear} from '../public/game/city-civic-landmarks.mjs';
import {addCivicLandmarks,addParliamentExterior} from '../public/game/city-civic-landmark-geometry.mjs';
import * as streetData from '../public/game/city-street-information.mjs';
import * as streetPolish from '../public/game/city-street-polish.mjs';
import {readAcademyMemory,academyMemoryKey,academyResident} from '../public/game/city-academy-npcs.mjs';
import {createOriginalMusic,originalMusicVenue} from '../public/game/city-original-music.mjs';
import * as interiorInformation from '../public/game/city-interior-information.mjs';
import {moduleGuidance} from '../public/game/city-module-guidance.mjs';
import {addPlacePlaque} from '../public/game/city-place-info.mjs';
import {shoppingSites,addShoppingBuilding} from '../public/game/city-shopping.mjs';
import {signPixels,monumentSignPixels} from '../public/game/city-retail.mjs';
import {plotById} from '../public/game/city-parcels.mjs';
import {readMysteryMemory} from '../public/game/city-ambient-life.mjs';
import {readNeighborhoodMemory,neighborhoodMemoryKey} from '../public/game/city-resident-lore.mjs';
import * as waterMemory from '../public/game/city-water-memory.mjs';
import {addBotanicalCanopies,addEcoSkyline} from '../public/game/city-biosphere.mjs';
import {addMarketEntry} from '../public/game/city-market-entry.mjs';
import {silverMoon,addSilverMoon,addLunarTower,lunarTowerOffsets} from '../public/game/city-silver-moon.mjs';
import * as lunarAccess from '../public/game/city-lunar-access.mjs';
import * as lunarRoomModule from '../public/game/city-lunar-room.mjs';
import {addLunarCauseway} from '../public/game/city-lunar-geometry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {buildRoom,roomSpec,toGltf} from '../public/game/room.mjs';
import {addEntranceFrame,addEntranceLeaves} from '../public/game/city-entrances.mjs';
import {addMuseumArchitecture} from '../public/game/city-museum-architecture.mjs';
import {archiveArchitecture,archiveFrontClosure,archiveFrontVisible,archiveObject} from '../public/game/city-archives.mjs';
import {addMaterialGalleryArchitecture,addMaterialGalleryObject} from '../public/game/city-material-gallery.mjs';
import {appendLabReliefoscope} from '../public/game/city-lab-reliefoscope.mjs';
import {appendEagleMaquette} from '../public/game/city-lab-eagle-maquette.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {addRoomForm,formActive} from '../public/game/city-room-forms.mjs';
import {addRoomWallDesign} from '../public/game/city-interior-design.mjs';
import {artWallFrames} from '../public/game/city-art-wall.mjs';
import {createNeltudExhibition as createLiveNeltudExhibition} from '../public/game/city-neltud-exhibits.mjs';
import {appendSignatureBuilding} from '../public/game/city-signature.mjs';
import {appendSignatureAvatar} from '../public/game/city-signature-rig.mjs';
import * as signatureStairs from '../public/game/city-signature-stairs.mjs';
import {materialColor,scaleMaterial,luxuryProfile,luxuryFinish,addLuxuryFacade,addLuxuryInterior,shadowCasters,urbanLandmarks,addLuxuryLandscape,addFountainEffects,createLuxuryAmbience} from '../public/game/city-luxury.mjs';
import {appendCityAsset,cityAssetForKind,cityAssetScale} from '../public/game/city-assets.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
// The production module uses both spaced and compact single-line ESM imports.
// Strip only static import declarations before constructing the geometry VM;
// exercise real locale initialization against its minimal empty geometry DOM.
function stripGeometryImports(source){
 const result=source.replace(/^import\b[^\r\n]*;[ \t]*(?:\r?\n|$)/gm,'');
 assert(!/^import\b/m.test(result),'unhandled ESM import in geometry fixture');
 return result;
}
function geometryDocument(){
 const nodes=new Map();
 const makeNode=id=>({id,dataset:{},getContext:()=>({}),addEventListener(){},setAttribute(){},matches:()=>false,querySelector:()=>null,prepend(){},before(){}});
 return {documentElement:{dataset:{}},querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>makeNode(''),getElementById(id){if(!nodes.has(id))nodes.set(id,makeNode(id));return nodes.get(id)}};
}

// The stripped engine VM does not inherit ESM bindings or a browser document.
// Instantiate the real exhibition controller with only its three startup DOM
// controls, not a no-op stand-in. Geometry/camera probes never open/sync the
// catalogue; an unexpected network request fails this test fixture.
function createNeltudExhibition(options){
 const nodes=new Map(['neltudPrev','neltudNext','neltudScope'].map(id=>[id,{}]));
 const documentRef={getElementById(id){assert(nodes.has(id),'unexpected exhibition startup DOM '+id);return nodes.get(id)}};
 const result=createLiveNeltudExhibition({...options,documentRef,fetcher(){throw Error('geometry fixture must not fetch catalogue/market')}});
 assert.equal(typeof nodes.get('neltudPrev').onclick,'function');assert.equal(typeof nodes.get('neltudNext').onclick,'function');assert.equal(typeof nodes.get('neltudScope').onchange,'function');
 assert.equal(result.state(),'idle');assert.deepEqual(result.wallRows(),[]);return result;
}

test('game and studio are present in canonical public directory',()=>{
 const game=read('../public/game/arcade.html'),studio=read('../public/game/studio.html');
 assert.match(game,/CULTURE CITY/);assert.match(game,/href="\.\/studio\.html"/);assert.match(studio,/from "\.\/room\.mjs"/);
 assert.match(studio,/non connecté/);assert.match(game,/aucun wallet requis/);
 new Function(game.split('<script>')[1].split('</script>')[0]);
 new Function(studio.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*?;\s*/gm,''));
});
test('room limits and glTF output for all themes and extreme dimensions',()=>{
 assert.deepEqual(roomSpec({width:100,depth:-5,height:NaN,slots:999,theme:'unknown'}),{width:24,depth:6,height:4,theme:'violet',slots:12});
 for(const theme of ['violet','ivory','industrial'])for(const slots of [2,6,12])for(const width of [6,24]){
  const r=buildRoom({theme,slots,width,depth:24,height:7}),g=toGltf(r);
  assert.equal(r.positions.length,r.colors.length);assert.equal(r.positions.length%9,0);
  assert(r.positions.every(Number.isFinite));assert(r.colors.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  assert.equal(g.accessors[0].count,r.positions.length/3);
  assert.equal(Buffer.from(g.buffers[0].uri.split(',')[1],'base64').length,g.buffers[0].byteLength);
  assert.equal(g.buffers[0].byteLength,r.positions.byteLength+r.colors.byteLength);
 }
});
test('production navigation exposes the standalone game without SPA interception',()=>{
 assert.match(read('../src/experience/Pages.tsx'),/<a href=\{'\/game\/'\+/);
 assert.match(read('../src/experience/Shell.tsx'),/<a href=\{'\/game\/'\+/);
 assert.equal(localizeGameHref('/game/',{lang:'fr',explicit:false},'https://xartists.art'),'/game/');
 assert.equal(localizeGameHref('/game/',{lang:'ar',explicit:true},'https://xartists.art'),'/game/?lang=ar');
});

import * as life from '../public/game/city-life.mjs';
import {modules,communityModules,buildings,cityEntrances,districts,bounds,roads,exhibitionSites,freeParcels,parcelAt,blocked,blockedVehicle,move,nearest,nearbyGardenKiosk} from '../public/game/city-map.mjs';
import * as motion from '../public/game/city-motion.mjs';
import * as exploration from '../public/game/city-exploration.mjs';
test('every canonical module has exactly one unique city building and a clear entrance',()=>{
 const source=read('../src/experience/modules.ts');
 const registry=[...source.matchAll(/^\s*module\('([^']+)','([^']+)',\[[^\n]*?\],'([^']+)','([^']+)','([^']+)',/gm)].map(m=>[m[1],m[2],m[4]]);
 assert(registry.length>0);
 assert.deepEqual(modules.map(m=>[m.id,m.path,m.group]),registry);
 assert.equal(communityModules.length,3);assert.equal(buildings.length,registry.length+3);assert.equal(new Set(buildings.map(b=>b.id)).size,registry.length+3);
 assert.equal(new Set(buildings.map(b=>b.x+','+b.z)).size,registry.length+3);
 assert.equal(districts.length,6);assert(!blocked(0,0));assert(!blocked(5,0,1.9));
 for(const b of buildings){
  assert(blocked(b.x,b.z));assert(!blocked(b.door.x,b.door.z));assert.equal(nearest(b.door)?.building.id,b.id);
  assert.match(b.path,/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/);
  for(const other of buildings.filter(x=>x!==b))assert(Math.abs(other.x-b.x)>=(other.w+b.w)/2||Math.abs(other.z-b.z)>=(other.depth+b.depth)/2);
 }
 const dao=buildings.find(b=>b.id==='dao'),market=buildings.find(b=>b.id==='market');
 assert.equal(dao.path,'/finance/governance');assert.equal(market.path,'/explore/market');assert.notEqual(dao.shape,market.shape);
 const edge=move({x:bounds.maxX-1,z:0},2,0);assert(edge.x>bounds.maxX-1&&edge.x<=bounds.maxX-.65);assert.equal(edge.z,0);
});
test('3D city entrypoint, scene geometry and original arcade are available',()=>{
 const city=read('../public/game/index.html'),engine=read('../public/game/city.mjs');
 assert.match(city,/src="\.\/city\.mjs"/);assert.match(city,/id="notebookPlayArcade"/);assert.match(city,/id="notebookArchitecture"/);
 const stripped=stripGeometryImports(engine);
 new Function(stripped);
 const ctx={addActivityFurniture,activityFurnitureControl,activityFurnitureMotion,...wallTerminal,...exteriorSignage,...mall,...library,...practicePhysics,createNeltudExhibition,createMuseumSession,createArchivesPbrBridge,archivePbrEligible,archiveMeshFrame,location:{search:''},...museumPremium,...marketplaceHall,...gameEquipment,...eagle,...electric,...flightTrialHelpers,...waterMemory,...gates,...streetData,...streetPolish,readAcademyMemory,academyMemoryKey,academyResident,createOriginalMusic,originalMusicVenue,...interiorInformation,moduleGuidance,civicLandmarks,civicLandmarkNear,addCivicLandmarks,addParliamentExterior,addOutdoorArtWalk,addSecretPath,cityEntrances,addStadiumPlace,addStadiumGatePlaces,addStreetGatherings,addRealRoads,addUrbanDistrictGround,shoppingSites,addShoppingBuilding,signPixels,monumentSignPixels,plotById,addPlacePlaque,readMysteryMemory,readNeighborhoodMemory,neighborhoodMemoryKey,addBotanicalCanopies,addEcoSkyline,addMarketEntry,silverMoon,addSilverMoon,...lunarAccess,...lunarRoomModule,addLunarCauseway,buildings,districts,bounds,roads,exhibitionSites,freeParcels,parcelAt,blocked,blockedVehicle,move,nearest,nearbyGardenKiosk,districtAt:()=>districts[0],...life,...motion,...exploration,roomFinish,addInteriorFloorFinish,usesNewFloorFinish,addInteriorCeiling,ceilingVisible,immersiveRoomCamera,addRoomForm,formActive,addRoomWallDesign,addMuseumArchitecture,addEntranceFrame,addEntranceLeaves,addInnerDoorFrame,archiveArchitecture,archiveFrontClosure,archiveFrontVisible,archiveObject,addMaterialGalleryArchitecture,addMaterialGalleryObject,appendLabReliefoscope,appendEagleMaquette,artWallFrames,addHatomArchitecture,appendSignatureBuilding,appendSignatureAvatar,...signatureStairs,materialColor,scaleMaterial,luxuryProfile,luxuryFinish,addLuxuryFacade,addLuxuryInterior,shadowCasters,urbanLandmarks,addLuxuryLandscape,addFountainEffects,createLuxuryAmbience,appendCityAsset,cityAssetForKind,cityAssetScale,wallPanel,readWallArt,mountGameLocale,applyCityChrome,chromeText,setChromeText,chromeDirection,localizedIndoorCue,surfaceLabel,setSurface,originalSurface,electricNoticeSurface,applySurfaceLocale,window:{location:{search:'',origin:'https://xartists.art',href:'https://xartists.art/game/'},history:{}},document:geometryDocument(),localStorage:{getItem:()=>null}};
 const scene=new Function(...Object.keys(ctx),stripped.split("window.addEventListener")[0]+"\nreturn {scenery,interiorGeometry};")(...Object.values(ctx));
 const geometry=scene.scenery();
 for(const building of buildings){for(const zone of roomZonesFor(building)){const g=scene.interiorGeometry(roomFor(building,zone),building);assert(g.p.length>0&&g.p.length===g.c.length&&g.p.length%9===0);assert(g.p.every(Number.isFinite)&&g.c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));}}
 for(const building of buildings){const g=scene.interiorGeometry(life.interiorFor(building),building);assert(g.p.length>0&&g.p.length===g.c.length&&g.p.length%9===0);assert(g.p.every(Number.isFinite)&&g.c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));}
 assert(geometry.p.length>0);assert.equal(geometry.p.length,geometry.c.length);assert.equal(geometry.p.length,geometry.mat.length);assert(geometry.mat.every(Number.isFinite));assert.equal(geometry.p.length%9,0);
 assert(geometry.p.every(Number.isFinite));assert(geometry.c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
});

test('all interiors have accessible entry and terminal, furniture collision and unique discovery XP',()=>{
 const ids=buildings.map(b=>b.id),p=life.readProgress(null,ids);
 for(const b of buildings){const r=life.interiorFor(b);assert(!life.insideBlocked(r,r.entry.x,r.entry.z));assert(!life.insideBlocked(r,r.terminal.x,r.terminal.z));assert(life.nearTerminal(r,r.terminal));assert(life.insideBlocked(r,r.objects[0].x,r.objects[0].z));assert(!life.insideBlocked(r,0,3.8));life.visit(p,b.id,ids);life.visit(p,b.id,ids);}
 assert.equal(p.visited.length,48);assert.equal(life.xp(p),480);
 for(const [id,q] of Object.entries(life.quests)){assert(!life.answer(p,id,(q.correct+1)%3));assert(life.answer(p,id,q.correct));assert(life.answer(p,id,q.correct));}
 assert.equal(life.xp(p),5280);assert.equal(life.readProgress(JSON.stringify(p),ids).solved.length,48);assert.equal(life.readProgress('broken',ids).visited.length,0);
});
test('day/night and simulated pedestrians remain bounded',()=>{
 for(let sec=0;sec<=240;sec+=15){const c=life.cityLight(sec);assert(c.day>=.25&&c.day<=1&&c.hour>=0&&c.hour<24);assert.equal(life.pedestrians(sec).length,15);assert(life.pedestrians(sec).every(p=>!blocked(p.x,p.z,.3)));}
});
test('every city HUD binding exists in published HTML or the real mounted HUD',async()=>{
 const html=read('../public/game/index.html'),engine=read('../public/game/city.mjs'),ids=[...engine.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]);
 const dynamic=[...new Set(ids.filter(id=>!html.includes('id="'+id+'"')))];assert.deepEqual(dynamic,['cityHudToolsSummary']);
 assert.match(engine,/const mobileControls=mountMobileControls\(\{document,window,/);
 const w=new Window({url:'http://localhost/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}}),d=w.document;
 try{const parsed=new w.DOMParser().parseFromString(html,'text/html');d.body.append(d.importNode(parsed.querySelector('#city-play'),true),d.importNode(parsed.querySelector('#city-directory'),true));
  const controls=mountMobileControls({document:d,window:w,available:()=>true,paused:()=>false,cancel(){},locale:()=>'fr'});
  try{const summary=d.getElementById('cityHudToolsSummary');assert(summary);assert.equal(summary.tagName,'SUMMARY');assert.equal(summary.parentElement.id,'cityHudTools');assert.equal(d.querySelectorAll('#cityHudToolsSummary').length,1);summary.focus();assert.equal(d.activeElement,summary);
   for(const id of ids)assert(html.includes('id="'+id+'"')||d.getElementById(id)===summary,id);
  }finally{controls.dispose()}assert.equal(d.getElementById('cityHudToolsSummary'),null);
 }finally{await w.happyDOM.close()}
});

test('all 45 registered modules and 3 community venues have unique authored 3D programs and a clear central aisle',()=>{
 assert.deepEqual(Object.keys(life.placePrograms).sort(),buildings.map(m=>m.id).sort());
 const signatures=new Set(),desks=new Set(),kinds=new Set();
 for(const b of buildings){
  const room=life.interiorFor(b),program=life.placePrograms[b.id];
  assert.equal(room.role,program.role);assert.equal(room.desk,program.desk);
  assert.equal(room.objects.length,3);assert.equal(new Set(room.objects.map(o=>o.kind)).size,3);
  for(const o of room.objects){kinds.add(o.kind);assert(Math.abs(o.x)+o.w/2<room.width/2);assert(Math.abs(o.z)+o.d/2<room.depth/2)}
  for(let z=room.terminal.z;z<=room.entry.z;z+=.2)assert(!life.insideBlocked(room,0,z),b.id+' central aisle');
  signatures.add(JSON.stringify([room.width,room.depth,room.height,room.objects]));
  desks.add(room.desk);
 }
 assert.equal(signatures.size,48);assert.equal(desks.size,48);assert.equal(kinds.size,20);
});
test('each module page has a 3D entrance and discovered services open within the game',()=>{
 const shell=read('../src/experience/Shell.tsx'),engine=read('../public/game/city.mjs');
 assert(shell.includes('<SpatialModule module={spatial}>'));const spatial=read('../src/experience/SpatialModule.tsx');assert(spatial.includes("'/game/?place='+encodeURIComponent(place)+'&embed=page'"));
 assert.match(engine,/new URLSearchParams\(location\.search\)/);assert.match(engine,/locationParams\.get\('place'\)/);
 assert(engine.includes("history.replaceState(null,'',gameLocale.href(b?placeUrl(b):pageEmbed?'/game/?embed=page':'/game/'))"));
 // Exercise these exact runtime functions, rather than accepting a new
 // source literal alone: the locale wrapper must preserve canonical IDs,
 // the real journey membership rule, embed, and the same-origin path.
 const historySource=engine.match(/^function placeUrl\(b\)\{[^\n]*\nfunction syncPlace\(b\)\{[^\n]*/m)?.[0];
 assert(historySource,'canonical history functions must remain present');
 const canonicalRoute=completeLearningRoutes.find(j=>j.stops.length>0&&j.stops.length<buildings.length),first=buildings.find(b=>b.id===canonicalRoute.stops[0]),other=buildings.find(b=>!canonicalRoute.stops.includes(b.id));
 assert(first&&other);
 const origin='https://xartists.art',sync=(b,{lang='fr',explicit=false,pageEmbed=false,guidedJourney=null}={})=>{
  const writes=[],history={replaceState:(state,title,url)=>writes.push({state,title,url})},gameLocale={href:raw=>localizeGameHref(raw,{lang,explicit},origin)};
  const run=new Function('pageEmbed','guidedJourney','routeFromPage','history','gameLocale',historySource+'\nreturn syncPlace')(pageEmbed,guidedJourney,routeFromPage,history,gameLocale);
  run(b);assert.equal(writes.length,1);const [write]=writes;assert.equal(write.state,null);assert.equal(write.title,'');assert.equal(new URL(write.url,origin).origin,origin);return write.url;
 };
 assert.equal(sync(null),'/game/');
 assert.equal(sync(first),'/game/?place='+encodeURIComponent(first.id));
 assert.equal(sync(first,{guidedJourney:canonicalRoute.id,lang:'ar',explicit:true}),'/game/?place='+encodeURIComponent(first.id)+'&journey='+encodeURIComponent(canonicalRoute.id)+'&lang=ar');
 assert.equal(sync(other,{guidedJourney:canonicalRoute.id,lang:'es',explicit:true}),'/game/?place='+encodeURIComponent(other.id)+'&lang=es');
 assert.equal(sync(first,{guidedJourney:canonicalRoute.id,pageEmbed:true,lang:'uk',explicit:true}),'/game/?place='+encodeURIComponent(first.id)+'&embed=page&lang=uk');
 assert.equal(sync(null,{pageEmbed:true,lang:'ar',explicit:true}),'/game/?embed=page&lang=ar');
 assert.equal(sync(null,{lang:'fr',explicit:true}),'/game/?lang=fr');
 assert.equal(sync(null,{lang:'invalid',explicit:true}),'/game/');
 assert(engine.includes("if(!progress.visited.includes(b.id)||screenActive||inspection||moduleHost.active)return false;"));
 assert(engine.includes("moduleHost.open({...target,restore:{trigger:'notebook-'+b.id,place:null}})"));
});

import {moduleTarget,localActivityTarget,createModuleHost} from '../public/game/module-host.mjs';
import {faceNormals,districtLight,walkPose,vertexSource,fragmentSource,roomFinish,trafficAt} from '../public/game/city-visuals.mjs';
test('every terminal resolves only a canonical same-origin service and rejects unknown IDs',()=>{
 for(const b of buildings){const t=moduleTarget(buildings,b.id);assert.equal(t.id,b.serviceId||b.id);const suffix=b.community?'&place='+b.id:'';assert.equal(t.classic,b.path+'/?view=page'+suffix);assert.equal(t.immersive,b.path+'/?view=immersive'+suffix);assert.equal(new URL(t.immersive,'https://xartists.art').origin,'https://xartists.art')}
 for(const id of ['','../../wallet','https://evil.example',null])assert.equal(moduleTarget(buildings,id),null);
 assert.equal(moduleTarget([{id:'bad',path:'//evil.example'}],'bad'),null);
});
test('city activities use fixed local paths and require discovery or a valid parcel',()=>{
 assert.equal(localActivityTarget('architecture',[]),null);
 assert.equal(localActivityTarget('arcade',['makers-house']),null);
 assert.equal(localActivityTarget('arcade',['venues']).immersive,'/game/arcade.html');
 assert.equal(localActivityTarget('architecture',['makers-house']).immersive,'/game/studio.html');
 assert.equal(localActivityTarget('offerPlanner',[]),null);
 assert.equal(localActivityTarget('offerPlanner',['makers-house']).immersive,'/atelier/');
 assert.equal(localActivityTarget('offerPlanner',['makers-house'],'parcel-free-1'),null);
 assert.equal(localActivityTarget('architecture',[],'parcel-free-1').immersive,'/game/studio.html?parcel=parcel-free-1');
 for(const id of ['constructor','__proto__','https://example.test'])assert.equal(localActivityTarget(id,['venues']),null);
 for(const parcel of ['','../studio.html','parcel-free-1&embed=other','parcel-free-0'])assert.equal(localActivityTarget('architecture',['makers-house'],parcel),null);
 assert.equal(localActivityTarget('arcade',['venues'],'parcel-free-1'),null);
});
test('immersive host opens real UI, pauses gameplay and releases frame on close',()=>{
 const node=()=>({handlers:{},addEventListener(k,f){this.handlers[k]=f},focus(){this.focused=true},removeAttribute(k){delete this[k]}});
 const dialog=node(),frame=node(),title=node(),status=node(),classic=node(),close=node();
 dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false;dialog.handlers.close()};
 let pauses=0,resumes=0;
 const host=createModuleHost({dialog,frame,title,status,classic,close,onPause:()=>pauses++,onResume:()=>resumes++});
 assert(!host.open(null));const t=moduleTarget(buildings,'studio');assert(host.open(t));assert(host.active);assert.equal(frame.src,t.immersive);assert.equal(classic.href,t.classic);assert(!host.open(moduleTarget(buildings,'dao')));assert.equal(pauses,1);
 close.handlers.click();assert(!host.active);assert(!dialog.open);assert.equal(frame.src,undefined);assert.equal(resumes,1);
 const html=read('../public/game/index.html');assert.match(html,/frame-src 'self'/);assert.match(html,/id="serviceFrame"/);assert.match(html,/id="serviceClose"/);assert(!html.includes('allow-top-navigation'));
});
test('procedural materials and animation produce bounded normals and motion',()=>{
 assert.deepEqual([...faceNormals([0,0,0,1,0,0,0,1,0])],[0,0,1,0,0,1,0,0,1]);
 assert.deepEqual([...faceNormals([0,0,0,0,0,0,0,0,0])],[0,1,0,0,1,0,0,1,0]);
 for(const d of districts)assert(districtLight(d.id).every(v=>v>0&&v<=1));
 for(let t=0;t<10;t+=.1){const p=walkPose(t,true);assert(Math.abs(p.stride)<=.18);assert(p.bob>=0&&p.bob<=.045);assert.equal(walkPose(t,false).stride,0)}
 assert.match(vertexSource,/attribute vec3 n/);assert.match(fragmentSource,/worldPos/);
});

test('module readiness is accepted only from the expected origin, frame and module',()=>{
 const node=()=>({handlers:{},addEventListener(k,f){this.handlers[k]=f},focus(){},removeAttribute(k){delete this[k]}});
 const dialog=node(),frame=node(),title=node(),status=node(),classic=node(),close=node(),eventTarget=node();
 frame.contentWindow={};dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false;dialog.handlers.close()};
 const origin='https://xartists.art',host=createModuleHost({dialog,frame,title,status,classic,close,onPause:()=>{},onResume:()=>{},eventTarget,origin});
 assert(host.open(moduleTarget(buildings,'studio')));
 const send=(o,s,id)=>eventTarget.handlers.message({origin:o,source:s,data:{type:'xa:immersive-ready',id}});
 send('https://other.invalid',frame.contentWindow,'studio');assert(!status.textContent.includes('prêt'));
 send(origin,{},'studio');assert(!status.textContent.includes('prêt'));
 send(origin,frame.contentWindow,'dao');assert(!status.textContent.includes('prêt'));
 send(origin,frame.contentWindow,'studio');assert(status.textContent.includes('prêt'));
 frame.handlers.load();assert(status.textContent.includes('prêt'));
 dialog.close();assert(!host.active);
});

test('all locations have a mission and three reachable discovery stations with local one-time rewards',()=>{
 const ids=buildings.map(b=>b.id),p=life.freshProgress(),seen=new Set();
 assert.deepEqual(Object.keys(life.quests).sort(),[...ids].sort());
 assert.deepEqual(Object.keys(life.stationNames).sort(),[...ids].sort());
 for(const b of buildings){
  const room=life.interiorFor(b);assert(room.quest);assert.equal(room.quest.answers.length,3);assert([0,1,2].includes(room.quest.correct));
  for(const s of life.stationPoints(room)){
   assert(!life.insideBlocked(room,s.x,s.z),s.id+' blocked');
   assert(!life.nearTerminal(room,s),s.id+' overlaps terminal');
   assert.equal(life.nearbyStation(room,s).id,s.id);assert(!seen.has(s.id));seen.add(s.id);
   // Find a walkable path from the interior entrance to each point using a quarter-metre grid.
   const step=.25,origin=room.entry,queue=[origin],visited=new Set(['0:0']);let reached=false;
   for(let i=0;i<queue.length&&!reached;i++){const pos=queue[i];if(Math.hypot(pos.x-s.x,pos.z-s.z)<.35){reached=true;break}
    for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const x=pos.x+dx,z=pos.z+dz,k=Math.round((x-origin.x)/step)+':'+Math.round((z-origin.z)/step);if(!visited.has(k)&&!life.insideBlocked(room,x,z)){visited.add(k);queue.push({x,z})}}
   }
   assert(reached,s.id+' unreachable');
   life.visit(p,b.id,ids);assert.equal(life.inspectStation(p,room,s).id,s.id);assert.equal(life.inspectStation(p,room,s),null);
  }
  assert(life.answer(p,b.id,room.quest.correct));
 }
 assert.equal(seen.size,144);assert.equal(life.xp(p),6000);
 const restored=life.readProgress(JSON.stringify({...p,inspected:[...p.inspected,'bad:0','studio:9','studio:0',null]}),ids);
 assert.equal(restored.inspected.length,144);assert.equal(life.xp(restored),6000);
 assert.equal(life.readProgress(JSON.stringify({visited:['studio'],solved:[]}),ids).inspected.length,0);
});
test('nine journeys expose the next real module and finish only with solved missions',()=>{
 const ids=buildings.map(b=>b.id),p=life.freshProgress();assert.equal(life.journeys.length,9);assert.deepEqual([...new Set(life.journeys.flatMap(j=>j.stops))].sort(),[...ids].sort());
 for(const j of life.journeys){assert.equal(new Set(j.stops).size,j.stops.length);assert(j.stops.every(id=>ids.includes(id)));assert.equal(life.journeyStatus(j,p).next,j.stops.find(id=>!p.solved.includes(id))||null);
  for(const id of j.stops){life.visit(p,id,ids);life.answer(p,id,life.quests[id].correct)}
  assert.deepEqual(life.journeyStatus(j,p),{done:j.stops.length,total:j.stops.length,next:null});
 }
});

test('native module routes and secondary pages share city locations, with classic and SSR fallback',()=>{
 const source=read('../src/experience/modules.ts'),shell=read('../src/experience/Shell.tsx'),spatial=read('../src/experience/SpatialModule.tsx'),engine=read('../public/game/city.mjs');
 const registry=[...source.matchAll(/^\s*module\('([^']+)','([^']+)',\[([^\n]*?)\],/gm)].map(m=>({id:m[1],path:m[2],aliases:[...m[3].matchAll(/'([^']+)'/g)].map(a=>a[1])}));
 const helper=source.slice(source.indexOf('const SPATIAL_HUBS:')).replace(':Record<string,string>','').replace('path:string):Module|undefined','path)').replace('export function','function');
 const normalizePublicPath=p=>p.replace(/\/+$/,'')||'/';
 const findModule=p=>registry.find(m=>m.path===normalizePublicPath(p)||m.aliases.includes(normalizePublicPath(p)));
 const resolve=new Function('modules','findModule','normalizePublicPath',helper+'\nreturn findSpatialModule')(registry,findModule,normalizePublicPath);
 for(const m of registry)for(const path of [m.path,...m.aliases])assert.equal(resolve(path+'/').id,m.id,path);
 const secondary={'/explore':'museum','/create':'studio','/intelligence':'lia','/finance':'dao','/workspace':'account','/maison':'maison','/manifesto':'maison','/house':'maison','/offres':'sale','/offers':'sale','/directory':'guide','/sitemap':'guide','/roadmap':'status','/feuille-de-route':'status','/packs/pulse':'agents','/packs/yield':'agents','/packs/sentinel':'agents','/intelligence/agents/pulse':'agents','/intelligence/agents/yield':'agents','/intelligence/agents/sentinel':'agents','/explore/artwork/test':'museum'};
 for(const [path,id] of Object.entries(secondary))assert.equal(resolve(path).id,id,path);
 assert.equal(resolve('/'),undefined);assert.equal(resolve('/unknown'),undefined);
 assert(shell.includes("typeof window!=='undefined'"));assert(shell.includes('!framed&&spatial'));
 assert(spatial.includes("get('view')==='page'"));assert(spatial.includes("prefers-reduced-motion"));
 assert(spatial.includes("event.origin!==window.location.origin"));assert(spatial.includes("event.source!==frame.current?.contentWindow"));
 assert(spatial.includes("modules.find(item=>item.id===event.data.id)"));assert(spatial.includes("{children}"));
 assert(engine.includes("if(openNativeService(inside.b))return true"));assert(engine.includes("window.parent.postMessage({type:'xa:open-spatial-service',id:b.serviceId||b.id},window.location.origin)"));
});

import {screenCorners,projectScreen,screenTransform,canUseScreen,canProjectTerminal} from '../public/game/spatial-screen.mjs';
test('terminal projection requires readable canvas and viewport dimensions',()=>{
 assert(canProjectTerminal(960,600,900));assert(!canProjectTerminal(390,600,844));assert(!canProjectTerminal(760,240,400));assert(!canProjectTerminal(760,400,400));assert(!canProjectTerminal(800,200,900));assert(!canProjectTerminal(NaN,600,900));
});
test('every room has a valid world screen, reachable activation and perspective projection',()=>{
 const engine=stripGeometryImports(read('../public/game/city.mjs'));
 const ctx={addActivityFurniture,activityFurnitureControl,activityFurnitureMotion,...wallTerminal,...exteriorSignage,...mall,...library,...practicePhysics,createNeltudExhibition,createMuseumSession,createArchivesPbrBridge,archivePbrEligible,archiveMeshFrame,location:{search:''},...museumPremium,...marketplaceHall,...gameEquipment,...eagle,...electric,...flightTrialHelpers,...waterMemory,...gates,...streetData,...streetPolish,readAcademyMemory,academyMemoryKey,academyResident,createOriginalMusic,originalMusicVenue,...interiorInformation,moduleGuidance,civicLandmarks,civicLandmarkNear,addCivicLandmarks,addParliamentExterior,addOutdoorArtWalk,addSecretPath,cityEntrances,addStadiumPlace,addStadiumGatePlaces,addStreetGatherings,addRealRoads,addUrbanDistrictGround,shoppingSites,addShoppingBuilding,signPixels,monumentSignPixels,plotById,addPlacePlaque,readMysteryMemory,readNeighborhoodMemory,neighborhoodMemoryKey,addBotanicalCanopies,addEcoSkyline,addMarketEntry,silverMoon,addSilverMoon,...lunarAccess,...lunarRoomModule,addLunarCauseway,buildings,districts,bounds,roads,exhibitionSites,freeParcels,parcelAt,blocked,blockedVehicle,move,nearest,nearbyGardenKiosk,districtAt:()=>districts[0],...life,...motion,...exploration,roomFinish,addInteriorFloorFinish,usesNewFloorFinish,addInteriorCeiling,ceilingVisible,immersiveRoomCamera,addRoomForm,formActive,addRoomWallDesign,addMuseumArchitecture,addEntranceFrame,addEntranceLeaves,addInnerDoorFrame,archiveArchitecture,archiveFrontClosure,archiveFrontVisible,archiveObject,addMaterialGalleryArchitecture,addMaterialGalleryObject,appendLabReliefoscope,appendEagleMaquette,artWallFrames,appendSignatureBuilding,appendSignatureAvatar,...signatureStairs,materialColor,scaleMaterial,luxuryProfile,luxuryFinish,addLuxuryFacade,addLuxuryInterior,shadowCasters,urbanLandmarks,addLuxuryLandscape,addFountainEffects,createLuxuryAmbience,appendCityAsset,cityAssetForKind,cityAssetScale,wallPanel,readWallArt,mountGameLocale,applyCityChrome,chromeText,setChromeText,chromeDirection,localizedIndoorCue,surfaceLabel,setSurface,originalSurface,electricNoticeSurface,applySurfaceLocale,window:{location:{search:'',origin:'https://xartists.art',href:'https://xartists.art/game/'},history:{}},document:geometryDocument(),localStorage:{getItem:()=>null}};
 const scene=new Function(...Object.keys(ctx),engine.split("window.addEventListener")[0]+"\nreturn {camera,perspective};")(...Object.values(ctx));
 for(const b of buildings){
  const r=life.interiorFor(b),corners=screenCorners(r);
  assert(canUseScreen(r,r.terminal));assert(!canUseScreen(r,r.entry));
  for(const [w,h] of [[960,600],[480,300],[360,270]]){
   const view=scene.camera([0,2.42,r.terminal.z+4.4],[0,2.42,r.terminal.z-1.6]);
   const points=projectScreen(corners,view,scene.perspective(1.6),w,h);
   assert(points,b.id);const transform=screenTransform(points,960,480);assert(transform);
   const m=transform.slice(9,-1).split(',').map(Number);
   for(const [i,[x,y]] of [[0,[0,0]],[1,[960,0]],[2,[960,480]],[3,[0,480]]]){
    const d=m[3]*x+m[7]*y+m[15];
    assert(Math.abs((m[0]*x+m[4]*y+m[12])/d-points[i].x)<1e-6);
    assert(Math.abs((m[1]*x+m[5]*y+m[13])/d-points[i].y)<1e-6);
   }
  }
 }
 assert.equal(screenTransform([{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}],960,480),null);
 assert.equal(projectScreen(screenCorners(life.interiorFor(buildings[0])),scene.camera([0,2,6],[0,2,12]),scene.perspective(1.6),960,600),null);
});
test('world screen and native workspace preserve safe explicit service routes',()=>{
 const html=read('../public/game/index.html'),engine=read('../public/game/city.mjs'),spatial=read('../src/experience/SpatialModule.tsx');
 assert.match(html,/id="worldScreen"/);assert.match(html,/id="screenLive"/);assert.match(html,/id="screenExpand"/);
 assert(engine.includes("if(!gl||!canProjectTerminal(canvas.clientWidth,canvas.clientHeight,window.innerHeight))return moduleHost.open(t)"));
 assert(engine.includes("if(openNativeService(inside.b))return true"));assert(engine.includes("screenLive').src=gameLocale.href(t.immersive)"));assert(engine.includes("screenClassic').href=gameLocale.href(t.classic)"));
 assert(engine.includes("event.source!==window.parent"));assert(engine.includes("event.origin!==window.location.origin"));
 assert(spatial.includes("xa-spatial-service-open"));assert(spatial.includes("xa:spatial-pause"));
});

test('district finishes are distinct and terminal collision preserves the approach',()=>{
 assert.equal(new Set(districts.map(d=>roomFinish(d.id).style)).size,5);
 for(const b of buildings){const room=life.interiorFor(b);assert(life.insideBlocked(room,0,room.terminal.z-1.6));assert(!life.insideBlocked(room,room.terminal.x,room.terminal.z));for(const v of Object.values(roomFinish(b.group)).filter(Array.isArray))assert(v.every(n=>n>=0&&n<=1));}
});

import {artColors,cleanTag,readWallArt,wallPanel,canPaint,setWallArt,eraseWallArt,tagPixels,paintMesh} from '../public/game/city-art.mjs';
test('each building has a bounded paintable facade, local tag persistence and removal',()=>{
 const ids=buildings.map(b=>b.id),art=readWallArt(null,ids);
 assert.equal(cleanTag('  ÉTÉ <2056> ! '),'ETE 2056');assert.equal(cleanTag('abcdefghijklmnop'),'ABCDEFGHIJKL');
 for(const b of buildings){
  const p=wallPanel(b);assert(Math.abs(p.x-b.x)+p.w/2<b.w/2);assert(canPaint(b,b.door));
  assert(!setWallArt(art,buildings,b.id,{x:b.door.x+5,z:b.door.z},'ART','cyan'));
  assert(!setWallArt(art,buildings,b.id,b.door,'ART','invalid'));
  assert(setWallArt(art,buildings,b.id,b.door,'ART 2056','cyan'));
  const vertices=[];paintMesh({quad:(...args)=>vertices.push(...args.slice(0,4))},b,art[b.id]);
  assert(vertices.length>0);assert(vertices.every(v=>v.every(Number.isFinite)&&Math.abs(v[0]-p.x)<=p.w/2&&v[1]>=p.y&&v[1]<=p.y+p.h));
 }
 assert.equal(Object.keys(readWallArt(JSON.stringify(art),ids)).length,48);
 assert.equal(Object.keys(readWallArt('{"invalid":{"text":"A","color":"cyan"}}',ids)).length,0);
 assert.equal(tagPixels('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789').width,71);
 for(const b of buildings)assert(eraseWallArt(art,buildings,b.id,b.door));
 assert.equal(Object.keys(art).length,0);
});
test('ambient traffic remains on clear road loops, separate from player vehicles',()=>{
 for(let t=0;t<=130;t+=.25){const cars=trafficAt(t);assert.equal(cars.length,12);for(const car of cars){assert(!blocked(car.x,car.z,1.9));assert(Number.isFinite(car.heading))}}
});

import {STEP,advanceClock,approachVelocity,approachAngle,renderSize,nextScale,emergencyAutoScale} from '../public/game/city-performance.mjs';
test('fixed simulation time is consistent across refresh rates and bounds stalled frames',()=>{
 for(const hz of [30,60,90,120,144]){let last=1000,carry=0,steps=0;for(let i=1;i<=hz*10;i++){const now=1000+i*1000/hz,t=advanceClock(last,now,carry);last=now;carry=t.carry;steps+=t.steps;}assert.equal(steps,1200,hz+' Hz');}
 assert.equal(advanceClock(1000,100000,0).steps,12);
 assert.equal(advanceClock(2000,1000,0).steps,0);
 assert(Math.abs(approachVelocity(0,6.5,16,1)-6.5)<.001);
 assert(Math.abs(approachAngle(Math.PI-.01,-Math.PI+.01,16,1)-(Math.PI+.01))<.001);
});
test('frame telemetry records wall-clock stalls without increasing simulation catch-up',()=>{
 for(const frameMs of [16,100,250,1000]){
  const t=advanceClock(1000,1000+frameMs);
  assert.equal(t.frameMs,frameMs);
  assert.equal(t.dt,Math.min(.1,frameMs/1000));
  assert(t.steps<=12);
 }
 assert.equal(advanceClock(1000,1250).steps,12);
 assert.equal(1000/advanceClock(1000,1250).frameMs,4);
 assert.equal(advanceClock(0,5000).frameMs,0);
 assert.equal(advanceClock(2000,1000).frameMs,0);
});
test('adaptive render sizes respect aspect ratio and bounded pixel budget',()=>{
 for(const [w,h] of [[1440,900],[390,292],[3840,2160],[640,480]])for(const dpr of [1,2,3])for(const scale of [.55,.65,1]){const r=renderSize(w,h,dpr,scale);assert(r.width<=1920&&r.height<=1200);assert(Math.abs(r.width/r.height-w/h)<.01);}
 assert.equal(nextScale(1,30,'auto'),.9);assert.equal(nextScale(1,21,'auto'),.9);assert.equal(nextScale(.85,20,'auto'),.85);assert.equal(nextScale(.85,18,'auto'),.85);assert.ok(Math.abs(nextScale(.85,16,'auto')-.9)<1e-9);assert.equal(nextScale(.55,35,'auto'),.55);assert.equal(nextScale(.6,10,'quality'),1);assert.equal(nextScale(1,10,'performance'),.65);
 const out=new Float32Array(20).fill(42);assert.equal(faceNormals([0,0,0,1,0,0,0,1,0],out),out);assert.deepEqual([...out.slice(0,9)],[0,0,1,0,0,1,0,0,1]);assert.equal(out[9],42);
});

// Structural branding guard; physical WebGL visibility remains a browser/device gate.
test('X Dimension is present in city geometry, HUD and embedded terminals',()=>{
 const html=read('../public/game/index.html'),city=read('../public/game/city.mjs'),logo=read('../public/brands/xartists-dimension.svg');
 assert.match(logo,/M24 23H67L136 87H93Z/);
 assert.match(html,/class="city-hud-brand"/);
 assert.match(html,/id="screenWelcome"><img class="city-screen-brand"/);
 assert.match(html,/href="\.\.\/brands\/xartists-dimension\.svg"/);
 assert.match(city,/dimensionRelief\(m,x,3\.8,z\+d\*\.50\+\.12,1\.6\)/);
 assert.match(city,/dimensionRelief\(m,0,room\.height-\.42,-room\.depth\/2\+\.24,1\.05\)/);
 assert.match(read('../src/experience/SpatialModule.tsx'),/\/brands\/xartists-dimension\.svg/);
});

test('lunar overlook keeps a clear central aisle and a bounded skyline mesh',()=>{
 const {x,z}=silverMoon.door;
 for(let dz=-5;dz<=7;dz++)for(let dx=-2;dx<=2;dx++)assert(!blocked(x+dx,z+dz,.28));
 let triangles=0;
 const finite=values=>assert(values.flat(Infinity).every(v=>typeof v!=='number'||Number.isFinite(v)));
 const point=p=>{if(Math.abs(p[0]-x)<=2.30&&p[2]>=z-5.3&&p[2]<=z+7.3)assert(p[1]<.19)};
 addSilverMoon({
  tri(a,b,c,col){finite([a,b,c,col]);[a,b,c].forEach(point);triangles++},
  quad(a,b,c,d,col){finite([a,b,c,d,col]);[a,b,c,d].forEach(point);triangles+=2},
  box(px,y,pz,w,h,d,col){
   finite([px,y,pz,w,h,d,col]);assert(w>0&&h>0&&d>0);
   if(Math.abs(px-x)<2.30+w/2&&Math.abs(pz-z-1)<6.3+d/2)assert(y+h<.19);
   triangles+=10;
  },
  prism(px,y,pz,r,h,col,segments,topR=r){
   finite([px,y,pz,r,h,col,segments,topR]);
   assert(pz-Math.max(r,topR)>bounds.maxZ);
   triangles+=segments*3;
  },
 });
 assert(triangles>=2400&&triangles<=3500);
});

test('the three heraldic towers have one aligned repeatable silhouette',()=>{
 assert.deepEqual(lunarTowerOffsets,[-12,0,12]);
 const geometry=(x)=>{
  const primitives=[];
  addLunarTower({
   box(px,y,z,w,h,d,color){primitives.push([+(px-x).toFixed(7),y,z,w,h,d,color]);},
   quad(a,b,c,d){primitives.push([a,b,c,d].map(([px,y,z])=>[+(px-x).toFixed(7),y,z]));},
   tri(a,b,c){primitives.push([a,b,c].map(([px,y,z])=>[+(px-x).toFixed(7),y,z]));},
  },x,127);
  return primitives;
 };
 assert.deepEqual(geometry(97),geometry(109));
 assert.deepEqual(geometry(121),geometry(109));
 const crenels=geometry(109).filter(v=>v[1]===20.69);
 assert.equal(crenels.length,8);
 assert.equal(crenels.filter(v=>v[2]<124).length,3);
});

test('cardinal exhibitions extend the playable city without moving old destinations',()=>{
 assert.deepEqual(exhibitionSites.map(({dir})=>dir),['N','S','E','O']);
 assert(bounds.minZ < -90 && bounds.minX < -154 && bounds.maxX > 154);
 for(const site of exhibitionSites){
  assert(blocked(site.x,site.z),'protect the plinth');
  assert(!blocked(site.door.x,site.door.z),'leave the viewing point walkable');
  const route=motion.findRoute({x:0,z:0},site.door);
  assert(route.length>1,site.name+' must be routable');
  assert.deepEqual(route.at(-1),site.door);
 }
 const ring=roads.find(road=>road.id==='exhibition-ring');
 assert.deepEqual(ring.path[0],roads[0].path[0]);
 assert.deepEqual(ring.path.at(-1),roads[0].path.at(-1));
 assert(ring.path.every(([x,z])=>!blocked(x,z,2.2)));
 assert.deepEqual(materialColor([.25,.27,.30],'asphalt').material,[14,.53,0]);
 assert.deepEqual(materialColor([.41,.41,.38],'paving').material,[15,.72,0]);
});

test('measured severe auto-mode stalls lower render scale immediately without changing manual quality',()=>{
 assert.equal(emergencyAutoScale(1,89,'auto'),1);assert.equal(emergencyAutoScale(1,90,'auto'),.7);
 assert.equal(emergencyAutoScale(.9,250,'auto'),.55);assert.equal(emergencyAutoScale(.55,900,'auto'),.55);
 assert.equal(emergencyAutoScale(.65,500,'performance'),.65);assert.equal(emergencyAutoScale(1,500,'quality'),1);
 assert.equal(emergencyAutoScale(.9,NaN,'auto'),.9);
});
