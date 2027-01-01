import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings} from '../public/game/city-map.mjs'
import {arrivalFacadeMaterials,signatureBuilding,appendSignatureBuilding} from '../public/game/city-signature.mjs'
import {facadeBayPlan} from '../public/game/city-fenestration.mjs'
import {facadeIdentity} from '../public/game/city-signature.mjs'
import {fragmentSource} from '../public/game/city-visuals.mjs'
import {sceneLayerSizes} from '../public/game/city-overlay-resolution.mjs'
test('seven arrival service shells receive distinct actual materials, not new navigation or geometry budget',()=>{
 let total=0;const actual=new Set(),selected=[]
 for(const b of buildings){
  const g=signatureBuilding(b),tris=g.parts.reduce((n,p)=>n+p.i.length/3,0);total+=tris;const a=arrivalFacadeMaterials(b.id);
  if(!a)continue;selected.push(b.id);assert.equal(b.group,'intelligence');assert.equal(g.materials[0].kind,'ashlar');assert.equal(g.materials[0].color,a.stone);assert.equal(g.materials[1].kind,'stone');assert.equal(g.materials[2].color,a.trim);assert.equal(g.materials[3].color,a.glass);actual.add(a.stone.join(','));
  assert.equal(g.parts[3].paneFinishes.size,facadeBayPlan(b,facadeIdentity(b).id).length);
  const m={p:[],mat:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.mat.push(col.material)}};assert.equal(appendSignatureBuilding(m,b),tris);assert(m.mat.some(x=>x[0]===22));assert(m.mat.some(x=>x[0]===23));
 }
 assert.deepEqual(selected.sort(),['agents','command','entities','lab','lia','lightning','simulation']);assert.equal(actual.size,7);assert.equal(total,74423);assert.equal(arrivalFacadeMaterials('museum'),null);assert.equal(arrivalFacadeMaterials('toString'),null)
})
test('actual exterior reduced-detail shader adds analytical stable surfaces, no extra texture fetch or loops',()=>{
 const source=fragmentSource,from=source.indexOf('bool arrivalDistrict='),to=source.indexOf('if(detailLevel>.5){',from);assert(from>0&&to>from)
 const low=source.slice(from,to);assert.match(low,/interior<\.5&&abs\(worldPos.x\)<=24\./);assert.match(low,/arrivalDistrict&&detailLevel<\.5/);assert.match(low,/smoothstep\(15\.,44\./);assert.match(low,/kind>21\.5&&kind<22\.5/);assert.match(low,/kind>14\.5&&kind<15\.5/);assert(!/texture2D|\bfor\s*\(|\bwhile\s*\(/.test(low));
 const pane=source.slice(source.indexOf('else if(arrivalDistrict&&facadeGlass>.5&&detailLevel<.5)'),source.indexOf('else if((kind>3.5&&kind<4.5)||facadeGlass>.5)'));assert.match(pane,/surface.z/);assert.match(pane,/reflect\(-viewDir,n\)/);assert(!/texture2D|\bfor\s*\(/.test(pane));
 assert.equal([...source.matchAll(/texture2D\(streetAshlarMap/g)].length,1)
})
test('actual raster telemetry exposes the quality tradeoff without new UI or changing governor',()=>{
 const low=sceneLayerSizes(390,642,1,.55,'auto'),hd=sceneLayerSizes(390,642,1,1,'quality')
 assert.deepEqual(low.world,{width:215,height:353});assert.deepEqual(low.overlay,{width:390,height:642});assert.equal(low.worldRatio,215/390);assert.deepEqual(hd.world,{width:487,height:802})
})
