import test from 'node:test';
import assert from 'node:assert/strict';
import {entrySign} from '../public/game/city-entry.mjs';
import {buildings,blocked} from '../public/game/city-map.mjs';

const museum=buildings.find(b=>b.id==='museum');
const front=(x,z)=>[x,2,z];
test('a nearby entrance takes priority over a guided destination; the sign sits at the lintel',()=>{
 const target=buildings.find(b=>b.id==='studio'),player=museum.door;
 const sign=entrySign(buildings,target,player,front(player.x,player.z+4),blocked);
 assert.equal(sign?.name,museum.name);
 assert.equal(sign?.near,true);
 assert.deepEqual(sign?.anchor,[museum.door.x,3.04,museum.z+museum.depth/2+.24]);
});
test('a guided sign is limited to the front, line of sight and readable local range',()=>{
 const player={x:museum.door.x,z:museum.door.z+7},eye=front(player.x,player.z+4);
 const sign=entrySign([museum],museum,player,eye,()=>false);
 assert.equal(sign?.distance,7);
 assert.equal(sign?.near,false);
 assert.equal(entrySign([museum],museum,player,eye,()=>true),null);
 assert.equal(entrySign([museum],museum,player,front(eye[0],museum.z),()=>false),null);
 assert.equal(entrySign([museum],museum,{x:eye[0],z:eye[2]+100},eye,()=>false),null);
 assert.equal(entrySign([museum],null,player,eye,()=>false),null);
});
