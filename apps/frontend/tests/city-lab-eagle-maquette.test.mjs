import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints,nearbyStation,inspectStation} from '../public/game/city-life.mjs';
import {localizedStudioStation} from '../public/game/city-hud-locale.mjs';
import {inspectionSubject,inspectionDescription,isolatedInspectionPose} from '../public/game/city-inspection.mjs';
import {scaleMaterial} from '../public/game/city-luxury.mjs';
import {LAB_RELIEFOSCOPE,LAB_RELIEFOSCOPE_STATION} from '../public/game/city-lab-reliefoscope.mjs';
import {EAGLE_MAQUETTE,EAGLE_MAQUETTE_STATION,eagleMaquetteParts,eagleMaquetteState,eagleMaquetteRoom,moveEagleMaquette,eagleMaquetteReading,appendEagleMaquette} from '../public/game/city-lab-eagle-maquette.mjs';
const b=buildings.find(b=>b.id==='lab'),room=roomFor(b,'upper'),object=room.objects[1],station=stationPoints(room).find(s=>s.id===EAGLE_MAQUETTE_STATION);
const make=()=>({p:[],c:[],mat:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.c.push(...col,...col,...col);this.mat.push(...(col.material||[0,0,0]),...(col.material||[0,0,0]),...(col.material||[0,0,0]))}});
test('R-01 replaces only the real upper scanner and preserves LUMEN-01, other objects, local service and stairs',()=>{
 assert.equal(room.objects.length,3);assert.equal(object.kind,EAGLE_MAQUETTE);assert.equal(room.objects[0].kind,'rack');assert.equal(room.objects[2].kind,'desk');
 assert.equal(roomFor(b,'hall').objects[0].kind,'scanner');assert.equal(roomFor(b,'wing').objects[2].kind,LAB_RELIEFOSCOPE);assert.equal(stationPoints(roomFor(b,'wing'))[2].id,LAB_RELIEFOSCOPE_STATION);
 assert.deepEqual(stationPoints(room).map(s=>s.id),['lab:upper:0','lab:upper:1','lab:upper:2']);assert.equal(nearbyStation(room,station).id,station.id);assert(!insideBlocked(room,station.x,station.z));assert(insideBlocked(room,object.x,object.z));assert(room.portals.some(x=>x.to==='hall'));assert.equal(room.title,'Bibliothèque des résultats');
 assert.equal(eagleMaquetteRoom({id:'lab',zone:'hall'}).eagleMaquette,undefined);assert.equal(eagleMaquetteRoom({id:'museum',zone:'upper'}).eagleMaquette,undefined);
 const step=.25,origin=room.entry,cells=[origin],seen=new Set([origin.x.toFixed(2)+','+origin.z.toFixed(2)]);let found=false;
 for(let i=0;i<cells.length&&i<10000;i++){const p=cells[i];if(Math.hypot(p.x-station.x,p.z-station.z)<.65){found=true;break;}for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const q={x:p.x+dx,z:p.z+dz},k=q.x.toFixed(2)+','+q.z.toFixed(2);if(seen.has(k)||insideBlocked(room,q.x,q.z))continue;seen.add(k);cells.push(q);}}
 assert(found);const progress={visited:['lab'],inspected:[]};assert.equal(inspectStation(progress,room,station).id,station.id);assert.deepEqual(progress.inspected,[station.id]);assert.equal(inspectStation(progress,room,station),null);
 assert.equal(inspectionSubject(room,station).kind,EAGLE_MAQUETTE);assert.match(inspectionDescription(EAGLE_MAQUETTE),/non opérationnelle/);assert.match(inspectionDescription(EAGLE_MAQUETTE),/aucune performance démontrée ni plan de construction/);
});
test('local inspection has eight turns, two views and six educational concepts with explicit limitations',()=>{
 let s=eagleMaquetteState();for(let i=0;i<8;i++){s=moveEagleMaquette(s,'turn');assert.equal(eagleMaquetteReading(s).angle,(i+1)%8*45);}
 assert.deepEqual(s,eagleMaquetteState());s=moveEagleMaquette(s,'explode');assert.equal(eagleMaquetteReading(s).view,'Vue éclatée');assert.equal(eagleMaquetteReading(s).expanded,true);s=moveEagleMaquette(s,'explode');assert.deepEqual(s,eagleMaquetteState());
 assert.equal(eagleMaquetteParts.length,6);const labels=new Set();for(let i=0;i<6;i++){const p=eagleMaquetteReading(s);labels.add(p.name);assert(p.family&&p.concept);s=moveEagleMaquette(s,'part');}assert.equal(labels.size,6);assert.deepEqual(s,eagleMaquetteState());
 assert.deepEqual(moveEagleMaquette({turn:-1,expanded:'true',part:99},'unknown'),eagleMaquetteState());assert.match(eagleMaquetteParts[2].concept,/aucune force ni aptitude au vol/);assert.match(eagleMaquetteParts[4].concept,/ni batterie, ni moteur/);
});
test('all 16 actual assembly and rotation poses use bounded closed volume geometry and unit normals',()=>{
 let base=null,exploded=null;for(const expanded of [false,true])for(let turn=0;turn<8;turn++){
  const m=make();assert(appendEagleMaquette(m,object,{expanded,turn,part:0}));assert.equal(m.p.length,m.c.length);assert.equal(m.p.length,m.mat.length);assert.equal(m.p.length%9,0);assert(m.p.length/9>7000&&m.p.length/9<10000,'triangle budget '+m.p.length/9);
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<m.p.length;i++){assert(Number.isFinite(m.p[i]));const j=i%3;lo[j]=Math.min(lo[j],m.p[i]);hi[j]=Math.max(hi[j],m.p[i]);}
  assert(lo[0]>=object.x-object.w/2-.001&&hi[0]<=object.x+object.w/2+.001&&lo[1]>=0&&hi[1]<=object.h+.001);
  assert(lo[2]>=object.z-object.d/2-.015&&hi[2]<=object.z+object.d/2+.015);
  assert(hi[0]-lo[0]>2&&hi[2]-lo[2]>1.6&&hi[1]>2.0);
  for(const n of m.normalOverrides){assert(n.start>=0&&n.start+n.normals.length<=m.p.length);for(let i=0;i<n.normals.length;i+=3){const q=Math.hypot(...n.normals.slice(i,i+3));assert(q>.98&&q<1.02,'unit normal '+q);}}
  for(const aspect of [.46,1.8])assert(isolatedInspectionPose({lo,hi},1,aspect)?.eye.every(Number.isFinite));
  if(!turn){if(expanded)exploded=m;else base=m}else assert.notDeepEqual(m.p,(expanded?exploded:base).p);
 }
 assert.notDeepEqual(base.p,exploded.p);for(let part=1;part<6;part++){const m=make();appendEagleMaquette(m,object,{turn:0,expanded:false,part});assert.deepEqual(m.p,base.p);assert.notDeepEqual(m.c,base.c);}
 assert.equal(appendEagleMaquette(make(),{kind:'scanner'}),false);
});
test('actual runtime inspection rebuilds and disposes 3D buffers; accessible mode reads six labels without pretending to render',()=>{
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),section=(a,z)=>source.slice(source.indexOf(a),source.indexOf(z,source.indexOf(a)));
 const code=section('function mesh(){','// X Dimension:')+section('function appendRoomObject(','function interiorGeometry('),actions=section('function updateLabInspectionControls(){','function adjustInspectionZoom(');
 const bindings={mul:scaleMaterial,EAGLE_MAQUETTE,EAGLE_MAQUETTE_STATION,appendEagleMaquette,eagleMaquetteState,eagleMaquetteReading,moveEagleMaquette,inspectionSubject,inspectionDescription,localizedStudioStation,roomFinish:()=>({light:[1,1,1]})};
 const run=new Function(...Object.keys(bindings),code+`
 return (b,room,station,webgl=true)=>{
  const inside={b,room},before=JSON.stringify(inside),guidedJourney=null;let inspection=null,inspectionZoom=0,inspectionBounds=null,inspectionBuffer=null,last=0;
  const screenActive=false,opened=false,parentPaused=false,moduleHost={active:false},program=webgl?{}:null,deleted=[],gl=webgl?{STATIC_DRAW:1,deleteBuffer:v=>deleted.push(v)}:null,uploaded=[];
  const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{parentElement:{},focus(){},setAttribute(k,v){this[k]=v}});return elements.get(id)},document={querySelector:s=>$(s)};
  const clear=()=>{},isWaveStation=()=>false,updateHud=()=>{},upload=m=>{uploaded.push(m);return m};
  const gameLocale={lang:'fr'};
  ${source.match(/^function localizedElement\(id,text,lang=gameLocale.lang\)\{[^\n]*\}$/m)?.[0]||(()=>{throw Error('real localizedElement missing')})()}
  ${actions}
  openInspection(station);const initial=inspectionBuffer?.p.slice(),shown=!$('eagleMaquetteControls').hidden,disabled=$('eagleMaquetteTurn').disabled;
  manipulateEagleMaquette('turn');const turned=inspectionBuffer?.p.slice();
  manipulateEagleMaquette('explode');const exploded=inspectionBuffer?.p.slice(),status=$('eagleMaquetteStatus').textContent;
  manipulateEagleMaquette('part');const part=$('eagleMaquettePartLabel').textContent,concept=$('eagleMaquetteConcept').textContent,active={...inspection.maquetteState};
  closeInspection(false);return {initial,turned,exploded,shown,disabled,status,part,concept,active,closed:inspection===null&&$('eagleMaquetteControls').hidden,deleted:deleted.length,uploaded:uploaded.length,unchanged:JSON.stringify(inside)===before};
 }`)(...Object.values(bindings));
 const v=run(b,room,station);assert(v.shown&&v.closed&&v.unchanged&&!v.disabled);assert.notDeepEqual(v.initial,v.turned);assert.notDeepEqual(v.turned,v.exploded);assert.equal(v.active.turn,1);assert.equal(v.active.expanded,true);assert.equal(v.active.part,1);assert.match(v.status,/Vue éclatée/);assert.match(v.part,/Articulations symboliques/);assert.equal(v.uploaded,4);assert.equal(v.deleted,16);
 const fallback=run(b,room,station,false);assert(fallback.shown&&fallback.closed&&fallback.disabled&&fallback.unchanged);assert.equal(fallback.active.turn,0);assert.equal(fallback.active.expanded,false);assert.equal(fallback.active.part,1);assert.equal(fallback.uploaded,0);assert.equal(fallback.deleted,0);
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');for(const id of ['eagleMaquetteControls','eagleMaquetteTurn','eagleMaquetteExplode','eagleMaquettePart','eagleMaquettePartLabel','eagleMaquetteConcept','eagleMaquetteStatus'])assert(html.includes('id="'+id+'"'));
});
