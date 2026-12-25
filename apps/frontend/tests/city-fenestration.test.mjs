import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,bounds,parcels,roads,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {facadeIdentity,signatureBuilding,geometryBuilder} from '../public/game/city-signature.mjs';
import {facadeBayPlan,appendFramedBay} from '../public/game/city-fenestration.mjs';
import {entranceProfile,entrancePlane,entranceCanopyPlan,entranceStep,addEntranceFrame,addEntranceLeaves} from '../public/game/city-entrances.mjs';
import {createHash} from 'node:crypto';
const excluded=new Set(['museum','dao','venues','editions','hatom']);
const norm=q=>Math.hypot(q.nx,q.nz);
const sha=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
test('frames are actual inset volumetric casing, finite material geometry in original building envelope, rear and side bays',()=>{
 let count=0,rear=0,arch=0,actual=0;const uses=new Set();
 for(const b of buildings){
  if(excluded.has(b.id))continue;
  const lang=facadeIdentity(b).id,plan=facadeBayPlan(b,lang);assert(plan.length>0,b.id);uses.add(lang);actual++;
  if(!['arena','globe','observatory','fountain','parliament'].includes(b.shape)){
   assert(plan.some(q=>q.face==='rear'&&q.stage==='upper'),b.id+' rear');assert(plan.some(q=>q.face==='side'),b.id);
  }
  for(const q of plan){
   count++;if(q.face==='rear')rear++;if(q.arched)arch++;
   assert(Math.abs(norm(q)-1)<1e-8);
   const g=geometryBuilder(Array(6).fill(null));appendFramedBay(g,q);let glass=[],frame=[];
   for(let j=0;j<g.parts.length;j++){
    const p=g.parts[j];for(let i=0;i<p.p.length;i+=3){
     const x=p.p[i],y=p.p[i+1],z=p.p[i+2];
     assert([x,y,z].every(Number.isFinite));
     assert(Math.abs(x)<=b.w/2+.001&&Math.abs(z)<=b.depth/2+.001&&y>=.1&&y<=b.height+.001,b.id+':'+JSON.stringify({q,x,y,z}));
     (j===3?glass:frame).push((x-q.x)*q.nx+(z-q.z)*q.nz);
    }
   }
   assert(glass.length>0&&glass.every(d=>Math.abs(d-.016)<1e-8));
   assert(Math.min(...frame)<-.01&&Math.max(...frame)>.07);
  }
 }
 console.log('actual improved buildings',actual,'bays',count,'rear',rear,'arches',arch,'languages',uses.size);
 assert.equal(actual,43);assert(count>800&&rear>100&&arch>20&&uses.size>=10);
});
// Cast inward along each bay normal at four pane interior points. Need actual
// geometry at the claimed supporting plane (stone OR original glazed core),
// not an isolated floating decorative quad. Test real mesh triangles rather
// than treating an authored coordinate as proof.
function pointInTriangle(p,a,b,c){const v=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),q=p.map((x,i)=>x-a[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),v2=dot(v,v),w2=dot(w,w),vw=dot(v,w),qv=dot(q,v),qw=dot(q,w),den=v2*w2-vw*vw;if(Math.abs(den)<1e-10)return false;const u=(w2*qv-vw*qw)/den,t=(v2*qw-vw*qv)/den;return u>=-1e-6&&t>=-1e-6&&u+t<=1+1e-6;}
function supported(parts,point,q){
 for(const p of [parts[0],parts[1],parts[2],parts[3]])for(let k=0;k<p.i.length;k+=3){
  const vs=p.i.slice(k,k+3).map(i=>p.p.slice(i*3,i*3+3));
  if(vs.every(v=>Math.abs((v[0]-q.x)*q.nx+(v[2]-q.z)*q.nz)<.002)&&pointInTriangle(point,...vs))return true;
 }return false;
}
test('real structural plane supports every pane, no unsupported projecting front or radial bay',()=>{
 let samples=0;for(const b of buildings){if(excluded.has(b.id))continue;
  const g=signatureBuilding(b),plan=facadeBayPlan(b,facadeIdentity(b).id);
  for(const q of plan)for(const [u,v] of [[-.27,.27],[.27,.27],[-.27,.73],[.27,.73]]){
   const p=[q.x+q.ux*u*q.w,q.y+v*q.h,q.z+q.uz*u*q.w];assert(supported(g.parts,p,q),b.id+' unsupported '+JSON.stringify(q));samples++;
  }
 }console.log('actual supporting geometry ray samples',samples);assert(samples>3200);
});
test('all canonical doors preserve physical aperture and canopy overlaps actual facade, no vehicle entry',()=>{
 for(const b of buildings){
  assert(!blocked(b.door.x,b.door.z));assert(blockedVehicle(b.door.x,b.door.z));
  if(b.id==='market'||b.id==='venues')continue;
  const z=entrancePlane(b),x=b.door.x,p=entranceProfile(b),boxes=[],m={box(...a){boxes.push(a)},quad(){}};
  addEntranceFrame(m,b);
  const plan=entranceCanopyPlan(b),canopy=boxes.find(a=>Math.abs(a[3]-plan.w)<1e-8&&Math.abs(a[4]-.17)<1e-8&&Math.abs(a[5]-plan.d)<1e-8);
  assert(canopy&&Math.abs(canopy[2]-canopy[5]/2-plan.back)<1e-8,b.id+' canopy load path');
  if(!plan.dedicated){const round=['arena','globe','observatory','fountain','parliament'].includes(b.shape),front=b.id==='editions'?b.z+b.depth/2-.12:b.z+b.depth*(round?.40:b.shape==='twin'?.45:.46);assert(plan.back<front,b.id+' actual anchor');}
  assert(canopy[1]>p.height);assert(entranceStep(b,{x,z:z+.9},{x,z:z-.14},1).enters);
  assert(!entranceStep(b,{x,z:z+.9},{x,z:z-.14},0).enters);
  boxes.length=0;addEntranceLeaves(m,b,1);assert(boxes.every(([cx,y,z,w])=>Math.abs(cx-x)-w/2>=p.width/2-.035));
 }
});
test('window panes have actual unobstructed outward rays, not hidden behind facade masses',()=>{
 let clear=0,total=0;const byBuilding=[];
 for(const b of buildings){if(excluded.has(b.id))continue;
  const g=signatureBuilding(b),plan=facadeBayPlan(b,facadeIdentity(b).id);let localClear=0,localTotal=0;
  for(const q of plan)for(const [u,v] of [[-.27,.27],[.27,.27],[-.27,.73],[.27,.73]]){
   const p=[q.x+q.ux*u*q.w,q.y+v*q.h,q.z+q.uz*u*q.w],n=[q.nx,0,q.nz];let hit=false;
   for(const part of g.parts){if(hit)break;
    for(let i=0;i<part.i.length;i+=3){
     const [a,b,c]=part.i.slice(i,i+3).map(k=>part.p.slice(3*k,3*k+3));
     if(p[1]<Math.min(a[1],b[1],c[1])-1e-8||p[1]>Math.max(a[1],b[1],c[1])+1e-8)continue;
     const ab=b.map((x,k)=>x-a[k]),ac=c.map((x,k)=>x-a[k]),normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],den=normal[0]*n[0]+normal[2]*n[2];
     if(Math.abs(den)<1e-10)continue;const t=normal.reduce((sum,z,k)=>sum+z*(a[k]-p[k]),0)/den;
     if(t>.020&&t<1&&pointInTriangle(p.map((x,k)=>x+n[k]*t),a,b,c)){hit=true;break;}
    }
   }
   total++;localTotal++;if(!hit){clear++;localClear++;}
  }
  if(b.id==='academy')assert.equal(localClear,localTotal,'Academy tall windows must remain visible past the portico');
  byBuilding.push([b.id,localClear/localTotal]);
 }
 console.log('actual outward pane rays',clear,total,'ratio',clear/total,'lowest',JSON.stringify(byBuilding.sort((a,b)=>a[1]-b[1]).slice(0,5)));
 assert(clear/total>=.85,'too many visually occluded windows');
});
