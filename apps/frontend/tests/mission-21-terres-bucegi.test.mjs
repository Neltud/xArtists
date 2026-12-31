import test from 'node:test';
import assert from 'node:assert/strict';
import {BUCEGI_SET,bucegiHeightAt,bucegiWalkable,addBucegiExpedition} from '../public/game/mission-21-terres-bucegi.mjs';
test('Bucegi terrain is finite and has accessible entry',()=>{
 for(let x=-80;x<=80;x+=10)for(let z=-80;z<=80;z+=10)assert.ok(Number.isFinite(bucegiHeightAt(x,z)));
 assert.equal(bucegiWalkable(BUCEGI_SET.entry.x,BUCEGI_SET.entry.z),true);
 assert.equal(bucegiWalkable(BUCEGI_SET.caveMouth.x,BUCEGI_SET.caveMouth.z),true);
 assert.equal(bucegiWalkable(1000,0),false);
});
test('Bucegi mesh builds terrain and cave with budget',()=>{
 let quads=0,boxes=0;const mesh={quad(){quads++},box(){boxes++}};
 const result=addBucegiExpedition(mesh,{detail:false});
 assert.equal(quads,256);assert.ok(boxes>=20);assert.equal(result.triangles,512);
 assert.throws(()=>addBucegiExpedition(null),TypeError);
});
