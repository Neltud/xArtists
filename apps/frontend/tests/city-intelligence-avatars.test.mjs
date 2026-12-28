import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {intelligenceResident,intelligenceDialogue,appendIntelligenceAvatar} from '../public/game/city-intelligence-avatars.mjs';
import {buildings} from '../public/game/city-map.mjs';import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,insideMove} from '../public/game/city-life.mjs';
const plans=['lia','agents'].map(id=>roomFor(buildings.find(b=>b.id===id)));
const make=()=>({p:[],c:[],mat:[],tri(a,b,c,color){this.p.push(...a,...b,...c);this.c.push(...color,...color,...color);this.mat.push(...(color.material||[0,0,0]),...(color.material||[0,0,0]),...(color.material||[0,0,0]))}});
test('two actual hall guides replace the generic actor at safe, approachable positions',()=>{
 for(const r of plans){const p=intelligenceResident(r,r.entry,0,true);assert(p);assert(!insideBlocked(r,p.x,p.z,.60));assert(Math.hypot(p.x-r.entry.x,p.z-r.entry.z)>1.7);assert(Math.hypot(p.x-r.terminal.x,p.z-r.terminal.z)>1.8);assert(r.portals.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>1.65));assert(!intelligenceResident({...r,zone:'upper'},r.entry));assert(!intelligenceResident({...r,id:'museum'},r.entry));
  // Existing hall collision solver can traverse from entrance to conversational distance.
  let q={...r.entry};for(let k=0;k<120;k++){const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(d<=1.5)break;const next=insideMove(r,q,dx/d*.12,dz/d*.12);q={x:next.x,z:next.z};assert(!insideBlocked(r,q.x,q.z));}
  assert(intelligenceResident(r,q,1,false).close);assert(!intelligenceResident(r,{x:999,z:999},1,false).close);
 }
 assert.equal(intelligenceResident(plans[0],null).name,'xOrus');assert.equal(intelligenceResident(plans[1],null).name,'LIA');assert.notEqual(intelligenceResident(plans[0],null).palette,intelligenceResident(plans[1],null).palette);
});
test('grounded local dialogue never masquerades as live AI or transaction execution',()=>{
 const x=intelligenceDialogue(intelligenceResident(plans[0],null)),l=intelligenceDialogue(intelligenceResident(plans[1],null));assert.equal(x.mode,'local-scripted');assert.equal(l.mode,'local-scripted');assert(!x.executable&&!l.executable);assert.match(x.text,/paper/);assert.match(x.text,/abstention/);assert.match(x.text,/ne passe aucun ordre/);assert.match(l.text,/ne signe rien/);assert.match(l.text,/Sentinel/);assert.equal(intelligenceDialogue({place:'lia',id:'unknown'}),null);assert.equal(intelligenceDialogue(null),null);
});
test('both 360° meshes have distinct full-body dimensions, surface normals, visible rear ornaments, and bounded LODs',()=>{
 const geometries=[];
 for(const r of plans){const p={...intelligenceResident(r,null,0,true),x:0,z:0,facing:0};let before;
  for(const detail of [true,false]){let m=make();const count=appendIntelligenceAvatar(m,p,detail);assert(count>0&&count<(detail?6500:3000));assert.equal(m.p.length,count*9);assert.equal(m.normalOverrides[0].normals.length,m.p.length);const n=m.normalOverrides[0].normals;const colors=new Set(),bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
   for(let i=0;i<m.p.length;i+=3){assert(m.p.slice(i,i+3).every(Number.isFinite));const q=Math.hypot(...n.slice(i,i+3));assert(q>.98&&q<1.02,'unit normal '+q);for(let k=0;k<3;k++){bounds[0][k]=Math.min(bounds[0][k],m.p[i+k]);bounds[1][k]=Math.max(bounds[1][k],m.p[i+k])}colors.add(m.c.slice(i,i+3).join(','))}
   assert(bounds[0][0]<-.28&&bounds[1][0]>.28);assert(bounds[0][1]>.0&&bounds[0][1]<.02);assert(bounds[1][1]>1.78&&bounds[1][1]<2.1);assert(bounds[0][2]<-.145&&bounds[1][2]>.14);assert(colors.size>=5);assert(m.p.some((x,i)=>i%3===2&&x<-.10&&m.p[i-1]>1.55));
   if(detail){before=m;geometries.push(m)}else assert(count<before.p.length/9/2);
  }
  const moving=make();appendIntelligenceAvatar(moving,{...p,reduced:false,seconds:1.75},true);assert.notDeepEqual(moving.p,before.p);const fixed=make();appendIntelligenceAvatar(fixed,{...p,reduced:true,seconds:100},true);assert.deepEqual(fixed.p,before.p);
 }
 assert.notEqual(geometries[0].p.length,geometries[1].p.length);
});
test('city integration reuses actual resident collision, HUD talk and accessible dialog; no financial operation',()=>{
 const s=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');assert.match(s,/if\(intelligence\)return \[intelligence\]/);assert.match(s,/appendIntelligenceAvatar\(m,conversationScene\?\.id===guide\.id\?\{\.\.\.guide,facing:conversationScene\.shot\.residentFacing\}:guide,conversationScene\?\.id===guide\.id\|\|qualityMode!==\'performance\'/);assert.match(s,/const guide=roomPeople\[0\];if\(guide\?\.id===\'guide-xorus\'\|\|guide\?\.id===\'guide-lia\'\)/);assert.match(s,/avoidCitizenBodies\(player,\{x:player.x\+dx,z:player.z\+dz\},interiorResidents\(\)/);assert.match(s,/intelligenceNearby\?\.close/);assert.match(s,/openIntelligenceGuide\('accessibleArchivist'\)/);assert.match(s,/showGenesisDialogue\(null\)/);
});
