import test from 'node:test'
import assert from 'node:assert/strict'
import {createStreetProps,pushStreetProps,stepStreetProps,streetPropContact,propProfiles,appendStreetProps,addPropDamage,carImpactDamage,deformCarPoint} from '../public/game/city-props.mjs'
import {blocked} from '../public/game/city-map.mjs'
const prop=(kind,x,z)=>({kind,x,z,vx:0,vz:0,damage:0})
test('street objects have safe distinct initial locations and reset deterministically',()=>{
 const a=createStreetProps(),b=createStreetProps();assert.deepEqual(a,b);assert(a.length>0&&a.length<=18)
 assert.equal(new Set(a.map(p=>p.id)).size,a.length)
 for(const p of a)assert(!blocked(p.x,p.z,propProfiles[p.kind].r))
})
test('contact checks block traversal and allow escape from overlap',()=>{
 const p=prop('wood',0,0)
 assert.equal(streetPropContact([p],{x:-3,z:0},{x:3,z:0},.65),p)
 assert.equal(streetPropContact([p],{x:.2,z:0},{x:2,z:0},.65),null)
 assert.equal(streetPropContact([p],{x:-3,z:3},{x:3,z:3},.65),null)
})
test('mass affects impulse, and wet ground reduces drag',()=>{
 const a=prop('wood',0,0),b=prop('metal',0,0)
 for(const p of [a,b])assert.equal(pushStreetProps([p],{x:-1,z:0},{x:-.7,z:0},.65,75,.05).length,1)
 assert(a.vx>b.vx);assert(a.vx>0)
 const dry={...a},wet={...a}
 stepStreetProps([dry],.05,0);stepStreetProps([wet],.05,1)
 assert(wet.vx>dry.vx);assert(!blocked(wet.x,wet.z,propProfiles.wood.r))
})
test('objects transfer impulse and cannot travel through static obstacles',()=>{
 const a=prop('wood',-1,0),b=prop('metal',-.20,0);a.vx=4
 stepStreetProps([a,b],.025);assert(b.vx>0);assert(a.vx<4)
 const p=prop('wood',0,0);p.vz=8
 for(let i=0;i<200;i++)stepStreetProps([p],.05)
 assert(!blocked(p.x,p.z,propProfiles.wood.r));assert(Math.abs(p.vz)<.1)
})
test('prop rendering has bounded finite coordinates',()=>{
 const points=[],m={box(...a){points.push(...a.slice(0,6))},prism(...a){points.push(...a.slice(0,5))}}
 appendStreetProps(m,createStreetProps(),{x:0,z:0},true)
 assert(points.length>0&&points.length<10000&&points.every(Number.isFinite))
})

test('glass cracks, breaks at bounded damage, and no longer blocks movement',()=>{
 const g=prop('glass',0,0),wood=prop('wood',0,0)
 addPropDamage(g,8);assert(g.damage>0&&!g.broken)
 addPropDamage(g,8);assert(g.broken);assert.equal(g.damage,1)
 assert.equal(streetPropContact([g],{x:-3,z:0},{x:3,z:0},.65),null)
 for(let i=0;i<5;i++)addPropDamage(wood,8)
 assert.equal(wood.damage,1);assert(!wood.broken)
 const points=[],m={tri(...a){points.push(...a.slice(0,3).flat())}}
 appendStreetProps(m,[g],{x:0,z:0},true)
 assert.equal(points.length,63);assert(points.every(Number.isFinite))
})
test('bumper deformation is local, bounded, and independent for front and rear',()=>{
 assert.equal(carImpactDamage(0,1,1),0)
 const d=carImpactDamage(0,14,1);assert(d>0&&d<=1)
 assert.equal(carImpactDamage(.8,100,1),1)
 assert.deepEqual(deformCarPoint(1,.5,0,d,d),[1,.5,0])
 assert.deepEqual(deformCarPoint(1,.5,1.8,d,0),[1,.5,1.8])
 const q=deformCarPoint(1,.5,-1.8,d,0);assert(q[2]>-1.8&&q[2]<-1.4);assert(q.every(Number.isFinite))
})
