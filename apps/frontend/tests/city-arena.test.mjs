import test from 'node:test';
import assert from 'node:assert/strict';
import {SPORTS,TEAMS,FIXTURES,DT,createMatch,stepMatch,controlledPlayer,emptyTable,recordResult} from '../public/game/arena-match.mjs';
import {buildArenaGeometry,buildActors} from '../public/game/arena-render.mjs';
import {localActivityTarget} from '../public/game/module-host.mjs';
const full=(sport,seed,fixture=FIXTURES[0])=>{const m=createMatch(sport,seed,fixture);while(!m.finished)stepMatch(m);return m};
test('real deterministic match evolution and score follows shot flight events in both sports',()=>{
 for(const sport of Object.keys(SPORTS)){
  const a=createMatch(sport,1),b=createMatch(sport,1),s=a.spec;let shots=0,scoring=0;
  while(!a.finished){const before=[...a.score],flight=a.ball.flight;stepMatch(a);stepMatch(b);assert.deepEqual(a,b);assert(a.players.every(p=>Number.isFinite(p.x)&&Math.abs(p.x)<s.halfX&&Math.abs(p.z)<s.halfZ));
   for(let i=0;i<2;i++)if(a.score[i]!==before[i]){assert.equal(flight?.kind,'shot');assert.equal(flight.team,i);assert.equal(a.score[i]-before[i],flight.points);scoring++}
   if(a.ball.flight?.kind==='shot')shots++;
  }
  assert(shots>0&&scoring>0);assert(a.passes.some(n=>n>0));assert.equal(a.tick,Math.round(s.seconds/DT));assert.equal(a.players.length,s.count*2);assert.equal(stepMatch(a).tick,a.tick);
 }
});
test('four fictional teams play six nonduplicated fixtures with local points',()=>{
 assert.equal(TEAMS.length,4);assert.equal(new Set(FIXTURES.map(a=>[...a].sort().join(','))).size,6);
 for(const sport of Object.keys(SPORTS)){
  let table=emptyTable();
  for(let i=0;i<FIXTURES.length;i++){const m=full(sport,i+1,FIXTURES[i]);table=recordResult(table,m)}
  assert(table.every(x=>x.played===3&&x.win+x.draw+x.loss===3&&x.points===x.win*3+x.draw));
  assert.equal(table.reduce((s,x)=>s+x.for,0),table.reduce((s,x)=>s+x.against,0));
 }
 assert.throws(()=>createMatch('unknown'));assert.throws(()=>createMatch('football',1,[0,0]));
});
test('player controls real selected athlete, pass and shot are in-world actions',()=>{
 const m=createMatch('football',1),p=controlledPlayer(m),at=p.x;
 for(let i=0;i<9;i++)stepMatch(m,{play:true,x:1});assert(p.x>at);
 for(let i=0;i<22;i++)stepMatch(m,{play:true});assert.equal(m.ball.owner,p.id);
 stepMatch(m,{play:true,pass:true});assert.equal(m.ball.flight.kind,'pass');
 const shot=createMatch('basketball',1),owner=controlledPlayer(shot);
 for(let i=0;i<30;i++)stepMatch(shot,{play:true});assert.equal(shot.ball.owner,owner.id);stepMatch(shot,{play:true,shoot:true});assert.equal(shot.ball.flight.kind,'shot');
});
test('arena geometry remains bounded, complete and finite for both sports',()=>{
 for(const sport of Object.keys(SPORTS)){const g=buildArenaGeometry(sport),m=createMatch(sport);assert(g.triangles>20000&&g.triangles<55000);assert(g.vertices.every(Number.isFinite));const a=buildActors(m,true);assert(a.length/30<10000&&a.every(Number.isFinite));stepMatch(m);assert.notDeepEqual(a,buildActors(m,true))}
 assert.equal(localActivityTarget('arena',[]),null);assert.equal(localActivityTarget('arena',['venues']).immersive,'/game/arena.html');assert.equal(localActivityTarget('arena',['venues'],'parcel-free-1'),null);
});
import {recordInput,buildMatchProof,replayMatchProof,hashMatchProof,canonicalMatchProof} from '../public/game/arena-proof.mjs';
test('match result is locally replayable and hashed, finite input journal rejects tampering',async()=>{
 const m=createMatch('football',14,FIXTURES[3]),log=[];
 while(!m.finished){const tick=m.tick;const input=recordInput(log,tick,{play:tick<55,x:tick<15?1:0,pass:tick===28,shoot:tick===50});stepMatch(m,input)}
 const proof=buildMatchProof(m,log),hash=await hashMatchProof(proof);
 assert.match(hash,/^[0-9a-f]{64}$/);assert.deepEqual(replayMatchProof(proof),proof.result);assert.equal(await hashMatchProof(proof),hash);
 const altered=structuredClone(proof);altered.result.score[0]++;assert.throws(()=>replayMatchProof(altered),/non reproductible/);
 const reverseKeys=o=>Array.isArray(o)?o.map(reverseKeys):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).reverse().map(([k,v])=>[k,reverseKeys(v)])):o;
 const reordered=reverseKeys(proof);assert.deepEqual(canonicalMatchProof(reordered),proof);assert.equal(await hashMatchProof(reordered),hash);
 const extraneous=structuredClone(proof);extraneous.result.untrusted='x';assert.throws(()=>replayMatchProof(extraneous),/Résultat invalide/);
 const badInput=structuredClone(proof);badInput.inputs[0].input.x='1';assert.throws(()=>replayMatchProof(badInput),/Entrée de jeu invalide/);
 assert(log.length<20);
});
test('basketball fixtures produce attempts for both teams without a fixed winner',()=>{
 const results=[];
 for(const offset of [1,39])for(let i=0;i<FIXTURES.length;i++){
  const m=full('basketball',20261222+i*offset,FIXTURES[i]);assert(m.shots.every(n=>n>0));assert(m.score.every(n=>n>=0));results.push(Math.sign(m.score[0]-m.score[1]));
 }
 assert(results.includes(-1)&&results.includes(0)&&results.includes(1));
});

