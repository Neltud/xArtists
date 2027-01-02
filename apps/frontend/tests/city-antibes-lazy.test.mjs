import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as antibes from '../public/game/city-antibes-runtime.mjs';
const {antibesDateReady,antibesLoadEligible}=antibes;
import {secretPathDay,secretPathSite,secretPathCenter,SECRET_PATH_SEGMENTS} from '../public/game/city-secret-path.mjs';
import {ANTIBES_RETURN} from '../public/game/city-antibes-placement.mjs';
import {readCheckpoint} from '../public/game/city-motion.mjs';

test('UTC Jan 2 unlocks preparation but distant city travel never downloads the shared terrain solely because time passed',()=>{
 const closed=secretPathDay('2027-01-01'),open=secretPathDay('2027-01-02'),later=secretPathDay('2027-01-03');
 assert.equal(closed.open,SECRET_PATH_SEGMENTS-1);assert.equal(open.open,SECRET_PATH_SEGMENTS);assert(!antibesDateReady(closed));assert(antibesDateReady(open));assert(antibesDateReady(later));
 const spawn=readCheckpoint(null).player;
 for(const session of [closed,open,later]){assert(!antibesLoadEligible(spawn,{session}));assert(!antibesLoadEligible({x:0,z:0},{session}));assert(!antibesLoadEligible({x:NaN,z:0},{session}));}
 assert(!antibesLoadEligible(secretPathSite.door,{session:closed}));assert(!antibesLoadEligible(secretPathSite.door,{session:open,inside:true}));
});

test('direct artwork entry, canonical saved return and physical approach trigger preparation before the connector without changing the UTC gate',()=>{
 const session=secretPathDay('2027-01-02'),[x0,z0,x1,z1]=secretPathSite.rect,z=(z0+z1)/2;
 const saved=readCheckpoint(JSON.stringify({player:ANTIBES_RETURN,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:Math.PI/2})).player;
 assert.deepEqual(saved,ANTIBES_RETURN);assert(antibesLoadEligible(saved,{session}));assert(antibesLoadEligible(secretPathSite.door,{session}));
 assert(!antibesLoadEligible({x:x1+41,z},{session}));assert(antibesLoadEligible({x:x1+40,z},{session}));assert(antibesLoadEligible({x:x1+20,z},{session}));
 for(let x=x1;x>=x0;x-=2)assert(antibesLoadEligible({x,z:secretPathCenter(x)},{session}),String(x));
 assert(antibesLoadEligible({x:x0-1,z:secretPathCenter(x0)},{session}));
});

test('native loader checks the real approach before requesting the shared mesh, and only activates after verified geometry and GPU upload',()=>{
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),start=source.indexOf('function initAntibes(){'),end=source.indexOf('function drawAntibes(){',start),body=source.slice(start,end);
 const gate=body.indexOf('antibesDateReady()'),proximity=body.indexOf('antibesLoadEligible(player,{inside:!!inside})'),download=body.indexOf("import('./city-water-memory-pack.mjs')"),validate=body.indexOf('validateAntibesRuntime(pack.waterMeshGroups)'),upload=body.indexOf('antibesNearBuffer=upload('),active=body.indexOf('antibesState=state;setTerrainOverride(');
 assert(start>=0&&end>start&&gate>=0&&gate<proximity&&proximity<download&&download<validate&&validate<upload&&upload<active);
 assert(body.includes("canvas.dataset.antibesState='deferred'"));assert(body.includes("if(gl.getError()!==gl.NO_ERROR)throw"));
 assert(body.includes('recoverAntibesPosition(antibesSaved,state)'));assert(source.includes('if(!antibesState&&!antibesLoading&&!antibesFailed&&gl&&program&&!inside)initAntibes();'));
 assert(source.includes('target=secretPathSite;initAntibes();saveCheckpoint();openSecretPathDialog();'));
});

test('actual native loader makes no request far away on Jan 2 and schedules only once on real approach, direct entry and saved return',async()=>{
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),start=source.indexOf('function initAntibes(){'),end=source.indexOf('function drawAntibes(){',start);
 const session=secretPathDay('2027-01-02');
 // VM executes the exact production handler. A dynamic import is deliberately
 // unavailable in this CPU test; it rejects without network or geometry upload.
 // Observe real loading transition synchronously before that rejection.
 function fixture(player,inside=null){
  const ctx={player,inside,antibesDateReady:()=>session.open===SECRET_PATH_SEGMENTS,antibesLoadEligible:(p,o)=>antibesLoadEligible(p,{...o,session}),canvas:{dataset:{}},antibesLoading:false,antibesState:null,antibesFailed:false,gl:{},program:{},antibesNearBuffer:null,antibesFarBuffer:null,antibesConnectorBuffer:null,setTerrainOverride(){},console:{warn(){}}};
  const init=runInNewContext(source.slice(start,end)+'\ninitAntibes',ctx);return{ctx,init};
 }
 const far=fixture(readCheckpoint(null).player);far.init();assert.equal(far.ctx.antibesLoading,false,'distant artwork mesh must remain lazy');assert.equal(far.ctx.canvas.dataset.antibesState,'deferred');
 const room=fixture(secretPathSite.door,{});room.init();assert.equal(room.ctx.antibesLoading,false);
 for(const p of [secretPathSite.door,ANTIBES_RETURN,{x:secretPathSite.rect[2]+20,z:secretPathSite.door.z}]){
  const {ctx,init}=fixture(p);init();assert(ctx.antibesLoading);assert.equal(ctx.canvas.dataset.antibesState,'loading');assert.equal(ctx.antibesState,null);init();assert(ctx.antibesLoading,'duplicate frame does not request while in flight');
 }
 // Let all local rejected imports complete; no fake active state is produced.
 await new Promise(resolve=>setImmediate(resolve));
});
