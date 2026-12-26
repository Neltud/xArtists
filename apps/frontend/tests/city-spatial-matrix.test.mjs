import test from 'node:test';
import assert from 'node:assert/strict';
import {auditSpatial} from '../scripts/audit-city-spatial.mjs';

test('all 48 spatial journeys: GPS street to entry, 146 halls and rooms, interactive stations, doors and returns', {timeout: 180_000},()=>{
 const report=auditSpatial();
 assert.deepEqual(report.failures,[]);
 assert.equal(report.places.length,48);
 assert.equal(report.places.filter(p=>p.interiorModel==='continuous_shared_world').length,5);
 const rooms=report.places.flatMap(p=>p.rooms);
 assert.equal(rooms.length,146);assert.equal(rooms.flatMap(r=>r.stations).length,438);
 assert.equal(rooms.flatMap(r=>r.portals).length,196);
 assert.equal(report.places.flatMap(p=>p.connectors).length,12);
 assert.equal(report.routes.length,43);
 assert(report.routes.every(r=>r.reachable));
 assert.equal(new Set(report.routes.flatMap(r=>[r.from,r.to])).size,48);
 assert.deepEqual(report.places.flatMap(p=>p.overlaps),[]);
});
