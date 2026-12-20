import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,blocked,move} from '../public/game/city-map.mjs';
import {marketEntryAligned,marketEntryOpening,marketEntryPlane,marketEntryReturn,marketEntryStep,addMarketEntry} from '../public/game/city-market-entry.mjs';
const b=buildings.find(b=>b.id==='market');
test('the market door is outside the facade collision and gates centered pedestrian entry',()=>{
 const x=b.door.x,z=marketEntryPlane(b),start={...b.door};
 assert(marketEntryAligned(b,start));
 assert(!marketEntryAligned(b,{x:x+2,z}));
 assert(!blocked(x,z-.15));
 const toward=move(start,0,-1);
 const closed=marketEntryStep(b,start,toward,0);
 assert.equal(closed.enters,false);
 assert.equal(closed.point.z,z+.54);
 assert.equal(marketEntryStep(b,start,toward,.99).point.z,z+.54);
 assert.equal(marketEntryStep(b,start,toward,1).enters,true);
 assert.equal(marketEntryStep(b,{x:x+.9,z:start.z},{x:x+.9,z:z-.1},1).enters,false);
 assert.equal(marketEntryStep(b,{x,z:z-.1},{x,z:z+.1},1).enters,false);
});
test('motion reduction is immediate; panels slide clear of the centered passage',()=>{
 assert.equal(marketEntryOpening(0,.01,true,true),1);
 assert.equal(marketEntryOpening(1,.01,false,true),0);
 assert.equal(marketEntryOpening(0,.24,true),.5);
 const leaves=[];addMarketEntry({box:(...rest)=>leaves.push(rest)},b,1);
 assert(leaves.every(args=>args.slice(0,6).every(Number.isFinite)));
 assert(leaves.every(([x,y,z,w])=>Math.abs(x-b.door.x)-w/2>.74));
});

test('returning to the street puts the guest in front of the door for another crossing',()=>{
 const outside=marketEntryReturn(b),plane=marketEntryPlane(b);
 const inside={x:outside.x,z:plane-.1};
 assert(marketEntryAligned(b,outside));
 assert(outside.z>plane+.54);
 assert.equal(marketEntryStep(b,outside,inside,0).enters,false);
 assert.equal(marketEntryStep(b,outside,inside,1).enters,true);
});
