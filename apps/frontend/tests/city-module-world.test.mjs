import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {roomFor,continuousModules} from '../public/game/city-rooms.mjs';
import {museumWorld,moduleWorld,toMuseum,fromMuseum,connectorHeight,connectorWalkable,connectorMove,connectorLanding,addMuseumConnectors} from '../public/game/city-museum-world.mjs';
import {museumDoorFrame,museumDoorStep} from '../public/game/city-museum-doors.mjs';
import {addMuseumArchitecture,addParliamentChandelier} from '../public/game/city-museum-architecture.mjs';
const plans=continuousModules.map(id=>[id,moduleWorld(buildings.find(b=>b.id===id))]);
test('four differentiated continuous module buildings preserve their original activities and have a climbable upper floor',()=>{
 assert.equal(plans.length,4);assert(new Set(plans.map(([,p])=>p.rooms.hall.room.design.style)).size===4);
 for(const [id,p] of plans){
  assert.deepEqual(Object.keys(p.rooms),['hall','wing','upper']);assert.equal(p.rooms.hall.y,0);assert.equal(p.rooms.wing.y,0);assert.equal(p.rooms.upper.y,p.rooms.hall.room.height);
  assert(p.links.upper.steps>=26);assert(p.links.upper.rise/p.links.upper.steps<=.18);
  for(const [zone,f] of Object.entries(p.rooms)){
   const a=f.room.entry,local=fromMuseum(f,toMuseum(f,a));assert(Math.hypot(a.x-local.x,a.z-local.z)<1e-8);
   assert(!insideBlocked(f.room,a.x,a.z));assert(stationPoints(f.room).every(s=>!insideBlocked(f.room,s.x,s.z)));
   if(zone==='hall')assert(!insideBlocked(f.room,f.room.exit.x,f.room.exit.z));
  }
  assert.equal(museumWorld(buildings.find(b=>b.id===id)).rooms.upper.y,p.rooms.upper.y);
 }
});
test('doors block before they finish opening; all eight module paths traverse and return in fixed collision steps',()=>{
 for(const [id,p] of plans)for(const link of Object.values(p.links)){
  const [a,b]=link.vestibules;const room=p.rooms.hall.room,door=room.portals.find(q=>q.to===link.zone),frame=museumDoorFrame(room,door);
  const old={x:frame.x-frame.nx*1.1,z:frame.z},next={x:frame.x-frame.nx*.4,z:frame.z};
  assert(!museumDoorStep(room,door,old,next,.9).crosses);assert(museumDoorStep(room,door,old,next,1).crosses);
  let position={x:a.x,z:a.z},prevHeight=connectorHeight(link,position.x),distance=0;
  assert(connectorWalkable(link,position.x,position.z));
  const moveTo=target=>{
   for(let i=0;i<5000&&Math.hypot(target.x-position.x,target.z-position.z)>.02;i++){
    const dx=target.x-position.x,dz=target.z-position.z,l=Math.hypot(dx,dz),step=Math.min(.05,l);
    const before=position;position=connectorMove(link,position,step*dx/l,step*dz/l);distance+=Math.hypot(position.x-before.x,position.z-before.z);
    const h=connectorHeight(link,position.x);assert(Math.abs(h-prevHeight)<=.18+1e-8,id+' rise discontinuity');prevHeight=h;
    assert(connectorWalkable(link,position.x,position.z));
   }
   assert(Math.hypot(target.x-position.x,target.z-position.z)<=.02);
  };
  moveTo(b);assert.equal(connectorLanding(p,link,position),link.zone);assert(Math.abs(prevHeight-link.rise)<.01);
  const outside=connectorMove(link,position,0,20);assert(Math.abs(outside.z-position.z)<1.2);
  moveTo(a);assert.equal(connectorLanding(p,link,position),'hall');assert(distance>Math.abs(a.x-b.x)*1.95);
 }
});
test('module stair rails and architectural styles are finite, bounded and materially distinct',()=>{
 const snapshots=[];
 for(const [id,p] of plans){
  const boxes=[],m={box(...v){assert(v.slice(0,6).every(Number.isFinite));assert(v.slice(3,6).every(x=>x>=0));boxes.push(v)}};
  addMuseumConnectors(m,p);assert(boxes.length>50&&boxes.length<150);
  const arch=[],ornament=[];const m2={box(...v){assert(v.slice(0,6).every(Number.isFinite));assert(v.slice(3,6).every(x=>x>=0));arch.push(v)},prism(...v){assert(v.slice(0,5).every(Number.isFinite));ornament.push(v)},quad(...v){assert(v.slice(0,4).flat().every(Number.isFinite));ornament.push(v)}};
  addMuseumArchitecture(m2,{...p.rooms.hall.room,continuous:true});
  assert(arch.length>60&&arch.length<(id==='dao'?460:300));assert(ornament.length<(id==='dao'?750:1));snapshots.push(JSON.stringify([arch,ornament]));
 }
 assert.equal(new Set(snapshots).size,4);
});

test('Parliament curved chandeliers stay within overhead clearance and bounded geometry',()=>{
 let tri=0,glows=0;const gold=[.8,.6,.3],glow=[1,.9,.7],h=8,z=3;
 const m={quad(...v){tri+=2;for(const p of v.slice(0,4)){assert(p.every(Number.isFinite));assert(p[1]>h-1.6&&p[1]<h);assert(Math.hypot(p[0],p[2]-z)<1)}},prism(x,y,zz,r,hh,c,n,top=r){tri+=3*n;if(c===glow)glows++;assert(Math.hypot(x,zz-z)+Math.max(r,top)<1.1);assert(y>=h-1.6&&y+hh<h);assert(r>0&&hh>0);}};
 addParliamentChandelier(m,h,z,gold,glow);assert.equal(glows,16);assert(tri>1000&&tri<1600);
});
