import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildings} from '../public/game/city-map.mjs'
import {navigationRows,navigationTheme,navigationThemes,navigationDistanceLabel,notebookControlScroll} from '../public/game/city-navigation-menu.mjs'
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
test('actual route selector accepts only canonical places; unknown route does not visit or open service',()=>{
 const code=source.slice(source.indexOf('function routeToPlace('),source.indexOf("$('clearRoute').onclick"))
 const calls=[],accessible={value:''},tour={open:false},visit={focus(){calls.push('focus')}}
 const make=(gl,inside=null)=>new Function('buildings','inside','gl','program','progress','$','storeGuidedJourney','refreshRoute','setDrawer','updateHud','showDiscovery',
  'let target=null;'+code+';return {routeToPlace,routeToDiscovered,get:()=>target}')
  (buildings,inside,gl,gl,{visited:[]},id=>({accessiblePlace:accessible,accessibleTour:tour,accessibleVisit:visit}[id]),()=>calls.push('journey'),()=>calls.push('route'),()=>calls.push('close'),()=>calls.push('hud'),()=>calls.push('hint'))
 const play=make(true);play.routeToDiscovered(museum);assert.equal(play.get(),null)
 play.routeToPlace({...museum});assert.equal(play.get(),null,'noncanonical object rejected')
 play.routeToPlace(museum);assert.equal(play.get(),museum);assert.deepEqual(calls,['journey','route','close','hud','hint'])
 calls.length=0
 const accessibleMode=make(false);accessibleMode.routeToPlace(museum);assert.equal(accessibleMode.get(),null)
 assert.equal(accessible.value,'museum');assert(tour.open);assert.deepEqual(calls,['focus'])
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