import {arenaWorld,arenaDisplay,appendStadiumBowl} from '../public/game/arena-stadium-geometry.mjs';
test('metrically authored complete stadium bowl leaves pitch physically unobstructed and preserves original scoring map',()=>{
 for(const sport of Object.keys(SPORTS)){
  const spec=SPORTS[sport],world=arenaWorld(sport),g=buildArenaGeometry(sport),b=g.bowl;
  assert.deepEqual(b.pitch,sport==='football'?[105,68]:[28,16]);assert.equal(b.corners,4);assert(b.rows>=10&&b.seats>1000&&b.steps>150&&b.crowd>200);
  assert(b.outer[0]<=128&&b.outer[1]<=96);assert(g.triangles<55000);
  for(const [x,z] of [[spec.halfX,spec.halfZ],[-spec.halfX,-spec.halfZ],[spec.halfX,spec.goal],[-spec.halfX,-spec.goal]]){
   const mapped=arenaDisplay(sport,x,z);assert(Math.abs(Math.abs(mapped.x)-world.halfX)<1e-8);assert(Math.abs(Math.abs(mapped.z)-(Math.abs(z)===spec.goal?world.goal:world.halfZ))<1e-8);
  }
  let last=-Infinity;for(let z=-spec.halfZ;z<=spec.halfZ;z+=.05){const p=arenaDisplay(sport,0,z);assert(p.z>last);last=p.z;}
  // Record the actual surfaces, not source comments or a second layout.
  const quads=[],tris=[],mesh={quad(...a){quads.push(a.slice(0,4))},tri(...a){tris.push(a.slice(0,3))},beam(){},box(){}};const meta=appendStadiumBowl(mesh,sport);assert.deepEqual(meta,b);
  const vertices=[...quads,...tris].flat();assert(vertices.every(p=>p.every(Number.isFinite)));assert(vertices.every(([x,y,z])=>Math.abs(x)<=world.outerX+.001&&Math.abs(z)<=world.outerZ+.001&&y<=world.height+.001));
  // No seating/risers/roof above turf, including the actual four corners.
  assert(vertices.every(([x,y,z])=>y<=.15||Math.abs(x)>=world.halfX-.01||Math.abs(z)>=world.halfZ-.01));
  const first=quads.filter(q=>q.every(p=>Math.abs(p[1]-.42)<1e-8));assert(first.length>=64);
  for(const side of [-1,1])for(const axis of [0,2])assert(first.some(q=>q.every(p=>side*p[axis]>(axis===0?world.innerX-.1:world.innerZ-.1))));
  // Actual non-axis-aligned corner panels on all four quadrants, not four
  // straight bleacher boxes. At least four rounded bays per corner.
  for(const sx of [-1,1])for(const sz of [-1,1])assert(first.filter(q=>q.every(p=>sx*p[0]>world.innerX-4.1&&sz*p[2]>world.innerZ-4.1)&&Math.abs(q[1][0]-q[0][0])>.01&&Math.abs(q[1][2]-q[0][2])>.01).length>=4);
 }
});
