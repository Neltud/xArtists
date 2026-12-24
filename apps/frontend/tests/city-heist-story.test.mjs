import test from 'node:test';
import assert from 'node:assert/strict';
import {HEIST_CAST,HEIST_DURATION,HEIST_PRESENTATION,heistShots,heistShotAt,heistAnniversary,heistWalkPath,sampleHeistWalk} from '../public/game/city-heist-story.mjs';
import {buildings,blocked} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked} from '../public/game/city-life.mjs';
import {genesisCharacter} from '../public/game/city-genesis-npc.mjs';
test('the protagonist is the exact existing approved Genesis character',()=>{
 const braise=genesisCharacter(HEIST_CAST.braise.id);assert.equal(braise.name,'Braise');assert.equal(braise.id,HEIST_CAST.braise.genesis);assert.equal(braise.index,37);
});
test('74-second uninterrupted visual story and internal date attribution',()=>{
 assert.equal(HEIST_DURATION,74);assert.equal(heistShotAt(10).shot.id,'embodiment');assert.equal(heistShotAt(74).shot.id,'art');
 assert.equal(HEIST_PRESENTATION.continuousCamera,true);for(const field of ['onScreenText','dialogue','voices','music'])assert.equal(HEIST_PRESENTATION[field],false);
 for(const shot of heistShots){assert.equal('title' in shot,false);assert.equal('caption' in shot,false);assert.ok(shot.cue);}
 assert.equal(heistAnniversary('2026-12-24').days,954);
 assert.match(heistAnniversary('2026-12-24').attribution,/non vérifié/);assert.equal(heistAnniversary('2026-02-31'),null);
});
test('walkable shot paths sample real city and hall collision functions',()=>{
 for(const scene of heistShots.filter(s=>['walk','arrival','museum'].includes(s.id))){
  const b=buildings.find(b=>b.id===scene.place),room=roomFor(b,'hall'),path=heistWalkPath(scene,b,room);
  for(let i=0;i<=40;i++){
   const p=sampleHeistWalk(path,i*scene.duration/40,scene.duration);
   assert.ok(Number.isFinite(p.facing));assert.equal(scene.space==='street'?blocked(p.x,p.z,.65):insideBlocked(room,p.x,p.z),false,scene.id);
  }
  assert.equal(sampleHeistWalk(path,scene.duration,scene.duration).speed,0);
 }
});
