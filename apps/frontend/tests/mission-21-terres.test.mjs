import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSION_21_TERRES,canLaunch21Terres} from '../public/game/mission-21-terres.mjs';
test('21 Terres remains non-public and disabled without explicit release gates',()=>{
 assert.equal(MISSION_21_TERRES.published,false);
 assert.equal(MISSION_21_TERRES.status,'development-only');
 assert.equal(MISSION_21_TERRES.phases.length,4);
 assert.ok(MISSION_21_TERRES.phases.every(p=>!p.ready));
 assert.equal(canLaunch21Terres(),false);
 assert.equal(canLaunch21Terres({approved:true,assetsReady:true}),false);
 assert.equal(canLaunch21Terres({approved:true,assetsReady:true,qaPassed:true}),true);
});
