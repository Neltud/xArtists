import test from 'node:test';
import assert from 'node:assert/strict';
import {playerProgress,localNickname,PROGRESS_KEY} from '../public/game/city-player-profile.mjs';
import {buildings} from '../public/game/city-map.mjs';
test('empty progress does not fabricate players or a rank',()=>{
 const s=playerProgress(null);assert.equal(s.xp,0);assert.equal(s.visited,0);assert.equal(s.solved,0);assert.equal(s.rows.length,6);
 assert(s.rows.every(r=>r.rank===null&&r.complete===0));assert.equal(s.places,buildings.length);
});
test('local ranking derives known unique visited and solved missions, not supplied XP',()=>{
 const s=playerProgress(JSON.stringify({visited:['museum','museum','alien'],solved:['museum','dao','alien'],inspected:[],xp:999999}));
 assert.equal(s.xp,110);assert.equal(s.visited,1);assert.equal(s.solved,1);
 assert.equal(s.rows[0].id,'explore');assert.equal(s.rows[0].rank,1);assert(s.rows.slice(1).every(r=>r.rank===null));
 assert.equal(PROGRESS_KEY,'culture-city-progress-v1');
});
test('nickname remains local and rejects markup and long input',()=>{
 assert.equal(localNickname('Éclat 24'),'Éclat 24');assert.equal(localNickname('<script>'),'');assert.equal(localNickname('a'.repeat(25)),'');assert.equal(localNickname(''),'');
});
