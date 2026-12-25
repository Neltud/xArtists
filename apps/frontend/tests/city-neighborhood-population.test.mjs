import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {neighborhoodSites,NEIGHBORHOOD_COUNT} from '../public/game/city-neighborhood-sites.mjs';
import {neighborhoodResidents,neighborhoodDetailSet,appendNeighborhoodSilhouette,neighborhoodDialogue,PERMANENT_RESIDENTS} from '../public/game/city-neighborhood-population.mjs';
import {genesisRoster} from '../public/game/city-genesis-npc.mjs';
import {streetPopulation} from '../public/game/city-life.mjs';
import {gatheringResidents} from '../public/game/city-street-gatherings.mjs';
import {museumAudience,createStreetCrowd} from '../public/game/city-crowd.mjs';
import {buildings,blocked,roads,freeParcels} from '../public/game/city-map.mjs';
import {portraitPalettes} from '../public/game/city-genesis-palettes.mjs';
function distance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],s=dx*dx+dz*dz,t=s?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/s)):0;return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}
test('288 permanent city residents have unique actual portrait identities, with five local residents per building',()=>{
 assert.equal(NEIGHBORHOOD_COUNT,240);assert.equal(PERMANENT_RESIDENTS,288);
 assert.equal(portraitPalettes.length,291);assert(portraitPalettes.every(p=>p.length===3&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
 const museum=buildings.find(b=>b.id==='museum'),old=[...streetPopulation(0),...gatheringResidents(0,blocked),...museumAudience(museum.door,0,blocked)],locals=neighborhoodResidents(0);
 assert.equal(old.length,48);assert.equal(locals.length,240);
 const all=[...old,...locals];assert.equal(new Set(all.map(p=>p.id)).size,288);
 for(let day=0;day<20;day++){const portraits=all.map(p=>genesisRoster(p.id,day));assert(portraits.every(Boolean));assert.equal(new Set(portraits.map(p=>p.index)).size,288);assert.equal(portraits.filter(p=>p.sculpted).length,19)}
 for(const b of buildings)assert.equal(locals.filter(p=>p.place===b.id).length,5);
 for(const p of locals){assert.deepEqual(p.color,portraitPalettes[p.artIndex-1]);assert.equal(neighborhoodDialogue(p).destination,p.place);assert.equal(genesisRoster(p.id).sculpted,false)}
});
test('all local walks stay outside lanes, entrance approach and reserved sale plots',()=>{
 const lanes=roads.flatMap(r=>r.path.slice(1).map((b,i)=>({a:r.path[i],b,half:r.width/2+.63}))),plots=freeParcels();
 for(const [place,x,z,dx,dz] of neighborhoodSites){
  assert(buildings.some(b=>b.id===place));
  for(let u=-1;u<=1.001;u+=.25){const px=x+dx*u,pz=z+dz*u;
   assert(!blocked(px,pz,.44),place);assert(!lanes.some(l=>distance(px,pz,l.a,l.b)<l.half),place);
   assert(buildings.every(b=>Math.hypot(px-b.door.x,pz-b.door.z)>=3.19),place);
   assert(!plots.some(p=>px>=p.rect[0]-.59&&px<=p.rect[2]+.59&&pz>=p.rect[1]-.59&&pz<=p.rect[3]+.59),place);
  }
 }
 for(const time of [0,1,71,333,842]){const rows=neighborhoodResidents(time);assert.equal(rows.length,240);for(const p of rows)assert(!blocked(p.x,p.z,.44))}
 const a=neighborhoodResidents(25),b=neighborhoodResidents(25.015);for(let i=0;i<a.length;i++){assert.equal(a[i].id,b[i].id);assert(Math.hypot(a[i].x-b[i].x,a[i].z-b[i].z)<=.008)}
 assert.deepEqual(neighborhoodResidents(32),neighborhoodResidents(32));
});
test('nearby visible sampling and distant geometry keep the extra population bounded',()=>{
 const p={x:-56,z:0},rows=neighborhoodResidents(30,p);
 assert(rows.length>8&&rows.length<120);assert(rows.every(r=>Math.hypot(r.x-p.x,r.z-p.z)<56));
 const details=neighborhoodDetailSet(rows,p,true);assert(details.size<=4);assert.equal(neighborhoodDetailSet(rows,p,false).size,0);
 let triangles=0,m={prism(x,y,z,r,h,c,n,top){assert([x,y,z,r,h,...c,n,top].every(Number.isFinite));triangles+=3*n}};
 appendNeighborhoodSilhouette(m,rows[0],30);assert(triangles>=120&&triangles<=270);
 const crowd=createStreetCrowd(),before=crowd.sample(0,rows,{blocked}),after=crowd.sample(.05,rows,{blocked});assert.equal(before.length,after.length);assert(after.every(c=>!blocked(c.x,c.z,.4)));
});

test('Academy enlargement relocates only seven nearby patrols without changing resident IDs, routes or collision clearance',()=>{
 const changes=[
  [76,['twin',-47.35,-25,0,.6],['twin',-48.1,-25,0,.6]],
  [77,['twin',-47.35,-22.6,0,.6],['twin',-48.1,-22.6,0,.6]],
  [80,['academy',-44.5,-22.65,.6,0],['academy',-44.5,-7.1,.6,0]],
  [81,['academy',-34.35,-19.5,0,.6],['academy',-33.2,-19.5,0,.6]],
  [82,['academy',-34.35,-17.1,0,.6],['academy',-33.2,-17.1,0,.6]],
  [83,['academy',-47.65,-19.5,0,.6],['academy',-48.1,-19.5,0,.6]],
  [84,['academy',-42.1,-22.65,.6,0],['academy',-42.1,-7.1,.6,0]]
 ];
 const predecessor=[...neighborhoodSites];
 for(const [i,old,current] of changes){assert.deepEqual(neighborhoodSites[i],current);predecessor[i]=old;}
 assert.equal(createHash('sha256').update(JSON.stringify(predecessor)).digest('hex'),'922313f6848cd3694ce65a9228db9104be446a9ddbf65b010951d7f6e1f00c5f');
 const lanes=roads.flatMap(r=>r.path.slice(1).map((b,i)=>({a:r.path[i],b,half:r.width/2+.63}))),plots=freeParcels();
 const at=(row,t)=>[row[1]+row[3]*t,row[2]+row[4]*t];
 for(const [i,,row] of changes)for(let k=0;k<=40;k++){
  const [x,z]=at(row,k/20-1);
  assert(!blocked(x,z,.44));assert(!lanes.some(l=>distance(x,z,l.a,l.b)<l.half));
  assert(buildings.every(b=>Math.hypot(x-b.door.x,z-b.door.z)>=3.19));
  assert(!plots.some(p=>x>=p.rect[0]-.59&&x<=p.rect[2]+.59&&z>=p.rect[1]-.59&&z<=p.rect[3]+.59));
  for(let j=0;j<neighborhoodSites.length;j++)if(j!==i){
   const b=neighborhoodSites[j],dist=distance(x,z,at(b,-1),at(b,1));
   assert(dist>=1.19,'patrol clearance '+i+' / '+j);
  }
 }
});
