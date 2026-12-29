import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import * as THREE from 'three';
import {surveyTile} from '../public/game/heritage/survey-experience/city-heritage-terrain.mjs';
import {fetchSurvey,SURVEY_FILES} from '../public/game/heritage/survey-experience/survey-source.mjs';
import {walkSurvey,makeSurveyWalker} from '../public/game/heritage/survey-experience/survey-walker.mjs';
import {makeTableMonument,attachTableMonument,walkAroundTable,metricLocator,TABLE_REFERENCE,MONUMENT_TILE_CENTRE} from '../public/game/heritage/survey-experience/table-des-marchands.mjs';
const path='../public/game/heritage/survey-experience/',read=f=>readFileSync(new URL(path+f,import.meta.url)),json=f=>JSON.parse(read(f)),hash=b=>createHash('sha256').update(b).digest('hex');
const raw=json('locmariaquer-monuments-terrain.json'),old=json('locmariaquer-terrain.json'),registry=json('merimee-monument-locators.json'),tile=surveyTile(raw);
const hd=makeTableMonument(tile,raw),low=makeTableMonument(tile,raw,{low:true});
test('official distinct monument locator and corrected metric IGN tile, old visitor-access tile stays exact',()=>{
 assert.deepEqual(raw.centre,MONUMENT_TILE_CENTRE);assert.notDeepEqual(raw.centre,old.centre);
 assert.equal(raw.measure_count,2601);assert.equal(raw.no_data_count,0);assert.equal(tile.triangles().length,5000);
 assert.equal(raw.min_m,9.81);assert.equal(raw.max_m,17.36);assert.equal(raw.requests.length,22);
 assert.equal(raw.requests.reduce((a,b)=>a+b.count,0),2601);
 for(const q of raw.requests)assert.match(q.sha256,/^[a-f0-9]{64}$/);
 assert.equal(raw.license,'IGN RGE ALTI — Licence Ouverte 2.0 (source et date)');
 const record=registry.records.find(r=>r.Reference===TABLE_REFERENCE.reference);assert.equal(record.Precision_de_la_localisation,null);
 const [lat,lon]=record.coordonnees_au_format_WGS84.split(',').map(Number);assert.equal(lat,TABLE_REFERENCE.latitude);assert.equal(lon,TABLE_REFERENCE.longitude);
 const p=metricLocator(raw,lon,lat);assert(Math.abs(p.east-30.779374899185182)<1e-6&&Math.abs(p.south-6.416378036311438)<1e-6);
 const wrong=metricLocator(old,lon,lat);assert(Math.abs(wrong.east)>125,'old tile unexpectedly covers monument');
 assert.throws(()=>makeTableMonument(surveyTile(old),old),/non vérifié/);
 assert.equal(hash(read('locmariaquer-terrain.json')),SURVEY_FILES['locmariaquer-access'].sha256);
 assert.equal(hash(read('locmariaquer-monuments-terrain.json')),SURVEY_FILES.locmariaquer.sha256);
});
test('actual authenticated terrain loader accepts new precise bytes and rejects corruption without changing prior terrain',async()=>{
 const b=read('locmariaquer-monuments-terrain.json'),base='https://test.invalid/game/heritage/survey-experience/';
 const copy=await fetchSurvey('locmariaquer',{base,cryptoImpl:webcrypto,fetcher:async url=>{assert.equal(url,base+'locmariaquer-monuments-terrain.json');return new Response(b,{status:200})}});
 assert.deepEqual(copy.centre,raw.centre);assert.equal(copy.points.length,2601);
 const broken=Buffer.from(b);broken[123]^=1;await assert.rejects(fetchSurvey('locmariaquer',{base,cryptoImpl:webcrypto,fetcher:async()=>new Response(broken,{status:200})}),/Empreinte/);
});
test('actual bounded LOD geometry, documented 30×25 base and 19m inner ring, conservative solid footprint',()=>{
 assert.deepEqual(hd.extent,{outerWidth:30,outerDepth:25,innerDiameter:19});
 assert(hd.triangles>40000&&hd.triangles<=65000);assert(low.triangles>15000&&low.triangles<=35000&&low.triangles<hd.triangles);
 assert(hd.stones>2500&&low.stones>1000);
 for(const m of [hd,low]){
  assert.equal(m.positions.length,m.colors.length);assert.equal(m.positions.length/9,m.triangles);
  assert(m.positions.every(Number.isFinite)&&m.colors.every(Number.isFinite));
  assert.equal(m.measurement.notMeasuredHeight,true);
  assert(m.measurement.interpretedPeakAboveGrade-m.measurement.sampledPeakAboveGrade<.3,'do not add mound twice');
  assert(m.measurement.sampledPeakAboveGrade>2&&m.measurement.sampledPeakAboveGrade<4);
  for(let i=0;i<m.positions.length;i+=3){assert(tile.contains(m.positions[i],m.positions[i+2]));assert(m.blocked(m.positions[i],m.positions[i+2],0),'visible stone outside collision');}
  // Every surface triangle centroid (not wall bottoms) is above actual
  // measured terrain, in both LODs, using identical ground interpolation.
  for(const name of ['terrace','cap'])for(let i=m.ranges[name].start;i<m.ranges[name].end;i++){
   const p=m.positions.subarray(i*9,i*9+9),x=(p[0]+p[3]+p[6])/3,y=(p[1]+p[4]+p[7])/3,z=(p[2]+p[5]+p[8])/3;
   assert(y>=tile.groundAt(x,z)-1e-4);
  }
  const scene=new THREE.Scene(),mesh=attachTableMonument(THREE,scene,m);assert.equal(scene.children.length,1);assert.equal(mesh.geometry.getAttribute('position').count,m.triangles*3);assert.equal(mesh.geometry.getAttribute('normal').count,m.triangles*3);assert(mesh.geometry.getAttribute('normal').array.every(Number.isFinite));mesh.geometry.dispose();mesh.material.dispose();
 }
});
test('all eight real terrain-based simulation waypoints/links clear solid footprint, four factual guide shots',()=>{
 assert.equal(hd.waypoints.length,8);assert.equal(hd.guideSteps.length,4);
 for(let i=0;i<8;i++){const a=hd.waypoints[i],b=hd.waypoints[(i+1)%8];assert.equal(a.y,tile.groundAt(a.x,a.z));assert(!hd.blocked(a.x,a.z,.65));
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.2);for(let j=0;j<=n;j++){const f=j/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;assert(tile.contains(x,z,.65));assert(!hd.blocked(x,z,.65));}
 }
 for(const s of hd.guideSteps){assert(s.source.startsWith('https://'));assert.equal(s.camera.length,3);assert.equal(s.target.length,3);assert(!hd.blocked(s.camera[0],s.camera[2],.35));}
});
test('real accepted forward approach stops at closed interpreted exterior; retreat and old terrain walking unchanged',()=>{
 let p={x:hd.start.x,y:hd.start.y,z:hd.start.z},start=p;
 for(let i=0;i<500;i++)p=walkAroundTable(tile,hd,p,{forward:1,yaw:0,dt:.05});
 assert(start.z-p.z>2&&start.z-p.z<8,'front approach must stop at exterior');assert(!hd.blocked(p.x,p.z,.35));assert.equal(p.y,tile.groundAt(p.x,p.z));
 const stop=p;for(let i=0;i<30;i++)p=walkAroundTable(tile,hd,p,{forward:-1,yaw:0,dt:.05});assert(p.z-stop.z>2);assert.equal(p.y,tile.groundAt(p.x,p.z));
 const legacy=surveyTile(old),o=makeSurveyWalker(legacy),v=walkSurvey(legacy,o,{forward:1,dt:.05});assert(v.z<o.z);assert.equal(v.y,legacy.groundAt(v.x,v.z));
});
test('actual viewer retains old selection, new source gate, visible interpretive toggle and true route, atlas link corrected',()=>{
 const viewer=read('survey.mjs').toString(),html=read('index.html').toString(),atlas=readFileSync(new URL('../public/game/heritage/world-atlas/atlas.mjs',import.meta.url),'utf8');
 assert.match(viewer,/id==='locmariaquer'\?makeTableMonument/);assert.match(viewer,/attachTableMonument\(THREE,scene,monument\)/);assert.match(viewer,/monumentVisible\?walkAroundTable\(tile,monument,walker,input\):walkSurvey/);assert.match(viewer,/!monumentVisible&&monument.blocked\(walker.x,walker.z,.35\)/);
 assert.match(html,/value="locmariaquer"/);assert.match(html,/value="locmariaquer-access"/);assert.match(html,/id="monumentToggle"/);assert.match(html,/la chambre reste fermée/);
 assert.match(atlas,/lon:-2.95017,lat:47.57168/);assert.match(atlas,/\[0,1,2,3\].includes\(i\)/);assert.match(atlas,/locmariaquer-monuments/);
});
