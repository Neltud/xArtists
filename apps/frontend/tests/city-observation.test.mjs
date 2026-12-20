import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {waveMission,answerWave,isWaveStation} from '../public/game/city-observation.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {stationPoints,insideBlocked} from '../public/game/city-life.mjs';
test('the Hokusai exhibit belongs to a reachable station behind door 01 only',()=>{
 const museum=buildings.find(b=>b.id==='museum'),wing=roomFor(museum,'wing');
 const station=stationPoints(wing).find(p=>isWaveStation(p.id));
 assert.equal(wing.number,'01');
 assert.equal(station.label,waveMission.title);
 assert(!insideBlocked(wing,station.x,station.z));
 for(const zone of ['hall','upper','modern','cabinet'])assert(!stationPoints(roomFor(museum,zone)).some(s=>isWaveStation(s.id)));
});
test('the observation has a bounded correct choice and cannot be earned twice',()=>{
 for(const wrong of [-1,0,2,'1',NaN])assert.deepEqual(answerWave(wrong),{completed:false,earned:false});
 assert.deepEqual(answerWave(1),{completed:true,earned:true});
 assert.deepEqual(answerWave(1,true),{completed:true,earned:false});
});
test('the local, credited Met reproduction matches its provenance and lightweight asset',async()=>{
 const root=new URL('../public/game/art/',import.meta.url);
 const manifest=JSON.parse(await readFile(new URL('hokusai-jp1847.json',root),'utf8'));
 const bytes=await readFile(new URL(manifest.artwork.image,root));
 assert.equal(manifest.id,waveMission.id);
 assert.equal(manifest.artwork.accession,'JP1847');
 assert.equal(manifest.quiz.correct,waveMission.correct);
 assert.deepEqual(manifest.quiz.choices,waveMission.choices);
 assert.equal(bytes.length,manifest.artwork.bytes);
 assert(bytes.length<100_000);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.artwork.sha256);
});
