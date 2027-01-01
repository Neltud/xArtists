import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';
import {addActivityFurniture,activityFurnitureControl,activityFurnitureMotion} from '../public/game/city-activity-furniture.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {stationPoints} from '../public/game/city-life.mjs';
import {addMuseumPremiumObject} from '../public/game/city-museum-premium.mjs';
import {addMarketplaceHallObject} from '../public/game/city-marketplace-hall.mjs';
import {localizedStudioStation} from '../public/game/city-hud-locale.mjs';
import {inspectionSubject,inspectionDescription,isolatedInspectionPose} from '../public/game/city-inspection.mjs';
import {materialColor,scaleMaterial} from '../public/game/city-luxury.mjs';
import {roomFinish} from '../public/game/city-visuals.mjs';
import {addLibraryObject} from '../public/game/city-library.mjs';
import {archiveObject} from '../public/game/city-archives.mjs';
import {addMaterialGalleryObject} from '../public/game/city-material-gallery.mjs';
import {appendCityAsset,cityAssetForKind,cityAssetScale} from '../public/game/city-assets.mjs';

// Exercise the real city renderer and openInspection function, not a second
// implementation of the mesh dispatcher. Only the DOM/GPU boundary is mocked.
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
function section(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a);
 assert(a>=0&&b>a);return source.slice(a,b);
}
const renderCode=section('function mesh(){','// X Dimension:')+
 section('function appendRoomObject(','function interiorGeometry(');
const openCode=section('function activityInspectionMesh(value){','function closeInspection(');
const bindings={addActivityFurniture,activityFurnitureControl,activityFurnitureMotion,mul:scaleMaterial,addMuseumPremiumObject,addMarketplaceHallObject,addLibraryObject,archiveObject,addMaterialGalleryObject,appendCityAsset,cityAssetForKind,cityAssetScale,roomFinish,inspectionSubject,inspectionDescription,localizedStudioStation};
const factory=new Function(...Object.keys(bindings),`${renderCode}
 return (b,room,station)=>{
   const inside={b,room},before=JSON.stringify(inside),guidedJourney=null;
   const screenActive=false,opened=false,parentPaused=false,moduleHost={active:false},gl={STATIC_DRAW:1,DYNAMIC_DRAW:2},program={};
   let inspection=null,inspectionZoom=0,inspectionBounds=null,inspectionBuffer=null,cleared=0,focused=false;
   const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{focus(){focused=true},before(){},setAttribute(){}});return elements.get(id)};
   const document={querySelector:s=>$(s),createElement:()=>({setAttribute(){}})};
   const clear=()=>cleared++,isWaveStation=()=>false;
   const upload=m=>m;
   // Bind the production function to the test's state and rendering boundary.
   const gameLocale={lang:'fr'};
   ${source.match(/^function localizedElement\(id,text,lang=gameLocale.lang\)\{[^\n]*\}$/m)?.[0]||(()=>{throw Error('real localizedElement missing')})()}
   ${openCode}
   openInspection(station);
   const subject=inspectionSubject(room,station);
   const expected=mesh(),index=Number(station.id.split(':').at(-1));
   const authored= addMuseumPremiumObject(expected,room.objects[index],room,b)||addMarketplaceHallObject(expected,room.objects[index],room);
   if(!authored)appendRoomObject(expected,room.objects[index],index,b.color,roomFinish(b.group).light,room,b);
   return {expected,authored,inspection,subject,inspectionZoom,inspectionBounds,inspectionBuffer,
     unchanged:JSON.stringify(inside)===before,cleared,focused,elements};
 };`);
const verify=factory(...Object.values(bindings));
function check(b,room,station,authored){
 const v=verify(b,room,station);
 assert.equal(v.authored,authored);const {activity,...identity}=v.inspection;assert.deepEqual(identity,v.subject);if(activity){assert.equal(activity.kind,v.subject.kind);assert.equal(activity.value,0);assert.equal(activity.target,0);assert(activityFurnitureControl(activity.kind));}
 assert(v.inspectionBuffer.p.length>0,station.id);
 assert.equal(v.inspectionBuffer.p.length,v.expected.p.length,station.id+' vertex count');
 for(const key of ['p','c','mat','normalOverrides'])assert.deepEqual(v.inspectionBuffer[key],v.expected[key],station.id+' '+key);
 assert(v.inspectionBuffer.p.every(Number.isFinite));
 assert(v.unchanged&&v.focused&&v.cleared===1);assert.equal(v.inspectionZoom,1);
 assert.equal(v.elements.get('inspectionPanel').hidden,false);
 assert.equal(v.elements.get('inspectionTitle').textContent,station.label);
 assert.equal(v.elements.get('inspectionTitle').lang,'fr');assert.equal(v.elements.get('inspectionTitle').dir,'ltr');assert.equal(v.elements.get('inspectionText').lang,'fr');
 assert.equal(v.elements.get('enter').disabled,true);
 for(const aspect of [.4,.6,1.6,2.4])for(const zoom of [.7,1,1.6]){
  const pose=isolatedInspectionPose(v.inspectionBounds,zoom,aspect);
  assert(pose&&pose.eye.every(Number.isFinite),station.id);
  const half=v.inspectionBounds.hi.map((n,i)=>(n-v.inspectionBounds.lo[i])/2);
  assert(Math.hypot(...pose.eye.map((n,i)=>n-pose.center[i]))>Math.hypot(...half));
 }
 return v.inspectionBuffer.p.length/9;
}
test('Museum hall inspection uses exact authored case, plinth and bronze display mesh',()=>{
 const b=buildings.find(b=>b.id==='museum'),room=roomFor(b,'hall');
 assert.deepEqual(room.objects.map(o=>o.kind),['vitrine','sculpture','panel']);
 const stations=stationPoints(room);assert.equal(stations.length,3);
 for(const s of stations){const v=verify(b,room,s);console.log(s.id,v.inspectionBuffer.p.length/9,v.expected.p.length/9);}
 for(const s of stations)assert(check(b,room,s,true)>50);
 assert.match(source,/for\(const \[i,o\] of room\.objects\.entries\(\)\)appendRoomObject\(m,o,i,c,light,room,b\)/);
});
test('non-premium rooms retain the normal inspection dispatch and finite camera',()=>{
 for(const [id,zone] of [['museum','wing'],['studio','hall'],['editions','hall'],['academy','hall']]){
  const b=buildings.find(b=>b.id===id),room=roomFor(b,zone);
  for(const s of stationPoints(room))assert(check(b,room,s,false)>0);
 }
});

test('Marketplace hall inspection uses the same authored booth, artwork display and counter as the actual hall',()=>{
 const b=buildings.find(b=>b.id==='market'),room=roomFor(b,'hall');
 assert.deepEqual(room.objects.map(o=>o.kind),['stall','display','counter']);
 const stations=stationPoints(room);assert.equal(stations.length,3);
 for(const s of stations)assert(check(b,room,s,true)>50);
 for(const s of stationPoints(roomFor(b,'wing')))assert(check(b,roomFor(b,'wing'),s,false)>0);
});
