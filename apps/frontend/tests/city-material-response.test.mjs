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
 assert.match(fragmentSource,/float soft=\.12\+c.z\*\.20\+t\*\(\.65\+\.70\*cloud\)/);
 assert.match(fragmentSource,/transmission=clamp\(back\*\.11\+wrap\*\.15,0\.,\.16\)/);
 assert.match(fragmentSource,/if\(detailLevel>\.5&&kind>18\.5&&kind<19\.5\)/);
});
