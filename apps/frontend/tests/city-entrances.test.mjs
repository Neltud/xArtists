import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,blocked,blockedVehicle,move} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked} from '../public/game/city-life.mjs';
import {entranceProfile,entrancePlane,entranceReturn,entranceAligned,entranceOpening,entranceStep,approachEntrance,nearEntrance,hallExitStep,addEntranceFrame,addEntranceLeaves} from '../public/game/city-entrances.mjs';
import {entranceObstacles,entranceObstacle} from '../public/game/city-entrance-layout.mjs';
const canonical=buildings.filter(b=>b.id!=='market');
test('47 individual authored automatic doors plus the dedicated Marketplace geometry: finite profiles and genuinely different panel geometry',()=>{
 const designs=new Set(),styles=new Set(),meshes=new Set();
 for(const b of canonical){
  const p=entranceProfile(b);styles.add(p.style);designs.add([p.style,p.width,p.height,p.pattern,p.sign].join('/'));
  assert(p.width>=2.6&&p.width<3.1&&p.height>=2.6&&p.height<3.1);
  const local=(v)=>v-b.door.x,plane=entrancePlane(b),items=[],m={box(...args){items.push([local(args[0]),args[1],args[2]-plane,...args.slice(3,6)])},quad(...p){items.push(p.slice(0,4).map(v=>[local(v[0]),v[1],v[2]-plane]))}};
  addEntranceFrame(m,b);addEntranceLeaves(m,b,0);
  assert(items.flat(Infinity).every(Number.isFinite));meshes.add(JSON.stringify(items));
 }
 assert.equal(canonical.length,47);assert.equal(designs.size,47);assert.equal(meshes.size,47);assert(styles.size>=7);
});
test('all canonical approaches remain pedestrian-accessible; real jambs and pockets block sides; vehicles remain excluded',()=>{
 for(const b of canonical){
  const door=b.door,plane=entrancePlane(b),r=entranceReturn(b),hall=roomFor(b,'hall');
  assert(!blocked(door.x,door.z),b.id);assert(!blocked(r.x,r.z),b.id);
  assert(blockedVehicle(door.x,door.z),b.id);
  for(const obs of entranceObstacles(b)){assert(entranceObstacle(b,obs.x,obs.z),b.id);assert(blocked(obs.x,obs.z,0),b.id);}
  assert(!blocked(door.x,plane-.18),b.id);
  assert(entranceAligned(b,door));assert.equal(approachEntrance(buildings,door)?.id,b.id);assert.equal(nearEntrance(buildings,door)?.id,b.id);
  assert(!insideBlocked(hall,0,hall.exit.z),b.id);assert(!insideBlocked(hall,0,hall.exit.z-.18),b.id);
  assert(hallExitStep(hall,{x:0,z:hall.exit.z-.1},{x:0,z:hall.exit.z+.12}));
  assert(!hallExitStep(hall,{x:1.4,z:hall.exit.z-.1},{x:1.4,z:hall.exit.z+.12}));
 }
});
test('walking forward opens and crosses a threshold; partially open and sideways approaches do not',()=>{
 for(const b of canonical){
  const x=b.door.x,z=entrancePlane(b),start={x,z:z+.9},to={x,z:z-.14};
  assert(!entranceStep(b,start,to,0).enters);assert(entranceStep(b,start,to,.999).point.z>=z+.60);
  assert(entranceStep(b,start,to,1).enters);
  assert(!entranceStep(b,{x:x+.95,z:z+.9},{x:x+.95,z:z-.1},1).enters);
  assert(!entranceStep(b,to,start,1).enters);
  assert(entranceOpening(b,0,.1,true,false)>0);assert(entranceOpening(b,.8,2,true,false)===1);
  assert(entranceOpening(b,.2,2,false,false)===0);assert(entranceOpening(b,0,0,true,true)===1);
  const stepped=move(start,0,-1.05);assert(stepped.z<z,b.id);
 }
});

test('distant door LOD preserves the sliding silhouette with a bounded geometry budget',()=>{
 let detail=0,far=0;for(const b of canonical){addEntranceLeaves({box(){detail++}},b,.5);addEntranceLeaves({box(){far++}},b,.5,{detail:false})}assert(far<=47*4);assert(detail>=far*4)
});

test('refined architectural relief stays bounded and four civic bosses ride each moving leaf',()=>{
 const budgets=[];
 for(const b of canonical){
  for(const interior of [false,true]){
   const room=roomFor(b,'hall'),x=interior?0:b.door.x,boxes=[],quads=[];
   const mesh={box(...a){boxes.push(a)},quad(...a){quads.push(a)}};
   addEntranceFrame(mesh,b,{interior,room});
   assert(boxes.length<=60&&quads.length<=56,b.id+' static ornament budget');
   const staticTriangles=boxes.length*10+quads.length*2;
   boxes.length=0;quads.length=0;
   addEntranceLeaves(mesh,b,1,{interior,room});
   const profile=entranceProfile(b);
   assert(boxes.every(([cx,y,z,w])=>Math.abs(cx-x)-w/2>=profile.width/2-.035),b.id+' open clear width');
   assert(boxes.length<=54,b.id+' dynamic ornament budget');
   if(profile.style==='civic')assert.equal(boxes.filter(a=>a[3]===.13&&a[4]===.115).length,8);
   budgets.push(staticTriangles+boxes.length*10);
  }
 }
 assert(Math.max(...budgets)<=1250);
});
