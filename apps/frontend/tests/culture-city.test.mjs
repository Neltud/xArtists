import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {buildRoom,roomSpec,toGltf} from '../public/game/room.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('game and studio are present in canonical public directory',()=>{
 const game=read('../public/game/arcade.html'),studio=read('../public/game/studio.html');
 assert.match(game,/CULTURE CITY/);assert.match(game,/href="\.\/studio\.html"/);assert.match(studio,/from "\.\/room\.mjs"/);
 assert.match(studio,/non connecté/);assert.match(game,/aucun wallet requis/);
 new Function(game.split('<script>')[1].split('</script>')[0]);
 new Function(studio.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*?;\s*/m,''));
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
 assert.match(read('../src/experience/Pages.tsx'),/<a href="\/game\/"/);
 assert.match(read('../src/experience/Shell.tsx'),/<a href="\/game\/"/);
});

import * as life from '../public/game/city-life.mjs';
import {modules,buildings,districts,bounds,blocked,move,nearest} from '../public/game/city-map.mjs';
import * as motion from '../public/game/city-motion.mjs';
test('every canonical module has exactly one unique city building and a clear entrance',()=>{
 const source=read('../src/experience/modules.ts');
 const registry=[...source.matchAll(/^\s*module\('([^']+)','([^']+)',\[[^\n]*?\],'([^']+)','([^']+)','([^']+)',/gm)].map(m=>[m[1],m[2],m[4]]);
 assert(registry.length>0);
 assert.deepEqual(modules.map(m=>[m.id,m.path,m.group]),registry);
 assert.equal(buildings.length,registry.length);assert.equal(new Set(buildings.map(b=>b.id)).size,registry.length);
 assert.equal(new Set(buildings.map(b=>b.x+','+b.z)).size,registry.length);
 assert.equal(districts.length,5);assert(!blocked(0,0));assert(!blocked(5,0,1.9));
 for(const b of buildings){
  assert(blocked(b.x,b.z));assert(!blocked(b.door.x,b.door.z));assert.equal(nearest(b.door)?.building.id,b.id);
  assert.match(b.path,/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/);
  for(const other of buildings.filter(x=>x!==b))assert(Math.abs(other.x-b.x)>=(other.w+b.w)/2||Math.abs(other.z-b.z)>=(other.depth+b.depth)/2);
 }
 const dao=buildings.find(b=>b.id==='dao'),market=buildings.find(b=>b.id==='market');
 assert.equal(dao.path,'/finance/governance');assert.equal(market.path,'/explore/market');assert.notEqual(dao.shape,market.shape);
 assert.deepEqual(move({x:bounds.maxX-1,z:0},2,0),{x:bounds.maxX-1,z:0});
});
test('3D city entrypoint, scene geometry and original arcade are available',()=>{
 const city=read('../public/game/index.html'),engine=read('../public/game/city.mjs');
 assert.match(city,/src="\.\/city\.mjs"/);assert.match(city,/href="\.\/arcade\.html"/);assert.match(city,/href="\.\/studio\.html"/);
 const stripped=engine.replace(/^import .*?;\s*/gm,'');
 new Function(stripped);
 const ctx={buildings,districts,bounds,blocked,move,nearest,districtAt:()=>districts[0],...life,...motion,roomFinish,wallPanel,readWallArt,createCityAudio,document:{getElementById:()=>({getContext:()=>({})})},localStorage:{getItem:()=>null}};
 const scene=new Function(...Object.keys(ctx),stripped.split("window.addEventListener")[0]+"\nreturn {scenery,interiorGeometry};")(...Object.values(ctx));
 const geometry=scene.scenery();
 for(const building of buildings){const g=scene.interiorGeometry(life.interiorFor(building),building);assert(g.p.length>0&&g.p.length===g.c.length&&g.p.length%9===0);assert(g.p.every(Number.isFinite)&&g.c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));}
 assert(geometry.p.length>0);assert.equal(geometry.p.length,geometry.c.length);assert.equal(geometry.p.length%9,0);
 assert(geometry.p.every(Number.isFinite));assert(geometry.c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
});

test('all interiors have accessible entry and terminal, furniture collision and unique discovery XP',()=>{
 const ids=buildings.map(b=>b.id),p=life.readProgress(null,ids);
 for(const b of buildings){const r=life.interiorFor(b);assert(!life.insideBlocked(r,r.entry.x,r.entry.z));assert(!life.insideBlocked(r,r.terminal.x,r.terminal.z));assert(life.nearTerminal(r,r.terminal));assert(life.insideBlocked(r,r.objects[0].x,r.objects[0].z));assert(!life.insideBlocked(r,0,3.8));life.visit(p,b.id,ids);life.visit(p,b.id,ids);}
 assert.equal(p.visited.length,45);assert.equal(life.xp(p),450);
 for(const [id,q] of Object.entries(life.quests)){assert(!life.answer(p,id,(q.correct+1)%3));assert(life.answer(p,id,q.correct));assert(life.answer(p,id,q.correct));}
 assert.equal(life.xp(p),4950);assert.equal(life.readProgress(JSON.stringify(p),ids).solved.length,45);assert.equal(life.readProgress('broken',ids).visited.length,0);
});
test('day/night and simulated pedestrians remain bounded',()=>{
 for(let sec=0;sec<=240;sec+=15){const c=life.cityLight(sec);assert(c.day>=.25&&c.day<=1&&c.hour>=0&&c.hour<24);assert.equal(life.pedestrians(sec).length,15);assert(life.pedestrians(sec).every(p=>!blocked(p.x,p.z,.3)));}
});
test('every city HUD binding exists in published HTML',()=>{
 const html=read('../public/game/index.html'),engine=read('../public/game/city.mjs');for(const m of engine.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+m[1]+'"'),m[1]);
});

