import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings} from '../public/game/city-map.mjs'
import {signatureBuilding,appendSignatureBuilding,facadeIdentity,geometryBuilder} from '../public/game/city-signature.mjs'
import {facadeBayPlan,paneFinishFor,appendFramedBay} from '../public/game/city-fenestration.mjs'
import {MATERIAL,materialColor,architecturalGlassColor} from '../public/game/city-luxury.mjs'
import {fragmentSource} from '../public/game/city-visuals.mjs'
const excluded=new Set(['museum','dao','venues','editions','hatom'])
const mesh=()=>({p:[],m:[],tri(a,b,c,color){this.p.push(...a,...b,...c);this.m.push(color.material)}})
test('every real supported pane shares one appearance across its triangle fan; no extra geometry',()=>{
 let count=0,warm=0,triangles=0,builds=0;const uniques=new Set()
 for(const b of buildings){
  if(excluded.has(b.id))continue
  const g=signatureBuilding(b),plan=facadeBayPlan(b,facadeIdentity(b).id),part=g.parts[3],m=mesh()
  assert.equal(part.paneFinishes.size,plan.length,b.id)
  const expected=[]
  for(let j=0;j<g.parts.length;j++){
   const p=g.parts[j];for(let k=0;k<p.i.length;k+=3){const v=j===3?p.paneFinishes?.get(p.i[k]):null;expected.push(v?[MATERIAL.architecturalGlass,v.roughness,v.seed]:[MATERIAL[g.materials[j].kind]||0])}
  }
  assert.equal(appendSignatureBuilding(m,b),expected.length)
  assert.equal(m.m.length,expected.length)
  for(let i=0;i<expected.length;i++){assert.equal(m.m[i][0],expected[i][0]);if(expected[i][0]===MATERIAL.architecturalGlass){assert.deepEqual(m.m[i],expected[i]);triangles++}}
  for(const [vertex,v] of part.paneFinishes){assert(Number.isInteger(vertex));assert(v.seed>=0&&v.seed<=1&&v.roughness>=.13&&v.roughness<=.25);assert(part.i.filter(i=>i===vertex).length>=2);uniques.add(v.seed);count++;if(v.seed>=.58)warm++}
  builds++
 }
 console.log('actual facade glazing',builds,'buildings',count,'panes',triangles,'existing triangles',warm,'simulated dusk warm tones')
 assert.equal(builds,43);assert(count>800);assert(uniques.size>count*.98);assert(warm/count>.30&&warm/count<.55)
})
test('appearance is deterministic per building, face and bay; actual geometry material channels stay separate',()=>{
 const b=buildings.find(b=>!excluded.has(b.id)),id=facadeIdentity(b).id,q=facadeBayPlan(b,id)[0];
 const a=paneFinishFor(b.id,q)
 assert.deepEqual(a,paneFinishFor(b.id,q));assert.notDeepEqual(a,paneFinishFor('different-building',q));assert.notDeepEqual(a,paneFinishFor(b.id,{...q,y:q.y+2}));
 const g=geometryBuilder(Array(6).fill(null));appendFramedBay(g,q,b.id);
 assert.deepEqual([...g.parts[3].paneFinishes.values()],[a])
 const col=architecturalGlassColor([.2,.3,.4],a);assert.deepEqual(col.material,[23,a.roughness,a.seed])
 assert.equal(materialColor([.2,.3,.4],'glass').material[0],4)
 assert.equal(materialColor([.2,.3,.4],'carPaint').material[0],17)
})
test('specialized buildings, vehicles and ordinary entrance glass do not get fake occupied panes',()=>{
 for(const b of buildings.filter(b=>excluded.has(b.id))){const g=signatureBuilding(b);assert.equal(g.parts[3].paneFinishes?.size??0,b.id==='hatom'?facadeBayPlan(b,facadeIdentity(b).id).length:0)}
 assert.match(fragmentSource,/facadeGlass>\.5&&detailLevel>\.5&&interior<\.5/)
 assert.match(fragmentSource,/if\(detailLevel<\.5\)\{roughness=\.12;metallic=\.12;/)
 assert.match(fragmentSource,/step\(\.58,surface\.z\)/)
 assert.match(fragmentSource,/\(kind>3\.5&&kind<4\.5\)\|\|facadeGlass>\.5/)
})
