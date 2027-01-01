import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {localizedStudioStation,HUD_LOCALES,hudText} from '../public/game/city-hud-locale.mjs';
import {immersiveRoomMarkers,inspectionSubject} from '../public/game/city-inspection.mjs';
import {interiorFor,stationPoints,nearbyStation,inspectStation} from '../public/game/city-life.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {canUseScreen} from '../public/game/spatial-screen.mjs';
import {localizedBuildingName} from '../public/game/city-place-names-locale.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
const room=interiorFor(buildings.find(b=>b.id==='studio'));
const stations=stationPoints(room);
test('actual Studio labels are localized in all eight locales without changing canonical geometry, identities, or artwork titles',()=>{
 const original=structuredClone(stations);assert.equal(stations.length,3);assert.equal(HUD_LOCALES.length,8);
 for(const station of stations){for(const lang of HUD_LOCALES){const display=localizedStudioStation(station,lang);assert(display?.label&&display?.note,station.id+' '+lang);if(lang!=='fr')assert.notEqual(display.label,station.label);assert(hudText(lang,'wallTerminal'));assert(hudText(lang,'useWallTerminal'));assert.equal(inspectionSubject(room,station).id,station.id)}assert.equal(localizedStudioStation(station,'fr').label,station.label);}
 assert.equal(localizedStudioStation({...stations[0],label:'Le Chemin secret'},'en'),null);
 assert.equal(localizedStudioStation({...stations[0],id:'museum:0'},'en'),null);
 assert.deepEqual(stations,original);assert.equal(localizedStudioStation(stations[0],'en').label,'Creative easel');
});
test('immersive labels reject distant fallback, preserve near and active priority, one caption only',()=>{
 const raw=[{text:'far',worldX:10,worldZ:0,depth:10,active:false},{text:'near',worldX:2,worldZ:0,depth:2,active:false},{text:'active',worldX:1,worldZ:0,depth:1,active:true}];const player={x:0,z:0},measure=t=>t.length*6;
 assert.deepEqual(immersiveRoomMarkers([raw[0]],player,390,1,measure),[]);
 assert.equal(immersiveRoomMarkers(raw.slice(0,2),player,390,1,measure)[0].text,'near');
 for(const [w,s] of [[390,1],[894,.55],[1200,1]]){const labels=immersiveRoomMarkers(raw,player,w,s,measure);assert.equal(labels.length,1);assert.equal(labels[0].text,'active')}
 assert.equal(nearbyStation(room,{x:stations[0].x,z:stations[0].z}).id,stations[0].id);const progress={visited:['studio'],inspected:[]};assert.equal(inspectStation(progress,room,stations[0]).id,stations[0].id);assert.deepEqual(progress.inspected,[stations[0].id]);
 assert.match(source,/layoutMarkers\(immersiveRoomMarkers\(markers,player/);assert.match(source,/mouse|pointer/);
});
test('actual projected service DOM is hidden out of use range without removing physical terminal, shown nearby or when active',()=>{
 const code=source.match(/^function updateWorldScreen\(v,p\)\{[^\n]*\}$/m)?.[0];assert(code);
 const el={hidden:false,style:{},contains:node=>node===button,classList:{toggle(){}}},button={disabled:true},screenName={textContent:'',lang:'',dir:''};let projections=0,labels=[],focusCount=0;const menu={focus:({preventScroll})=>{assert.equal(preventScroll,true);focusCount++}};
 const ctx={inside:{room,b:buildings.find(b=>b.id==='studio')},player:{x:room.terminal.x+5,z:room.terminal.z},screenActive:false,screenExpanded:false,inspection:null,canUseScreen,document:{activeElement:button},$:id=>id==='worldScreen'?el:id==='cityHudToolsSummary'?menu:id==='screenName'?screenName:button,gameLocale:{lang:'en'},localizedElement:(id,text,lang)=>{labels.push([id,text]);if(id==='screenName'){screenName.textContent=text;screenName.lang=lang;screenName.dir=lang==='ar'?'rtl':'ltr'}},placeName:()=>"Studio",ht:(key)=>hudText('en',key),updateTerminalGuidance(){},canvas:{getBoundingClientRect:()=>({width:800,height:450})},screenCorners:()=>[],projectScreen(){projections++;return []},screenTransform:()=>"matrix3d(real)"};const run=()=>runInNewContext(code+'\nupdateWorldScreen([],[])',ctx);
 run();assert.equal(el.hidden,true);assert.equal(projections,0);assert.equal(focusCount,1);assert.equal(screenName.textContent,'Studio');assert.equal(screenName.lang,'en');assert.equal(screenName.dir,'ltr');
 ctx.player={...room.terminal};run();assert.equal(el.hidden,false);assert.equal(projections,1);assert.equal(button.disabled,false);assert(labels.some(([id,t])=>id==='screenActivate'&&t==='Use the wall screen'));
 ctx.player={x:room.terminal.x+5,z:room.terminal.z};ctx.screenActive=true;ctx.screenExpanded=true;run();assert.equal(el.hidden,false);assert.equal(projections,1);
 assert.match(source,/function launchWorldScreen\(\).*canUseScreen\(inside.room,player\).*openNativeService/);assert.match(source,/addWallTerminal\(/);assert.match(source,/openInspection\(station\)/);
});


test('all 48 actual hall identities are localized in all eight languages while the far terminal stays hidden and inactive',()=>{
 const code=source.match(/^function updateWorldScreen\(v,p\)\{[^\n]*\}$/m)?.[0],localize=source.match(/^function localizedElement\(id,text,lang=gameLocale.lang\)\{[^\n]*\}$/m)?.[0];assert(code&&localize);let cases=0;
 for(const b of buildings){const actualRoom=roomFor(b,'hall');assert(actualRoom.wallScreen,b.id);const screen={hidden:true,style:{},contains(){return false},classList:{toggle(){}}},button={disabled:true},live={hidden:true,src:null},locale={lang:'fr'};let writes=0,projections=0,guidance=0,name='',lang='',dir='';const screenName={get textContent(){return name},set textContent(v){name=v;writes++},get lang(){return lang},set lang(v){lang=v},get dir(){return dir},set dir(v){dir=v}};
  const ctx={inside:{room:actualRoom,b},player:{x:actualRoom.terminal.x+5,z:actualRoom.terminal.z},screenActive:false,screenExpanded:false,inspection:null,canUseScreen,document:{activeElement:null},gameLocale:locale,$:id=>id==='worldScreen'?screen:id==='screenName'?screenName:id==='screenLive'?live:button,placeName:v=>localizedBuildingName(v,locale.lang),updateTerminalGuidance(){guidance++},projectScreen(){projections++;throw Error('far screen projected')}};
  for(const l of HUD_LOCALES){locale.lang=l;const before=writes;runInNewContext(localize+'\n'+code+'\nupdateWorldScreen([],[])',ctx);assert.equal(screenName.textContent,localizedBuildingName(b,l),b.id+' '+l);assert.equal(screenName.lang,l);assert.equal(screenName.dir,l==='ar'?'rtl':'ltr');assert.equal(screen.hidden,true);assert.equal(live.hidden,true);assert.equal(live.src,null);assert.equal(button.disabled,true);assert.equal(projections,0);assert.equal(guidance,0);assert.equal(writes,before+1);runInNewContext(localize+'\n'+code+'\nupdateWorldScreen([],[])',ctx);assert.equal(writes,before+1,'unchanged far metadata must not write DOM again');cases++}
 }
 assert.equal(cases,48*8);
});
