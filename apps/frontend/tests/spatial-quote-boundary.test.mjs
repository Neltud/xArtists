import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = file => readFileSync(new URL('../src/'+file,import.meta.url),'utf8')
test('every command terminal quote producer is gated even in pack views',()=>{
 const source=read('pages/CommandCenterPage.tsx')
 for(const [name,count] of [['LiveAssetTape',2],['LiveNewsStream',2],['LiaShadowPanel',1]]){
  assert.equal([...source.matchAll(new RegExp('<'+name+'\\b','g'))].length,count)
  assert.equal([...source.matchAll(new RegExp('!quoteFree&&<'+name+'\\b','g'))].length,count)
 }
})
test('native 3D propagates the inherited boundary and xOrus retains documentary content',()=>{
 assert.match(read('experience/SpatialQuoteBoundary.tsx'),/inherited\|\|active/)
 assert.match(read('experience/SpatialModule.tsx'),/<SpatialQuoteBoundary active=\{show\}>\{children\}/)
 const xorus=read('pages/XorusPage.tsx')
 assert.match(xorus,/view==='analysis' && <DailySignalWidget/)
 assert.match(xorus,/quoteFree\?<XorusNetworkStatus\/>:<div/)
 assert.match(xorus,/!quoteFree && showAdvanced/)
})
