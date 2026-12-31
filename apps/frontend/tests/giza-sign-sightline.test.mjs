import test from 'node:test';
import assert from 'node:assert/strict';
import {planDirectionalSigns,signVisibleFromPlayer,signFootprintIntersects,signFootprintClear,signClearOfFocus} from '../public/game/heritage/giza/directional-signs.mjs';
import {readFileSync} from 'node:fs';
const route=[{x:-440,z:-60},{x:-92,z:-122},{x:151,z:-120}],focusTarget={x:0,z:0};
const flat={ground:()=>0,blocked:()=>false,focusTarget};
const poses=[{x:-440,z:-60},{x:-434.16087928688853,z:-59.203756266393746},{x:-436.11875969892856,z:-59.470739958944705}];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
for(const [i,p] of poses.entries()) test('recorded pose '+i,()=>{
 const rows=planDirectionalSigns(route,p,flat);assert.ok(rows.length);
 for(const s of rows){assert.ok(dist(p,s)>=6);assert.ok(signClearOfFocus(s,p,focusTarget));assert.equal(s.virtualOnly,true);
 const bearings=[-1.3,1.3].map(u=>Math.atan2(s.z-Math.sin(s.yaw)*u-p.z,s.x+Math.cos(s.yaw)*u-p.x));
 const target=Math.atan2(focusTarget.z-p.z,focusTarget.x-p.x);
 assert.ok(bearings.every(b=>Math.abs(wrap(b-target))>=10*Math.PI/180));}
});
test('all 26 ordinary path samples retain signs',()=>{for(let k=0;k<=25;k++){let a=route[0],b=route[1],l=dist(a,b);const p={x:a.x+(b.x-a.x)*k/l,z:a.z+(b.z-a.z)*k/l};assert.ok(planDirectionalSigns(route,p,flat).length>0,k)}});
test('no target allows preferred side; active focus chooses opposite',()=>{const p=poses[0],a=planDirectionalSigns(route,p,{...flat,focusTarget:null})[0],b=planDirectionalSigns(route,p,flat)[0];assert.notEqual(a.z,b.z);assert.equal(signClearOfFocus(a,p,focusTarget),false)});
test('close board hidden on cached pose',()=>assert.equal(signVisibleFromPlayer({x:1,z:0,yaw:0},{x:0,z:0},null),false));
test('board on landmark sightline hidden',()=>assert.equal(signClearOfFocus({x:8,z:0,yaw:Math.PI/2},{x:0,z:0},{x:100,z:0}),false));
test('wrapped angle cone hidden',()=>assert.equal(signClearOfFocus({x:-10,z:-.05,yaw:Math.PI/2},{x:0,z:0},{x:-100,z:.05}),false));
test('SAT full board footprint catches corner collision',()=>assert.equal(signFootprintIntersects({x:0,z:0,yaw:0},{x:1.28,z:.23,w:.05,d:.05}),true));
test('SAT distant box clear',()=>assert.equal(signFootprintIntersects({x:0,z:0,yaw:0},{x:4,z:4,w:.1,d:.1}),false));
test('whole footprint rejects blocked edge despite open center',()=>assert.equal(signFootprintClear({x:0,z:0,yaw:0},{ground:()=>0,blocked:x=>x>1.2}),false));
test('whole footprint rejects undefined terrain edge',()=>assert.equal(signFootprintClear({x:0,z:0,yaw:0},{ground:x=>x>1.2?NaN:0,blocked:()=>false}),false));
test('both sides blocked produces no board',()=>assert.deepEqual(planDirectionalSigns(route,poses[0],{...flat,blocked:()=>true}),[]));
test('short route and invalid point fail closed',()=>{assert.deepEqual(planDirectionalSigns([{x:0,z:0},{x:1,z:0}],{x:0,z:0},flat),[]);assert.deepEqual(planDirectionalSigns(route,{x:NaN,z:0},flat),[])});
test('actual viewer passes live collisions and target, retains ground arrows',()=>{
 const after=readFileSync(new URL('../public/game/heritage/giza/viewer.mjs',import.meta.url),'utf8');
 assert.match(after,/createVirtualSigns\(\{scene,ground,blocked,obstacles:collision,mobile:mobileMaterial,translate:tr\}\)/);
 assert.ok(after.includes('virtualSigns.update(route,at,label,!!route,l?.target?{x:l.target[0],z:l.target[2]}:null)'));
 assert.match(after,/updateGroundArrows\(at\)/);
});
test('renderer cached path rechecks both physical clearance and focus before reuse',()=>{
 const s=readFileSync(new URL('../public/game/heritage/giza/virtual-sign-renderer.mjs',import.meta.url),'utf8');
 assert.match(s,/signVisibleFromPlayer\(posed,player,focusTarget\)&&signFootprintClear\(posed/);
 assert.match(s,/return refreshVisibility\(player,focusTarget\)/);
});
