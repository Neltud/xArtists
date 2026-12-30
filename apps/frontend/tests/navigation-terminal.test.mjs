import test from 'node:test'
import assert from 'node:assert/strict'
import {createModuleHost,moduleTarget} from '../public/game/module-host.mjs'
import {buildings} from '../public/game/city-map.mjs'

test('embedded navigation follows the service but returns to the original place',()=>{
 const origin='https://xartists.art'
 const dialog=Object.assign(new EventTarget(),{showModal(){}})
 const frame=Object.assign(new EventTarget(),{contentWindow:{},removeAttribute(){}})
 const close=Object.assign(new EventTarget(),{focus(){}})
 const title={},classic={},status={}
 let resume,receive
 const host=createModuleHost({dialog,frame,close,title,classic,status,origin,
  eventTarget:{addEventListener(_,fn){receive=fn}},onPause(){},onResume:t=>{resume=t}})
 const start=moduleTarget(buildings,'collective-gallery')
 assert.ok(host.open(start))
 const visit=(id,source=frame.contentWindow,site=origin)=>receive({
  source,origin:site,data:{type:'xa:immersive-ready',id}
 })
 visit('market',{})
 visit('market',frame.contentWindow,'https://example.org')
 visit('unknown')
 assert.equal(classic.href,start.classic)
 for(const id of ['market','studio','museum','market']){
  visit(id)
  const expected=id==='museum'?start:moduleTarget(buildings,id)
  assert.equal(title.textContent,expected.title)
  assert.equal(classic.href,expected.classic)
  assert.ok(frame.title.startsWith(expected.title))
 }
 dialog.dispatchEvent(new Event('close'))
 assert.equal(resume,start)
})
