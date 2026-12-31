import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints,nearbyStation,inspectStation} from '../public/game/city-life.mjs';
import {localizedStudioStation} from '../public/game/city-hud-locale.mjs';
import {inspectionSubject,inspectionDescription,isolatedInspectionPose} from '../public/game/city-inspection.mjs';
import {scaleMaterial} from '../public/game/city-luxury.mjs';
import {LAB_RELIEFOSCOPE,LAB_RELIEFOSCOPE_STATION,labReliefoscopeRoom,appendLabReliefoscope,labObjectState,moveLabObject,labObjectReading,labLightPresets} from '../public/game/city-lab-reliefoscope.mjs';
const b=buildings.find(b=>b.id==='lab'),room=roomFor(b,'wing'),station=stationPoints(room).find(s=>s.id===LAB_RELIEFOSCOPE_STATION),object=room.objects[2];
const make=()=>({p:[],c:[],mat:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.c.push(...col,...col,...col);this.mat.push(...(col.material||[0,0,0]),...(col.material||[0,0,0]),...(col.material||[0,0,0]))}});
test('actual Lab wing replaces the scanner only, retains original station IDs, portal and reachable approach',()=>{
 assert.equal(room.objects.length,3);assert.equal(object.kind,LAB_RELIEFOSCOPE);assert.equal(room.objects[0].kind,'desk');assert.equal(room.objects[1].kind,'rack');
 assert.equal(roomFor(b,'hall').objects[0].kind,'scanner');assert(!roomFor(b,'upper').labReliefoscope);assert(!labReliefoscopeRoom({id:'lab',zone:'hall'}).labReliefoscope);
 assert.deepEqual(stationPoints(room).map(s=>s.id),['lab:wing:0','lab:wing:1','lab:wing:2']);assert.equal(nearbyStation(room,station).id,station.id);assert(!insideBlocked(room,station.x,station.z));assert(insideBlocked(room,object.x,object.z));assert(room.portals.some(x=>x.to==='hall'));
 // Deterministic collision-aware grid from actual room entry to station;
 // no teleport or bypass across the terminal barrier.
 const step=.25,origin=room.entry,cells=[origin],seen=new Set([origin.x.toFixed(2)+','+origin.z.toFixed(2)]);let found=false;
 for(let i=0;i<cells.length&&i<10000;i++){const p=cells[i];if(Math.hypot(p.x-station.x,p.z-station.z)<.65){found=true;break;}for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const q={x:p.x+dx,z:p.z+dz},k=q.x.toFixed(2)+','+q.z.toFixed(2);if(seen.has(k)||insideBlocked(room,q.x,q.z))continue;seen.add(k);cells.push(q);}}
 assert(found);const progress={visited:['lab'],inspected:[]};assert.equal(inspectStation(progress,room,station).id,station.id);assert.deepEqual(progress.inspected,[station.id]);assert.equal(inspectStation(progress,room,station),null);
 assert.equal(inspectionSubject(room,station).kind,LAB_RELIEFOSCOPE);assert.match(inspectionDescription(LAB_RELIEFOSCOPE),/prototype pédagogique numérique/);assert.match(inspectionDescription(LAB_RELIEFOSCOPE),/sans appareil fabriqué/);
});
test('bounded local turntable and three distinct light poses, invalid state fails closed',()=>{
 let s=labObjectState();assert.deepEqual(s,{step:0,light:0});for(let i=1;i<=8;i++){const next=moveLabObject(s,'turn');assert.equal(labObjectReading(next).angle,i%8*45);assert.equal(next.light,s.light);s=next;}assert.deepEqual(s,labObjectState());
 for(let i=1;i<=3;i++){s=moveLabObject(s,'light');assert.equal(s.light,i%3);assert.equal(s.step,0);}
 assert.deepEqual(s,labObjectState());assert.deepEqual(moveLabObject({step:99,light:-1},'no-op'),labObjectState());assert.notEqual(labLightPresets[0].name,labLightPresets[1].name);assert(labLightPresets.every(l=>Math.abs(Math.hypot(...l.direction)-1)<.02));
});
test('real 360-degree geometry remains finite, inside collider and bounded across every 24 pose',()=>{
 let prior=null;for(let light=0;light<3;light++)for(let step=0;step<8;step++){
  const m=make();assert(appendLabReliefoscope(m,object,{light,step}));assert(m.p.length===m.c.length&&m.p.length===m.mat.length);assert.equal(m.p.length%9,0);assert(m.p.length/9>5000&&m.p.length/9<7500);
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<m.p.length;i++){assert(Number.isFinite(m.p[i]));const j=i%3;lo[j]=Math.min(lo[j],m.p[i]);hi[j]=Math.max(hi[j],m.p[i]);}
  assert(lo[0]>=object.x-object.w/2-.001&&hi[0]<=object.x+object.w/2+.001&&lo[1]>=0&&hi[1]<=object.h+.001&&lo[2]>=object.z-object.d/2-.001&&hi[2]<=object.z+object.d/2+.001);
  assert(hi[0]-lo[0]>2.0&&hi[2]-lo[2]>1.4&&hi[1]>1.8);
  for(const n of m.normalOverrides){assert(n.start>=0&&n.start+n.normals.length<=m.p.length);for(let i=0;i<n.normals.length;i+=3){const q=Math.hypot(...n.normals.slice(i,i+3));assert(q>.98&&q<1.02,'unit normal '+q);}}
  const pose=isolatedInspectionPose({lo,hi},1,.46);assert(pose?.eye.every(Number.isFinite));if(prior)assert.notDeepEqual(m.p,prior);prior=m.p;
 }assert.equal(appendLabReliefoscope(make(),{kind:'scanner'}),false);
});
test('actual city inspection functions rebuild only the virtual object, release buffers and clear controls on exit',()=>{
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),section=(a,z)=>source.slice(source.indexOf(a),source.indexOf(z,source.indexOf(a)));
 const code=section('function mesh(){','// X Dimension:')+section('function appendRoomObject(','function interiorGeometry('),actions=section('function updateLabInspectionControls(){','function adjustInspectionZoom(');
 const bindings={mul:scaleMaterial,LAB_RELIEFOSCOPE,LAB_RELIEFOSCOPE_STATION,appendLabReliefoscope,labObjectState,moveLabObject,labObjectReading,inspectionSubject,inspectionDescription,localizedStudioStation,roomFinish:()=>({light:[1,1,1]})};
 const run=new Function(...Object.keys(bindings),code+`
 return (b,room,station)=>{
  const inside={b,room},before=JSON.stringify(inside),guidedJourney=null;let inspection=null,inspectionZoom=0,inspectionBounds=null,inspectionBuffer=null,last=0;
  const screenActive=false,opened=false,parentPaused=false,moduleHost={active:false},program={},deleted=[],gl={STATIC_DRAW:1,deleteBuffer:v=>deleted.push(v)},uploaded=[];
  const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{parentElement:{},focus(){}});return elements.get(id)},document={querySelector:s=>$(s)};
  const clear=()=>{},isWaveStation=()=>false,updateHud=()=>{},upload=m=>{uploaded.push(m);return m};
  const gameLocale={lang:'fr'};
  ${source.match(/^function localizedElement\(id,text,lang=gameLocale.lang\)\{[^\n]*\}$/m)?.[0]||(()=>{throw Error('real localizedElement missing')})()}
  ${actions}
  openInspection(station);const initial=inspectionBuffer.p.slice(),shown=!$('labObjectControls').hidden;
  manipulateLabInspection('turn');const turned=inspectionBuffer.p.slice(),statusTurn=$('labObjectStatus').textContent;
  manipulateLabInspection('light');const lit=inspectionBuffer.p.slice(),statusLight=$('labObjectStatus').textContent;
  const active={...inspection.labState};closeInspection(false);
  return {initial,turned,lit,shown,statusTurn,statusLight,active,closed:inspection===null&&$('labObjectControls').hidden,deleted:deleted.length,uploaded:uploaded.length,unchanged:JSON.stringify(inside)===before};
 }`)(...Object.values(bindings));
 const v=run(b,room,station);assert(v.shown&&v.closed&&v.unchanged);assert.notDeepEqual(v.initial,v.turned);assert.notDeepEqual(v.turned,v.lit);assert.equal(v.active.step,1);assert.equal(v.active.light,1);assert.match(v.statusTurn,/45/);assert.match(v.statusLight,/rasante/);assert.equal(v.uploaded,3);assert.equal(v.deleted,12);assert.match(source,/inspection\?\.labState\?labObjectReading\(inspection\.labState\)\.direction:sun\.direction/);
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');for(const id of ['labObjectControls','labObjectTurn','labObjectLight','labObjectStatus'])assert(html.includes('id="'+id+'"'));
});
