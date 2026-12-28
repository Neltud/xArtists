import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {exteriorShadowCasters,SHADOW_LIMIT} from '../public/game/city-ground-shadow.mjs';
import {silverMoon} from '../public/game/city-silver-moon.mjs';
import {lunarTowers,lunarGround} from '../public/game/city-lunar-access.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {solarLighting} from '../public/game/city-visuals.mjs';
const slots=a=>Array.from({length:SHADOW_LIMIT},(_,i)=>Array.from(a.slice(i*4,i*4+4))).filter(p=>p[2]>0);
test('daylight exterior uses fixed eight slots; actual player/PNJ/vehicle and architecture remain eligible at mobile budget',()=>{
 const p={x:109,z:80},a=Array.from({length:22},(_,i)=>({x:p.x+.3+i*.6,z:p.z+i*.2}));
 const selected=slots(exteriorShadowCasters({focus:p,player:p,actors:a,vehicles:[{x:109.1,z:80.1}],buildings,landmarks:lunarTowers,sun:solarLighting(11).direction}));
 assert.equal(selected.length,8);assert.deepEqual(selected[0].slice(0,2),[109,80]);assert(selected[0][3]<0);assert(selected.some(s=>s[2]>1&&s[3]<0),'nearby vehicle caster');assert(selected.some(s=>s[2]<.3&&s[3]<0&&s[0]!==109),'nearby resident caster');assert(selected.filter(s=>s[3]>0).length>=4);
});
test('Lune d’argent actual towers participate when their authored projected shadows can reach the player approach',()=>{
 const p={x:109,z:119.5};assert(lunarGround(p)!==null);
 const selected=slots(exteriorShadowCasters({focus:p,player:p,landmarks:lunarTowers,sun:solarLighting(16).direction}));
 for(const t of lunarTowers)assert(selected.some(s=>s[0]===t.x&&s[1]===t.z&&s[3]>0),t.id);
 assert.equal(silverMoon.door.z,80);
});
test('airborne, driving, invalid input and empty lists do not create a ghost player contact; deterministic bounded packing',()=>{
 const p={x:0,z:0};assert.equal(slots(exteriorShadowCasters({focus:p,player:p,lift:1})).length,0);assert.equal(slots(exteriorShadowCasters({focus:p,player:p,driving:true})).length,0);
 assert.equal(slots(exteriorShadowCasters({focus:{x:NaN,z:0},player:p})).length,0);
 const input={focus:p,player:p,actors:[{x:1,z:1},{x:NaN,z:2}],vehicles:[{x:2,z:3}],buildings:[{x:4,z:5,w:8,depth:9,height:13}]};assert.deepEqual(exteriorShadowCasters(input),exteriorShadowCasters(input));
});
test('receiver shader uses actual horizontal surface, soft penumbra, dynamic contributions independently of optional static PCF',()=>{
 const s=readFileSync(new URL('../public/game/city-visuals.mjs',import.meta.url),'utf8'),city=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert.match(s,/pos.y<shadowGroundY-.22\|\|pos.y>shadowGroundY\+\.075\|\|n.y<\.55/);
 assert.match(s,/min\(solarVisibility\(n,key,projectedShadow.x\*buildingOcclusion\),projectedShadow.y\)/);
 assert.match(s,/slope=-sunDir.xz\/sunY/);assert.match(s,/delta=slope\*min\(abs\(c.w\),limit\*sunY\)/);
 assert.match(s,/smoothstep\(max\(\.015,radius-soft\),radius\+soft,dist\)/);
 assert.match(city,/if\(detail&&inside&&!interiorContactEligible\(\{inside,inspection,overview,introCamera,film\}\)\)contactShadow/);
 assert(!city.includes('contactShadow(m,p.x,p.z,.15'));assert(!city.includes('contactShadow(m,car.x,car.z,.02'));
 assert.match(city,/inside\?0:\.15\+worldGround\(player\)/);
 assert.match(city,/exteriorShadowCasters\(\{focus:player,player,actors:streetCitizens\(elapsed\)/);
});

test('Fluidité cap is four slots, balanced between actor and architecture even in a dense crowd',()=>{
 const p={x:109,z:119.5},a=Array.from({length:22},(_,i)=>({x:p.x+.3+i*.6,z:p.z+i*.2}));
 const out=exteriorShadowCasters({focus:p,player:p,actors:a,buildings,landmarks:lunarTowers,sun:solarLighting(16).direction,low:true});
 assert.equal(out.length,32);assert.equal(slots(out).length,4);assert.equal(slots(out).filter(q=>q[3]<0).length,2);assert.equal(slots(out).filter(q=>q[3]>0).length,2);assert(out.slice(16).every(v=>v===0));
 const shader=readFileSync(new URL('../public/game/city-visuals.mjs',import.meta.url),'utf8');assert.match(shader,/if\(detailLevel<\.5&&i>=4\)break/);assert.match(shader,/lessThan\(offset,min\(vec2\(0\.\),delta\)-vec2\(reach\)\)/);
});
test('conservative broad phase cannot discard any nonzero shadow contribution across sampled solar angles and cloud',()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));let examined=0,rejected=0;
 for(const hour of [6.5,9,12,15,17.5])for(const cloud of [0,.5,1])for(const [r,h] of [[.29,-1.72],[1.04,-1.38],[3.3,22.21],[6,13]]){
  const sun=solarLighting(hour).direction,actor=h<0,limit=actor?6:30,sy=Math.max(.24,sun[1]),d=[-sun[0]/sy*Math.min(Math.abs(h),limit*sy),-sun[2]/sy*Math.min(Math.abs(h),limit*sy)];
  const reach=r+(actor?.075+r*.15+.16+.21*cloud:.12+r*.20+.65+.70*cloud);
  for(let x=-32;x<=32;x+=1.3)for(let z=-32;z<=32;z+=1.5){
   examined++;if(x>=Math.min(0,d[0])-reach&&x<=Math.max(0,d[0])+reach&&z>=Math.min(0,d[1])-reach&&z<=Math.max(0,d[1])+reach)continue;
   rejected++;const t=clamp((x*d[0]+z*d[1])/Math.max(.001,d[0]**2+d[1]**2),0,1),dist=Math.hypot(x-d[0]*t,z-d[1]*t);
   const radius=actor?r*(1-.32*t):r,soft=actor?.075+r*.15+t*(.16+.21*cloud):.12+r*.20+t*(.65+.70*cloud);
   assert(dist>=radius+soft-1e-8,'broad phase discarded actual shadow');
  }
 }
 assert(examined>100000&&rejected>examined*.85);console.log({examined,rejected});
});
