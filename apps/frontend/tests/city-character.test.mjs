import {test} from 'node:test'
import assert from 'node:assert/strict'
import {characterMesh,gait,contactShadow,idleAttention} from '../public/game/city-character.mjs'
import {solarLighting} from '../public/game/city-visuals.mjs'
import {pedestrians} from '../public/game/city-life.mjs'
const mesh=()=>({p:[],tri(a,b,c){this.p.push(...a,...b,...c)},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)},box(){}})
test('articulated character geometry is finite, bounded and uses lower-cost distant LOD',()=>{
 let full=0,low=0
 for(const detail of [false,true])for(const speed of [0,.5,1])for(const facing of [0,Math.PI/2,Math.PI]){
  const m=mesh(),n=characterMesh(m,{x:10,z:-10,color:[.5,.4,.8],seconds:11.2,speed,facing,detail})
  assert.equal(n,m.p.length/9);assert(m.p.every(Number.isFinite))
  assert(m.normalOverrides?.length>0);for(const q of m.normalOverrides){assert(q.start+q.normals.length<=m.p.length);for(let i=0;i<q.normals.length;i+=3)assert(Math.abs(Math.hypot(...q.normals.subarray(i,i+3))-1)<1e-5)}
  for(let i=0;i<m.p.length;i+=3){assert(Math.abs(m.p[i]-10)<.55);assert(m.p[i+1]>=0&&m.p[i+1]<2);assert(Math.abs(m.p[i+2]+10)<.55)}
  if(detail)full=n;else low=n
 }
 assert(full>low&&full<2000&&low<650)
 const m=mesh();contactShadow(m,0,0,0,[.1,.1,.1]);assert.equal(m.p.length/9,12);assert(m.p.every(Number.isFinite))
})
test('idle, walking and running gait stays bounded and preserves opposing limbs',()=>{
 assert.deepEqual(gait(12,0),{stride:0,lift:0,oppositeLift:0,bob:0,arm:0})
 for(let t=0;t<20;t+=.05){
  const g=gait(t,1);assert(Math.abs(g.stride)<=.23);assert(g.lift+g.oppositeLift<=.10001);assert(g.bob>=0&&g.bob<=.028);assert(Math.abs(g.arm)<=.20)
 }
})
test('solar vectors remain normalized and palette varies across a day',()=>{
 for(let h=0;h<24;h+=.1){const s=solarLighting(h);assert(Math.abs(Math.hypot(...s.direction)-1)<1e-8);assert(s.tint.every(v=>v>=0&&v<=1))}
 assert.notDeepEqual(solarLighting(7).direction,solarLighting(17).direction)
 assert.notDeepEqual(solarLighting(12).tint,solarLighting(23).tint)
 assert.deepEqual(solarLighting(0,true),solarLighting(12,true))
})
test('ambient citizens retain stable appearance and face their actual direction',()=>{
 for(let t=0;t<1000;t+=.41){const a=pedestrians(t),b=pedestrians(t+.01);assert.equal(a.length,15);for(let i=0;i<a.length;i++){assert.deepEqual(a[i].skin,b[i].skin);assert.equal(a[i].phase,b[i].phase);const dx=b[i].x-a[i].x;if(Math.abs(dx)>.003&&a[i].facing===b[i].facing)assert.equal(Math.sign(dx),Math.sign(Math.sin(a[i].facing)))}}
 assert.equal(new Set(pedestrians(0).map(p=>p.skin.join(','))).size,5)
})

import {navigationCue,findRoute} from '../public/game/city-motion.mjs'
import {buildings} from '../public/game/city-map.mjs'
test('route cue is relative to camera and only points along a clear segment',()=>{
 const player={x:0,z:0},path=[player,{x:5,z:0}]
 assert.deepEqual(navigationCue(player,path,0),{direction:'→',distance:5})
 assert.deepEqual(navigationCue(player,path,-Math.PI/2),{direction:'↑',distance:5})
 assert.equal(navigationCue(player,[],0),null)
 const b=buildings[0],start=b.door
 assert.equal(navigationCue(start,[start,{x:b.x,z:b.z}],0),null)
 const route=findRoute({x:0,z:0},b.door)
 assert(route.length>1);assert(navigationCue({x:0,z:0},route,0))
})

