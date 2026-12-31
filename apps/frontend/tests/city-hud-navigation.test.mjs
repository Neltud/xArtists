import test from 'node:test';
import assert from 'node:assert/strict';
import { buildings,districts,blocked,blockedVehicle } from '../public/game/city-map.mjs';
import { findRoute,segmentClear } from '../public/game/city-motion.mjs';
import { localMapProjection } from '../public/game/city-exploration.mjs';
import { streetRouteMarkers } from '../public/game/city-street-polish.mjs';
import { narrativeRoute,narrativeStatus } from '../public/game/city-narrative.mjs';
import { quests,freshProgress,visit,answer } from '../public/game/city-life.mjs';
import { gpsRegistry,gpsDestination,gpsHit,createGpsController,validateGpsPath,releaseManualWaypoint } from '../public/game/city-gps.mjs';
import { journalModel,PAGE_SIZE } from '../public/game/city-active-journal.mjs';
import { releaseCaptures,toolsOpen,syncTravelButtons } from '../public/game/city-mobile-controls.mjs';
const base=Object.freeze({player:Object.freeze({x:0,z:0}),yaw:0,driving:false,live:true,paused:false,scope:'street',time:0});
test('all 48 City destinations have actual collision-safe paths from the canonical spawn',()=>{
 assert.equal(buildings.length,48);assert.equal(districts.length,6);
 assert.deepEqual(gpsRegistry().flatMap(g=>g.places).map(b=>b.id),buildings.map(b=>b.id));
 assert.equal(gpsDestination('constructor'),null);assert.equal(gpsDestination('unknown'),null);
 for(const b of buildings){const path=validateGpsPath(base.player,b,findRoute(base.player,b.door));assert(path.length>=2,b.id);assert.deepEqual(path.at(-1),b.door);assert(path.every(p=>!blocked(p.x,p.z,.75)));for(let i=1;i<path.length;i++)assert(segmentClear(path[i-1],path[i],.75,false),b.id);}
});
test('manual GPS is fail-closed and released when authoritative navigation takes over',()=>{
 const p=freshProgress(),before=JSON.stringify(p),g=createGpsController();assert(g.choose('museum'));assert.equal(g.update(base).state,'route');assert.equal(JSON.stringify(p),before);assert.equal(narrativeStatus(p).next.id,narrativeRoute.stops[0]);
 assert.equal(g.update({...base,scope:'room'}).route.length,0);assert.equal(g.update({...base,paused:true}).route.length,0);assert.equal(gpsDestination('giza'),null);const mounted={clear:()=>g.reset()};releaseManualWaypoint(mounted);assert.equal(g.selected(),null);assert.equal(g.update(base).manual,false);
 const bad=createGpsController({planner:()=>[]});assert(bad.choose('museum'));assert.equal(bad.update(base).state,'noRoute');assert.equal(bad.update(base).route.length,0);
});
test('minimap uses the real projection and vehicle route stops at safe parking',()=>{
 const b=gpsDestination('lab'),p={x:b.x,z:b.z+10},project=localMapProjection(p,180,124);assert.equal(gpsHit(p,180,124,project.x(b.x),project.z(b.z)),b);assert.equal(gpsHit(p,180,124,-1,10),null);
 const m=gpsDestination('museum'),car={x:5,z:0},path=validateGpsPath(car,m,findRoute(car,m.door,true),true);assert(path.length>1);assert.notDeepEqual(path.at(-1),m.door);assert(path.every(q=>!blockedVehicle(q.x,q.z,2.2)));const marks=streetRouteMarkers(findRoute(base.player,m.door),base.player,{solid:blocked});assert(marks.length>=1&&marks.length<=6);assert(marks.every(x=>x.vertices.every(q=>!blocked(q.x,q.z,.06))));
});
const m=(opts={})=>journalModel({buildings,quests,progress:freshProgress(),...opts});
test('journal projects the real 48 places and current objective without awarding credit',()=>{
 const p=freshProgress(),id=narrativeRoute.stops[0],before=JSON.stringify(p),v=m({progress:p,guided:narrativeRoute,requested:'en'});assert.equal(v.total,48);assert.equal(v.active.id,id);assert.equal(v.solved,0);assert.equal(JSON.stringify(p),before);assert(v.all.every(r=>!('answers'in r)&&!('correct'in r)));assert(!v.all.some(r=>r.id==='giza'||r.id==='sacsayhuaman'));
 assert.equal(answer(p,id,quests[id].correct),false);visit(p,id,buildings.map(b=>b.id));assert.equal(m({progress:p,guided:narrativeRoute}).active.status,'visited');assert.equal(answer(p,id,(quests[id].correct+1)%3),false);assert.equal(m({progress:p,guided:narrativeRoute}).solved,0);assert(answer(p,id,quests[id].correct));assert.equal(m({progress:p,guided:narrativeRoute}).active.id,narrativeRoute.stops[1]);
});
test('journal search, pagination, locale and invalid registry fail safe',()=>{
 assert(m({requested:'en',filter:{query:'museum'}}).rows.some(x=>x.id==='museum'));assert(m({requested:'fr',filter:{query:'academie'}}).rows.some(x=>x.id==='academy'));const p=m({page:999});assert.equal(p.rows.length,PAGE_SIZE);assert.equal(p.page,5);for(const lang of ['fr','en','es','de','ru','uk','zh','ar']){const localized=m({requested:lang});assert.equal(localized.lang,lang);assert.equal(localized.total,48);assert.equal(localized.requested,lang);assert(localized.all.every(r=>!('answers' in r)&&!('correct' in r)));assert.deepEqual(new Set(localized.all.map(r=>r.id)),new Set(buildings.map(b=>b.id)));}assert.equal(m({requested:'invalid'}).lang,'fr');const altered={...quests,academy:{...quests.academy,question:quests.academy.question+' changed'}};assert.equal(m({quests:altered,requested:'ar'}).lang,'fr','source fingerprint changed: fallback whole journal');assert.equal(m({buildings:buildings.slice(0,47)}).valid,false);assert.equal(m({target:{id:'giza'}}).waypoint,null);
});
test('pointer capture releases on pause and travel controls retain coherent language',()=>{
 const points=new Map([[1,{}],[2,{}],[3,{}]]),released=[];releaseCaptures({hasPointerCapture:id=>id!==2,releasePointerCapture:id=>{released.push(id);if(id===3)throw Error('capture already gone')}},points);assert.deepEqual(released,[1,3]);assert.equal(points.size,0);
 assert.equal(toolsOpen({querySelector:()=>null}),false);assert.equal(toolsOpen({querySelector:()=>({})}),true);
 const rows=Object.fromEntries(['eagleAction','electricFlightAction','flightTrialAction'].map(k=>[k,{setAttribute(k,v){this[k]=v}}]));const d={getElementById:id=>rows[id]};syncTravelButtons(d,'en');assert.equal(rows.eagleAction.textContent,'Eagle · H');syncTravelButtons(d,'fr',{eagle:'flying',electric:'flying',trial:true});assert.equal(rows.eagleAction.textContent,'Atterrir · H');assert.equal(rows.electricFlightAction.textContent,'Atterrir · R');for(const r of Object.values(rows)){assert.equal(r.lang,'fr');assert.equal(r.dir,'ltr');assert.ok(r['aria-label']);}
});
