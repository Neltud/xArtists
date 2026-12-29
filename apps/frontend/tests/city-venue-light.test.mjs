import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {districtLight} from '../public/game/city-visuals.mjs';
import {venueLight} from '../public/game/city-venue-light.mjs';

test('venue white balance is stable, bounded and keeps district brightness',()=>{
 const y=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
 const halls=new Set();
 for(const b of buildings){
  const district=districtLight(b.group);
  for(const zone of roomZonesFor(b)){
   const r=roomFor(b,zone),rgb=venueLight(r,district);
   assert.equal(venueLight(r,district),rgb);
   assert(rgb.every(v=>Number.isFinite(v)&&v>=.66&&v<=1.18),b.id);
   assert(Math.abs(y(rgb)-y(district))<.005,b.id);
   if(zone==='hall')halls.add(rgb.join(','));
  }
 }
 assert.equal(halls.size,48);
 const base=[1,1,1];
 assert.equal(venueLight({id:'outside'},base),base);
});
