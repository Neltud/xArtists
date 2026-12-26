import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {libraryBooks} from '../src/lib/libraryEditorial.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {parseLibraryCatalogue,libraryInformationContent} from '../public/game/city-library-information.mjs';
import {streetInformationPanels,streetInformationContent,streetInformationText,createStreetInformation,drawStreetInformationPanel} from '../public/game/city-street-information.mjs';
import {interiorInformationPanel,interiorInformationContent,addInteriorInformationMount} from '../public/game/city-interior-information.mjs';
const b=buildings.find(b=>b.id==='editions'),room=roomFor(b,'hall');
test('canonical catalogue has actual seven metadata notices, five themes, and an explicitly undated reader link selection',()=>{
 const row=parseLibraryCatalogue(libraryBooks);
 assert.deepEqual(row,{schema:'library-display/v1',count:7,themes:5,title:'Les carnets de Léonard de Vinci',author:'Léonard de Vinci',era:'Renaissance',language:'EN'});
 const t=streetInformationText(libraryInformationContent(row));assert.match(t,/Léonard de Vinci.*7 notices · 5 thèmes.*date non renseignée.*Project Gutenberg/);assert.doesNotMatch(t,/https?:|domaine public vérifié|partenariat|disponibles en temps réel|acheter|prix/i);
});
test('invalid, duplicate, external or mislabelled catalogue fails closed',()=>{
 for(const row of [null,[],[,...libraryBooks], [...libraryBooks,libraryBooks[0]], [{...libraryBooks[0],href:'https://example.test/1'}], [{...libraryBooks[0],access:'download'}], [{...libraryBooks[0],title:'<img>'}], [{...libraryBooks[0],source:'Other'}], [{...libraryBooks[0],language:'xx'}],[{...libraryBooks[0],theme:'Autre'}]])assert.equal(parseLibraryCatalogue(row),null);
 assert.match(streetInformationText(libraryInformationContent(null)),/Répertoire indisponible/);
});
test('actual library hall reference furniture hosts readable bibliographic panel; façade DAILY stays independent',()=>{
 const p=interiorInformationPanel(b,room),r=p.rect;assert.equal(p.street,'library');assert.equal(p.mount.object.libraryRole,'reference');assert.equal(p.mount.kind,'cabinet');
 assert.ok(r.z>p.mount.object.z+p.mount.object.d/2&&r.z<room.depth/2&&r.y+r.h<=p.mount.object.h);assert.ok(Math.abs(r.x)>=3.4);
 const boxes=[];addInteriorInformationMount({box:(...a)=>boxes.push(a)},b,room,x=>x);assert.equal(boxes.length,1);
 assert.match(streetInformationText(interiorInformationContent(p,{library:parseLibraryCatalogue(libraryBooks)})),/7 notices/);
 assert.equal(streetInformationPanels([b],b).length,2);assert(streetInformationPanels([b],b).every(p=>p.street==='editorial'));
 assert.match(streetInformationText(streetInformationContent('editorial',{archive:{empty:true}})),/Aucune édition vérifiée publiée/);
 assert.equal(interiorInformationPanel(b,roomFor(b,'upper')),null);
});
test('shared canonical source is lazy loaded once, no extra fetch/provider URLs and graceful loader failure',async()=>{
 let count=0,time=0,calls=[];const feed=createStreetInformation({now:()=>time,request:async url=>{calls.push(url);return{ok:false}},libraryReader:async()=>{count++;return libraryBooks}});
 await feed.refresh();assert.equal(feed.state.library.count,7);assert.equal(count,1);assert.equal(calls.length,5);assert(calls.every(url=>url.startsWith('./')||url.startsWith('../')));
 time=60001;await feed.refresh();assert.equal(count,1);assert.equal(calls.length,10);
 const fail=createStreetInformation({request:async()=>({ok:false}),libraryReader:async()=>{throw Error('missing build asset')}});await fail.refresh();assert.equal(fail.state.library,null);
 assert.match(streetInformationText(streetInformationContent('library',fail.state)),/Répertoire indisponible/);
});
test('rendered caption and source remain local reference, no availability or rights entitlement',()=>{
 const drawn=[],ctx={save(){},restore(){},fillRect(){},strokeRect(){},measureText(s){return {width:s.length*8}},fillText(s){drawn.push(s)}};
 drawStreetInformationPanel(ctx,libraryInformationContent(parseLibraryCatalogue(libraryBooks)));assert(drawn.some(s=>s.includes('7 notices')));assert(drawn.some(s=>s.includes('date non renseignée')));assert(drawn.some(s=>s.includes('Project Gutenberg')));
});
