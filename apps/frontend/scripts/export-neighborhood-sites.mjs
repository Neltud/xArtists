import {buildings,roads,blocked,freeParcels} from '../public/game/city-map.mjs';
import {writeFileSync} from 'node:fs';
function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],s=dx*dx+dz*dz,t=s?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/s)):0;return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}
const lanes=roads.flatMap(r=>r.path.slice(1).map((b,i)=>({a:r.path[i],b,half:r.width/2+.65})));const plots=freeParcels();
const clear=(x,z)=>!blocked(x,z,.65)&&!buildings.some(b=>Math.hypot(x-b.door.x,z-b.door.z)<3.2)&&!lanes.some(l=>segmentDistance(x,z,l.a,l.b)<l.half)&&!plots.some(p=>x>=p.rect[0]-.6&&x<=p.rect[2]+.6&&z>=p.rect[1]-.6&&z<=p.rect[3]+.6);
const used=[],rows=[];
for(const b of buildings){const candidates=[];
for(const d of [1.65,2.7,4.2,6,8,11])for(const side of [0,1,2,3]){
 const hor=side===0||side===2,length=hor?b.w:b.depth,sign=side===0||side===1?-1:1;
 const step=Math.max(2.4,length/12);
 for(let t=-length/2+1.5;t<=length/2-1.2;t+=step){const x=hor?b.x+t:b.x+sign*(b.w/2+d),z=hor?b.z+sign*(b.depth/2+d):b.z+t;
 const dx=hor?.60:0,dz=hor?0:.60;
 if([[-dx,-dz],[0,0],[dx,dz]].every(([ox,oz])=>clear(x+ox,z+oz)))candidates.push({x,z,dx,dz,side,d});
 }}
 // spread across sides before filling remaining slots
 const found=[];
 for(let round=0;round<5;round++){const ordered=[...candidates].sort((a,b)=>a.d-b.d||((a.side+round)%4)-((b.side+round)%4)||a.x-b.x||a.z-b.z);
 const p=ordered.find(q=>!used.some(a=>Math.hypot(q.x-a.x,q.z-a.z)<2.35));
 if(!p)break;found.push(p);used.push(p);
 }
 if(found.length!==5)console.log('FAIL',b.id,found.length,candidates.length);
 rows.push({id:b.id,found});
}
if(used.length!==240)throw Error('Insufficient local walkable sites');
const sites=rows.flatMap(r=>r.found.map(p=>[r.id,...[p.x,p.z,p.dx,p.dz].map(x=>Number(x.toFixed(5)))]));
writeFileSync(new URL('../public/game/city-neighborhood-sites.mjs',import.meta.url),'// Five verified promenade positions per canonical city building.\nexport const neighborhoodSites=Object.freeze('+JSON.stringify(sites)+'.map(Object.freeze));\nexport const NEIGHBORHOOD_COUNT=neighborhoodSites.length;\n');
console.log(sites.length+' walkable neighborhood sites');
