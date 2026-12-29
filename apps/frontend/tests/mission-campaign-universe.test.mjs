import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCH_STYLES,ARCH_MOTIFS,AMBIENCE_FAMILIES,validateLocationDesign} from '../public/game/mission-campaign-architecture.mjs';
import {OUTFITS,HAIR_DESIGNS,ACCESSORIES,FACIAL_DESIGNS,ACCENT_COLORS,validateCharacterAppearance} from '../public/game/mission-campaign-character-design.mjs';
import {LOCATION_SCHEMA,LOCATION_ARCHETYPES,parseLocationManifest,buildLocationCampaign} from '../public/game/mission-campaign-location-atlas.mjs';
import {STORY_SCHEMA,parseStoryManifest,buildStoryCampaign} from '../public/game/mission-campaign-story.mjs';
import {createMeshCollector,addCampaignSet,addCampaignCharacter} from '../public/game/mission-campaign-mesh.mjs';
import {segmentWalkable,npcPose} from '../public/game/mission-campaign-core.mjs';
import {AMBIENT_SCHEMA,parseAmbientBank,createAmbientMixer,ambienceForLocation} from '../public/game/mission-campaign-ambient.mjs';

const design=i=>({style:ARCH_STYLES[i%ARCH_STYLES.length],motif:ARCH_MOTIFS[i%ARCH_MOTIFS.length],ambience:AMBIENCE_FAMILIES[i%AMBIENCE_FAMILIES.length],note:'Synthetic architectural detail'});
const appearance=i=>({outfit:OUTFITS[i],hair:HAIR_DESIGNS[i],accessory:ACCESSORIES[i],facial:FACIAL_DESIGNS[i%3],accent:Object.keys(ACCENT_COLORS)[i],note:'Synthetic wardrobe'});
const atlas=variant=>({schema:LOCATION_SCHEMA,id:'fixture-atlas',title:'Fixture atlas',locations:LOCATION_ARCHETYPES.map((archetype,i)=>({id:'location-'+i,title:'Fixture '+i,region:'Synthetic region',variant,archetype,anchor:null,design:design(i+variant)}))});
test('architecture options are strict, bounded and optional',()=>{
 assert(Object.isFrozen(validateLocationDesign(design(0))));
 assert.equal(validateLocationDesign(undefined),undefined);
 for(const d of [{...design(0),style:'bad'},{...design(0),motif:'bad'},{...design(0),ambience:'bad'},{...design(0),note:'x'.repeat(181)},{...design(0),url:'https://invalid.test'},null])assert.throws(()=>validateLocationDesign(d));
 assert(Object.isFrozen(validateCharacterAppearance(appearance(0))));
 for(const a of [{...appearance(0),outfit:'bad'},{...appearance(0),hair:'bad'},{...appearance(0),accent:'__proto__'},{...appearance(0),note:'\ninvalid'},null])assert.throws(()=>validateCharacterAppearance(a));
});
test('architectural dressing for all 161 combinations is finite and leaves navigation clear',()=>{
 for(let variant=0;variant<7;variant++){
  const f=atlas(variant),pack=buildLocationCampaign(parseLocationManifest(JSON.stringify(f)));const old=structuredClone(f);old.locations.forEach(l=>delete l.design);const base=buildLocationCampaign(parseLocationManifest(JSON.stringify(old)));
  for(const l of f.locations){
   const s=pack.scenes[l.id],m=createMeshCollector();addCampaignSet(m,s,pack.materials);
   assert(s.objects.length>base.scenes[l.id].objects.length,l.id);assert(m.triangleCount>30);assert(m.data().every(Number.isFinite),l.id);
   assert(segmentWalkable(s,[0,12],[0,-9],.26));assert.equal(ambienceForLocation(l),l.design.ambience);
  }
 }
});
test('five wardrobe profiles compile into distinct finite character geometry',()=>{
 const a=atlas(0);a.locations=a.locations.slice(0,1);
 const characters=OUTFITS.map((_,i)=>({id:'actor-'+i,name:'Actor '+i,palette:i,style:'short',height:1.75,appearance:appearance(i)}));
 const stage={id:'fixture-stage',chapter:'One',location:a.locations[0].id,title:'Fixture stage',period:'Fixture time',transition:{kind:'cut',label:'Fixture transition'},intro:'Fixture intro',cast:characters.slice(0,3).map(c=>c.id),dialogue:[{speaker:'actor-0',text:'Fixture line.'},{speaker:'player',text:'Fixture reply.'}],mission:{kind:'collect',label:'Collect',note:'Fixture note'}};
 const s=parseStoryManifest(JSON.stringify({schema:STORY_SCHEMA,id:'fixture',title:'Fixture story',atlas:a,characters,stages:[stage,{...stage,id:'fixture-second',cast:characters.slice(3).map(c=>c.id),dialogue:[{speaker:'actor-3',text:'Fixture line.'},{speaker:'player',text:'Fixture reply.'}]}]})),p=buildStoryCampaign(s),meshes=[];
 for(const st of p.missions[0].stages)for(const n of st.npcs){const m=createMeshCollector();addCampaignCharacter(m,p.characters[n.character],npcPose(n,3));assert(m.data().every(Number.isFinite));meshes.push(m.triangleCount)}
 assert.equal(meshes.length,5);assert(new Set(meshes).size>=4);
});
const header=Buffer.concat([Buffer.from('ID3'),Buffer.alloc(64)]).toString('base64');
const clip=label=>({label,mime:'audio/mpeg',data:header,seconds:2});
const bank=()=>({schema:AMBIENT_SCHEMA,clips:{city:clip('Fixture street'),nature:clip('Fixture nature')}});
test('ambient bank accepts bounded local MP3 data only',()=>{
 assert(Object.isFrozen(parseAmbientBank(JSON.stringify(bank())).clips.city));
 for(const mut of [b=>b.schema='bad',b=>b.clips.remote=clip('bad'),b=>b.clips.city.data='https://invalid.test',b=>b.clips.city.mime='text/html',b=>b.clips.city.seconds=90,b=>b.clips.city.url='https://invalid.test',b=>b.clips.city.data=Buffer.alloc(60).toString('base64')]){const b=bank();mut(b);assert.throws(()=>parseAmbientBank(JSON.stringify(b)))}
 assert.equal(ambienceForLocation({archetype:'coast'}),'coast');assert.equal(ambienceForLocation({archetype:'cave'}),'cavern');
});
function fakeAudio(decode=async()=>({duration:2})){
 const calls={starts:0,stops:0,gains:[],resumes:0};
 const param=()=>({value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v}});
 const ctx={currentTime:1,destination:{},resume:async()=>{calls.resumes++},createGain(){const g={gain:param(),connect(){},disconnect(){}};calls.gains.push(g);return g},createBufferSource(){return {connect(){},disconnect(){},start(){calls.starts++},stop(){calls.stops++}}},decodeAudioData:decode};
 return {calls,ctx};
}
const tick=()=>new Promise(setImmediate);
test('mixer requires activation, switches with fade, ducks and mutes',async()=>{
 const {calls,ctx}=fakeAudio();const m=createAmbientMixer({contextFactory:()=>ctx});m.setBank(parseAmbientBank(JSON.stringify(bank())));m.select('city');assert.equal(calls.starts,0);
 assert(await m.enable());assert.equal(m.snapshot().playing,'city');assert.equal(calls.starts,1);m.select('city');await tick();assert.equal(calls.starts,1);
 m.setVolume(.5);m.setDucked(true);assert.equal(calls.gains[0].gain.value,.21);
 m.select('nature');await tick();assert.equal(m.snapshot().playing,'nature');assert.equal(calls.starts,2);assert.equal(calls.stops,1);
 m.setDucked(false);assert.equal(calls.gains[0].gain.value,.5);m.disable();assert.equal(calls.stops,2);assert.equal(m.snapshot().enabled,false);m.setBank(null);assert.equal(m.snapshot().hasBank,false);
});
test('stale audio decode cannot restart sound after disabling or replacing a bank',async()=>{
 let resolve;const {calls,ctx}=fakeAudio(()=>new Promise(r=>resolve=r));const m=createAmbientMixer({contextFactory:()=>ctx});
 m.setBank(parseAmbientBank(JSON.stringify(bank())));m.select('city');const enabling=m.enable();await tick();assert(resolve);m.disable();resolve({duration:2});await enabling;assert.equal(calls.starts,0);assert.equal(m.snapshot().enabled,false);
});
