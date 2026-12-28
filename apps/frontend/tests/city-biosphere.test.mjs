import test from 'node:test';
import {gardenTreeProfile} from '../public/game/city-garden-botany.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,bounds,blocked,gardenSites} from '../public/game/city-map.mjs';
import {streetPopulation,nearbyCitizen} from '../public/game/city-life.mjs';
import {ambientResidents,readMysteryMemory,residentResponse} from '../public/game/city-ambient-life.mjs';
import {birdFlock,addBirdFlock,addBotanicalCanopies,addEcoSkyline} from '../public/game/city-biosphere.mjs';
import {characterMesh} from '../public/game/city-character.mjs';
import {signatureAvatarGeometry,exportSignatureAvatar} from '../public/game/city-signature-rig.mjs';

function mesh(){
 const m={p:[],c:[],tri(a,b,c,color){this.p.push(...a,...b,...c);this.c.push(...color,...color,...color)},
  quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color)},
  box(x,y,z,w,h,d,color){this.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y+h,z+d/2],[x-w/2,y+h,z+d/2],color)},
  prism(x,y,z,r,h,color,n=12,topR=r){for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,P=(a,r,y)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];this.quad(P(a,r,y),P(b,r,y),P(b,topR,y+h),P(a,topR,y+h),color)}}};
 return m;
}
const finite=m=>assert(m.p.every(Number.isFinite)&&m.c.every(Number.isFinite)&&m.p.length===m.c.length);

test('authored social duos remain walkable, have reciprocal partners and switch activities',()=>{
 const first=ambientResidents(0),later=ambientResidents(13);
 assert.equal(first.length,15);
 assert.equal(new Set(first.map(c=>c.id)).size,15);
 assert.equal(streetPopulation(0).length,30);
 assert.deepEqual(first,ambientResidents(0));
 assert(first.some((c,i)=>c.activity!==later[i].activity));
 for(const c of first){
  assert(!blocked(c.x,c.z,.65));
  assert.equal(nearbyCitizen(c,0,.1)?.id,c.id);
  if(!c.social)continue;
  const peer=first.find(p=>p.id===c.partner);
  assert.equal(peer.partner,c.id);
  assert(Math.abs(Math.hypot(peer.x-c.x,peer.z-c.z)-1.44)<1e-8);
  assert(buildings.some(b=>b.id===c.destination));
  assert(residentResponse(c,{},null,12).text.length>10);
 }
});
test('mysterious resident remembers encounters and chooses unvisited clues contextually',()=>{
 let memory=readMysteryMemory('broken'),citizen=ambientResidents(0).find(c=>c.mystery);
 const first=residentResponse(citizen,{visited:[]},memory,12);
 assert.equal(first.memory.encounters,1);
 assert.equal(first.destination,'lab');
 const second=residentResponse(citizen,{visited:['lab']},first.memory,22);
 assert.notEqual(second.destination,'lab');
 assert.match(second.text,/nuit/);
 assert.equal(second.memory.encounters,2);
 const final=residentResponse(citizen,{visited:['lab','museum','collective-gallery']},second.memory,12);
 assert.equal(final.destination,null);
 assert.equal(readMysteryMemory(JSON.stringify(final.memory)).encounters,3);
 assert.equal(readMysteryMemory('{"encounters":-4}').encounters,0);
});
test('bird motion is deterministic, bounded, and respects reduction and performance options',()=>{
 const day=birdFlock(0,12),night=birdFlock(0,23),later=birdFlock(.1,12);
 assert.equal(day.length,35);assert.equal(night.length,14);
 assert.deepEqual(day,birdFlock(0,12));assert.notDeepEqual(day,later);
 for(const [i,b] of day.entries()){
  assert(b.y>5&&b.y<10);
  assert(Math.hypot(b.x-later[i].x,b.z-later[i].z)<1);
 }
 const a=mesh();addBirdFlock(a,{x:0,z:0},1,12);finite(a);assert(a.p.length>0&&a.p.length/9<=20*10);
 const b=mesh();addBirdFlock(b,{x:0,z:0},1,12,{performance:true});finite(b);assert(b.p.length/9<=6*10);
 const c=mesh();addBirdFlock(c,{x:0,z:0},1,12,{reduced:true});assert.equal(c.p.length,0);
});
test('botanical details and eco skyline use bounded static triangle budgets',()=>{
 const a=mesh();addBotanicalCanopies(a);finite(a);assert(a.p.length/9>1000&&a.p.length/9<10000);
 const b=mesh();addEcoSkyline(b,bounds);finite(b);assert(b.p.length/9>1000&&b.p.length/9<15000);
});
test('detailed characters have finite facial surfaces, gestures, and exported 17-joint skin',()=>{
 const options={x:0,z:0,color:[.35,.48,.56],skin:[.64,.42,.29],style:'mystery',seconds:2,phase:5};
 const hi=mesh(),lo=mesh(),pose=mesh();
 characterMesh(hi,{...options,detail:true});characterMesh(lo,{...options,detail:false});
 characterMesh(pose,{...options,detail:true,gesture:'sketch'});
 for(const m of [hi,lo,pose]){
  finite(m);for(const n of m.normalOverrides)assert(n.normals.every(Number.isFinite));
 }
 assert(hi.p.length>lo.p.length&&hi.p.length/9<4500);
 assert.notDeepEqual(hi.p,pose.p);
 assert(signatureAvatarGeometry().j.length>0);
 const bytes=exportSignatureAvatar();assert(bytes.byteLength>1000);
});
test('renderer, collision population and dialogue use the enriched local world',()=>{
 const s=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert.match(s,/streetPopulation\(time\).*museumAudience/);
 assert.match(s,/addBotanicalCanopies\(m\);addEcoSkyline/);
 assert.match(s,/addBirdFlock\(m,player,elapsed/);
 assert.match(s,/residentResponse\(citizen,progress,mysteryMemory/);
 assert.match(s,/localStorage.setItem\(mysteryMemoryKey/);
});

test('garden boughs stay attached, wind anchored and within the original canopy budget',()=>{
 const collect=()=>{
  const faces=[];
  addBotanicalCanopies({tri(a,b,c,color){
   if(color.material)faces.push({vertices:[a,b,c],wind:color.material});
  }});
  return faces;
 };
 const faces=collect();
 assert.deepEqual(faces,collect());
 assert.equal(faces.length,gardenSites.length*4*136);
 let index=0;
 for(const g of gardenSites)for(const side of [-1,1])for(const dz of [-3.6,3.6]){
  const x=g.x+side*5.8,z=g.z+dz,form=gardenTreeProfile(g,side,dz);
  const radius=([px,,pz])=>Math.hypot(px-x,pz-z);
  for(let branch=0;branch<4;branch++){
   const group=faces.slice(index,index+34);
   index+=34;
   const [root,tip]=group[0].vertices;
   assert(radius(root)<.15 && radius(tip)>Math.min(form.sx,form.sz)*1.0);
   for(const {vertices,wind} of group){
    assert.deepEqual(wind,[21,1.8,.85]);
    for(const v of vertices)assert(radius(v)<1.68 && v[1]>1.4 && v[1]<4.1);
   }
   for(let leaf=6;leaf<34;leaf+=4){
    const base=group[leaf].vertices[0];
    const t=(base[1]-root[1])/(tip[1]-root[1]);
    assert(t>.85 && t<=1);
    assert(Math.hypot(...base.map((v,i)=>v-root[i]-(tip[i]-root[i])*t))<.07);
   }
  }
 }
});