test('all 45 registered modules have unique authored 3D programs and a clear central aisle',()=>{
 assert.deepEqual(Object.keys(life.placePrograms).sort(),modules.map(m=>m.id).sort());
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
 assert.equal(signatures.size,45);assert.equal(desks.size,45);assert.equal(kinds.size,20);
});
test('each module page has a 3D entrance and the game retains direct service access',()=>{
 const shell=read('../src/experience/Shell.tsx'),engine=read('../public/game/city.mjs');
 assert(shell.includes('<SpatialModule module={spatial}>'));const spatial=read('../src/experience/SpatialModule.tsx');assert(spatial.includes("'/game/?place='+encodeURIComponent(m.id)+'&embed=page'"));
 assert(engine.includes("new URLSearchParams(location.search).get('place')"));
 assert(engine.includes("history.replaceState(null,'',b?placeUrl(b):pageEmbed?'/game/?embed=page':'/game/')"));
 assert(engine.includes("direct.href=b.path+'/?view=page'"));
});

import {moduleTarget,createModuleHost} from '../public/game/module-host.mjs';
import {faceNormals,districtLight,walkPose,vertexSource,fragmentSource,roomFinish,trafficAt} from '../public/game/city-visuals.mjs';
test('every terminal resolves only a canonical same-origin service and rejects unknown IDs',()=>{
 for(const b of buildings){const t=moduleTarget(buildings,b.id);assert.equal(t.classic,b.path+'/?view=page');assert.equal(t.immersive,b.path+'/?view=immersive');assert.equal(new URL(t.immersive,'https://xartists.art').origin,'https://xartists.art')}
 for(const id of ['','../../wallet','https://evil.example',null])assert.equal(moduleTarget(buildings,id),null);
 assert.equal(moduleTarget([{id:'bad',path:'//evil.example'}],'bad'),null);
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
 assert.equal(seen.size,135);assert.equal(life.xp(p),5625);
 const restored=life.readProgress(JSON.stringify({...p,inspected:[...p.inspected,'bad:0','studio:9','studio:0',null]}),ids);
 assert.equal(restored.inspected.length,135);assert.equal(life.xp(restored),5625);
 assert.equal(life.readProgress(JSON.stringify({visited:['studio'],solved:[]}),ids).inspected.length,0);
});
test('eight journeys expose the next real module and finish only with solved missions',()=>{
 const ids=buildings.map(b=>b.id),p=life.freshProgress();assert.equal(life.journeys.length,8);assert.deepEqual([...new Set(life.journeys.flatMap(j=>j.stops))].sort(),[...ids].sort());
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
 assert(engine.includes("if(openNativeService(inside.b))return true"));assert(engine.includes("window.parent.postMessage({type:'xa:open-spatial-service',id:b.id},window.location.origin)"));
});

