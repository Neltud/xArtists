import {assertAtlasCatalogueData,LEGACY_ATLAS_NAMES} from '../scripts/check-game-atlas-catalogue.mjs';
import {renderDocumentedMission,missionForIndex} from '../public/game/heritage/world-atlas/sacsay-portal.mjs';
import {renderBucegiPortal,isBucegiIndex} from '../public/game/heritage/world-atlas/bucegi-portal.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {personality,locomotion,progress,progressRate,response} from '../public/game/city-social.mjs';
import {createStreetCrowd,museumAudience} from '../public/game/city-crowd.mjs';
import {streetPopulation} from '../public/game/city-life.mjs';
import {neighborhoodResidents} from '../public/game/city-neighborhood-population.mjs';
import {blocked,buildings} from '../public/game/city-map.mjs';
import {gatheringResidents} from '../public/game/city-street-gatherings.mjs';
import {renderEncounter} from '../public/game/heritage/world-atlas/encounter.mjs';
import {atlasText} from '../public/game/heritage/world-atlas/atlas-locale.mjs';

test('all 288 profiles are stable, unique and independent of ordering',()=>{
 const door=buildings.find(b=>b.id==='museum').door;
 const roster=[...streetPopulation(0),...neighborhoodResidents(0),...gatheringResidents(0,blocked),...museumAudience(door,0,blocked)];
 const sample=createStreetCrowd().sample(0,roster,{blocked});
 assert.equal(new Set(sample.map(p=>JSON.stringify(p.traits))).size,288);
 for(const p of sample)assert.deepEqual(p.traits,personality(p.id));
 assert.equal(new Set(sample.map(p=>locomotion(p).kind)).size,4);
 assert.equal(new Set(sample.flatMap(p=>[.4,.95].map(s=>response(p.traits,s)))).size,5);
});

test('each motion curve preserves anchors, forward travel and measured velocity',()=>{
 for(const kind of ['bound','swim','glide','walk']){
  assert.equal(progress(kind,0),0);
  assert.equal(progress(kind,1),1);
  for(let i=1;i<100;i++){
   const u=i/100,h=1e-6;
   const rate=(progress(kind,u+h)-progress(kind,u-h))/(2*h);
   assert(rate>0&&Math.abs(rate-progressRate(kind,u))<1e-6);
  }
 }
});

test('close encounters need time, cool down and respect conversations and impacts',()=>{
 const run=(flags={})=>{
  const crowd=createStreetCrowd(),events=[];
  for(let i=0;i<360;i++){
   const pair=[{id:'a',x:0,z:0,moving:true,...flags},{id:'b',x:.79,z:0,moving:true}];
   const p=crowd.sample(i/30,pair)[0];
   if(p.social)events.push(i);
  }
  return events;
 };
 const events=run();
 assert(events[0]>=9&&events[0]<50);
 assert(events.some((t,i)=>i>0&&t-events[i-1]>60));
 assert.deepEqual(run({partner:'b'}),[]);
 assert.deepEqual(run({recoiling:true}),[]);
 assert.deepEqual(run(),events);
});

