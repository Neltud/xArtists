import test from 'node:test';
import assert from 'node:assert/strict';
import {machines,drawSymbols} from '../public/game/casino/casino.mjs';
test('casino offers three original free symbol machines',()=>{
 assert.equal(machines.length,3);
 assert.equal(new Set(machines.map(m=>m.id)).size,3);
 for(const m of machines){assert.equal(m.symbols.length,6);assert.deepEqual(drawSymbols(m,()=>0),[m.symbols[0],m.symbols[0],m.symbols[0]]);assert.throws(()=>drawSymbols(m,()=>6));}
 assert.throws(()=>drawSymbols({},()=>0));
});
