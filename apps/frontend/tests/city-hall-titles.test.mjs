import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {HALL_TITLES,hallTitle} from '../public/game/city-room-titles.mjs';
import {insideBlocked,nearTerminal,stationPoints,quests} from '../public/game/city-life.mjs';
import {roomTerminalGuide} from '../public/game/city-exit-guidance.mjs';
import {museumWorld} from '../public/game/city-museum-world.mjs';
import {moduleTarget} from '../public/game/module-host.mjs';
import {placePlaqueLabel} from '../public/game/city-place-info.mjs';
import {signPixels} from '../public/game/city-retail.mjs';

test('48 unique individualized French hall names, four existing architectural titles retained',()=>{
 assert.equal(buildings.length,48);assert.deepEqual(Object.keys(HALL_TITLES).sort(),buildings.map(b=>b.id).sort());
 const names=buildings.map(b=>roomFor(b,'hall').title);assert.equal(new Set(names).size,48);assert(!names.includes('Accueil'));
 for(const b of buildings){const title=hallTitle(b.id);assert.equal(roomFor(b,'hall').title,title,b.id);assert(title.length<=40&&title.trim()===title,b.id);}
 const fixed={museum:'Couloir des galeries',editions:'Grande Bibliothèque des civilisations',venues:'Grand foyer des tribunes',dao:'Galerie d’honneur du Parlement'};
 for(const [id,title] of Object.entries(fixed))assert.equal(hallTitle(id),title);
 assert.equal(hallTitle('unknown'),'Accueil');assert.equal(hallTitle('toString'),'Accueil');
});
test('all 146 room layouts, 48 terminals, quests, station identifiers and canonical service paths remain usable',()=>{
 let rooms=0,continuous=0;
 for(const b of buildings){
  const hall=roomFor(b,'hall'),target=moduleTarget(buildings,b.id);assert(target&&target.classic.startsWith(b.path+'/')&&target.immersive.startsWith(b.path+'/'),b.id);
  assert.equal(hall.quest,quests[b.id],b.id);assert(hall.wallScreen&&nearTerminal(hall,hall.terminal));
  assert(!insideBlocked(hall,hall.terminal.x,hall.terminal.z),b.id);assert(roomTerminalGuide(hall,hall.entry)?.path.length>=2,b.id);
  for(const z of roomZonesFor(b)){
   const r=roomFor(b,z);assert.equal(r.id,b.id);assert.equal(r.zone,z);
   for(const p of [r.entry,...(r.portals||[]),...stationPoints(r)])assert(!insideBlocked(r,p.x,p.z),b.id+':'+z);
   assert(stationPoints(r).every((s,i)=>s.id===(z==='hall'?b.id:b.id+':'+z)+':'+i));rooms++;
  }
  const w=museumWorld(b);if(w){assert.equal(w.rooms.hall.room.title,hall.title,b.id);continuous++;}
 }
 assert.equal(rooms,146);assert.equal(continuous,5);
});
test('sign glyphs remain distinct/readable; paper and token information are not advertised as live operations',()=>{
 const labels=buildings.map(placePlaqueLabel);assert.equal(new Set(labels).size,48);
 for(const l of labels){assert(l.length<=8);for(const char of l.replaceAll(' ',''))assert(signPixels(char).pixels.length>0,char+' '+l);}
 const label=id=>placePlaqueLabel(buildings.find(b=>b.id===id));
 assert.equal(label('lia'),'XORUS');assert.equal(label('trading'),'PAPER');assert.equal(label('tro-crosschain'),'TRO INFO');assert.equal(label('payments'),'JOURNAL');assert.equal(label('market'),'MARCHE');
 assert.match(HALL_TITLES.trading,/paper/i);assert.match(HALL_TITLES.payments,/paper/i);assert.match(HALL_TITLES['tro-crosschain'],/Réseaux/);
});
