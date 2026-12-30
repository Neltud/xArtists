import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('city notebook shortcuts reuse controls and restore focus',()=>{
 const game=new URL('../public/game/',import.meta.url)
 const html=readFileSync(new URL('index.html',game),'utf8')
 let focused,called,translated
 const nodes=new Map()
 function element(tagName){
  return {tagName,children:[],setAttribute(k,v){this[k]=v},append(el){this.children.push(el)},
   after(el){this.back=el},focus(){focused=this},scrollIntoView(){},
   click(){this.onclick?.()},addEventListener(k,fn){this[k==='click'?'onclick':k]=fn},
   querySelector(key){return this[key]??=element('BUTTON')}}
 }
 for(const [,tag,id] of html.matchAll(/<([a-z0-9]+)\b[^>]*?\sid="([^"]+)"/gi))nodes.set(id,element(tag.toUpperCase()))
 const get=id=>nodes.get(id),panel=get('city-directory')
 const document={getElementById:get,createElement:element,documentElement:{lang:'fr'}}
 get('notebookRoutes').onclick=()=>called='missions'
 get('heritageAtlasOpen').onclick=()=>called='world'
 panel.querySelector('[data-notebook-view="map"]').onclick=()=>called='map'
 runInNewContext(readFileSync(new URL('city-quick-services.mjs',game),'utf8'),{
  document,MutationObserver:class{constructor(fn){translated=fn}observe(){}}
 })
 const buttons=get('cityQuickServices').children
 assert.equal(buttons.length,6)
 buttons[0].click()
 assert.equal(called,'missions')
 get('journeySelect').back.click()
 assert.equal(focused,buttons[0])
 buttons[1].click()
 assert.equal(called,'world')
 for(const button of buttons.slice(2)){
  button.click()
  const section=get(button['aria-controls'])
  assert.equal(section.open,true)
  assert.equal(focused,section.summary)
  section.summary.back.click()
  assert.equal(focused,button)
 }
 for(const lang of ['fr','en','es','de','ru','uk','zh','ar']){
  document.documentElement.lang=lang
  translated()
  assert.equal(new Set(buttons.map(b=>b.textContent)).size,6)
 }
})
