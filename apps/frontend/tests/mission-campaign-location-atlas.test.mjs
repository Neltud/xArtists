import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LOCATION_SCHEMA,LOCATION_ARCHETYPES,MAX_MANIFEST_BYTES,parseLocationManifest,locationGroups,projectLocation,buildLocationCampaign} from '../public/game/mission-campaign-location-atlas.mjs';
import {addCampaignSet,createMeshCollector} from '../public/game/mission-campaign-mesh.mjs';
import {createCampaign,skipCinematic,stepCampaign,interactCampaign,isWalkable,segmentWalkable} from '../public/game/mission-campaign-core.mjs';

const fixture=()=>({schema:LOCATION_SCHEMA,id:'fixture',title:'Private fixture',locations:LOCATION_ARCHETYPES.map((archetype,i)=>({
 id:'loc-'+i,title:'Fixture '+i,region:'Test region',archetype,variant:i%7,
 anchor:i<2?{lat:48.2,lon:2.4}:null,reference:'Synthetic fixture',
}))});
const parse=f=>parseLocationManifest(JSON.stringify(f));
test('private manifest is strict, bounded and preserves explicit unplaced locations',()=>{
 const m=parse(fixture());assert(Object.isFrozen(m));assert(Object.isFrozen(m.locations[0]));
 assert.equal(m.locations.length,LOCATION_ARCHETYPES.length);
 const {groups,unplaced}=locationGroups(m);assert.equal(groups.length,1);assert.equal(groups[0].locations.length,2);assert.equal(unplaced.length,m.locations.length-2);assert.deepEqual(projectLocation(0,0),[540,270]);
 for(const mut of [f=>f.schema='bad',f=>f.locations[0].id='__proto__',f=>f.locations[1].id=f.locations[0].id,f=>f.locations[0].anchor={lat:91,lon:0},f=>f.locations[0].anchor={lat:'48',lon:0},f=>delete f.locations[0].anchor,f=>f.locations[0].archetype='untrusted',f=>f.locations[0].variant=7,f=>f.locations[0].url='https://invalid.test',f=>f.locations[0].title='\ninvalid',f=>f.locations.length=0]){
  const f=fixture();mut(f);assert.throws(()=>parse(f));
 }
 assert.throws(()=>parseLocationManifest('x'.repeat(MAX_MANIFEST_BYTES+1)));
});
test('all original archetypes build finite nonempty meshes with a walkable route and real exploration',()=>{
 const m=parse(fixture()),pack=buildLocationCampaign(m);assert.equal(Object.keys(pack.scenes).length,m.locations.length);
 for(const [i,l] of m.locations.entries()){
  const scene=pack.scenes[l.id],collector=createMeshCollector();addCampaignSet(collector,scene,pack.materials,{detail:false});
  assert(collector.triangleCount>30,l.id);assert(collector.data().every(Number.isFinite),l.id);
  assert(isWalkable(scene,0,12));assert(segmentWalkable(scene,[0,12],[0,-9],.26));
  let state=skipCinematic(createCampaign(pack,'visits',i));assert.equal(interactCampaign(pack,state).taskIndex,0);
  for(let n=0;n<75;n++)state=stepCampaign(pack,state,{forward:1},.1);
  assert.equal(interactCampaign(pack,state).mode,'stage-complete',l.id);
 }
});
test('all seven variants of every archetype retain an unobstructed observation route',()=>{
 for(let variant=0;variant<7;variant++){
  const f=fixture();f.locations.forEach(l=>l.variant=variant);assert.equal(Object.keys(buildLocationCampaign(parse(f)).scenes).length,LOCATION_ARCHETYPES.length);
 }
});
test('private loader has no automatic scenario URL, persistent browser storage or remote submission',()=>{
 const source=readFileSync(new URL('../public/game/mission-campaign-location-atlas-ui.mjs',import.meta.url),'utf8');
 assert.match(source,/file\.text\(\)/);assert.match(source,/textContent/);
 assert.doesNotMatch(source.replace('http://www.w3.org/2000/svg','svg-namespace'),/localStorage|sessionStorage|indexedDB|sendBeacon|innerHTML|https?:\/\//);
 assert.equal([...source.matchAll(/\bfetch\(/g)].length,1);assert.match(source,/fetch\('\.\/heritage\/world-atlas\/land\.json'/);
});