import {screenCorners,projectScreen,screenTransform,canUseScreen} from '../public/game/spatial-screen.mjs';
test('every room has a valid world screen, reachable activation and perspective projection',()=>{
 const engine=read('../public/game/city.mjs').replace(/^import .*?;\s*/gm,'');
 const ctx={buildings,districts,bounds,blocked,move,nearest,districtAt:()=>districts[0],...life,...motion,roomFinish,wallPanel,readWallArt,createCityAudio,document:{getElementById:()=>({getContext:()=>({})})},localStorage:{getItem:()=>null}};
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
 assert(engine.includes("if(!gl||canvas.clientWidth<480)return moduleHost.open(t)"));
 assert(engine.includes("if(openNativeService(inside.b))return true"));assert(engine.includes("screenLive').src=t.immersive"));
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
 assert.equal(Object.keys(readWallArt(JSON.stringify(art),ids)).length,45);
 assert.equal(Object.keys(readWallArt('{"invalid":{"text":"A","color":"cyan"}}',ids)).length,0);
 assert.equal(tagPixels('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789').width,71);
 for(const b of buildings)assert(eraseWallArt(art,buildings,b.id,b.door));
 assert.equal(Object.keys(art).length,0);
});
test('ambient traffic remains on clear road loops, separate from player vehicles',()=>{
 for(let t=0;t<=130;t+=.25){const cars=trafficAt(t);assert.equal(cars.length,12);for(const car of cars){assert(!blocked(car.x,car.z,1.9));assert(Number.isFinite(car.heading))}}
});

import {STEP,advanceClock,approachVelocity,approachAngle,renderSize,nextScale} from '../public/game/city-performance.mjs';
test('fixed simulation time is consistent across refresh rates and bounds stalled frames',()=>{
 for(const hz of [30,60,90,120,144]){let last=1000,carry=0,steps=0;for(let i=1;i<=hz*10;i++){const now=1000+i*1000/hz,t=advanceClock(last,now,carry);last=now;carry=t.carry;steps+=t.steps;}assert.equal(steps,1200,hz+' Hz');}
 assert.equal(advanceClock(1000,100000,0).steps,12);
 assert.equal(advanceClock(2000,1000,0).steps,0);
 assert(Math.abs(approachVelocity(0,6.5,16,1)-6.5)<.001);
 assert(Math.abs(approachAngle(Math.PI-.01,-Math.PI+.01,16,1)-(Math.PI+.01))<.001);
});
test('adaptive render sizes respect aspect ratio and bounded pixel budget',()=>{
 for(const [w,h] of [[1440,900],[390,292],[3840,2160],[640,480]])for(const dpr of [1,2,3])for(const scale of [.55,.65,1]){const r=renderSize(w,h,dpr,scale);assert(r.width<=1920&&r.height<=1200);assert(Math.abs(r.width/r.height-w/h)<.01);}
 assert.equal(nextScale(1,30,'auto'),.9);assert.equal(nextScale(.6,10,'quality'),1);assert.equal(nextScale(1,10,'performance'),.65);
 const out=new Float32Array(20).fill(42);assert.equal(faceNormals([0,0,0,1,0,0,0,1,0],out),out);assert.deepEqual([...out.slice(0,9)],[0,0,1,0,0,1,0,0,1]);assert.equal(out[9],42);
});

