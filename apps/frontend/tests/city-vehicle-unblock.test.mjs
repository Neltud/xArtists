import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drive,CAR_RADIUS} from '../public/game/city-motion.mjs';
import {moveVehicle,blockedVehicle} from '../public/game/city-map.mjs';
import {NPC_RADIUS,carPersonContact,carTrafficContact,firstTrafficContact,trafficFeedbackReady,stopAt,impactLoss,impactSpeedFactor} from '../public/game/city-impacts.mjs';
import {STEP} from '../public/game/city-performance.mjs';
import {surfaceLabel} from '../public/game/city-hud-surface-locale.mjs';
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
const body=source.slice(source.indexOf('function driveStreet('),source.indexOf('function walkPastVehicles('));
function actual(car,before,now,people=[]){
 const holds=[],damage=[];
 const helpers={car,STEP,NPC_RADIUS,CAR_RADIUS,drive,moveVehicle,carPersonContact,carTrafficContact,firstTrafficContact,trafficFeedbackReady,stopAt,impactLoss,impactSpeedFactor,roadCondition:{car:100},trafficStep:()=>({before,now}),streetTraffic:{hold(i){holds.push(i);now[i]=before[i]}},streetCitizens:()=>people,roadFeedback:(...a)=>damage.push(a)};
 const step=new Function(...Object.keys(helpers),'let carHitAt=-10;\n'+body+'\nreturn driveStreet;')(...Object.values(helpers));
 return {step,holds,damage};
}
const origin=()=>({x:5,z:0,heading:Math.PI/2,speed:0});
test('NPC yielding permits reversing from a moving vehicle with no false damage or brake',()=>{
 const car=origin(),next=drive(car,-1,0,false,STEP),before=[{x:8.83,z:0}],now=[{x:8.78,z:0}];
 assert(firstTrafficContact(car,next,before,now,STEP));
 assert.equal(firstTrafficContact(car,next,before,before,STEP),null);
 const world=actual(car,before,now);world.step(-1,0,false,1);
 assert.deepEqual(world.holds,[0]);assert.deepEqual(world.damage,[]);assert.deepEqual(car,next);assert(car.x<5);assert(!car.braking);
});
test('real collision still stops, yields and does not cross the fixed NPC collider',()=>{
 const car={...origin(),speed:8},npc={x:8.83,z:0},world=actual(car,[npc],[npc]);
 world.step(1,0,false,1);assert.deepEqual(world.holds,[0]);assert(world.damage.length===1);assert(car.braking);assert.equal(car.obstruction,'traffic');assert(car.speed<8);assert(Math.hypot(car.x-npc.x,car.z-npc.z)>=CAR_RADIUS+NPC_RADIUS);assert(!blockedVehicle(car.x,car.z,CAR_RADIUS));
});
test('separating after the yield does not ignore a different actual collider',()=>{
 const car={...origin(),speed:-5},npcA={x:8.83,z:0},npcB={x:1.16,z:0};
 const world=actual(car,[npcA,npcB],[{x:8.73,z:0},npcB]);world.step(-1,0,false,1);
 assert(world.holds.includes(1));assert(car.braking);assert(Math.hypot(car.x-npcB.x,car.z-npcB.z)>=CAR_RADIUS+NPC_RADIUS-1e-8);
});

test('obstruction hint is ground-only and cleared during vehicle/flight/reset transitions',()=>{
 assert.match(source,/driving&&!inElectric&&car\.obstruction\?surface\('blocked'\)/);
 assert.match(source,/const surface=\(key,vars\)=>surfaceLabel\(gameLocale\.lang,key,vars\)/);
 assert.match(surfaceLabel('fr','blocked').text,/^Passage bloqué · relâche le frein, recule et contourne/);
 assert.match(surfaceLabel('en','blocked').text,/^Blocked passage · release the brake, reverse and go around/);
 for(const lang of ['fr','en','es','de','ru','uk','zh','ar']){const hint=surfaceLabel(lang,'blocked');assert.equal(hint.lang,lang);assert(hint.text.length>15);}
 assert.match(source,/function resetImpacts\(\)\{\s*delete car\.obstruction;/);
 assert.match(source,/if\(!electricInFlight\(before\)&&electricInFlight\(next\)\)\{delete car\.obstruction;/);
 assert.match(source,/driving=true\}delete car\.obstruction;electricFlight=electricGround/);
});
