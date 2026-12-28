import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {appendXA0267,isXA0267,XA0267_RESIDENT,XA0267_INDEX,XA0267_FOCUS_HEIGHT,XA0267_BOUNDS,XA0267_TRIANGLE_LIMIT,xa0267VisualPose} from '../public/game/city-genesis-fish.mjs';
import {genesisRoster,genesisCharacter,genesisIds} from '../public/game/city-genesis-npc.mjs';
import {neighborhoodResidents,neighborhoodDialogue} from '../public/game/city-neighborhood-population.mjs';
import {createStreetCrowd} from '../public/game/city-crowd.mjs';
import {blocked} from '../public/game/city-map.mjs';
const mesh=()=>({p:[],colors:[],tri(a,b,c,color){this.p.push(...a,...b,...c);this.colors.push(color)}});
const resident={id:XA0267_RESIDENT,x:10,z:5,facing:0,moving:true,phase:0};
const read=p=>readFileSync(new URL('../public/game/'+p,import.meta.url));
function vectors(m){return Array.from({length:m.p.length/3},(_,i)=>m.p.slice(i*3,i*3+3));}
test('exact authorized atlas, stable resident id and untouched other portrait assignments',()=>{
 assert.equal(createHash('sha256').update(read('art/genesis-npc/roster-6.mjs')).digest('hex'),'3985266f31c526a9b358c6ef3044a947344fa0c7a71ca78a75907f4bcf01dc4f');
 assert.equal(XA0267_INDEX,267);assert.equal(genesisRoster(XA0267_RESIDENT,0).index,267);assert.equal(genesisRoster(XA0267_RESIDENT,10).index,267);
 assert.equal(genesisRoster(XA0267_RESIDENT).proceduralSculpted,true);assert.equal(genesisCharacter(XA0267_RESIDENT),null);assert.equal(genesisIds.length,19);
 const ids=neighborhoodResidents(0);assert.equal(ids.length,240);assert.equal(ids.filter(p=>isXA0267(p)).length,1);assert.equal(ids.filter(p=>genesisRoster(p.id).proceduralSculpted).length,3);
 assert(ids.filter(p=>!isXA0267(p)&&p.id!=='local-230'&&p.id!=='local-234').every(p=>!genesisRoster(p.id).proceduralSculpted));
 const p=ids.find(isXA0267);assert.equal(p.artIndex,267);assert(!blocked(p.x,p.z,.44));const story=neighborhoodDialogue(p);assert.equal(story.destination,p.place);assert.match(story.text,/nage dans l’air/);assert.match(story.portraitNote,/pipe indigo imaginaire/);
});
test('solid 360-degree mesh has distinct yellow/olive, vermilion and indigo surfaces, finite normals and bounded LOD',()=>{
 const hi=mesh(),lo=mesh(),n=appendXA0267(hi,resident,.7,{detail:true}),k=appendXA0267(lo,resident,.7,{detail:false});
 assert(n<=XA0267_TRIANGLE_LIMIT&&k<n&&k>300);assert.equal(hi.p.length,n*9);assert.equal(hi.normalOverrides[0].normals.length,hi.p.length);
 for(const a of [hi,lo]){assert(a.p.every(Number.isFinite));for(const v of vectors(a)){assert(Math.hypot(v[0]-resident.x,v[2]-resident.z)<=XA0267_BOUNDS.radius);assert(v[1]>=XA0267_BOUNDS.minY&&v[1]<=XA0267_BOUNDS.maxY)}
  for(const color of a.colors)assert(color.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&color.material.length===3);
  for(let i=0;i<a.normalOverrides[0].normals.length;i+=3)assert(Math.abs(Math.hypot(...a.normalOverrides[0].normals.subarray(i,i+3))-1)<1e-5);
  assert(a.colors.some(([r,g,b])=>r>.8&&g>.7&&b<.2));assert(a.colors.some(([r,g,b])=>r>.8&&g<.3&&b<.2));assert(a.colors.some(([r,g,b])=>r<.2&&g<.3&&b>.3));
  assert(vectors(a).some(v=>v[0]>resident.x+.2));assert(vectors(a).some(v=>v[0]<resident.x-.2));assert(vectors(a).some(v=>v[2]>resident.z+.69));assert(vectors(a).some(v=>v[2]<resident.z-.69));
 }
 const turn=mesh();appendXA0267(turn,{...resident,facing:Math.PI},.7,{detail:false});assert.equal(turn.p.length,lo.p.length);
 for(let i=0;i<lo.p.length;i+=3){assert(Math.abs(lo.p[i]+turn.p[i]-2*resident.x)<1e-7);assert.equal(lo.p[i+1],turn.p[i+1]);assert(Math.abs(lo.p[i+2]+turn.p[i+2]-2*resident.z)<1e-7)}
});
test('swimming and optional jaw animation are bounded, deterministic and not authoritative locomotion',()=>{
 const p=Object.freeze({...resident}),a=mesh(),b=mesh(),c=mesh(),d=mesh(),e=mesh();appendXA0267(a,p,0);appendXA0267(b,p,.7);assert.notDeepEqual(a.p,b.p);
 appendXA0267(c,p,.7,{reduced:true});appendXA0267(d,p,10,{reduced:true});assert.deepEqual(c.p,d.p);
 appendXA0267(e,p,.7,{reduced:true,mouthOpen:1});assert.notDeepEqual(c.p,e.p);assert.equal(c.p.length,e.p.length);assert.equal(p.x,resident.x);assert.equal(p.z,resident.z);
 assert(XA0267_FOCUS_HEIGHT>.8&&XA0267_FOCUS_HEIGHT<1.6);assert(xa0267VisualPose(.7).focusHeight>.9);assert.equal(appendXA0267(mesh(),{...p,id:'local-232'},.7),0);
 const people=neighborhoodResidents(0),fish=people.find(isXA0267),crowd=createStreetCrowd(),sample=crowd.sample(0,[fish],{blocked});assert.equal(sample[0].id,fish.id);assert.equal(sample[0].x,fish.x);assert.equal(sample[0].z,fish.z);
});
test('city renders the fish before humanoid/shadow LOD without modifying its collision or dialogue anchors',()=>{
 const source=read('city.mjs').toString();assert.match(source,/if\(isXA0267\(p\)\)\{const tris=appendXA0267\(m,speaking\?\{\.\.\.p,facing:conversationScene\.shot\.residentFacing,moving:false\}:p,elapsed/);assert.match(source,/appendXA0267[^;]+;canvas\.dataset\.genesisFish='XA-0267';[^\n]+continue;\}\n\s*if\(distance>localBudget\.full\)/);
 assert.match(source,/streetCitizens\(time\)[\s\S]*?carPersonContact\(car,next,p,p\)/);assert.match(source,/delete canvas\.dataset\.genesisFish;/);assert.match(source,/mouthOpen:conversationMouth\(p.id\)/);assert.match(source,/dialogueHeight:XA0267_BOUNDS.maxY,dialogueRadius:XA0267_BOUNDS.radius,lips:true/);
});