import {actorPose,buildCharacter,contactShadow} from '../public/game/city-actors.mjs';
test('articulated avatar gait is bounded, changes with speed and stays grounded',()=>{
 const idle=actorPose(0,0);
 for(let t=0;t<12;t+=.05){
  assert.deepEqual(actorPose(t,0),idle);
  for(const speed of [1.2,6.5,11]){
   const pose=actorPose(t,speed);
   assert(pose.bob>=0&&pose.bob<=.035);
   for(const l of pose.legs){assert(l.hip[1]>l.knee[1]&&l.knee[1]>l.ankle[1]);assert(l.ankle[1]>=.115);assert(l.ankle[1]<=.245+1e-8)}
   for(const a of pose.arms)assert(a.shoulder[1]>a.elbow[1]&&a.elbow[1]>a.wrist[1]);
  }
 }
 assert.notDeepEqual(actorPose(1,6.5),actorPose(1,11));
});
test('actor detail levels and alpha contact shadows yield bounded finite meshes',()=>{
 function mesh(){return {p:[],c:[],tri(a,b,d,color){this.p.push(...a,...b,...d);this.c.push(...color,...color,...color)},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)},box(x,y,z,w,h,d,c){this.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c)}}}
 for(const detail of [true,false]){
  const m=mesh();buildCharacter(m,10,-8,[.8,.5,.9],{seconds:1,speed:6.5,facing:Math.PI/2,detail});
  assert.equal(m.p.length,m.c.length);assert(m.p.every(Number.isFinite));assert(m.c.every(n=>n>=0&&n<=1));
  for(let i=0;i<m.p.length;i+=3){assert(Math.abs(m.p[i]-10)<.6);assert(m.p[i+1]>=0&&m.p[i+1]<2);assert(Math.abs(m.p[i+2]+8)<.6)}
 }
 const hi=mesh(),lo=mesh();buildCharacter(hi,0,0,[.8,.5,.9]);buildCharacter(lo,0,0,[.8,.5,.9],{detail:false});assert(hi.p.length>lo.p.length);
 const s=mesh();contactShadow(s,3,4,1.52,2.1,.168,Math.PI/2,.4);assert(s.p.every(Number.isFinite));assert(s.c.every(n=>n>=0&&n<=.4));
 for(let i=1;i<s.p.length;i+=3)assert.equal(s.p[i],.168);
 assert(fragmentSource.includes('shadowPass'));
});

import {audioMix,createCityAudio} from '../public/game/city-audio.mjs';
test('all building meshes have bounded explicit surface attributes',()=>{
 const engine=read('../public/game/city.mjs').replace(/^import .*?;\s*/gm,'');
 const ctx={buildings,districts,bounds,blocked,move,nearest,districtAt:()=>districts[0],...life,...motion,roomFinish,wallPanel,readWallArt,createCityAudio,document:{getElementById:()=>({getContext:()=>({})})},localStorage:{getItem:()=>null}};
 const scene=new Function(...Object.keys(ctx),engine.split("window.addEventListener")[0]+"\nreturn {scenery,interiorGeometry,surfaces};")(...Object.values(ctx));
 assert.equal(Object.keys(scene.surfaces).length,9);
 for(const b of buildings){const m=scene.interiorGeometry(life.interiorFor(b),b);assert.equal(m.s.length,m.p.length);assert(m.s.every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert(new Set(m.s.filter((v,i)=>i%3===0)).size>=3)}
 const m=scene.scenery();assert.equal(m.s.length,m.p.length);assert(m.s.every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert(m.s.some((v,i)=>i%3===2&&v>0));
 assert(vertexSource.includes('attribute vec3 s'));assert(fragmentSource.includes('surface.x'));assert(fragmentSource.includes('shadowPass'));
});
test('audio is opt-in and paused scenes are silent',()=>{
 const audio=createCityAudio();assert.equal(audio.enabled,false);audio.tick({driving:true,speed:22});audio.disable();audio.dispose();
 assert.deepEqual(audioMix({paused:true,driving:true,speed:22}),{ambient:0,engine:0,frequency:42});
 assert.equal(audioMix({inside:true}).engine,0);assert(audioMix({inside:true}).ambient<audioMix({inside:false}).ambient);
 assert(audioMix({driving:true,speed:22}).frequency>audioMix({driving:true,speed:0}).frequency);
 assert.equal(audioMix({driving:true,speed:100}).frequency,audioMix({driving:true,speed:22}).frequency);
});
