import test from 'node:test';import assert from 'node:assert/strict';import {missionCatalog,xartToken} from '../public/game/city-economic-missions.mjs';
test('economic missions require evidence and have free alternatives',()=>{const m=missionCatalog();assert.equal(m.length,3);assert.equal(new Set(m.map(x=>x.id)).size,3);assert(m.every(x=>x.proof&&x.freeAlternative&&x.status==='unverified'))});
test('unidentified token is not transferable or rewarded',()=>{assert.equal(xartToken.tokenId,null);assert.equal(xartToken.transfersEnabled,false);assert.equal(xartToken.rewardsEnabled,false)});
