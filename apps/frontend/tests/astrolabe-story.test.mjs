import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
const root=new URL('../public/game/',import.meta.url)
const source=readFileSync(new URL('astrolabe/story.js',root),'utf8')
const html=readFileSync(new URL('astrolabe/index.html',root),'utf8')
const sites=JSON.parse(readFileSync(new URL('heritage/world-atlas/catalogue.json',root)))
import {constellations} from '../public/game/heritage/world-atlas/constellations.mjs'
function boot(store,script=source){
 const el=()=>({children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]},focus(){},setAttribute(){},set innerHTML(x){this.children=[]}})
 const dom=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],el()]))
 runInNewContext(script,{URL,document:{createElement:el,getElementById:id=>dom[id]},location:new URL('https://xartists.art/game/astrolabe/'),window:{scrollTo(){}},localStorage:store})
 return dom
}
test('story, wrong answers, resume, geographic links, both endings and reset',()=>{
 let raw='invalid'
 const storage={getItem:()=>raw,setItem:(k,v)=>raw=v}
 let dom=boot(storage)
 const click=(i=0)=>dom.actions.children[i].onclick()
 click()
 for(const [i,code] of ['201','210','012','120','201'].entries()){
  const [atlas,city]=dom.travel.children
  const site=new URL(atlas.href).searchParams.get('astrolabe')
  assert.ok(sites.some(s=>s.Site===site))
  assert.equal(constellations.find(row=>row[0]===site)[1],new URL(city.href).searchParams.get('place'))
  click();assert.match(dom.feedback.textContent,/résiste/)
  click(1);assert.ok(dom.feedback.textContent.length)
  for(const [j,n] of [...code].entries())for(let k=0;k<Number(n);k++)dom.dials.children[j].onclick()
  dom=boot(storage)
  click();assert.equal(dom.progress.value,i+1)
  assert.ok(dom.book.textContent.includes(site))
  dom=boot(storage);click()
 }
 click();assert.equal(dom.title.textContent,'Le matin sans étoiles')
 dom=boot(storage);click();click(1)
 assert.equal(dom.title.textContent,'La gardienne des passages')
 click(1);assert.equal(dom.progress.value,0)
})
test('unavailable storage does not prevent play',()=>{
 const dom=boot(null)
 dom.actions.children[0].onclick()
 assert.equal(dom.dials.children.length,3)
 assert.match(dom.save.textContent,/indisponible/)
})
