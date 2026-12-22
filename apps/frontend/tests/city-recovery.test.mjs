import test from 'node:test';
import assert from 'node:assert/strict';
import {clinicBuilding,clinicExit,clinicRoom,impactRecovery,hospitalDue,addRecoveryRoom} from '../public/game/city-recovery.mjs';
import {buildings,blocked} from '../public/game/city-map.mjs';
test('a contact suspends play briefly, clinic is outside the module registry, and exit is clear',()=>{
 assert.equal(impactRecovery(10,0),null);
 assert.equal(impactRecovery(10,NaN),null);
 const fall=impactRecovery(10,5.2);
 assert.deepEqual(fall,{at:10,wakeAt:11.55});
 assert(!hospitalDue(fall,11.54)&&hospitalDue(fall,11.55));
 assert(!buildings.some(b=>b.id===clinicBuilding.id));
 assert(!blocked(clinicExit.x,clinicExit.z));
 assert(clinicRoom.entry.z>0&&clinicRoom.terminal.z<0);
 const parts=[];addRecoveryRoom({box(...a){parts.push(a)}});
 assert(parts.length>14&&parts.every(a=>a.slice(0,6).every(Number.isFinite)));
});
