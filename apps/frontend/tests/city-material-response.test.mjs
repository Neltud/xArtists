import test from 'node:test';
import assert from 'node:assert/strict';
import {fragmentSource,vertexSource,solarLighting} from '../public/game/city-visuals.mjs';
import {MATERIAL,materialColor} from '../public/game/city-luxury.mjs';
test('the production fragment shader has oriented, faded material relief and independent cavity/roughness response',()=>{
 for(const id of ['asphalt','paving','limestone','stone','plaster','marble','wood','skin','worsted','ashlar']){
  const desc=materialColor([.6,.5,.4],id).material;
  assert.equal(desc[0],MATERIAL[id]);assert(desc.every(Number.isFinite));
 }
 assert.match(fragmentSource,/vec3 reliefNormal\(vec3 n,vec2 slopes,float amount\)/);
 assert.match(fragmentSource,/normalize\(n\+\(t\*slopes.x\+b\*slopes.y\)\*amount\)/);
 assert.match(fragmentSource,/if\(detailLevel>\.5\)\{\s*float fineFade=1\.-smoothstep\(16\.,58\./);
 assert.match(fragmentSource,/jointRelief\(tile\)/);
 assert.match(fragmentSource,/jointRelief\(courses\)/);
 assert.match(fragmentSource,/roughness=clamp\(roughness,\.085,1\.\)/);
 assert.match(fragmentSource,/ambient\*=diffuseHue\*materialAO/);
 assert.doesNotMatch(fragmentSource,/direct\s*\*=\s*materialAO/);
 // Bounded WebGL1 implementation: no derivative requirement or extra material sampler.
 assert.doesNotMatch(fragmentSource,/#extension|dFdx\(|dFdy\(|fwidth\(/);
 assert.equal([...fragmentSource.matchAll(/texture2D\(streetAshlarMap/g)].length,1);
 assert.equal([...fragmentSource.matchAll(/texture2D\(limestoneMap/g)].length,1);
 assert.match(vertexSource,/position\.xz\+=vegetationWind\.xy\*bend/);
});
test('simulated environment colors and material transmissions remain bounded approximations across hours',()=>{
 for(let h=-48;h<=48;h+=.125){
  const {direction,tint}=solarLighting(h);
  assert(direction.every(Number.isFinite));assert(Math.abs(Math.hypot(...direction)-1)<1e-8);
  assert(tint.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
 }
 assert.match(fragmentSource,/vec3 skyEnvironment\(vec3 r,float rough\)/);
 assert.match(fragmentSource,/skyEnvironment\(reflected,\.38\)/);
 // Ground-shadow V2 retains the old exact static/interior penumbra while
 // distinguishing dynamic actors. Cloud/day coefficients are hoisted once.
 const shadow=fragmentSource.match(/vec2 groundShadow\(vec3 pos,vec3 n,float kind\)\{[\s\S]*?\n return shade;\n\}/)?.[0];
 assert.ok(shadow,'production ground-shadow shader function missing');
 assert.match(shadow,/float cloud=skyWeather\.x\*\(1\.-interior\),dayWeight=interior>\.5\?1\.:smoothstep\(\.04,\.40,daylight\);/);
 assert.match(shadow,/bool actor=c\.w<0\.;/);
 assert.match(shadow,/float radius=actor\?c\.z\*mix\(1\.,\.68,t\):c\.z;/);
 assert.match(shadow,/float soft=actor\?\.075\+c\.z\*\.15\+t\*\(\.16\+\.21\*cloud\):\.12\+c\.z\*\.20\+t\*\(\.65\+\.70\*cloud\);/);
 assert.match(shadow,/float reach=c\.z\+\(actor\?\.075\+c\.z\*\.15\+\.16\+\.21\*cloud:\.12\+c\.z\*\.20\+\.65\+\.70\*cloud\);/);
 assert.match(shadow,/float core=actor\?mix\(\.38,\.76,cloud\):mix\(\.53,\.73,cloud\);/);
 assert.match(shadow,/float v=mix\(core,1\.,smoothstep\(max\(\.015,radius-soft\),radius\+soft,dist\)\);/);
 assert.match(shadow,/if\(actor\)shade\.y=min\(shade\.y,mix\(1\.,v,dayWeight\)\);\s*else shade\.x=min\(shade\.x,interior>\.5\?v:mix\(1\.,v,dayWeight\)\);/);
 assert.match(shadow,/for\(int i=0;i<8;i\+\+\)\{\s*if\(detailLevel<\.5&&i>=4\)break;/);
 assert.match(fragmentSource,/transmission=clamp\(back\*\.11\+wrap\*\.15,0\.,\.16\)/);
 assert.match(fragmentSource,/if\(detailLevel>\.5&&kind>18\.5&&kind<19\.5\)/);
});
