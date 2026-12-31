import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {toggleFavorite} from '../public/game/city-wayfinding.mjs'
import {districtDisplay} from '../public/game/city-orientation.mjs'
import {buildings,districtAt} from '../public/game/city-map.mjs'
import {lunarTowers,isLunarTower} from '../public/game/city-lunar-access.mjs'
import {antibesSite,isAntibesTarget,promenadeTarget,validateAntibesRuntime} from '../public/game/city-antibes-runtime.mjs'
import {createAntibesSession} from '../public/game/city-antibes-placement.mjs'
import {PROMENADE_ID} from '../public/game/city-antibes-promenade.mjs'
import {waterMeshGroups} from '../public/game/city-water-memory-pack.mjs'
import {navigationRows,navigationTheme,navigationThemes,navigationAvailability,navigationDistanceLabel,notebookControlScroll} from '../public/game/city-navigation-menu.mjs'
import {mountGameLocale} from '../public/game/city-locale.mjs'
import {releaseManualWaypoint} from '../public/game/city-gps.mjs'
import {hudText,localizedDistance} from '../public/game/city-hud-locale.mjs'
import {localizedBuildingName,localizedDistrictName} from '../public/game/city-place-names-locale.mjs'
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8')
const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8')
const css=readFileSync(new URL('../public/game/city-interface.css',import.meta.url),'utf8')
const museum=buildings.find(b=>b.id==='museum')
test('one map lists the 48 canonical destinations; notebook and services only show actual discoveries',()=>{
 assert.equal(buildings.length,48)
 const rows=navigationRows(buildings,{view:'map',visited:[],position:{x:0,z:0}})
 assert.equal(rows.length,48);assert.equal(new Set(rows.map(r=>r.building.id)).size,48)
 assert(rows.every(r=>!r.discovered&&Number.isFinite(r.distance)))
 assert(rows.every((r,i)=>!i||rows[i-1].distance<=r.distance))
 assert.equal(navigationRows(buildings,{view:'notebook',visited:[]}).length,0)
 for(const view of ['notebook','services']){
  const found=navigationRows(buildings,{view,visited:['museum','wallet','fake']})
  assert.deepEqual(new Set(found.map(r=>r.building.id)),new Set(['museum','wallet']))
  assert(found.every(r=>r.discovered))
 }
})
test('Art, Techniques, Civilisations, Services partition all destinations and accent-insensitive search works',()=>{
 const themes=['art','techniques','civilisations','services']
 const ids=themes.flatMap(theme=>navigationRows(buildings,{view:'map',theme}).map(r=>r.building.id))
 assert.equal(ids.length,48);assert.equal(new Set(ids).size,48)
 assert.deepEqual(themes.map(t=>navigationThemes[t]),['Art','Techniques','Civilisations','Services'])
 assert.equal(navigationTheme(museum),'art');assert.equal(navigationTheme(buildings.find(b=>b.id==='academy')),'civilisations')
 assert.equal(navigationTheme(buildings.find(b=>b.id==='twin')),'techniques')
 assert.equal(navigationTheme(buildings.find(b=>b.id==='wallet')),'services')
 assert(navigationRows(buildings,{view:'map',query:'academie sfumato'}).some(r=>r.building.id==='academy'))
 assert(navigationRows(buildings,{view:'map',query:'musee'}).some(r=>r.building.id==='museum'))
 assert(navigationRows(buildings,{view:'map',group:'finance'}).every(r=>r.building.group==='finance'))
 assert.equal(navigationRows(buildings,{view:'map',query:'no_such_place'}).length,0)
})
test('distance is an estimate, never falsely labelled as computed route; inside uses explicit exit context',()=>{
 const row=navigationRows(buildings,{view:'map',insideId:'museum',position:museum.door}).find(r=>r.building===museum)
 assert.equal(row.distance,0);assert(row.here)
 assert.equal(navigationDistanceLabel(row.distance,{here:true}),'Sur place')
 assert.equal(navigationDistanceLabel(24),'≈ 24 m à vol d’oiseau')
 assert.equal(navigationDistanceLabel(24,{inside:true}),'≈ 24 m depuis la sortie')
 assert.equal(navigationDistanceLabel(null),'Distance non disponible')
})
test('actual route selector accepts canonical places and validated date-gated aliases; unknown route does not visit or open service',()=>{
 const code=source.slice(source.indexOf('function routeToPlace('),source.indexOf("$('clearRoute').onclick"))
 const calls=[],accessible={value:''},tour={open:false},visit={focus(){calls.push('focus')}}
 // The extracted production function references the actual territory imports.
 // Provide its genuine dependencies, not a stub that makes every alias false.
 const make=(gl,inside=null,{antibesState=null,driving=false}={})=>new Function('buildings','inside','gl','program','progress','$','storeGuidedJourney','refreshRoute','setDrawer','updateHud','showDiscovery','isAntibesTarget','antibesState','driving','PROMENADE_ID','promenadeTarget','antibesSite','isLunarTower','lunarTowers','releaseManualWaypoint','cityGPS','ht','placeName','gameLocale',
  'let target=null;'+code+';return {routeToPlace,routeToDiscovered,get:()=>target}')
  (buildings,inside,gl,gl,{visited:[]},id=>({accessiblePlace:accessible,accessibleTour:tour,accessibleVisit:visit}[id]),()=>calls.push('journey'),()=>calls.push('route'),()=>calls.push('close'),()=>calls.push('hud'),()=>calls.push('hint'),isAntibesTarget,antibesState,driving,PROMENADE_ID,promenadeTarget,antibesSite,isLunarTower,lunarTowers,releaseManualWaypoint,{clear:()=>calls.push('gps')},(key,vars)=>hudText('fr',key,vars),b=>localizedBuildingName(b,'fr'),{lang:'fr'})
 const play=make(true);play.routeToDiscovered(museum);assert.equal(play.get(),null)
 play.routeToPlace({...museum});assert.equal(play.get(),null,'noncanonical object rejected')
 play.routeToPlace({id:'fake',door:museum.door});assert.equal(play.get(),null,'unknown alias rejected');assert.deepEqual(calls,[])
 play.routeToPlace(museum);assert.equal(play.get(),museum);assert.deepEqual(calls,['gps','journey','route','close','hud','hint'])
 calls.length=0
 const accessibleMode=make(false);accessibleMode.routeToPlace(museum);assert.equal(accessibleMode.get(),null)
 assert.equal(accessible.value,'museum');assert(tour.open);assert.deepEqual(calls,['gps','focus'])
 // All three real landmark aliases are replaced by exact registered targets, never arbitrary caller coordinates.
 const lunarForgery={id:lunarTowers[0].id,door:{x:9999,z:-9999}};
 calls.length=0
 for(const denied of [make(false),make(true,{b:museum}),make(true,null,{driving:true})]){
  denied.routeToPlace(lunarForgery);assert.equal(denied.get(),null)
 }
 assert.deepEqual(calls,[])
 for(const tower of lunarTowers){
  const lunar=make(true);lunar.routeToDiscovered(tower);assert.equal(lunar.get(),null)
  lunar.routeToPlace({...tower,door:lunarForgery.door});assert.equal(lunar.get(),tower)
  assert.deepEqual(calls,['gps','route','close','hud']);calls.length=0
  lunar.routeToPlace({id:'lunar-tower-forged',door:lunarForgery.door});assert.equal(lunar.get(),tower);assert.deepEqual(calls,[])
 }
 // The session fixture is built by the real clearance and UTC gate. Routing
 // must replace hostile caller coordinates with the registered open target.
 const validation=validateAntibesRuntime(waterMeshGroups)
 const session=(date,terrainReady=true)=>createAntibesSession(validation,{date,terrainReady,sceneryClear:true})
 const fakeBranch={id:PROMENADE_ID,door:{x:9999,z:-9999}},fakeAntibes={id:antibesSite.id,door:fakeBranch.door}
 calls.length=0
 for(const state of [null,session('2027-01-01'),session('2027-01-02'),session('2027-01-03',false)]){
  const closed=make(true,null,{antibesState:state});closed.routeToPlace(fakeBranch);assert.equal(closed.get(),null)
 }
 assert.deepEqual(calls,[])
 const jan2=make(true,null,{antibesState:session('2027-01-02')})
 jan2.routeToPlace(fakeAntibes);assert.equal(jan2.get(),antibesSite);assert.deepEqual(calls,['gps','route','close','hud'])
 calls.length=0
 const jan3=session('2027-01-03'),expected=promenadeTarget(jan3)
 assert(expected,'the first genuinely open section must resolve')
 for(const blocked of [make(true,null,{antibesState:jan3,driving:true}),make(true,{b:museum},{antibesState:jan3})]){
  blocked.routeToPlace(fakeBranch);assert.equal(blocked.get(),null)
 }
 assert.deepEqual(calls,[])
 const open=make(true,null,{antibesState:jan3})
 open.routeToPlace({id:'antibes-promenade-fake',door:expected.door});assert.equal(open.get(),null)
 open.routeToDiscovered(fakeBranch);assert.equal(open.get(),null);assert.deepEqual(calls,[])
 open.routeToPlace(fakeBranch);assert.deepEqual(open.get(),expected);assert.notDeepEqual(open.get().door,fakeBranch.door)
 assert.deepEqual(calls,['gps','route','close','hud'])
 const service=source.slice(source.indexOf('function openDiscoveredService('),source.indexOf('function routeToPlace('))
 assert.match(service,/progress\.visited\.includes\(b\.id\)/)
 assert(!/visit\(|enterInterior\(|openDiscoveredService\(/.test(code))
})
test('same modal, one map, existing wallet and route controls, accessible M/Escape and focus trap',()=>{
 for(const id of ['city-directory','map','directory','cityWallet','cityMarket','menuToggle','menuClose','clearRoute','notebookViews'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id)
 assert(html.indexOf('id="cityMapSection"')<html.indexOf('id="directory"'))
 assert.match(html,/data-notebook-view="map"/);assert.match(html,/data-notebook-view="notebook" aria-pressed="true"/)
 assert.match(source,/setDrawer\(true,'map'\)/);assert.match(source,/trapNotebookFocus\(e\)/);assert.match(source,/\$\('city-play'\)\.inert=open/)
 assert.match(css,/data-navigation-view=map/);assert.match(source,/function routeToDiscovered\(b\)\{if\(progress\.visited\.includes\(b\.id\)\)routeToPlace\(b\)\}/)
})

test('journey shortcut keeps the actual focused select inside the reserved pane, below its sticky header',()=>{
 // Real browser baseline at 320×568: focus exists but select is cut off below the drawer.
 const phone={scrollTop:1404,maxScroll:3000,controlTop:548.64,controlBottom:593.64,panelTop:329.45,panelBottom:568,headerBottom:461.34};
 const next=notebookControlScroll(phone),delta=next-phone.scrollTop;
 assert(next>phone.scrollTop);assert(phone.controlTop-delta>=phone.headerBottom+8);
 assert(phone.controlBottom-delta<=phone.panelBottom-8);
 // A control already visible stays put; the document and camera are untouched.
 const visible={...phone,controlTop:490,controlBottom:535};
 assert.equal(notebookControlScroll(visible),phone.scrollTop);
 assert.equal(notebookControlScroll({...phone,maxScroll:1420}),1420);
 assert.match(source,/panel\.scrollTop=notebookControlScroll/);
 assert.match(source,/control\.focus\(\{preventScroll:true\}\)/);
 assert.match(css,/@media\(min-width:550px\).*orientation:landscape\)/);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(230px,min\(43vw,300px\)\)/);
});

test('Explorer filters actual visit state and common domains without revealing a locked service',()=>{
 const visited=['museum','wallet'];
 const all=navigationRows(buildings,{view:'map',visited}),locked=navigationRows(buildings,{view:'map',visited,availability:'undiscovered'}),found=navigationRows(buildings,{view:'map',visited,availability:'discovered'});
 assert.equal(all.length,48);assert.equal(locked.length,46);assert.equal(found.length,2);
 assert(locked.every(r=>!r.discovered));assert(found.every(r=>r.discovered));assert.equal(new Set([...locked,...found].map(r=>r.building.id)).size,48);
 for(const view of ['notebook','services'])assert(navigationRows(buildings,{view,visited,availability:'undiscovered'}).every(r=>r.discovered),'visit gate never relaxed outside map');
 assert.deepEqual(Object.keys(navigationAvailability),['all','undiscovered','discovered']);
 const crypto=navigationRows(buildings,{view:'map',query:'crypto',availability:'undiscovered',visited});
 assert(crypto.some(r=>r.building.group==='finance'));assert(crypto.every(r=>!r.discovered));
 assert(navigationRows(buildings,{view:'map',query:'portefeuille'}).some(r=>r.building.id==='wallet'));
 assert(navigationRows(buildings,{view:'map',query:'intelligence artificielle'}).some(r=>r.building.group==='intelligence'));
 assert.equal(navigationRows(buildings,{view:'map',query:'academie sfumato',availability:'undiscovered',visited})[0].building.id,'academy');
 assert.equal(navigationRows(buildings,{view:'services',query:'academie sfumato',visited}).length,0);
});
test('module choice is first primary content and shortcut focuses the real search; no additional classic page or service grant',()=>{
 for(const id of ['notebookContext','notebookLocation','notebookFind','notebookExploreAll','navigationAvailability','notebookClearFilters'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert(html.indexOf('id="notebookContext"')<html.indexOf('id="cityMapSection"'));
 assert(html.indexOf('id="directory"')<html.indexOf('class="xa-pass"'));
 assert(html.indexOf('id="directory"')<html.indexOf('id="playerProgressPanel"'));
 assert(html.indexOf('id="directory"')<html.indexOf('id="cityShops"'));
 assert.match(source,/\$\('notebookFind'\)\.onclick=\(\)=>\{selectNavigationView\('map'\);focusNotebookControl\(\$\('search'\)\)\}/);
 assert.match(source,/\$\('notebookExploreAll'\)\.onclick=\(\)=>\{clearNavigationFilters\(\);selectNavigationView\('map'\);focusNotebookControl\(\$\('search'\)\)\}/);
 assert.match(source,/routeButton\.onclick=\(\)=>unlocked\?routeToDiscovered\(b\):routeToPlace\(b\)/);
 assert.match(source,/lock\.textContent=ht\('locked'\)/);assert.equal(hudText('fr','locked'),'À découvrir · service verrouillé');assert.match(source,/\(unlocked\?' · '\+ht\('visitFlag'\):''\)/);assert.equal(hudText('fr','visitFlag'),'Visité');
 assert.match(css,/data-navigation-view=notebook.*#cityMapSection/);
 assert.match(css,/data-navigation-view=services\]>.city-route-strip\{display:flex\}/);
});

test('actual directory renders locked and visited rows differently, with one canonical route action and no automatic visit',()=>{
 const start=source.indexOf('function directory(){'),end=source.indexOf("\nfor(const button of document.querySelectorAll('[data-notebook-view]'))",start);
 assert(start>=0&&end>start);const helperStart=source.indexOf('const ht=(key,vars)=>'),helperEnd=source.indexOf('function renderStatus(',helperStart);assert(helperStart>=0&&helperEnd>helperStart);const code=source.slice(helperStart,helperEnd)+source.slice(source.indexOf('function refreshFavoriteFilter(){'),source.indexOf("$('favoriteFilter').onclick="))+source.slice(start,end),calls=[],nodes=new Map();let journalRefreshes=0;
 function element(tag){return {tag,value:'',hidden:false,disabled:false,dataset:{},attrs:{},children:[],textContent:'',append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},setAttribute(k,v){this.attrs[k]=v}}}
 function $(id){if(!nodes.has(id))nodes.set(id,element('mock'));return nodes.get(id)}
 $('filter').value='all';$('search').value='academie sfumato';$('navigationAvailability').value='undiscovered';
 const gameLocale=mountGameLocale({document:{querySelectorAll:()=>[],documentElement:{dataset:{}}},location:new URL('https://xartists.art/game/'),storage:()=>null,history:null});
 const ctx={$,gameLocale,hudText,localizedDistance,localizedBuildingName,localizedDistrictName,onlyFavorites:false,favorites:new Set(),toggleFavorite,document:{querySelectorAll:()=>[],createElement:element},refreshRelics:null,refreshShops:null,refreshArtxLedger:()=>{},missionJournal:{refresh:()=>journalRefreshes++},progress:{visited:['museum']},buildings,navigationRows,navigationThemes,
  navigationCategory:'all',navigationView:'map',inside:null,player:{x:0,z:0},target:null,onAntibes:()=>false,antibesSite,districtAt,districtDisplay,
  gl:true,program:true,intelligenceResident:()=>null,waveCompleted:false,guidanceFor:()=>null,navigationDistanceLabel,
  routeToPlace:b=>calls.push(['route',b]),routeToDiscovered:b=>calls.push(['visited-route',b]),openDiscoveredService:b=>calls.push(['service',b]),stadiumGates:()=>[]};
 const directory=()=>{const before=journalRefreshes;runInNewContext('(function(){'+code+'\ndirectory()})()',ctx);assert.equal(journalRefreshes,before+1,'real directory refreshes the active journal once')};
 directory();let rows=$('directory').children;
 assert.equal(rows.length,1);assert.equal(rows[0].dataset.placeId,'academy');assert.equal(rows[0].dataset.discovered,'false');
 assert.equal(rows[0].children[0].className,'notebook-locked');assert.equal(rows[0].children[0].children.find(n=>n.className==='notebook-lock').textContent,'À découvrir · service verrouillé');assert.equal(rows[0].children[1].attrs['aria-label'],'Itinéraire vers Académie Sfumato');
 assert(!rows[0].children.some(n=>n.className==='notebook-place'));assert.equal($('notebookAvailabilityRow').hidden,false);assert.equal($('notebookExploreAll').hidden,true);
 const pin=rows[0].children[2];
 assert.equal(pin.attrs['aria-pressed'],'false');pin.onclick();
 assert.equal(pin.attrs['aria-pressed'],'true');assert.deepEqual([...ctx.favorites],['academy']);
 assert.equal(calls.length,0);assert.deepEqual(ctx.progress.visited,['museum']);
 ctx.onlyFavorites=true;directory();assert.equal($('directory').children.length,1);
 ctx.onlyFavorites=false;
 rows[0].children[1].onclick();assert.deepEqual(calls,[['route',buildings.find(b=>b.id==='academy')]]);assert.deepEqual(ctx.progress.visited,['museum']);
 ctx.navigationView='services';directory();assert.equal($('directory').children.length,0);assert.equal($('notebookExploreAll').hidden,false);assert.equal($('notebookAvailabilityRow').hidden,true);
 ctx.navigationView='notebook';$('search').value='musee';ctx.inside={b:museum,returnPos:museum.door,room:{quest:null}};
 directory();rows=$('directory').children;assert.equal(rows.length,1);assert.equal(rows[0].dataset.discovered,'true');assert.equal(rows[0].children[0].className,'notebook-place');assert(rows[0].children[1].disabled);
 assert.equal($('notebookLocation').textContent,'Tu es ici · '+museum.name);
 assert.equal(calls.length,1,'merely rendering a visited or locked row never opens a service');
 gameLocale.choose('ar');ctx.navigationView='map';ctx.inside=null;$('search').value='academie sfumato';$('navigationAvailability').value='undiscovered';directory();rows=$('directory').children;assert.equal(rows.length,1);assert.equal(rows[0].dataset.placeId,'academy');assert.equal(rows[0].children[0].textContent,localizedBuildingName(buildings.find(b=>b.id==='academy'),'ar'));assert.equal(rows[0].children[0].children.find(n=>n.className==='notebook-lock').textContent,hudText('ar','locked'));assert.equal(rows[0].children[1].attrs['aria-label'],hudText('ar','routeTo',{place:localizedBuildingName('academy','ar')}));assert.equal(rows[0].children[1].lang,'ar');assert.deepEqual(ctx.progress.visited,['museum']);assert.equal(calls.length,1);rows[0].children[1].onclick();assert.deepEqual(calls.at(-1),['route',buildings.find(b=>b.id==='academy')]);assert.deepEqual(ctx.progress.visited,['museum']);
});
