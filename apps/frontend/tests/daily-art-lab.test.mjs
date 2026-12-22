import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createDailyStudy} from '../src/lib/dailyArtLab.mjs'
import {validateArchive} from '../src/lib/dailyArchive.mjs'

test('procedural study is reproducible and changes with seed or palette',()=>{
  const a=createDailyStudy(1,0)
  assert.deepEqual(a,createDailyStudy(1,0))
  assert.notEqual(a.svg,createDailyStudy(2,0).svg)
  assert.notEqual(a.svg,createDailyStudy(1,1).svg)
  assert.equal(a.filename,'xartists-study-1-0.svg')
})
test('study has bounded inputs and self-contained inert SVG',()=>{
  for(const seed of [0,10000,NaN,1.2,'1','<script>']) assert.throws(()=>createDailyStudy(seed,0),RangeError)
  for(const palette of [-1,3,NaN,'0']) assert.throws(()=>createDailyStudy(1,palette),RangeError)
  for(const seed of [1,9999]) for(const palette of [0,1,2]){
    const {svg}=createDailyStudy(seed,palette)
    assert.match(svg,/^<svg[^>]*>.*<\/svg>$/)
    assert.doesNotMatch(svg,/<script|<foreignObject|<image|\bhref=|\bon\w+=|url\(/i)
    assert.ok(svg.length<20000)
  }
})
test('free studies do not become editorial archive entries',()=>{
  assert.deepEqual(validateArchive([]),[])
  assert.throws(()=>validateArchive([createDailyStudy(1,0)]))
})
