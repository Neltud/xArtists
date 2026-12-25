import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {residentForm} from '../public/game/city-resident-form.mjs';
import {characterMesh} from '../public/game/city-character.mjs';
import {genesisRoster,genesisCharacter,genesisIds} from '../public/game/city-genesis-npc.mjs';
import {streetGatherings} from '../public/game/city-street-gatherings.mjs';
import {neighborhoodResidents,appendNeighborhoodSilhouette,neighborhoodRenderBudget} from '../public/game/city-neighborhood-population.mjs';
import {portraitPalettes} from '../public/game/city-genesis-palettes.mjs';
import {blocked} from '../public/game/city-map.mjs';
const code=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
// Actual production mesh builder (includes real box and prism vertices).
const mesh=new Function('mul',code.slice(code.indexOf('function mesh(){'),code.indexOf('// X Dimension: static'))+';return mesh')((c,s)=>c.map(x=>Math.max(0,Math.min(1,x*s))));
const allIds=['mystery-archivist',...Array.from({length:14},(_,i)=>'social-'+i),...['a','b','c','d','e','f'].map(k=>'museum-guest-'+k),...streetGatherings.flatMap(site=>site.names.map((_,i)=>'gather-'+site.id+'-'+i)),...Array.from({length:15},(_,i)=>'citizen-'+i),...Array.from({length:240},(_,i)=>'local-'+i)];
test('actual 288 daily artwork identities retain 19 individual rigs, Archivist and 268 procedural form variants',()=>{
 assert.equal(allIds.length,288);assert.equal(genesisIds.length,19);
 const rows=allIds.map(id=>({id,art:genesisRoster(id,0)}));assert.equal(new Set(rows.map(r=>r.art.index)).size,288);
 const generics=rows.filter(r=>!r.art.sculpted&&r.id!=='mystery-archivist');assert.equal(generics.length,268);
 const forms=generics.map(r=>residentForm(r.art.index));assert.equal(new Set(forms.map(f=>f.body)).size,8);assert.equal(new Set(forms.map(f=>f.head)).size,6);assert.equal(new Set(forms.map(f=>f.hair)).size,8);assert.equal(new Set(forms.map(f=>f.outfit)).size,8);
 assert.equal(new Set(forms.map(f=>[f.body,f.head,f.hair,f.outfit].join('/'))).size>230,true);
 for(const row of generics){const f=residentForm(row.art.index);assert.equal(f,residentForm(row.art.index));assert(Object.isFrozen(f)&&Object.isFrozen(f.scale));assert.equal(row.art.sculpted,false);assert(portraitPalettes[row.art.index-1]);}
 for(const invalid of [-1,0,292,NaN,'23',null])assert.equal(residentForm(invalid),null);
 assert(genesisCharacter('museum-guest-b'));assert.match(code,/const art=!genesis&&p\.style!=='mystery'\?genesisRoster\(p\.id\):null/);assert.match(code,/form\?portraitPalettes\[art\.index-1\]\|\|p\.color:p\.color/);
});
test('every source index produces finite actual geometry and bounded walk/idle silhouette across both LODs',()=>{
 let maxNear=0,maxFar=0,minH=Infinity,maxH=0,maxRadius=0;
 const shapes=new Set();
 for(let i=1;i<=291;i++)for(const detail of [false,true])for(const [speed,gesture,seconds] of [[0,'observe',0],[1,'none',4]]){
  const m=mesh(),f=residentForm(i);const n=characterMesh(m,{x:0,z:0,color:[.5,.4,.8],skin:[.7,.45,.32],form:f,detail,speed,gesture,seconds,portraitAccent:true});
  assert.equal(n,m.p.length/9);assert(m.p.every(Number.isFinite));assert(m.c.every(Number.isFinite));
  if(detail)maxNear=Math.max(maxNear,n);else maxFar=Math.max(maxFar,n);
  let height=0;
  for(let k=0;k<m.p.length;k+=3){const [x,y,z]=m.p.slice(k,k+3);assert(y>=0);height=Math.max(height,y);maxRadius=Math.max(maxRadius,Math.hypot(x,z));}
  minH=Math.min(minH,height);maxH=Math.max(maxH,height);
  for(const q of m.normalOverrides||[])for(let k=0;k<q.normals.length;k+=3)assert(Math.abs(Math.hypot(...q.normals.subarray(k,k+3))-1)<1e-5);
  if(!detail&&!speed)shapes.add(m.p.map(v=>v.toFixed(5)).join(','));
 }
 assert(shapes.size>250);assert(maxNear<=1750&&maxFar<=850);assert(maxH<=2.03&&minH<1.6);assert(maxRadius<.46);
});
test('far silhouettes retain variant proportions and actual palette without touching resident routing or budget',()=>{
 const residents=neighborhoodResidents(0);assert.equal(residents.length,240);
 const unique=new Set();let max=0;
 for(const p of residents){assert(!blocked(p.x,p.z,.44));const m=mesh();appendNeighborhoodSilhouette(m,p,0);assert(m.p.every(Number.isFinite));max=Math.max(max,m.p.length/9);unique.add(m.p.map((v,i)=>v-(i%3===0?p.x:i%3===2?p.z:0)).map(v=>v.toFixed(4)).join(','));}
 assert(unique.size>180);assert(max<350);assert.deepEqual(neighborhoodRenderBudget('performance'),{sample:40,visible:32,full:12});
});
test('player and mystery geometry are byte-equivalent when no form is supplied or invalid',()=>{
 for(const style of ['future','mystery','eagle','astral']){const a=mesh(),b=mesh(),opts={x:0,z:0,color:[.6,.5,.4],style,detail:true,seconds:0};characterMesh(a,opts);characterMesh(b,{...opts,form:style==='mystery'?residentForm(31):{index:999}});assert.deepEqual(a.p,b.p);assert.deepEqual(a.c,b.c);}
});
