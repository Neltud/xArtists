import test from 'node:test';
import assert from 'node:assert/strict';
import {artWallFrames,activeArtRow,selectArtRows,budgetRows,trustedArtImage,ART_WALL_PLACES} from '../public/game/city-art-wall.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZones} from '../public/game/city-rooms.mjs';
const now=12345678,good={listingId:1,identifier:'ART-abcdef-01',title:'Art',priceEgld:'0.25',priceAtomic:'250000000000000000',checkedAt:now,image:'https://media.multiversx.com/nfts/asset/test'};
test('only current exact-price contract rows enter the four gallery frames',()=>{
 const rows=selectArtRows([good,good,{...good,listingId:2,priceEgld:'0.5'},{...good,listingId:3,checkedAt:now-60001},{...good,listingId:4,image:'https://untrusted.invalid/a'},...Array.from({length:6},(_,i)=>({...good,listingId:5+i}))],now);
 assert.deepEqual(rows.map(x=>x.listingId),[1,4,5,6]);assert.equal(rows[1].image,null);assert(!activeArtRow(good,now+60001));assert.equal(trustedArtImage('https://media.multiversx.com.evil.invalid/nfts/a'),null);
});
test('60 verified-marketplace frames fit the five cultural hubs and no unrelated module',()=>{
 let count=0;
 for(const b of buildings)for(const zone of roomZones){const room=roomFor(b,zone),frames=artWallFrames(room);assert.equal(frames.length,ART_WALL_PLACES.includes(b.id)?4:0);for(const f of frames){assert(Math.abs(f.x)+f.w/2<room.width/2);assert(f.y+f.h<room.height);assert(f.z>-room.depth/2);count++}}
 assert.equal(count,60);
});

test('verified NFT local budget supports French decimals with exact atomic comparison',()=>{
 const rows=selectArtRows([good,{...good,listingId:2,priceEgld:'0.250000000000000001',priceAtomic:'250000000000000001'},{...good,listingId:3,priceEgld:'0.10',priceAtomic:'100000000000000000'},{...good,listingId:4,checkedAt:now-60001}],now);
 assert.deepEqual(budgetRows(rows,'0,25',now).map(r=>r.listingId),[3,1]);assert.deepEqual(budgetRows(rows,'0.250000000000000001',now).map(r=>r.listingId),[3,1,2]);
 assert.deepEqual(budgetRows(rows,'',now).map(r=>r.listingId),[3,1,2]);assert.deepEqual(budgetRows(rows,'0',now),[]);assert.deepEqual(budgetRows(rows,'',now+60001),[]);
 for(const value of ['0,25,5','-1','1e3','1.0000000000000000001','NaN',null])assert.equal(budgetRows(rows,value,now),null);
 assert.deepEqual(budgetRows([{...rows[0],priceAtomic:'1'}],'',now),[]);assert.deepEqual(budgetRows([{...rows[0],priceEgld:'0,25'}],'',now),[]);
});
