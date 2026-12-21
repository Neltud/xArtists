import test from 'node:test';
import assert from 'node:assert/strict';
import {maxCoverageAge,validatedCoverage} from '../public/game/city-world-coverage.mjs';
const now=Date.parse('2026-12-21T12:31:00Z');
const sample={status:'live',source:{name:'GDELT',url:'https://www.gdeltproject.org/'},observedAt:'2026-12-21T12:15:00Z',items:[{code:'all',count:12},{code:'statement',count:6},{code:'cooperation',count:4},{code:'conflict',count:1}]};
test('only fresh attributed structured counts enter the world strip',()=>{
 const feed=validatedCoverage(sample,now);
 assert.equal(feed.clock,'12:15');
 assert.match(feed.text[0],/^12 événements/);
 for(const bad of [{...sample,status:'unavailable'},{...sample,source:{name:'GDELT',url:'https://example.com/'}},{...sample,observedAt:'2026-12-21T14:00:00Z'},{...sample,items:[sample.items[0],...sample.items.slice(1).map(x=>({...x,count:13}))]},{...sample,items:sample.items.map(x=>({...x,code:'<img>'}))}]){
  assert.equal(validatedCoverage(bad,now),null);
 }
 assert.equal(validatedCoverage(sample,Date.parse(sample.observedAt)+maxCoverageAge+1),null);
});