import {nearbyCitizen,citizenDialogue} from '../public/game/city-life.mjs'
import {districts} from '../public/game/city-map.mjs'
test('NPC dialogue is local, proximity gated and recommends only real destinations',()=>{
 const citizens=pedestrians(0)
 assert.equal(new Set(citizens.map(p=>p.id)).size,15)
 assert.equal(nearbyCitizen(citizens[0],0).id,citizens[0].id)
 // Choose a point provably outside all dialogue radii, independent of the city layout.
 const distant=[{x:0,z:30},{x:0,z:-60},{x:135,z:90}].find(p=>citizens.every(c=>Math.hypot(p.x-c.x,p.z-c.z)>2.8))
 assert(distant);assert.equal(nearbyCitizen(distant,0),null)
 const first=citizens[0]
 assert.equal(nearbyCitizen({x:first.x,z:first.z},0,.1).id,first.id)
 assert.equal(nearbyCitizen(first,0,0),null)
 assert.equal(nearbyCitizen({x:NaN,z:0},0),null)
 for(const d of districts){const tip=citizenDialogue(d.id);assert(tip.text.length>20);assert(buildings.some(b=>b.id===tip.destination))}
})

test('four authored silhouettes stay distinct across both graphics tiers',()=>{
 for(const detail of [false,true]){
  const bodies=['explorer','curator','visitor','architect'].map(style=>{
   const m=mesh();
   characterMesh(m,{x:0,z:0,color:[.5,.4,.8],style,detail});
   return m.p;
  });
  assert.equal(new Set(bodies.map(p=>p.join(','))).size,4);
  assert(bodies.every(p=>p.length/9<(detail?1400:550)));
 }
 assert.deepEqual(pedestrians(0).map(p=>p.style),pedestrians(20).map(p=>p.style));
 assert.equal(new Set(pedestrians(0).map(p=>p.style)).size,3);
});

test('wardrobe choices stay independent, bounded and safe with malformed saved values',async()=>{
 const {avatarOutfits,normalizeAvatarOutfit}=await import('../public/game/city-character.mjs');
 assert.deepEqual(avatarOutfits,['future','vintage','astral','eagle','nocturne','solar']);
 for(const val of [undefined,null,'__proto__','vintage '])assert.equal(normalizeAvatarOutfit(val),'future');
 assert.equal(normalizeAvatarOutfit('vintage'),'vintage');
 for(const detail of [true,false]){
  const bodies=avatarOutfits.map(style=>{
   const m=mesh();
   characterMesh(m,{x:0,z:0,color:[.5,.4,.8],style,detail,speed:.7,seconds:4});
   assert(m.p.every(Number.isFinite));
   assert(m.p.length/9<(detail?1920:900));
   for(let i=0;i<m.p.length;i+=3)assert(Math.abs(m.p[i])<.52&&m.p[i+1]>=0&&m.p[i+1]<2);
   return m.p;
  });
  assert.equal(new Set(bodies.map(p=>p.join(','))).size,avatarOutfits.length);
 }
});

test('listening and observing blend continuously into walking with no additional geometry',()=>{
 for(const gesture of ['listen','observe']){
  assert(idleAttention(gesture,0,3,.4,1).height>0);
  assert.deepEqual(idleAttention(gesture,.25,3,.4,1),{reach:0,forward:0,height:0});
  assert.deepEqual(idleAttention(gesture,0,3,.4,-1),{reach:0,forward:0,height:0});
  for(const detail of [false,true]){
   const pose=(speed,mode=gesture)=>{const m=mesh();characterMesh(m,{x:0,z:0,color:[.5,.4,.8],detail,seconds:3,phase:.4,speed,gesture:mode});return m.p};
   const a=pose(.0999),b=pose(.1001),neutral=pose(.25,'none'),walk=pose(.25);
   assert.equal(a.length,b.length);assert.equal(a.length,pose(.0999,'none').length);
   assert(Math.max(...a.map((v,i)=>Math.abs(v-b[i])))<.005);
   assert.deepEqual(walk,neutral);assert.notDeepEqual(pose(0),pose(0,'none'));
  }
 }
 assert(Object.values(idleAttention('observe',NaN,NaN,NaN,1)).every(Number.isFinite));
});
