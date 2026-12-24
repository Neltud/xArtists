import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,roads,blocked,blockedVehicle,move,bounds,parcels,freeParcels} from '../public/game/city-map.mjs';
import {signatureBuilding,exportSignatureBuilding} from '../public/game/city-signature.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {entrancePlane,entranceOpening,entranceStep} from '../public/game/city-entrances.mjs';
import {localActivityTarget} from '../public/game/module-host.mjs';
import {shoppingSites} from '../public/game/city-shopping.mjs';
import {signPixels,monumentSignPixels} from '../public/game/city-retail.mjs';

test('Stade des Trois Lunes is a real distinct city plot with a dedicated road and open pitch',()=>{
 const s=buildings.find(b=>b.id==='venues');assert.equal(buildings.length,48);assert.equal(s.name,'Stade des Trois Lunes');assert.deepEqual([s.w,s.depth,s.height],[128,96,27]);
 for(const b of [...buildings.filter(b=>b!==s),...shoppingSites])assert(Math.abs(b.x-s.x)>(b.w+s.w)/2||Math.abs(b.z-s.z)>(b.depth+s.depth)/2,b.id);
 const road=roads.find(r=>r.id==='stadium-approach');assert(road);
 for(let i=1;i<road.path.length;i++){const [a,b]=[road.path[i-1],road.path[i]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let j=0;j<=n;j++){const t=j/n;assert(!blockedVehicle(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),'road clearance')}}
 const parcel=parcels.find(p=>p.buildingId===s.id);assert(parcel.rect[0]>bounds.minX&&parcel.rect[2]<bounds.maxX&&parcel.rect[1]>bounds.minZ&&parcel.rect[3]<bounds.maxZ);
 for(const p of parcels.filter(p=>p!==parcel))assert(p.rect[0]>=parcel.rect[2]||p.rect[2]<=parcel.rect[0]||p.rect[1]>=parcel.rect[3]||p.rect[3]<=parcel.rect[1],p.id);
 assert.equal(freeParcels().length,3);assert.equal(bounds.maxZ,98);
 for(const v of [false,true]){const cityRoute=findRoute({x:0,z:0},s.door,v);assert(cityRoute.length>=2);assert(cityRoute.slice(1).every((p,i)=>segmentClear(cityRoute[i],p,v?2.2:.75,v)));assert(Math.hypot(cityRoute.at(-1).x-s.door.x,cityRoute.at(-1).z-s.door.z)<5);}
 const end=road.path.at(-1),route=findRoute({x:end[0],z:end[1]},s.door);assert(route.length>=2);assert(route.slice(1).every((p,i)=>segmentClear(route[i],p)));
 assert(!blocked(s.door.x,s.door.z));assert(blocked(s.x,s.z));
 const g=signatureBuilding(s),tri=g.parts.reduce((n,p)=>n+p.i.length/3,0);assert(tri>1000&&tri<=2500);assert(exportSignatureBuilding(s).length<180000);
 assert.equal(g.materials[3].name,'Pelouse');assert(g.parts[3].i.length>0);assert(g.parts[4].i.length>=100);
 // No opaque roof over the pitch: the only vertices over its centre are ground + field markings.
 for(const p of g.parts)for(let i=0;i<p.p.length;i+=3)if(Math.abs(p.p[i])<s.w*.24&&Math.abs(p.p[i+2])<s.depth*.19)assert(p.p[i+1]<2);
 const z=entrancePlane(s),a={x:s.door.x,z:z+.9},p=move(a,0,-1.05);assert(!entranceStep(s,a,p,0).enters);assert(entranceStep(s,a,p,entranceOpening(s,0,2,true)).enters);
 assert.equal(localActivityTarget('arena',['venues']).immersive,'/game/arena.html');assert.equal(localActivityTarget('arena',[]),null);
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');assert.match(html,/id="stadiumAction"[^>]*hidden/);assert.match(js,/stadiumAction'\)\.onclick=\(\)=>openLocalActivity\('arena'/);
});

test('Stadium and parliament nameplates render every letter while kiosk signs keep their compact bound',()=>{
 for(const name of ['STADE DES TROIS LUNES','PARLEMENT DAO']){const glyph=monumentSignPixels(name);assert.equal(glyph.width,name.length*4-1);assert(Math.max(...glyph.pixels.map(p=>p[0]))>=glyph.width-3);assert(glyph.pixels.length>signPixels(name).pixels.length);}
 assert.equal(signPixels('STADE DES TROIS LUNES').width,31);
});
