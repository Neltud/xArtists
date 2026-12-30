import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,blocked,nearest} from '../public/game/city-map.mjs';
import {cityDoor,mountCityStory} from '../public/game/mission-city-doors.mjs';
import {LOCATION_ARCHETYPES} from '../public/game/mission-campaign-location-atlas.mjs';

test('city interiors use real walkable doors and leave regional anchors alone',()=>{
 for(const archetype of LOCATION_ARCHETYPES)for(let variant=0;variant<=6;variant++){
  assert.equal(cityDoor({archetype,variant,anchor:{lat:0,lon:0}}),null);
  const id=cityDoor({archetype,variant,anchor:null});
  const b=buildings.find(b=>b.id===id);
  assert.ok(b,id);assert.equal(blocked(b.door.x,b.door.z,.75),false,id);
  assert.equal(nearest(b.door).building.id,id);
 }
 assert.equal(cityDoor({archetype:'constructor',anchor:null}),null);
});
test('only the current door reopens the same local player without reloading it',t=>{
 const old=globalThis.document;
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old});
 let frame,back,paused,target,ready=true;
 globalThis.document={createElement:()=>Object.assign(new EventTarget(),{style:{},blur(){},focus(){}}),
  body:{append(a,b){frame=a;back=b}}};
 const resume=mountCityStory({buildings,canOpen:()=>ready,pause:v=>paused=v,guide:b=>target=b});
 const door=(id)=>frame.dispatchEvent(Object.assign(new Event('story-door'),{detail:id}));
 const original=frame;assert.ok(paused);door('studio');back.onclick();assert.equal(target.id,'studio');
 assert.equal(paused,false);assert.equal(resume({id:'lab'}),false);
 ready=false;assert.equal(resume(target),false);ready=true;
 assert.equal(resume(target),true);assert.equal(frame,original);assert.ok(paused);
 door(null);back.onclick();assert.equal(resume(target),false);
});
test('follow relative imports transitively from garden rendering to guard story boundaries',()=>{
 const seen=new Set();
 function visit(url,chain=[]){
  if(seen.has(url.href))return;
  seen.add(url.href);
  const path=[...chain,url.pathname.split('/').pop()];
  assert.doesNotMatch(path.at(-1),/^(?:mission-|city(?:-life|-narrative|-active-journal|-culture-missions)?\.mjs$)/,path.join(' -> '));
  const source=readFileSync(url,'utf8');
  for(const [,name] of source.matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?)['"](\.{1,2}\/[^'"]+\.mjs)['"]/g))visit(new URL(name,url),path);
 }
 for(const name of ['biosphere','luxury','garden-botany','street-polish'])visit(new URL('../public/game/city-'+name+'.mjs',import.meta.url));
 assert.ok(seen.size>4);
});
