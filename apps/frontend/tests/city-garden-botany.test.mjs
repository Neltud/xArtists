import test from 'node:test';
import assert from 'node:assert/strict';
import {GARDEN_BOTANY,gardenTreeProfile,gardenTreePoint,gardenTreeShadow} from '../public/game/city-garden-botany.mjs';
import {gardenSites,bounds,districts} from '../public/game/city-map.mjs';
import {addLuxuryLandscape,MATERIAL} from '../public/game/city-luxury.mjs';
import {addBotanicalCanopies} from '../public/game/city-biosphere.mjs';
const trees=()=>gardenSites.flatMap(g=>[-1,1].flatMap(s=>[-3.6,3.6].map(dz=>({x:g.x+s*5.8,z:g.z+dz,form:gardenTreeProfile(g,s,dz),crown:[],detail:[],colors:new Set(),trunk:null}))));
test('four original profiles occur in each garden, with distinct palettes and deterministic dimensions',()=>{
 assert.equal(GARDEN_BOTANY.length,4);assert.equal(new Set(GARDEN_BOTANY.map(f=>f.leaf.join(','))).size,4);
 for(const g of gardenSites)assert.equal(new Set([-1,1].flatMap(s=>[-3.6,3.6].map(d=>gardenTreeProfile(g,s,d).id))).size,4);
 for(const form of GARDEN_BOTANY){assert.deepEqual(gardenTreePoint([3,1.8,4],3,4,form),[3,1.8,4]);const s=gardenTreeShadow(form);assert(s.r>0&&s.r<=.94&&s.h<=3.75);}
});
test('all 24 real crowns and boughs retain exact triangle budgets, clearance and distinct silhouettes',()=>{
 const rows=trees(),find=(a,b,c)=>rows.find(t=>[a,b,c].every(p=>Math.hypot(p[0]-t.x,p[2]-t.z)<1.70));
 const collect=(field)=>(a,b,c,mat)=>{if(mat.material?.[0]!==MATERIAL.foliage)return;const t=find(a,b,c);assert(t);t[field].push(...[a,b,c]);t.colors.add(mat.slice(0,3).join(','));assert.deepEqual(mat.material,[21,1.8,.85]);};
 addLuxuryLandscape({box(){},quad(){},tri:collect('crown'),prism(x,y,z,r,h,c){const t=rows.find(t=>t.x===x&&t.z===z);if(t&&y===.42)t.trunk=c;}},districts,bounds);
 addBotanicalCanopies({tri:collect('detail')});
 const means=new Map();
 for(const t of rows){assert.equal(t.crown.length,168*3);assert.equal(t.detail.length,136*3);assert.equal(t.trunk.material[0],MATERIAL.wood);assert(t.colors.size>20);
  assert(t.crown.every(p=>p.every(Number.isFinite)&&p[1]>=1.8&&p[1]<=4.06));
  assert(t.detail.every(p=>p.every(Number.isFinite)&&p[1]>1.4&&p[1]<4.1));
  const size=Math.max(...t.crown.map(p=>Math.hypot(p[0]-t.x,p[2]-t.z)));
  const list=means.get(t.form.id)||[];list.push(size);means.set(t.form.id,list);
 }
 const avg=id=>means.get(id).reduce((a,b)=>a+b,0)/means.get(id).length;
 assert(avg('cypress')<avg('oak')*.68);
 assert(avg('ginkgo')>avg('cypress')*1.35);
 assert.equal(rows.reduce((n,t)=>n+(t.crown.length+t.detail.length)/3,0),24*304);
});
