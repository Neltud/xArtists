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

import {MATCH_ENGINE_VERSION,tacticalTargets,tacticalPassOptions} from '../public/game/arena-match.mjs';
import {createMatch as createLegacyMatch,stepMatch as stepLegacyMatch} from '../public/game/arena-match-v1.mjs';
import {ARENA_ENGINE_VERSION,LEGACY_ARENA_ENGINE_VERSION} from '../public/game/arena-proof.mjs';
test('v2 assigns actual support, width, keeper, one presser and distinct goal-side marking from the same pre-tick state',()=>{
 for(const sport of Object.keys(SPORTS)){
  const m=createMatch(sport,42),plan=tacticalTargets(m),owner=m.players[m.ball.owner],football=sport==='football';assert.equal(plan.size,m.players.length);
  assert.equal(plan.get(owner.id).role,'carrier');assert.equal(m.players.filter(p=>p.team!==owner.team&&plan.get(p.id).role==='press').length,1);
  const marks=m.players.filter(p=>p.team!==owner.team&&plan.get(p.id).role==='mark').map(p=>plan.get(p.id));assert(marks.length>=3);assert.equal(new Set(marks.map(p=>p.markId)).size,marks.length);
  for(const a of marks){const mark=m.players[a.markId];assert(a.x>=mark.x-.001,'team 1 marks goal-side of team 0 receiver');}
  const wide=m.players.filter(p=>p.team===owner.team&&plan.get(p.id).role==='wide-run').map(p=>plan.get(p.id));assert(wide.length>=2);assert(wide.some(p=>p.z<0)&&wide.some(p=>p.z>0));assert(Math.max(...wide.map(p=>p.z))-Math.min(...wide.map(p=>p.z))>=m.spec.halfZ*.8);
  if(football){assert.equal(m.players.filter(p=>plan.get(p.id).role==='keeper').length,2);assert.equal(m.players.filter(p=>p.team===0&&plan.get(p.id).role==='rest-defence').length,2);}
  const before=m.players.map(p=>({...p}));stepMatch(m);let moving=0;
  for(const p of m.players){const a=before[p.id],q=plan.get(p.id),dx=q.x-a.x,dz=q.z-a.z;assert([p.x,p.z,q.x,q.z].every(Number.isFinite));if(Math.hypot(dx,dz)>.1){assert((p.x-a.x)*dx+(p.z-a.z)*dz>0);moving++;}}
  assert(moving>=m.players.length-2,'planned tactics actually move NPCs');
 }
});
test('clear forward receiver beats a blocked lane, actual pass and pressure-aware shot follow tactical choice',()=>{
 const m=createMatch('football',2),owner=m.players[m.ball.owner];Object.assign(owner,{x:0,z:0});m.ball.x=0;m.ball.z=0;m.delay=0;m.tackleDelay=99;m.possession=1.2;
 const allies=m.players.filter(p=>p.team===0&&p!==owner&&p.role!==0),opponents=m.players.filter(p=>p.team!==0);
 const blocked=allies[0],clear=allies[1];Object.assign(blocked,{x:11,z:0});Object.assign(clear,{x:9,z:6});for(const p of allies.slice(2))Object.assign(p,{x:-10,z:-8});
 for(const [i,p] of opponents.entries())Object.assign(p,{x: i===1?5:-14,z:i===1?0:10-i});
 const ranked=tacticalPassOptions(m,owner);assert.equal(ranked[0].p.id,clear.id);assert(ranked.find(a=>a.p===blocked).lane<.1);assert(ranked[0].lane>2);
 stepMatch(m);assert.equal(m.ball.flight?.kind,'pass');assert.equal(m.ball.flight.targetId,clear.id);assert.equal(m.passes[0],1);
 const shot=createMatch('football',3),carrier=shot.players[shot.ball.owner];Object.assign(carrier,{x:18,z:0});shot.ball.x=18;shot.ball.z=0;shot.delay=0;shot.tackleDelay=99;shot.possession=.9;
 for(const [i,p] of shot.players.filter(p=>p.team===1).entries())Object.assign(p,{x:-12,z:-10+i*3});stepMatch(shot);assert.equal(shot.ball.flight?.kind,'shot');assert.equal(shot.shots[0],1);
});
test('exact historical v1 football AND basketball receipts replay and hash unchanged; v2 is explicit and version tampering fails',async()=>{
 assert.equal(ARENA_ENGINE_VERSION,MATCH_ENGINE_VERSION);assert.equal(ARENA_ENGINE_VERSION,'xa-arena-match-v2');assert.equal(LEGACY_ARENA_ENGINE_VERSION,'xa-arena-match-v1');
 const inputs=[{tick:0,input:{play:true,x:1,z:0,pass:false,shoot:false}},{tick:15,input:{play:true,x:0,z:0,pass:false,shoot:false}},{tick:28,input:{play:true,x:0,z:0,pass:true,shoot:false}},{tick:29,input:{play:true,x:0,z:0,pass:false,shoot:false}},{tick:50,input:{play:true,x:0,z:0,pass:false,shoot:true}},{tick:51,input:{play:true,x:0,z:0,pass:false,shoot:false}},{tick:55,input:{play:false,x:0,z:0,pass:false,shoot:false}}];
 const golden=[['football',{tick:2700,score:[5,3],shots:[7,8],passes:[8,6],steals:[25,27]},'c80a225911ae04d83d4f075e7add7343881e0b163ab3222e4e70fd52d1b46060'],['basketball',{tick:2250,score:[23,27],shots:[11,11],passes:[2,2],steals:[2,2]},'9a1759fc1cc9f73b564b9da09e4aa473bc511cc16e7efb47507f6a21b744c69a']];
 for(const [sport,result,hash] of golden){
  const historical={version:LEGACY_ARENA_ENGINE_VERSION,scope:'local-fictional-sports',sport,clubs:[0,2],seed:20261222,inputs,result};assert.deepEqual(canonicalMatchProof(historical),historical);assert.deepEqual(replayMatchProof(historical),result);assert.equal(await hashMatchProof(historical),hash);
  const altered={...historical,version:ARENA_ENGINE_VERSION};assert.throws(()=>replayMatchProof(altered),/non reproductible/);assert.throws(()=>replayMatchProof({...historical,version:'unknown'}),/Format de preuve/);
  const old=createLegacyMatch(sport,20261222,[0,2]);let i=0,input={};while(!old.finished){if(inputs[i]?.tick===old.tick)input=inputs[i++].input;stepLegacyMatch(old,input);}assert.deepEqual(buildMatchProof(old,inputs),historical);
  const current=createMatch(sport,20261222,[0,2]);let j=0,now={};while(!current.finished){if(inputs[j]?.tick===current.tick)now=inputs[j++].input;stepMatch(current,now);}const proof=buildMatchProof(current,inputs);assert.equal(proof.version,ARENA_ENGINE_VERSION);assert.deepEqual(replayMatchProof(proof),proof.result);assert.match(await hashMatchProof(proof),/^[0-9a-f]{64}$/);
 }
});

test('basketball halftime alternates opening possession without adding points or statistics',()=>{
 const m=createMatch('basketball',20261222);assert.equal(m.players[m.ball.owner].team,0);
 const half=Math.floor(m.spec.seconds/DT/2);while(m.tick<half-1)stepMatch(m);
 const prior={score:[...m.score],shots:[...m.shots],passes:[...m.passes],steals:[...m.steals]};stepMatch(m);
 assert.equal(m.tick,half);assert.equal(m.players[m.ball.owner].team,1);assert.equal(m.ball.flight,null);
 for(const k of Object.keys(prior))assert.deepEqual(m[k],prior[k]);assert.match(m.event,/Reprise · possession/);
});
