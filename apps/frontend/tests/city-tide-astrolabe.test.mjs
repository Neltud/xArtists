import test from 'node:test'
import assert from 'node:assert/strict'
import {addTideAstrolabe} from '../public/game/city-tide-astrolabe.mjs'
import {bounds} from '../public/game/city-map.mjs'

function measure(compact){
 let count=0,top=0
 const materials=new Set()
 function point([x,y,z]){
  assert.ok([x,y,z].every(Number.isFinite))
  assert.ok(z<bounds.minZ-25)
  top=Math.max(top,y)
 }
 const mesh={
  box(x,y,z,w,h,d){
   point([x,y+h,z+d/2])
   assert.ok(w>0&&h>0&&d>0)
   count+=10
  },
  prism(x,y,z,r,h,c,n,t){
   assert.ok(r>0&&t>0&&h>0&&Number.isInteger(n)&&n>=4)
   point([x,y+h,z+Math.max(r,t)])
   count+=3*n
  },
  quad(a,b,c,d){[a,b,c,d].forEach(point);count+=2}
 }
 addTideAstrolabe(mesh,bounds,(color,kind)=>{materials.add(kind);return color},compact)
 assert.equal(materials.size,5)
 assert.equal(top,65)
 return count
}
test('northern landmark stays beyond the city and respects both geometry budgets',()=>{
 const full=measure(false),compact=measure(true)
 assert.ok(full>0&&full<=12000)
 assert.ok(compact>0&&compact<=5000&&compact<full/2)
})
