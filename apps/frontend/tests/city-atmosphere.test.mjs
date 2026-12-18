import test from 'node:test'
import assert from 'node:assert/strict'
import {weatherAt,cameraLook,airTrafficAt,appendAirTraffic,appendRain,contactMaterial,impactAt,appendImpactEffects,trafficContact} from '../public/game/city-atmosphere.mjs'
import {buildings,blocked,move} from '../public/game/city-map.mjs'
import {drive} from '../public/game/city-motion.mjs'
test('weather is deterministic by seed, bounded, and transitions without jumps',()=>{
 const names=new Set()
 for(let t=0;t<2400;t+=3){
  const a=weatherAt(t,19);assert.deepEqual(a,weatherAt(t,19));names.add(a.name)
  for(const key of ['cloud','rain','fog','wind','wet','lightning'])assert(a[key]>=0&&a[key]<=1)
 }
 assert(names.size>=3)
 for(let t=95;t<950;t+=95)for(const key of ['cloud','rain','fog','wind','wet'])assert(Math.abs(weatherAt(t-.01,19)[key]-weatherAt(t+.01,19)[key])<.001)
})
test('outdoor look reaches the sky without moving the camera or creating singularities',()=>{
 const eye=[0,4,7],center=[0,1.35,0],up=cameraLook(center,eye,1.85)
 assert(up[1]>eye[1]+4);assert(up[2]<eye[2])
 assert(Math.abs(Math.hypot(...up.map((v,i)=>v-eye[i]))-Math.hypot(...center.map((v,i)=>v-eye[i])))<1e-8)
 assert(cameraLook(center,eye,-.95)[1]<center[1])
})
test('sky actors are bounded and fictional UFOs are rare; storm grounds birds',()=>{
 const fair={rain:0,cloud:.1},storm={rain:1,cloud:1}
 assert(airTrafficAt(0,19,fair).some(a=>a.kind==='bird'))
 assert(airTrafficAt(0,19,fair).some(a=>a.kind==='plane'))
 assert(!airTrafficAt(0,19,storm).some(a=>a.kind==='bird'||a.kind==='ufo'))
 let ufo=0
 for(let t=0;t<2400;t+=2){const actors=airTrafficAt(t,19,fair);assert(actors.length<=15);for(const a of actors)assert([a.x,a.y,a.z,a.heading,a.scale].every(Number.isFinite));if(actors.some(a=>a.kind==='ufo'))ufo++}
 assert(ufo>0&&ufo<120)
})
test('weather and impact meshes are bounded and contain only finite coordinates',()=>{
 const points=[],m={tri(...v){points.push(...v.slice(0,3).flat())},box(...v){points.push(...v.slice(0,6))},prism(...v){points.push(...v.slice(0,5))}}
 appendAirTraffic(m,airTrafficAt(0,19,{rain:0,cloud:.1}))
 appendRain(m,{rain:1,wind:1},{x:0,z:0},3,19,false,buildings)
 appendImpactEffects(m,[{x:0,z:0,at:0,material:'metal',strength:1}],.2,false)
 assert(points.length>0&&points.length<10000&&points.every(Number.isFinite))
})
test('swept movement cannot jump through a building; moving traffic checks allow exit',()=>{
 const b=buildings.find(b=>!blocked(b.door.x,b.door.z))
 const start=b.door,next=move(start,0,-b.depth-8,.65)
 assert(next.z>=b.z+b.depth/2+.65-.00001);assert(!blocked(next.x,next.z,.65))
 assert(trafficContact({x:-6,z:0},{x:6,z:0},1,[{x:0,z:0}]))
 assert(!trafficContact({x:1,z:0},{x:4,z:0},1,[{x:0,z:0}]))
 assert(!trafficContact({x:-6,z:5},{x:6,z:5},1,[{x:0,z:0}]))
})
test('wet braking and material-specific impacts remain simulated',()=>{
 const car={x:5,z:0,heading:Math.PI/2,speed:8}
 const dry=drive(car,0,0,true,.05),wet=drive(car,0,0,true,.05,{wet:1})
 assert(wet.speed>dry.speed)
 assert.equal(impactAt({x:0,z:0},{x:1,z:0},1,'road',0),null)
 assert.equal(impactAt({x:0,z:0},{x:0,z:0},1,'metal',0).material,'metal')
 assert(['stone','metal'].includes(contactMaterial(buildings[0],buildings)))
})
