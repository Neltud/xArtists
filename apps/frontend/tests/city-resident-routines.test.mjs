import test from 'node:test';
import assert from 'node:assert/strict';
import {neighborhoodSites} from '../public/game/city-neighborhood-sites.mjs';
import {residentGoalSites} from '../public/game/city-resident-goals.mjs';
import {localGoalSummary,localGoalPose,verifyLocalGoalSites,journeyTiming,journeyPose,LOCAL_MAX_WALK,LOCAL_MAX_GOAL_RANGE} from '../public/game/city-resident-routines.mjs';
import {neighborhoodResidents,PERMANENT_RESIDENTS} from '../public/game/city-neighborhood-population.mjs';
import {blocked,roads,cityEntrances,freeParcels} from '../public/game/city-map.mjs';
import {createStreetCrowd} from '../public/game/city-crowd.mjs';
import {PEDESTRIAN_CLEARANCE} from '../public/game/city-pedestrian-contact.mjs';
const profiles=neighborhoodSites.map(([place,x,z,dx,dz],i)=>({id:'local-'+i,place,x,z,dx,dz,phase:((i*37)%360)*Math.PI/180}));
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const pointSegment=(p,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/Math.max(.00001,dx*dx+dz*dz)));
 return Math.hypot(p.x-a[0]-t*dx,p.z-a[1]-t*dz);
};
test('real canonical map validates every cached local goal and dense continuous approach; all 235 active locals retain multiple destinations',()=>{
 const lanes=roads.flatMap(r=>r.path.slice(1).map((b,i)=>({a:r.path[i],b,half:r.width/2+.63}))),plots=freeParcels();
 let residents=0,long=0,goals=0;assert.equal(residentGoalSites.length,240);
 for(const [i,p] of profiles.entries()){
  if(p.place==='academy'){assert.equal(residentGoalSites[i],null);continue;}
  const row=residentGoalSites[i],summary=localGoalSummary(p);
  assert.deepEqual(row.slice(0,4),[p.x,p.z,p.dx,p.dz]);assert(Object.isFrozen(row)&&Object.isFrozen(row[4]));
  assert.deepEqual(summary.goals,verifyLocalGoalSites(p),p.id+' stale candidate geometry');
  assert(summary.goals.length>=5&&summary.goals.length<=10,p.id);
  if(summary.goals.some(g=>d(g,p)>1.5))long++;
  for(const g of summary.goals){
   const dist=d(p,g);goals++;assert(dist<=LOCAL_MAX_GOAL_RANGE+1e-8);
   const count=Math.ceil(dist/.075);
   for(let j=0;j<=count;j++){
    const f=j/count,q={x:p.x+(g.x-p.x)*f,z:p.z+(g.z-p.z)*f};
    assert(!blocked(q.x,q.z,.44),p.id+' world');
    assert(lanes.every(l=>pointSegment(q,l.a,l.b)>=l.half-1e-8),p.id+' road');
    assert(cityEntrances.every(b=>d(q,b.door)>=3.19-1e-8),p.id+' entrance');
    assert(plots.every(v=>q.x<v.rect[0]-.59||q.x>v.rect[2]+.59||q.z<v.rect[1]-.59||q.z>v.rect[3]+.59),p.id+' plot');
   }
  }
  residents++;
 }
 assert.equal(residents,235);assert.equal(goals,2165);assert.equal(long,229);
});
test('seeded local intentions have real stops, varying pause lengths and eased continuous motion across cycle boundaries',()=>{
 const periods=new Set();let moving=0,idle=0;
 for(const p of profiles.filter(p=>p.place!=='academy')){
  const s=localGoalSummary(p),seen=new Set();periods.add(s.cycle.toFixed(5));
  assert.equal(s.pauses.length,24);assert(new Set(s.pauses.map(v=>v.toFixed(3))).size>=20);
  assert(s.pauses.every(v=>v>=.95&&v<=7.8));assert(s.cycle>=140&&s.cycle<=264);
  let prev=localGoalPose(p,-.25);
  for(let t=0;t<=s.cycle+1;t+=.25){
   const q=localGoalPose(p,t);seen.add(q.goal);assert(d(q,prev)<=LOCAL_MAX_WALK*.25+1e-6);
   assert(q.speed>=0&&q.speed<=LOCAL_MAX_WALK+1e-6);assert(Number.isFinite(q.facing));
   if(q.moving)moving++;else idle++;prev=q;
  }
  assert(seen.size>=3,p.id+' varied goals');assert.deepEqual(localGoalPose(p,123.4),localGoalPose(p,123.4));
  assert(d(localGoalPose(p,0),localGoalPose(p,s.cycle))<1e-8);
 }
 assert.equal(periods.size,235);assert(moving>40000&&idle>40000);
 const all=neighborhoodResidents(53.75),near=neighborhoodResidents(53.75,{x:0,z:0},40);
 for(const p of near)assert.deepEqual(p,all.find(q=>q.id===p.id),'render radius must not change the same logical resident');
 assert.equal(PERMANENT_RESIDENTS,288);assert.equal(all.length,240);
});
test('long-route departures vary independently while preserving both endpoints, bounded speed and finite cycling',()=>{
 const a=journeyTiming('citizen-0',43.8,1.12,9),b=journeyTiming('citizen-1',43.8,1.12,9);
 assert.deepEqual(a,journeyTiming('citizen-0',43.8,1.12,9));assert.notDeepEqual(a,b);
 assert.equal(a.legs.length,24);assert(new Set(a.legs.filter(l=>!l.moving).map(l=>l.duration.toFixed(4))).size>=10);
 let prev=null;
 for(let t=0;t<=a.total+1;t+=.10){
  const q=journeyPose(a,t,0,43.8),canonical=q.reverse?43.8-q.distance:q.distance;
  assert(canonical>=-1e-8&&canonical<=43.8+1e-8);assert(q.pace>=0&&q.pace<=1.30);
  if(prev!==null)assert(Math.abs(prev-canonical)<=.13+1e-8);
  prev=canonical;
 }
 assert.deepEqual(journeyPose(a,12,0,43.8),journeyPose(a,12,0,43.8));
});
function crossing(blocked){
 const crowd=createStreetCrowd();let minimum=Infinity,lateral=0,previous=null,pose;
 for(let i=0;i<=480;i++){
  const t=i/60,x=Math.min(3,-3+.85*t);
  const desired=[{id:'east',x,z:0,facing:Math.PI/2,moving:true,speed:.43},{id:'west',x:-x,z:0,facing:-Math.PI/2,moving:true,speed:.43}];
  pose=crowd.sample(t,desired,{blocked});
  assert.strictEqual(crowd.sample(t,[],{blocked}),pose);
  minimum=Math.min(minimum,d(pose[0],pose[1]));lateral=Math.max(lateral,...pose.map(p=>Math.abs(p.z)));
  assert(minimum>=PEDESTRIAN_CLEARANCE-2e-6);
  for(const [j,p] of pose.entries()){
   assert(!blocked(p.x,p.z));if(previous)assert(d(p,previous[j])<=1.75/60+1e-8);
  }
  previous=pose;
 }
 return {pose,lateral,minimum};
}
test('two converging actual residents pass naturally when space exists and wait instead of tunnelling through when it does not',()=>{
 const open=crossing(()=>false);assert(open.lateral>.25&&open.pose[0].x>2.9&&open.pose[1].x< -2.9);
 const tight=crossing((_x,z)=>Math.abs(z)>.1);
 assert(tight.pose[0].x<tight.pose[1].x&&tight.lateral<=.1+1e-8);
 assert(tight.pose.every(p=>!p.moving),'crowd blocked, not ghost-walking');
 assert.deepEqual(open,crossing(()=>false),'same inputs and seed give same actual path');
});
