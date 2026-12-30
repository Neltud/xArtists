import test from 'node:test'
import assert from 'node:assert/strict'
import {pickPlace,mountGuide} from '../public/game/city-field-guide.mjs'
import {attachJoystick} from '../public/game/city-joystick.mjs'
import {buildings,blocked} from '../public/game/city-map.mjs'
import {findRoute} from '../public/game/city-motion.mjs'
import {mountRelics,relics} from '../public/game/city-relics.mjs'

test('all addresses selectable at native map scale, blank taps stay empty',()=>{
 assert.equal(buildings.length,48)
 for(const b of buildings)assert.equal(pickPlace(buildings,b,180,124,90,62),b)
 assert.equal(pickPlace(buildings,{x:900,z:900},180,124,0,0),null)
})
test('pedestrian clearance at tight turns',()=>{
 for(const [from,to] of [['makers-house','tro'],['makers-house','liquidity'],['tours','history']]){
  const path=findRoute(...[from,to].map(id=>buildings.find(b=>b.id===id).door))
  assert.ok(path.length>1)
  path.slice(1).forEach((b,i)=>{
   const a=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*4)
   for(let j=0;j<=n;j++)assert.ok(!blocked(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n,.75))
  })
 }
})
test('touch precision, full travel and release',()=>{
 const events={}
 const stick=attachJoystick({querySelector:()=>({style:{setProperty(){}},getBoundingClientRect:()=>({width:12})}),
  getBoundingClientRect:()=>({width:100,height:100,left:0,top:0}),classList:{add(){},remove(){}},
  setPointerCapture(){},addEventListener(k,f){events[k]=f}},()=>true)
 const p={pointerId:1,button:0,clientX:70,clientY:50}
 events.pointerdown(p)
 assert.ok(stick.x>0&&stick.x<.42)
 events.pointermove({...p,clientX:90})
 assert.equal(stick.x,1)
 events.pointercancel(p)
 assert.equal(stick.x,0)
})
test('quick gear respects visits and replaces only the matching slot',()=>{
 const nodes={},node=()=>({children:[],options:[],append(x){this.children.push(x)},add(x){this.options.push(x)},
  after(grid){nodes.grid=grid},setAttribute(k,v){this[k]=v},click(){this.onclick()},addEventListener(){}})
 globalThis.document={createElement:node,getElementById:id=>id==='cityBadge'?null:nodes[id]??=node()}
 globalThis.Option=class{}
 try{
  const visits=[relics[0].id,relics[1].id,relics[3].id]
  mountRelics(buildings,()=>visits,()=>assert.fail())
  const cards=nodes.grid.children
  assert.equal(cards.length,48)
  assert.ok(cards[2].hidden)
  for(const i of [0,1,2,3])cards[i].click()
  assert.deepEqual(cards.slice(0,4).map(c=>c['aria-pressed']),['false','true','false','true'])
  cards[3].click()
  assert.equal(cards[3]['aria-pressed'],'false')
 }finally{delete globalThis.document;delete globalThis.Option}
})
test('scaled tap previews only, GPS and mission use their respective controls',()=>{
 const nodes={}
 function element(){
  return {children:[],appendChild(e){this.children.push(e);return e},after(e){nodes.guide=e},
   setAttribute(){},addEventListener(k,f){this[k]=f},focus(){},scrollIntoView(){},
   replaceChildren(...options){this.options=options},click(){this.onclick()}}
 }
 const get=id=>nodes[id]??=element()
 const place=buildings[0]
 let destination=null,followed=false
 globalThis.document={createElement:element,getElementById:get}
 globalThis.Option=class{constructor(text,value){Object.assign(this,{text,value})}}
 globalThis.MutationObserver=class{observe(){}}
 try{
  Object.assign(get('miniMap'),{width:180,height:124,getBoundingClientRect:()=>({left:10,top:15,width:90,height:62})})
  get('city-directory').hidden=true
  get('journeyNext').onclick=()=>{followed=true}
  const sync=mountGuide({places:buildings,player:place,inside:()=>null,enabled:()=>true,
   open:()=>{get('city-directory').hidden=false},route:b=>{destination=b},label:b=>b.name,copy:()=>'GPS',
   mission:()=>({progress:'1/48',lesson:'Quiz',next:true})})
  get('miniMap').click({detail:1,clientX:55,clientY:46})
  const [line,journal]=nodes.guide.children
  assert.equal(line.children[0].options.length,49)
  assert.equal(line.children[0].value,place.id)
  assert.equal(destination,null)
  line.children[1].click()
  assert.equal(destination,place)
  sync()
  assert.equal(journal.children[0].children[1].textContent,'Quiz')
  journal.children[1].click()
  assert.ok(followed)
 }finally{delete globalThis.MutationObserver;delete globalThis.Option;delete globalThis.document}
})
