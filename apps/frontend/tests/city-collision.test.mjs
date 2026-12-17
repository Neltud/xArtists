import test from 'node:test';
import assert from 'node:assert/strict';
import {slideMove} from '../public/game/city-collision.mjs';
import {insideMove,insideBlocked} from '../public/game/city-life.mjs';
import {buildings,blocked,move} from '../public/game/city-map.mjs';

test('movement slides along a collider, and ignores invalid displacements',()=>{
 const p={x:0,z:0},wall=x=>x>=1&&x<=1.5;
 const end=slideMove(p,2,2,wall);
 assert.ok(end.x<1);assert.ok(Math.abs(end.z-2)<1e-8);
 assert.deepEqual(slideMove(p,Infinity,-1,wall),p);
 assert.deepEqual(slideMove(p,1e12,0,wall),p);
});
test('a long step cannot pass through a room object',()=>{
 const room={width:16,depth:16,terminal:{x:0,z:1.6},objects:[{x:0,z:3,w:1,d:1}]};
 const p={x:-3,z:3};assert.equal(insideBlocked(room,p.x,p.z),false);
 const end=insideMove(room,p,6,0);
 assert.ok(end.x<-1);assert.equal(insideBlocked(room,end.x,end.z),false);
});
test('a long step cannot cross a building or leave the streets collision mesh',()=>{
 const b=buildings.find(b=>b.id==='museum'),p={x:b.x-b.w/2-1.6,z:b.z};
 assert.equal(blocked(p.x,p.z),false);
 const end=move(p,b.w+3.2,0);
 assert.ok(end.x<=b.x-b.w/2-.65);
 assert.equal(blocked(end.x,end.z),false);
});
