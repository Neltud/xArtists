import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {HEIST_CINEMATIC_DURATION,HEIST_CINEMATIC_CAST,heistCinematicPose,heistFilmClock,addHeistSetProp} from '../public/game/city-heist-cinematic.mjs';
import {buildings,blocked} from '../public/game/city-map.mjs';import {roomFor} from '../public/game/city-rooms.mjs';import {insideBlocked} from '../public/game/city-life.mjs';
const trading=buildings.find(b=>b.id==='trading'),museum=buildings.find(b=>b.id==='museum'),tradingRoom=roomFor(trading,'hall'),museumRoom=roomFor(museum,'hall'),args={trading,museum,tradingRoom,museumRoom};
test('74 s real room/exterior pose is reversible, exact Braise, collision-clear camera and path',()=>{
 assert.equal(HEIST_CINEMATIC_DURATION,74);assert.equal(HEIST_CINEMATIC_CAST.braise,37);assert.equal(HEIST_CINEMATIC_CAST.officersReady,false);assert.equal(HEIST_CINEMATIC_CAST.archivistReady,false);
 let n=0;for(let i=0;i<=740;i++){
  const t=i/10,p=heistCinematicPose(t,args),r=p.place==='trading'?tradingRoom:museumRoom;
  assert([...p.eye,...p.center,p.fov].every(Number.isFinite));assert(p.actor.index===37);assert(p.actor.reveal>=0&&p.actor.reveal<=1);
  assert(!((x,z)=>p.space==='street'?blocked(x,z,.18):insideBlocked(r,x,z,.18))(p.eye[0],p.eye[2]),'camera '+t);
  assert(!(p.space==='street'?blocked(p.actor.x,p.actor.z,.65):insideBlocked(r,p.actor.x,p.actor.z)),'actor '+t);
  if(p.space==='hall')assert(p.eye[1]>0&&p.eye[1]<r.height);
  assert.deepEqual(p,heistCinematicPose(t,args));n++;
 }
 assert.equal(n,741);assert.equal(heistCinematicPose(0,args).actor.reveal,0);assert.equal(heistCinematicPose(18,args).actor.reveal,1);assert.equal(heistCinematicPose(74,args).art,1);
});
test('all within-set phase joins have continuous eye and target, disconnected sets covered only by matched veil',()=>{
 for(const t of [10,18,36,43,60,67]){
  const a=heistCinematicPose(t-1e-5,args),b=heistCinematicPose(t,args);assert(Math.hypot(...a.eye.map((v,i)=>v-b.eye[i]))<.002,String(t));assert(Math.hypot(...a.center.map((v,i)=>v-b.center[i]))<.002,String(t));
 }
 for(const t of [28,51]){assert.equal(heistCinematicPose(t,args).veil,1);assert.equal(heistCinematicPose(t-.01,args).veil,1);assert.equal(heistCinematicPose(t+.01,args).veil,1)}
 assert.equal(heistCinematicPose(6,{...args,reducedMotion:true}).orb.code,0);assert.equal(heistCinematicPose(28,{...args,reducedMotion:true}).veil,0);assert.equal(heistCinematicPose(20,{...args,reducedMotion:true}).actor.moving,false);
});
test('film clock ignores hidden time and is bounded, prop contains finite original visual geometry',()=>{
 let c=heistFilmClock(null,0);c=heistFilmClock(c,200,true);assert.equal(c.elapsed,0);c=heistFilmClock(c,300,false);assert.equal(c.elapsed,.1);c=heistFilmClock(c,7000,false);assert.equal(c.elapsed,.35);
 const calls=[],m={prism(...p){calls.push(p)},box(...p){calls.push(p)},quad(...p){calls.push(p)}};
 addHeistSetProp(m,(_,kind)=>[.5,.5,.5], 'museum');assert.equal(calls.length,0);addHeistSetProp(m,c=>c,'trading');assert(calls.length>60);assert(calls.flat(2).filter(x=>typeof x==='number').every(Number.isFinite));
});
test('runtime opt-in is isolated from gameplay, no financial/audio operations, film HUD hidden',()=>{
 const js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../public/game/city-interface.css',import.meta.url),'utf8'),genesis=readFileSync(new URL('../public/game/city-genesis-npc.mjs',import.meta.url),'utf8');
 const block=js.slice(js.indexOf('function finishFilm('),js.indexOf('function frame(now)'));
 assert(block.includes('drawMesh(filmInterior(p.place));else drawStaticWorld(v,projection)'));assert(block.includes('genesisRenderer.draw'));assert(block.includes('genesisOriginal(37)'));assert(block.includes('ambience?.silence()'));
 for(const no of ['saveCheckpoint(', 'save(', 'enterInterior(', 'openNativeService(', 'fetch(', 'localStorage', 'AudioContext', 'wallet', 'checkout'])assert(!block.includes(no),no);
 assert(block.includes('captureKey===film.lastCaptureKey'));assert(js.includes("locationParams.get('film')==='heist'"));assert(js.includes("locationParams.get('intro')==='1'"));assert(js.includes('if(film){try{renderFilm(now)'));assert(js.includes('if(!intro&&!film){clear();saveCheckpoint()}'));
 for(const id of ['filmOpen','filmVeil','filmArt'])assert(html.includes('id="'+id+'"'));
 assert(css.includes('.film-active #city-play>*:not(.stage)'));assert(genesis.includes('Number.isFinite(p.reveal)'));
});

test('experimental film is not advertised in default game HUD and has no default score',()=>{
 const js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 assert(html.includes('id="filmOpen" type="button" hidden'));
 assert(js.includes("$('filmOpen').hidden=locationParams.get('filmPreview')!=='1'"));
 assert(js.includes("$('filmOpen').onclick=()=>startFilm(null,false)"));
 assert(!js.includes("$('filmOpen').onclick=()=>startFilm(null,true)"));
});
