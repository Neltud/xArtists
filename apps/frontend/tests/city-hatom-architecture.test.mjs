import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {addHatomArchitecture} from '../public/game/city-hatom-architecture.mjs';
import {entranceAligned,entrancePlane,entranceStep} from '../public/game/city-entrances.mjs';
import {facadeScreen} from '../public/game/city-market-screen.mjs';
import {wallPanel} from '../public/game/city-art.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
const b=buildings.find(b=>b.id==='hatom');
test('bespoke Hatom exterior fits its canonical volume and is finite and bounded',()=>{
 assert.deepEqual([b.x,b.z,b.w,b.depth,b.height],[71,-21,12,10,15]);
 const max=[-Infinity,-Infinity,-Infinity],min=[Infinity,Infinity,Infinity];let count=0;
 const point=p=>{assert(p.every(Number.isFinite));for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}};
 const m={box(x,y,z,w,h,d,c){assert(w>0&&h>0&&d>0);assert(c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));point([x-w/2,y,z-d/2]);point([x+w/2,y+h,z+d/2]);count+=10;},
 quad(...a){a.slice(0,4).forEach(point);count+=2},tri(...a){a.slice(0,3).forEach(point);count++}};
 assert(addHatomArchitecture(m,b));assert(count>4000&&count<=8000);
 assert(min[0]>=b.x-b.w/2-1e-8&&max[0]<=b.x+b.w/2+1e-8);assert(min[2]>=b.z-b.depth/2-1e-8&&max[2]<=b.z+b.depth/2+1e-8);
 assert.equal(min[1],0);assert.equal(max[1],b.height);
 assert.equal(addHatomArchitecture(m,buildings.find(b=>b.id==='dao')),false);
});
test('existing Hatom door, map, hall and information plane remain in their exact places',()=>{
 assert.equal(b.path,'/finance/hatom');const x=b.door.x,z=entrancePlane(b);
 assert(!blocked(b.door.x,b.door.z));assert(blockedVehicle(b.door.x,b.door.z));assert(entranceAligned(b,b.door));
 assert(!entranceStep(b,{x,z:z+.9},{x,z:z-.14},.99).enters);
 assert(entranceStep(b,{x,z:z+.9},{x,z:z-.14},1).enters);
 assert.equal(roomFor(b,'hall').id,'hatom');assert.equal(facadeScreen(b).z,b.z+b.depth*.5+.035);
 assert.equal(wallPanel(b).z,b.z+b.depth/2-.055);
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert(source.includes("if(!addLibraryExterior(m,b)&&!addHatomArchitecture(m,b)){const first=m.p.length/3;appendSignatureBuilding(m,b);if(b.id==='museum')m.museumSpan={first,count:m.p.length/3-first};}"));
 assert(source.includes('addPlacePlaque(m,b,materialColor,signPixels)'));
 assert(source.includes('addStreetInformationMounts(m,b,materialColor)'));
 assert(source.includes('const panel=wallPanel(b);m.box'));
});
