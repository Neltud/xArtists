import test from 'node:test';
import assert from 'node:assert/strict';
import {REFLECTOR_LIMIT,TRAFFIC_LIGHT_LIMIT,packVehicleLighting} from '../public/game/city-vehicle-lighting.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {fragmentSource} from '../public/game/city-visuals.mjs';

test('bounded real city reflection proxies vary with actual place, no collision mutation',()=>{
 const focus={x:buildings[0].x,z:buildings[0].z}, before=JSON.stringify(buildings);
 const a=packVehicleLighting(buildings,[],focus),b=packVehicleLighting(buildings,[],buildings.at(-1));
 assert.equal(a.bounds.length,REFLECTOR_LIMIT*4);assert.equal(a.facades.length,REFLECTOR_LIMIT*4);
 assert.deepEqual([...a.bounds.slice(0,4)],[buildings[0].x,buildings[0].z,buildings[0].w*.5,buildings[0].depth*.5].map(Math.fround));
 assert(a.facades[0]>0);assert.notDeepEqual(a.bounds,b.bounds);
 assert([a.bounds,a.facades,a.traffic].every(a=>a.every(Number.isFinite)));
 assert.equal(JSON.stringify(buildings),before);
});

test('nearest traffic orientation, fixed light budget and disabled empty tier',()=>{
 const vehicles=Array.from({length:20},(_,i)=>({x:i*3,z:0,heading:i*Math.PI/2}));
 const a=packVehicleLighting([],vehicles,{x:8,z:0});
 assert.equal(a.traffic.length,TRAFFIC_LIGHT_LIMIT*4);
 assert.equal(a.traffic[0],9);
 assert(Math.abs(a.traffic[3]+1)<1e-6);
 for(let i=0;i<a.traffic.length;i+=4)assert(Math.abs(Math.hypot(a.traffic[i+2],a.traffic[i+3])-1)<1e-6);
 for(const a of Object.values(packVehicleLighting(buildings,vehicles,{x:0,z:0},false)))assert(a.every(n=>n===0));
 for(const a of Object.values(packVehicleLighting(buildings,[{x:0,z:0,heading:NaN}],{x:NaN,z:0})))assert(a.every(n=>n===0));
 assert.match(fragmentSource,/facadeHit\(pos,reflected,rect,facade.x\)/);
 assert.match(fragmentSource,/urbanSun\(worldPos,key\)/);
 assert.match(fragmentSource,/vehicleGround\(worldPos\)/);
});
