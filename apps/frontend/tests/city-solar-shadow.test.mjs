import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SOLAR_SHADOW,solarShadowFrame,solarShadowEligible,shadowVertex,shadowFragment} from '../public/game/city-solar-shadow.mjs';
import {solarLighting,vertexSource,fragmentSource} from '../public/game/city-visuals.mjs';
const project=(m,p)=>[0,1,2,3].map(r=>p.reduce((v,a,c)=>v+a*m[c*4+r],0));
test('sun ortho frame follows local player with stable cached cell and finite coordinates',()=>{
 const sun=solarLighting(12).direction,base=solarShadowFrame({x:0,z:0},sun),same=solarShadowFrame({x:2,z:3},sun),next=solarShadowFrame({x:13,z:0},sun);
 assert(base.matrix.every(Number.isFinite));assert.equal(base.key,same.key);assert.notEqual(base.key,next.key);
 const p=project(base.matrix,[0,5,0,1]);assert(Math.abs(p[0])<1e-6&&Math.abs(p[1])<1e-6&&Math.abs(p[2])<1);
 const caster=project(base.matrix,[sun[0]*12,5+sun[1]*12,sun[2]*12,1]);assert(caster[2]<p[2]);
 assert(solarShadowFrame({x:-300,z:200},[0,1,0]).matrix.every(Number.isFinite));assert.equal(solarShadowFrame({x:0,z:0},[1,.12,0]),null);
});
test('quality only capability and runtime texture allocation avoid extra passes on other scopes',()=>{
 const options={quality:'quality',renderScale:.9,inside:false,overview:false,cinematic:false,reduced:false,daylight:.9,sun:[.5,.7,.5],width:1440,height:800};
 assert(solarShadowEligible(options));for(const extra of [{quality:'auto'},{quality:'performance'},{width:390},{height:400},{inside:true},{overview:true},{cinematic:true},{reduced:true},{renderScale:.75},{daylight:.3},{sun:[1,.1,0]}])assert(!solarShadowEligible({...options,...extra}));
 assert.equal(SOLAR_SHADOW.textureUnit,7);assert.equal(SOLAR_SHADOW.size,1024);assert(shadowVertex.includes('lightMatrix'));assert(shadowFragment.includes('lightDepth'));
});
test('runtime uses actual static world depth and fallback direct light in existing shader',()=>{
 const runtime=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 const depth=readFileSync(new URL('../public/game/city-solar-shadow.mjs',import.meta.url),'utf8');
 assert(runtime.includes('solarShadow.update(solarShadowFrame(player,sun.direction),world)'));assert(depth.includes('staticVisibleRanges(world.cullPlan'));assert(depth.includes('gl.DEPTH_COMPONENT16'));
 assert(vertexSource.includes('solarShadowClip=solarShadowMatrix*vec4(position,1.)'));assert(fragmentSource.includes('visibility/9.'));assert(fragmentSource.includes('direct*solarShade'));assert(fragmentSource.includes('ambient*mix'));
 assert(runtime.includes("solarReady?'static-depth-pcf':'analytic'"));
});
