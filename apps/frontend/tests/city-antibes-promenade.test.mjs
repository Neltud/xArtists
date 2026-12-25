import test from 'node:test';
import assert from 'node:assert/strict';
import {PROMENADE_ID,PROMENADE_SEGMENTS,promenadeDay,promenadeClear,promenadeLocalGround,promenadeGeometryTriangles} from '../public/game/city-antibes-promenade.mjs';
import {ANTIBES_WORLD_PLACEMENT,ANTIBES_RETURN,PROMENADE_WORLD_RECT,createAntibesSession,validateAntibesPlacement,antibesWorldBlocked,antibesCollisionOverride,antibesWorldGround,moveAntibesWorld,createAntibesCheckpoint,restoreAntibesCheckpoint} from '../public/game/city-antibes-placement.mjs';
import {validateAntibesRuntime,promenadeTarget,routeAntibes,antibesSite,antibesMapAreas,promenadeMapPath} from '../public/game/city-antibes-runtime.mjs';
import {addAntibes,addAntibesLocal} from '../public/game/city-antibes-geometry.mjs';
import {antibesTransform,antibesUntransform} from '../public/game/city-antibes.mjs';
import {bounds,parcels,roads,baseBlocked} from '../public/game/city-map.mjs';
import {secretPathSite,secretPathDay,secretPathBlocked} from '../public/game/city-secret-path.mjs';
import {waterMeshGroups} from '../public/game/city-water-memory-pack.mjs';
import {atlasFeatures} from '../public/game/city-atlas.mjs';
const validation=validateAntibesRuntime(waterMeshGroups),session=date=>createAntibesSession(validation,{date,terrainReady:true,sceneryClear:true});
const same=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-6;
const world=(x,z)=>antibesTransform({x,z},ANTIBES_WORLD_PLACEMENT);
function solidFor(s){return (x,z,r=.65)=>{
 const k=antibesCollisionOverride({x,z},r,s);if(k!==null)return k;
 if(x>=secretPathSite.rect[0]-r&&x<=secretPathSite.rect[2]+r&&z>=secretPathSite.rect[1]-r&&z<=secretPathSite.rect[3]+r)return secretPathBlocked(x,z,r,{state:secretPathDay(s.predecessor.date)});
 return baseBlocked(x,z,r);
};}
function clearRoute(path,solid){assert(path.length>1);for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.1));
 for(let j=0;j<=n;j++){const t=j/n;assert(!solid(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t),JSON.stringify({a,b,j}))}
}}
test('UTC unlock follows completed Antibes without touching the 2 Jan gate or permitting forged dates',()=>{
 assert.equal(PROMENADE_SEGMENTS,5);assert(validation.promenadeAudit.ok);assert(validation.promenadeAudit.zonesChecked>=250);
 assert(!session('2027-01-01').active);assert(session('2027-01-02').active);assert.equal(session('2027-01-02').promenade.open,0);assert.equal(promenadeTarget(session('2027-01-02')),null);
 for(let i=0;i<5;i++){const date='2027-01-0'+(3+i),s=session(date);assert.equal(s.promenade.open,i+1);assert(s.active);assert(promenadeTarget(s));}
 assert.equal(promenadeDay('2027-02-31').open,0);assert.equal(promenadeDay('2035-01-01',false).open,0);assert.equal(promenadeDay('2035-01-01').open,5);
 assert.equal(createAntibesSession(validation,{date:'2027-01-07',terrainReady:false,sceneryClear:true}).promenade.open,0);
 assert.equal(createAntibesSession(validation,{date:'2027-01-07',terrainReady:true,sceneryClear:false}).promenade.open,0);
});
test('new clearance failure closes only the new extension and preserves the original territory',()=>{
 const v=validateAntibesPlacement({bounds,parcels,roads,baseBlocked,waterGroups:waterMeshGroups,extraProtected:[{id:'obstruction-test',rect:[-472,-176,-466,-172]}]});
 assert(v.sceneryAudit.ok);assert(!v.promenadeAudit.ok);
 const s=createAntibesSession(v,{date:'2027-01-07',terrainReady:true,sceneryClear:true});
 assert(s.active);assert.equal(s.promenade.open,0);assert.equal(promenadeTarget(s),null);assert(antibesCollisionOverride(world(25,-54),.65,s));
});
test('walking radius fits the real opened seam and each daily front rail; vehicles and flight never enter',()=>{
 for(const date of ['2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-07']){
  const s=session(date),end=s.promenade.end,solid=solidFor(s);
  for(const z of [-55.2,-54,-52.8])for(let x=7.6;x<=end-.65;x+=.05){
   const p=world(x,z);assert.equal(solid(p.x,p.z),false,JSON.stringify({date,x,z}));assert.equal(antibesWorldGround(p,s).groundY,3.265)
  }
  const cap=world(end-.5,-54);assert(solid(cap.x,cap.z)); // cap remains a physical radius boundary
  const p=world(10,-54);assert(antibesCollisionOverride(p,2.2,s,'vehicle'));assert(antibesCollisionOverride(p,.65,s,'flight'));
  const start=world(6.7,-54);let q=start;
  for(let i=0;i<Math.ceil((end-6.7)/.2);i++)q=moveAntibesWorld(q,0,-.2,.65,s,baseBlocked);
  assert(Math.abs(antibesUntransform(q,ANTIBES_WORLD_PLACEMENT).x-(end-.65))<.2);
  for(let i=0;i<Math.ceil((end-6.7)/.2)&&antibesUntransform(q,ANTIBES_WORLD_PLACEMENT).x>6.7;i++)q=moveAntibesWorld(q,0,.2,.65,s,baseBlocked);
  assert(Math.abs(antibesUntransform(q,ANTIBES_WORLD_PLACEMENT).x-6.7)<.3);
 }
 assert(!promenadeClear(8.4,-56.1,.65,promenadeDay('2027-01-03')));
 assert.equal(promenadeLocalGround(10,-54,promenadeDay('2027-01-02')),null);
});
test('all 196m² final floor is reachable, side walls closed and actual cap prevents map escape',()=>{
 const s=session('2027-01-07'),solid=solidFor(s),rects=s.promenade.rects;
 assert.equal(rects.reduce((n,r)=>n+(r[2]-r[0])*(r[3]-r[1]),0),196);
 for(const q of rects)for(let x=q[0]+.65;x<=q[2]-.65;x+=.45)for(let z=q[1]+.65;z<=q[3]-.65;z+=.45){const p=world(x,z);assert(!solid(p.x,p.z),JSON.stringify({x,z}));}
 for(const [x,z] of [[15,-56.7],[21,-51.3],[42.41,-54],[40,-59.2],[32.5,-59.2]]){const p=world(x,z);assert(solid(p.x,p.z));}
 assert.deepEqual(s.extent,[-476,-179.4,168,98]);assert(PROMENADE_WORLD_RECT[1]<=-179.4);
});
test('actual route goes from the authored upper landing to opened destination, returns via safe route and never pins future area',()=>{
 for(const date of ['2027-01-03','2027-01-07']){
  const s=session(date),solid=solidFor(s),target=promenadeTarget(s),start=world(0,-54);
  assert(target.id===PROMENADE_ID&&target.door.y===3.265);const path=routeAntibes(start,target,s,solid,()=>{throw Error('unexpected city BFS')});assert(same(path[0],start));assert(same(path.at(-1),target.door));clearRoute(path,solid);
  const back=routeAntibes(target.door,antibesSite,s,solid,()=>{throw Error('unexpected city BFS')});assert(same(back.at(-1),antibesSite.door));clearRoute(back,solid);
  const full=routeAntibes({x:-337.1,z:-97.7},target,s,solid,()=>[]);assert(same(full.at(-1),target.door));clearRoute(full,solid);
  assert.equal(antibesMapAreas(s).length,4+s.promenade.rects.length);assert.equal(promenadeMapPath(s).length,3);assert.equal(atlasFeatures({extra:[{...target,kind:'path',route:true}]}).at(0).route,true);
 }
 assert.equal(promenadeMapPath(session('2027-01-02')).length,0);
});
test('real geometry floor and visible parapet opening agree; near/far budgets defined for every open day',()=>{
 const localBoxes=s=>{const boxes=[];addAntibesLocal({box(...args){boxes.push(args)},tri(){},quad(){}},{detail:false,promenade:s.promenade});return boxes;};
 const closed=localBoxes(session('2027-01-02')),open=localBoxes(session('2027-01-03'));
 assert(closed.some(q=>q[0]===8.58&&q[1]===3.2&&q[2]===-53.5&&q[5]===11));
 assert(!open.some(q=>q[0]===8.58&&q[1]===3.2&&q[2]===-53.5&&q[5]===11));
 for(const date of ['2027-01-02','2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-07'])for(const detail of [true,false]){
  const s=session(date);let n=0;addAntibes({tri(){n++},quad(){n+=2}},ANTIBES_WORLD_PLACEMENT,{detail,promenade:s.promenade});
  assert.equal(n,(detail?14590:1734)+promenadeGeometryTriangles(s.promenade,detail));assert(n<=(detail?15400:1910));
 }
});
test('new saves restore only to the same validated open terrain; early date/rejected state returns to original anchor',()=>{
 const s=session('2027-01-07'),p=world(41,-54),saved=createAntibesCheckpoint(p,s);
 assert(saved&&saved.kind==='promenade');const back=restoreAntibesCheckpoint(saved,s,baseBlocked);assert(back.territory&&same(back.player,p)&&back.groundY===3.265);
 const before=restoreAntibesCheckpoint(saved,session('2027-01-03'),baseBlocked);assert(!before.territory&&same(before.player,ANTIBES_RETURN));
 const malformed=restoreAntibesCheckpoint({...saved,local:{x:50,z:-54}},s,baseBlocked);assert(!malformed.territory);
});
