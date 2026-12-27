import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRenderBuildInfo, resolveRenderSource} from './write-render-build-info.mjs'
import {createRuntimeBuildInfo} from '../services/access-api/src/runtimeBuildInfo.mjs'

const SHA='a'.repeat(40), OTHER='b'.repeat(40)
const release={schema_version:1,base_path:'/xArtists/',lia_live_trading:false,routes:['/']}
const build=env=>createRenderBuildInfo({...resolveRenderSource(env),release})
const api=env=>createRuntimeBuildInfo({env})

test('prebuilt image identity agrees on both roles without Render git metadata',()=>{
  const env={XARTISTS_IMAGE_SOURCE_SHA:SHA}
  for(const stamp of [build(env),api(env)]) {
    assert.equal(stamp.source_sha,SHA)
    assert.equal(stamp.stamp_source,'image-build')
    assert.equal(Object.hasOwn(stamp,'built_at'),false)
  }
  assert.equal(api(env).execution_authorized,false)
})
test('image and matching runtime values preserve image provenance',()=>{
  const env={XARTISTS_IMAGE_SOURCE_SHA:SHA,RENDER_GIT_COMMIT:SHA,XARTISTS_SOURCE_SHA:SHA}
  assert.equal(build(env).stamp_source,'image-build')
  assert.equal(api(env).stamp_source,'image-build')
})
test('conflicts or malformed baked SHA never claim release identity',()=>{
  for(const env of [
    {XARTISTS_IMAGE_SOURCE_SHA:SHA,RENDER_GIT_COMMIT:OTHER},
    {XARTISTS_IMAGE_SOURCE_SHA:SHA,XARTISTS_SOURCE_SHA:OTHER},
    {XARTISTS_IMAGE_SOURCE_SHA:'abc',RENDER_GIT_COMMIT:SHA},
    {XARTISTS_IMAGE_SOURCE_SHA:SHA+'\n'},
  ]){
    assert.throws(()=>build(env),/conflicting_image_source/)
    assert.equal(api(env).source_sha,null)
    assert.equal(api(env).stamp_source,'unavailable')
  }
})
test('legacy git and missing identity remain backwards compatible',()=>{
  assert.equal(build({RENDER_GIT_COMMIT:SHA}).stamp_source,'render-runtime')
  assert.equal(api({RENDER_GIT_COMMIT:SHA}).stamp_source,'render-runtime')
  assert.equal(api({XARTISTS_SOURCE_SHA:SHA}).stamp_source,'operator-environment')
  assert.throws(()=>build({}),/invalid_render_commit/)
  assert.equal(api({}).source_sha,null)
})
