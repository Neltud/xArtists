import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packInteriorContacts,interiorContactEligible,INDOOR_CONTACT_LIMIT} from '../public/game/city-interior-contact.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {packArchitecturalLights} from '../public/game/city-architectural-light.mjs';
const slots=a=>Array.from({length:INDOOR_CONTACT_LIMIT},(_,i)=>Array.from(a.slice(i*4,i*4+4))).filter(p=>p[2]>0);
const b=id=>buildings.find(b=>b.id===id);
test('real Studio and Lab rack floor footprints receive anchored shadows from actual ceiling fixtures, in both tiers',()=>{
 for(const id of ['studio','lab'])for(const zone of ['hall','wing','upper']){
  const room=roomFor(b(id),zone);if(room.archiveScene)continue;
  const player=room.entry,fixtures=packArchitecturalLights(room,player,undefined,new Float32Array(16),{ceiling:true});
  assert(fixtures.some((v,i)=>i%4===3&&Math.abs(v)>.01));
  const quality=slots(packInteriorContacts(room,player,[],fixtures)),mobile=slots(packInteriorContacts(room,player,[],fixtures,{low:true}));
  assert.equal(quality.length,4);assert.equal(mobile.length,4);assert(quality[0][3]<0);assert(quality.slice(1).every(q=>q[3]>0));
  for(const o of room.objects){
   const q=quality.slice(1).find(q=>Math.abs(q[0]-o.x)<.14&&Math.abs(q[1]-o.z)<.14);
   assert(q,'missing actual object contact '+id+' '+zone+' '+o.kind);
   assert(Math.abs(q[0]-o.x)<=q[2]&&Math.abs(q[1]-o.z)<=q[3]);
  }
 }
});
test('light bias is away from a real higher fixture; unlit floor retains symmetric ambient contact',()=>{
 const room={objects:[{kind:'rack',x:2,z:0,w:1.7,d:1.4,h:2.7}],fixtures:[]},p={x:0,z:0};
 const symmetric=slots(packInteriorContacts(room,p,[],new Float32Array(16))),light=slots(packInteriorContacts(room,p,[],new Float32Array([-3,5,0,2,...Array(12).fill(0)])));
 assert.deepEqual(symmetric[0],[0,0,.25,Math.fround(-.18)]);
 assert(light[0][0]>0&&light[0][0]<=.09);assert(light[1][0]>2&&light[1][0]<=Math.fround(2.13));
 assert(Math.abs(light[1][0]-2)+.85<=light[1][2]+1e-6);
 const tooLow=slots(packInteriorContacts(room,p,[],new Float32Array([-3,1,0,2,...Array(12).fill(0)])));
 assert.deepEqual(tooLow,symmetric);
});
test('bounded mobile and quality contacts; real floor objects prioritized, floating or wall fixtures ignored',()=>{
 const room={objects:Array.from({length:12},(_,i)=>({kind:'rack',x:1+i,z:0,w:.8,d:.8,h:2})),fixtures:[{kind:'wall',x:0,z:0,w:1,d:1,h:4}]},p={x:0,z:0};
 const hi=slots(packInteriorContacts(room,p)),lo=packInteriorContacts(room,p,[],[],{low:true});
 assert.equal(hi.length,8);assert.equal(slots(lo).length,4);assert(lo.slice(16).every(v=>v===0));assert.equal(hi.filter(q=>q[3]<0).length,1);
 assert.equal(slots(packInteriorContacts(room,p,[],[],{lift:1})).filter(q=>q[3]<0).length,0);
 assert.equal(slots(packInteriorContacts(room,{x:NaN,z:0})).length,0);
});
test('museum and PBR archive, staircase, inspection, cinematic, and overview preserve their existing coordinate-specific fallback',()=>{
 const inside={room:{id:'studio'}};assert(interiorContactEligible({inside}));
 for(const v of [{inside:null},{inside:{...inside,museum:{}}},{inside:{...inside,stair:{}}},{inside:{room:{archiveScene:true}}},{inside,inspection:true},{inside,overview:true},{inside,introCamera:true},{inside,film:true}])assert(!interiorContactEligible(v));
});
test('production shader uses separate floor receiver and existing lights, preserves exterior V2 and bounded inner AO',()=>{
 const s=readFileSync(new URL('../public/game/city-visuals.mjs',import.meta.url),'utf8'),city=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert.match(s,/if\(interior>\.5\)\{if\(interiorContactReady>\.5\|\|detailLevel<\.5/);
 assert.match(s,/float roomContact\(vec3 pos,vec3 n,float kind\)/);
 assert.match(s,/pos.y<-.025\|\|pos.y>\.085\|\|n.y<\.55/);
 assert.match(s,/shade=min\(shade,1\.-weight\*\(c.w<0\.\?\.34:\.32\)\)/);
 assert.match(s,/lit\*=roomContact\(worldPos,n,kind\)/);
 assert.match(city,/packInteriorContacts\(inside.room,player,interiorResidents\(\),roomLightBuffer,\{low:!detail,lift:jump.height\}\)/);
 assert.match(city,/if\(detail&&inside&&!interiorContactEligible/);
});
