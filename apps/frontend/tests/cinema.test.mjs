import test from 'node:test'
import assert from 'node:assert/strict'
import {filmFor, playPrologue} from '../public/game/cinema/prologue.mjs'

test('atlas routes include both playable trails', () => {
  const film = path => filmFor(new URL('https://xartists.art/game/heritage/'+path))
  for (const id of ['bucegi','sacsayhuaman','giza']) assert.equal(film(id+'/?lang=fr'),id)
  for (const id of ['gavrinis','locmariaquer']) assert.equal(film('survey-experience/?site='+id),id)
  for(const id of ['sacsayhuaman','teotihuacan'])assert.equal(film('trails/?site='+id),id)
  assert.equal(film('trails/?site=giza'),null)
  for (const path of ['survey-experience/?site=other','giza/file','world-atlas/']) assert.equal(film(path),null)
})

test('handoff once on skip, failure, reduced motion or transition end', async () => {
  const nodes = {}
  let entries = 0
  globalThis.matchMedia = () => ({matches:false})
  globalThis.window = {HTMLDialogElement:class {}}
  globalThis.document = {body:{append(){}},createElement(tag){
    return nodes[tag]={style:{},setAttribute(){},append(){},showModal(){},focus(){},play(){},pause(){},removeAttribute(){},load(){},remove(){}}
  }}
  const start = () => playPrologue('city',()=>entries++)
  start()
  const fail = nodes.video.onerror
  nodes.button.onclick()
  fail()
  assert.equal(entries,1)
  start()
  nodes.video.onerror()
  assert.equal(entries,2)
  start()
  nodes.video.onended()
  assert.match(nodes.video.src,/passage\.mp4$/)
  assert.equal(entries,2)
  nodes.video.onended()
  assert.equal(entries,3)
  globalThis.matchMedia = () => ({matches:true})
  start()
  assert.equal(entries,4)
})
