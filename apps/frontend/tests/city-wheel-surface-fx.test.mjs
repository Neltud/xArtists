import test from 'node:test';
import assert from 'node:assert/strict';
import {roads} from '../public/game/city-map.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
import {WHEEL_CONTACTS,WHEEL_FX_BUDGET as B,wheelContactPoints,createWheelSurfaceSampler,createWheelSurfaceFX} from '../public/game/city-wheel-surface-fx.mjs';
const road=[{id:'straight',width:12,path:[[-100,0],[100,0]]}];
const car=(x=0,z=0,options={})=>({id:'player',x,z,heading:Math.PI/2,grounded:true,braking:true,...options});
const focus={x:1,z:0};
const mesh=()=>({p:[],mat:[],c:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.mat.push(col.material[0]);this.c.push(...col)},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}});
const stamp=(fx,options={})=>{
 fx.observe(0,[car(0)],{focus,...options});
 return fx.observe(.10,[car(1)],{focus,...options});
};
test('all four actual wheel coordinates follow the accepted vehicle heading and axle geometry',()=>{
 const points=wheelContactPoints({x:10,z:20,heading:0});
 assert.deepEqual(points.map(p=>p.id),WHEEL_CONTACTS.map(w=>w.id));
 assert.equal(new Set(points.map(p=>p.x+':'+p.z)).size,4);
 for(const [i,p] of points.entries()){
  assert(Math.abs(p.x-(10+WHEEL_CONTACTS[i].x))<1e-10);
  assert(Math.abs(p.z-(20+WHEEL_CONTACTS[i].z))<1e-10);
 }
 for(const [i,p] of wheelContactPoints({x:10,z:20,heading:Math.PI/2}).entries()){
  assert(Math.abs(p.x-(10-WHEEL_CONTACTS[i].z))<1e-10);
  assert(Math.abs(p.z-(20+WHEEL_CONTACTS[i].x))<1e-10);
 }assert.deepEqual(wheelContactPoints({x:0,z:0,heading:NaN}),[]);
});
test('asphalt contact follows original authored road height, excludes curb and unverified terrain; wet explicit',()=>{
 const sample=createWheelSurfaceSampler(roads);
 const p=sample({x:5,z:0});assert.equal(p.id,'boulevard-central');assert.equal(p.kind,'dry');assert.equal(p.y,.074);
 assert.equal(sample({x:5,z:0},{wet:true}).kind,'wet');
 assert.equal(sample({x:5,z:0},{wet:'true'}).kind,'dry');
 assert.equal(sample({x:5,z:8}),null);
 assert.equal(sample({x:Infinity,z:0}),null);
 const simple=createWheelSurfaceSampler(road);
 assert(simple({x:0,z:5.7}));assert.equal(simple({x:0,z:5.9}),null);
 assert.equal(simple({x:100.1,z:0}),null);
});
test('accepted braking emits bounded separate traces and grit per wheel, from actual contact path',()=>{
 const fx=createWheelSurfaceFX(road),s=stamp(fx);
 assert.equal(s.spawnTracks,8);assert.equal(s.spawnParticles,4);assert.equal(s.playerSpawnTracks,8);assert.equal(s.playerSpawnParticles,4);
 const {tracks,particles}=fx.snapshot();
 assert.deepEqual([...new Set(tracks.map(t=>t.wheel))].sort(),WHEEL_CONTACTS.map(w=>w.id).sort());
 assert.deepEqual([...new Set(particles.map(t=>t.wheel))].sort(),WHEEL_CONTACTS.map(w=>w.id).sort());
 for(const t of tracks){
  const w=WHEEL_CONTACTS.find(w=>w.id===t.wheel);
  assert(Math.abs(t.z-w.x)<1e-8);assert(t.x>=.36-w.z-1e-9&&t.x<=.72-w.z+1e-9);
  assert(t.b.x>t.a.x&&t.height===undefined&&Math.abs(t.y-(.074+.0025))<1e-10);
 }
 for(const p of particles){const w=WHEEL_CONTACTS.find(w=>w.id===p.wheel);assert(Math.abs(p.x-(.52-w.z))<1e-8);assert(Math.abs(p.z-w.x)<1e-8);assert(p.vx<0);}
});
test('idle, unavailable contacts, airborne transition, teleports and paused redraws never emit',()=>{
 const fx=createWheelSurfaceFX(road);
 fx.observe(0,[car(0)],{focus});
 assert.equal(fx.observe(.05,[car(0,0,{speed:20})],{focus}).spawnParticles,0);
 assert.equal(fx.observe(.06,[car(.1,0,{grounded:false})],{focus}).spawnTracks,0);
 assert.equal(fx.observe(.10,[car(.7,0,{grounded:false})],{focus}).spawnTracks,0);
 assert.equal(fx.observe(.14,[car(1.0)],{focus}).spawnTracks,0,'first ground contact creates baseline only');
 assert.equal(fx.observe(.15,[car(12)],{focus}).spawnParticles,0,'teleport');
 assert.equal(fx.observe(.15,[car(13)],{focus}).spawnParticles,0,'paused');
 fx.suspend();assert.equal(fx.observe(.17,[car(1)],{focus}).spawnTracks,0);
 fx.reset();fx.observe(0,[car(0,7)],{focus:{x:1,z:7}});const off=fx.observe(.10,[car(1,7)],{focus:{x:1,z:7}});
 assert.equal(off.tracks,0);assert.equal(off.particles,0);
});
test('forward cruising only sheds small grit when fast; slip marks only contextual; wet opt-in',()=>{
 const fx=createWheelSurfaceFX(road);
 fx.observe(0,[car(0,0,{braking:false})],{focus});
 const s=fx.observe(.1,[car(1,0,{braking:false})],{focus});assert.equal(s.spawnTracks,0);assert.equal(s.spawnParticles,4);
 fx.reset();fx.observe(0,[car(0,0,{braking:false})],{focus});const slow=fx.observe(.1,[car(.25,0,{braking:false})],{focus});assert.equal(slow.spawnTracks,0);assert.equal(slow.spawnParticles,0);
 fx.reset();stamp(fx,{wet:true});assert(fx.snapshot().particles.every(p=>p.kind==='wet'));assert(fx.snapshot().tracks.every(t=>t.kind==='wet'));
});
test('normal and performance budgets are hard caps under dense traffic, reduced motion clears immediately',()=>{
 const fx=createWheelSurfaceFX(road);
 const fleet=x=>Array.from({length:20},(_,i)=>car(x+i*.08,(i%3-1)*1.6,{id:i}));
 fx.observe(0,fleet(0),{focus});
 for(let i=1;i<=180;i++){
  const t=i*.025,x=Math.sin(i*.08)*3;
  const s=fx.observe(t,fleet(x),{focus});assert(s.tracks<=B.tracks&&s.particles<=B.particles);
  assert(s.spawnTracks<=B.tracksPerFrame&&s.spawnParticles<=B.particlesPerFrame);
 }
 const m=mesh(),visible=fx.append(m,4.5,materialColor,{focus,detail:true});assert(visible.tracks<=B.renderTracks&&visible.particles<=B.renderParticles);
 assert(visible.triangles<=B.renderTracks*6+B.renderParticles*2);
 assert.equal(m.p.length/9,visible.triangles);assert(m.p.every(Number.isFinite));
 const perf=fx.append(mesh(),4.5,materialColor,{focus,performance:true});assert(perf.tracks<=B.performanceRenderTracks&&perf.particles===0&&perf.triangles<=2*B.performanceRenderTracks);
 const p=fx.observe(4.55,fleet(.25),{focus,performance:true});assert(p.spawnTracks<=B.performanceTracksPerFrame);assert.equal(p.spawnParticles,0);
 const reduced=fx.observe(4.6,fleet(.25),{focus,reduced:true});assert.equal(reduced.tracks,0);assert.equal(reduced.particles,0);
});
test('deterministic decay, render read-only, no decals drawn after life or in reduced/overview',()=>{
 const a=createWheelSurfaceFX(road),b=createWheelSurfaceFX(road);
 stamp(a);stamp(b);assert.deepEqual(a.snapshot(),b.snapshot());
 const early=mesh(),late=mesh(),state=a.snapshot();
 const qa=a.append(early,.10,materialColor,{focus});
 const qb=a.append(late,.40,materialColor,{focus});
 assert(qa.triangles>0&&qb.triangles>0);assert.notDeepEqual(early.c,late.c);assert.deepEqual(a.snapshot(),state);
 assert.equal(a.append(mesh(),.4,materialColor,{focus,reduced:true}).triangles,0);
 assert.equal(a.append(mesh(),.4,materialColor,{focus,overview:true}).triangles,0);
 assert.equal(a.append(mesh(),6,materialColor,{focus}).triangles,0);
 a.observe(6,[],{focus});assert.equal(a.snapshot().particles.length,0);assert.equal(a.snapshot().tracks.length,0);
});
