import test from 'node:test'
import assert from 'node:assert/strict'
import {projectMarker,immersiveRoomMarkers,layoutMarkers} from '../public/game/city-inspection.mjs'

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
const perspective=[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-.2,0]
for(const [w,h] of [[390,844],[960,750]]){
 test('active marker stays in frame at arm’s length '+w,()=>{
  const project=(point,active)=>projectMarker(point,identity,perspective,w,h,active)
  for(const [x,y,arrow] of [[1,0,'→'],[-1,0,'←'],[.1,1,'↑'],[.1,-1,'↓']]){
   const point=[x,y,-.4]
   assert.equal(project(point,false),null)
   const marker=project(point,true)
   assert.equal(marker.arrow,arrow)
   const labels=immersiveRoomMarkers([{...marker,active:true,worldX:0,worldZ:-.4,text:arrow+' E · Chevalet de création',height:18}],{x:0,z:0},w,1,t=>t.length*6)
   const [label]=layoutMarkers(labels,w,h)
   assert(label.x>=6&&label.y>=6&&label.x+label.width<=w-6&&label.y+label.height<=h-6)
   assert(label.text.startsWith(arrow))
  }
  assert.equal(project([0,2,.4],true),null)
  assert.equal(project([0,2,-.01],true),null)
  assert.deepEqual(project([0,0,-1],true),{x:w/2,y:h/2,depth:1})
 })
}