test('all original 22 atlas encounter destinations support escalation, resolution and replay; Bucegi and reviewed Sacsay remain standalone',t=>{
 const sites=JSON.parse(readFileSync(new URL('../public/game/heritage/world-atlas/catalogue.json',import.meta.url)));
 const element=tag=>({tag,children:[],append(el){this.children.push(el)},setAttribute(){},focus(){}});
 const original=globalThis.document;
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
 globalThis.document={createElement:element};
 assertAtlasCatalogueData(sites);
 sites.slice(0,LEGACY_ATLAS_NAMES.length).forEach(({Site},i)=>{
  const root=element();
  renderEncounter(root,Site,i);
  const [title,,log,listen,,press,reset]=root.children[0].children;
  assert(title.textContent.includes(Site));
  press.onclick();
  for(let j=0;j<5&&reset.hidden;j++)listen.onclick();
  assert.match(log.textContent,/Accord trouvé/);
  reset.onclick();assert(reset.hidden&&!listen.hidden);
 });
 const bucegi=element();bucegi.ownerDocument=globalThis.document;assert(isBucegiIndex(22));assert.equal(renderBucegiPortal(bucegi),'../bucegi/?mode=story');
 assert.deepEqual(bucegi.children.map(el=>el.tag),['p','a']);assert.match(bucegi.children[0].textContent,/Sans vente, transaction ni trajet réel/);assert.equal(bucegi.children[1].href,'../bucegi/?mode=story');
 // Actual atlas dispatch intentionally excludes both appended entries from legacy encounters.
 const atlasSource=readFileSync(new URL('../public/game/heritage/world-atlas/atlas.mjs',import.meta.url),'utf8');
 assert.match(atlasSource,/if\(isBucegiIndex\(i\)\)renderBucegiPortal\(d,t\);else if\(missionForIndex\(i\)\)renderDocumentedMission\(d,i,t,locale.lang\);else renderEncounter\(d,s.Site,i,worldLife,sites,t\)/);
 const sacsay=element();sacsay.ownerDocument=globalThis.document;assert.equal(missionForIndex(23).id,'sacsayhuaman');assert.equal(renderDocumentedMission(sacsay,23),'../sacsayhuaman/?mode=story');
 assert.deepEqual(sacsay.children.map(el=>el.tag),['section']);assert.deepEqual(sacsay.children[0].children.map(el=>el.tag),['p','p','a','a']);assert.match(sacsay.children[0].children[0].textContent,/sans commerce ni déplacement PNJ/);assert.match(sacsay.children[0].children[2].href,/^https:\/\//);assert.equal(sacsay.children[0].children[3].href,'../sacsayhuaman/?mode=story');
 // Both branches receive the same presentation translator. Verify the complete
 // original encounter cycle again in English, with canonical identities intact.
 const english=fr=>atlasText('en',fr);
 sites.slice(0,LEGACY_ATLAS_NAMES.length).forEach(({Site},i)=>{
  const root=element();
  renderEncounter(root,Site,i,null,sites,english);
  const [title,,log,listen,,press,reset]=root.children[0].children;
  assert.equal(title.textContent,'Fictional scene · '+Site);
  assert.equal(listen.textContent,'Listen to each person');
  assert.equal(press.textContent,'Rush the group');
  press.onclick();
  for(let j=0;j<5&&reset.hidden;j++)listen.onclick();
  assert.match(log.textContent,/Agreement reached/);
  assert.equal(reset.textContent,'Replay the scene');
  reset.onclick();assert(reset.hidden&&!listen.hidden);
 });
 const bucegiEN=element();bucegiEN.ownerDocument=globalThis.document;
 assert.equal(renderBucegiPortal(bucegiEN,english),'../bucegi/?mode=story');
 assert.deepEqual(bucegiEN.children.map(el=>el.tag),['p','a']);
 assert.match(bucegiEN.children[0].textContent,/No sale, transaction or real journey/);
 assert.equal(bucegiEN.children[1].href,'../bucegi/?mode=story');
 assert.equal(bucegiEN.children[1].textContent,'Explore the Bucegi →');
 const sacsayEN=element();sacsayEN.ownerDocument=globalThis.document;assert.equal(renderDocumentedMission(sacsayEN,23,english,'en'),'../sacsayhuaman/?mode=story');assert.deepEqual(sacsayEN.children[0].children.map(el=>el.tag),['p','p','a','a']);assert.deepEqual(sacsayEN.children[0].children.filter(el=>el.href?.startsWith('../')).map(el=>el.href),['../sacsayhuaman/?mode=story']);assert.match(sacsayEN.children[0].children[0].textContent,/no commerce|without commerce|no trade/i);
});
