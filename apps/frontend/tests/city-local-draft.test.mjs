import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freeParcels,blocked,blockedVehicle,setLocalDraftObstacle,buildings} from '../public/game/city-map.mjs';
import {decodeLocalDraft,draftCards,draftBuilding,draftFootprintBlocked,nearDraft,addDraftBuilding} from '../public/game/city-local-draft.mjs';
import {signPixels} from '../public/game/city-retail.mjs';
const plots=freeParcels();
const record=(spec={},cards=[])=>decodeLocalDraft(JSON.stringify({version:1,spec:{width:8,depth:8,height:4,slots:3,parcelId:plots[0].id,...spec},cards}));
test('legacy drafts restore; catalogue metadata bounded and private',()=>{
 assert.equal(decodeLocalDraft('{'),null);assert.equal(decodeLocalDraft('{"version":2}'),null);
 const draft=record({},[{title:'a'.repeat(90),purpose:'product',price:12.345},{title:'Œuvre 02',price:-1},{title:'abc',price:100001}]);
 assert.equal(draft.cards[0].title.length,72);assert.equal(draft.cards[0].price,12.35);assert.equal(draft.cards[1].price,null);assert.equal(draft.cards[2].price,null);
 assert.equal(draftCards([],99).length,16);assert.equal(record().cards.length,3);assert.equal(draftBuilding(record({parcelId:null}),plots),null);
});
test('local footprint fits a free plot, never becomes a canonical building; collision reversible',()=>{
 for(const plot of plots){const b=draftBuilding(record({parcelId:plot.id,width:6,depth:6}),plots);assert(b);assert(!buildings.some(x=>x.id===b.id));assert(nearDraft(b,b.door));assert(!nearDraft(b,{x:b.x,z:b.z}));assert(!draftFootprintBlocked(b,b.door.x,b.door.z));assert(!blocked(b.x,b.z));setLocalDraftObstacle(b);try{assert(blocked(b.x,b.z));assert(blockedVehicle(b.x,b.z));assert(!blocked(b.door.x,b.door.z))}finally{setLocalDraftObstacle(null)}assert(!blocked(b.x,b.z));}
 assert.equal(draftBuilding(record({width:24}),plots),null);assert.equal(draftBuilding(record({parcelId:buildings[0].id}),plots),null);
});
test('all supported style facades emit bounded finite mesh geometry',()=>{
 const styles=['classic','organic','brutalist','contemporary'];for(const style of styles){const b=draftBuilding(record({style}),plots),boxes=[],quads=[];addDraftBuilding({box(...a){boxes.push(a)},quad(...a){quads.push(a)}},b,(c)=>c,signPixels);assert(boxes.length>12&&boxes.length<100);assert(quads.length>5);assert(boxes.every(a=>a.slice(0,6).every(Number.isFinite)&&a.slice(3,6).every(v=>v>0)));}
});
