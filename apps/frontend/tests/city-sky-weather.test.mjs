import test from 'node:test';
import assert from 'node:assert/strict';
import {skyWeather,normalizeSkyMode} from '../public/game/city-sky-weather.mjs';
test('sky begins clear and evolves visually without weather feeds',()=>{
 assert.equal(skyWeather(0).label,'Ciel dégagé');
 assert.equal(skyWeather(125).label,'Nuageux');
 assert.equal(skyWeather(220).label,'Brume légère');
 assert.ok(skyWeather(220).haze>skyWeather(125).haze);
});
test('all transition boundaries are continuous including cycle wrap',()=>{
 for(let t=90;t<720;t+=90){
  const a=skyWeather(t-.001),b=skyWeather(t+.001);
  assert.ok(Math.abs(a.cloud-b.cloud)<1e-6);
  assert.ok(Math.abs(a.haze-b.haze)<1e-6);
 }
});
test('manual sky overrides simulation and unknown modes fall back',()=>{
 assert.equal(normalizeSkyMode('__proto__'),'auto');
 assert.equal(skyWeather(200,{mode:'clear'}).cloud,skyWeather(0,{mode:'clear'}).cloud);
 assert.ok(skyWeather(0,{mode:'mist'}).haze>skyWeather(0,{mode:'cloud'}).haze);
});
test('interiors, inspection and cinema stay unchanged; lunar art retains its mood',()=>{
 for(const mode of ['auto','clear','cloud','mist']){
  for(const options of [{inside:true},{cinematic:true},{lunar:1}]){
   const state=skyWeather(200,{mode,...options});
   assert.equal(state.cloud,0);assert.equal(state.haze,0);
  }
 }
});
test('reduced motion is static and performance uses static clouds',()=>{
 assert.deepEqual(skyWeather(0,{reduced:true}),skyWeather(220,{reduced:true}));
 assert.equal(skyWeather(220,{performance:true}).driftX,0);
 assert.equal(skyWeather(220,{performance:true}).driftZ,0);
 assert.equal(skyWeather(220,{reduced:true,mode:'mist'}).label,'Brume légère');
});
test('nonfinite and large time values are bounded',()=>{
 for(const t of [NaN,Infinity,-5,1e15,2399.999,2400,2400.001]){
  for(const mode of ['auto','clear','cloud','mist']){
   const state=skyWeather(t,{mode});
   assert.ok(state.cloud>=0&&state.cloud<=1);
   assert.ok(state.haze>=0&&state.haze<=.42);
   assert.ok(Math.abs(state.driftX)<=.9&&Math.abs(state.driftZ)<=1.2);
  }
 }
 assert.ok(Math.abs(skyWeather(2399.999).driftX-skyWeather(2400.001).driftX)<.00001);
});
