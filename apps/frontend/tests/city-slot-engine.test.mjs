import test from 'node:test';
import assert from 'node:assert/strict';
import {MACHINES,START_CREDITS,SPIN_COST,initialSlotState,spinMachine} from '../public/game/slot-engine.mjs';
function fixture(...rows){const values=rows.flat();let i=0;return ()=>values[i++];}
test('three immutable machines have disjoint themes and bounded paylines',()=>{
 const symbols=[];assert.equal(Object.keys(MACHINES).length,3);
 for(const m of Object.values(MACHINES)){
  symbols.push(...m.symbols);assert(Object.isFrozen(m.lines)&&Object.isFrozen(m.symbols));
  for(const line of m.lines)assert(line.length===3&&new Set(line).size===3&&line.every(i=>i>=0&&i<9));
 }
 assert.equal(new Set(symbols).size,symbols.length);
});
test('Primordial scores the center line only; credits are explicit and resettable',()=>{
 const state=initialSlotState();
 const a=spinMachine('primordial',state,fixture([.1,.1,.1],[.3,.5,.7],[.9,.9,.9]));
 assert.equal(a.win,0);assert.equal(a.credits,START_CREDITS-SPIN_COST);
 const b=spinMachine('primordial',a,fixture([.1,.3,.5],[.7,.7,.7],[.9,.1,.3]));
 assert.deepEqual(b.winningLines,[[3,4,5]]);assert.equal(b.win,4);
 assert.equal(state.credits,START_CREDITS);assert.deepEqual(initialSlotState(),{credits:START_CREDITS});
});
test('Lune d’argent recognizes both diagonals; Atelier néon recognizes rows only',()=>{
 const n=()=>fixture([.3,.1,.3],[.7,.3,.5],[.3,.9,.3]);
 assert.deepEqual(spinMachine('lune-argent',initialSlotState(),n()).winningLines,[[0,4,8],[2,4,6]]);
 assert.equal(spinMachine('atelier-neon',initialSlotState(),n()).win,0);
 assert.equal(spinMachine('atelier-neon',initialSlotState(),()=>.5).win,12);
});
test('invalid inputs never consume caller state; display credits are capped',()=>{
 const state=initialSlotState();
 for(const x of [1,-.01,NaN,Infinity,'0.5',null])assert.throws(()=>spinMachine('primordial',state,()=>x),RangeError);
 for(const id of ['constructor','__proto__','random'])assert.throws(()=>spinMachine(id,state),RangeError);
 assert.throws(()=>spinMachine('primordial',{credits:0}),RangeError);
 assert.throws(()=>spinMachine('primordial',{credits:2.4}),RangeError);
 assert.equal(state.credits,START_CREDITS);
 assert.equal(spinMachine('atelier-neon',{credits:9999},()=>.5).credits,9999);
});
