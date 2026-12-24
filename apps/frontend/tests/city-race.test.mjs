import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CIRCUITS,CREWS,DT,LAP_COUNT,ROAD_HALF,makeTrack,trackAt,createRace,stepRace,standings,teamStandings,carPose} from '../public/game/race-simulation.mjs';
import {buildCircuitGeometry,buildCarsGeometry} from '../public/game/race-render.mjs';
const main=(id,seed)=>{const m=createRace(id,seed);let min=Infinity,low=Infinity,high=0,passed=false;const grid=standings(m).map(p=>p.id);for(let n=0;n<4200&&!m.finished;n++){stepRace(m);for(const p of m.cars){assert(Number.isFinite(p.s)&&Number.isFinite(p.v)&&Number.isFinite(p.d));assert(p.v>=0&&p.v<=p.max+.001);assert(Math.abs(p.d)<=ROAD_HALF-1.5);if(m.tick>150&&p.finish===null){low=Math.min(low,p.v);high=Math.max(high,p.v)}for(const q of m.cars){if(p.id>=q.id||Math.abs(p.d-q.d)>=2.05)continue;const ds=Math.abs(p.s-q.s)%m.track.length,a=Math.min(ds,m.track.length-ds);const P=carPose(m.track,p),Q=carPose(m.track,q),physical=Math.hypot(P.x-Q.x,P.z-Q.z);min=Math.min(min,physical);assert(physical>=4.4,'clear world-space longitudinal spacing')}}if(standings(m).map(p=>p.id).join()!=grid.join())passed=true}return {m,min,low,high,passed}};
test('two authored closed circuits have continuous metre-scale track frames, different topology and real elevation',()=>{
 assert.equal(Object.keys(CIRCUITS).length,2);
 for(const id of Object.keys(CIRCUITS)){
  const t=makeTrack(id);assert(t.length>500&&t.length<800);const a=trackAt(t,0),b=trackAt(t,t.length);
  assert.deepEqual(a,b);assert(Math.abs(trackAt(t,-.001).x-a.x)<.004);
  for(let s=0;s<t.length;s+=2){const p=trackAt(t,s),q=trackAt(t,s,3);assert(Math.abs(Math.hypot(p.tx,p.tz)-1)<1e-8);assert(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-3)<1e-7);assert(Math.abs(p.curve)<.09)}
  assert(Math.max(...t.points.map(p=>p.y))-Math.min(...t.points.map(p=>p.y))>1);
 }
 assert.notEqual(makeTrack('coast').length,makeTrack('heights').length);assert.throws(()=>makeTrack('unknown'));
});
test('eight PNJ drivers use real bounded speed, steering, overtakes, laps and timing with no predetermined finish',()=>{
 for(const id of Object.keys(CIRCUITS)){
  const {m,min,low,high,passed}=main(id,241226);assert(m.finished);assert.equal(m.cars.length,8);assert(min>=4.4);assert(passed);assert(high-low>8,'drivers brake and accelerate in different track sectors');
  const results=standings(m);assert(results.every(c=>c.lap===LAP_COUNT&&c.finish>25&&c.finish<=m.tick*DT&&c.bestLap>15&&c.lastLap>15));
  assert.equal(new Set(results.map(c=>c.finish)).size,8);assert(results.every((c,i)=>!i||c.finish>=results[i-1].finish));
  const table=teamStandings(m);assert.equal(table.length,4);assert.equal(table.reduce((sum,c)=>sum+c.points,0),58);assert(table.every(c=>c.finished===2));
 }
});
test('fixed simulation is reproducible and seed/circuit alter competition',()=>{
 const simulate=(id,seed)=>{let r=createRace(id,seed);for(let i=0;i<4200&&!r.finished;i++)stepRace(r);assert(r.finished);return standings(r).map(x=>[x.id,x.finish,x.bestLap])};
 const a=simulate('coast',7);assert.deepEqual(a,simulate('coast',7));assert.notDeepEqual(a,simulate('coast',8));assert.notDeepEqual(a,simulate('heights',7));
});
test('bounded genuine 3D circuit geometry and eight car models contain finite vertices',()=>{
 for(const id of Object.keys(CIRCUITS)){
  const t=makeTrack(id),g=buildCircuitGeometry(t),m=createRace(id),cars=buildCarsGeometry(m);
  assert(g.triangles>20000&&g.triangles<45000);assert.equal(g.vertices.length,g.triangles*30);assert(g.vertices.every(Number.isFinite));assert(cars.length>100000&&cars.length<200000&&cars.every(Number.isFinite));
  for(const p of m.cars){assert(Number.isFinite(carPose(t,p).heading));assert(CREWS[p.crew])}
 }
});
test('race links from existing sports pavilion, runs locally and avoids wallet, gambling or payment actions',()=>{
 const read=p=>readFileSync(new URL('../public/game/'+p,import.meta.url),'utf8'),html=read('race.html');
 assert.match(read('arena.html'),/href="\.\/race\.html"/);assert.match(html,/href="\.\/arena\.html"/);assert.match(html,/sans mise, jeton, achat ni récompense/);assert.match(html,/pilotes PNJ simulés/);
 for(const f of ['race-ui.mjs','race-simulation.mjs','race-render.mjs'])assert.doesNotMatch(read(f),/\b(?:fetch|WebSocket|XMLHttpRequest|sendTransaction|signTransaction)\s*\(/);
});
