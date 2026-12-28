import test from 'node:test';
import assert from 'node:assert/strict';
import {artWallFrames,activeArtRow,selectArtRows,budgetRows,artWallPage,artRailFrames,createArtRailTransition,advanceArtRail,ART_RAIL_DURATION_MS,ART_RAIL_MAX_SHIFT,trustedArtImage,ART_WALL_PLACES} from '../public/game/city-art-wall.mjs';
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

 test('live catalogue pages retain the same exact verified works and honor a budget across all pages',()=>{
 const rows=selectArtRows(Array.from({length:10},(_,i)=>({...good,listingId:i+1})),now,20);
 assert.equal(rows.length,10);
 assert.deepEqual(artWallPage(rows,'',0,now).rows.map(r=>r.listingId),[1,2,3,4]);
 assert.deepEqual(artWallPage(rows,'',1,now).rows.map(r=>r.listingId),[5,6,7,8]);
 assert.deepEqual(artWallPage(rows,'',9,now),{rows:rows.slice(8),page:2,pages:3,total:10,invalid:false});
 assert.deepEqual(artWallPage(rows,'0,2',1,now),{rows:[],page:0,pages:0,total:0,invalid:false});
 assert.deepEqual(artWallPage(rows,'NaN',1,now),{rows:[],page:0,pages:0,total:0,invalid:true});
 assert.equal(artWallPage(rows,'',1,now+60001).total,0);
 assert.equal(selectArtRows(Array.from({length:30},(_,i)=>({...good,listingId:i+1})),now,500).length,20);
 });

test('moving exhibit quads stay within the original bank and do not touch neighbouring frames in any room',()=>{
 let moved=0;
 for(const building of buildings.filter(b=>ART_WALL_PLACES.includes(b.id)))for(const zone of roomZones){
  const frames=artWallFrames(roomFor(building,zone));
  const min=Math.min(...frames.map(f=>f.x-f.w/2)),max=Math.max(...frames.map(f=>f.x+f.w/2));
  for(const direction of [-1,1])for(const progress of [0,.15,.5,.9,1]){
   const motion=artRailFrames(frames,progress,direction);
   assert.equal(motion.length,frames.length);
   for(let i=0;i<motion.length;i++){
    const f=motion[i],original=frames[i];assert.equal(f.slot,original.slot);
    assert.equal(f.w,original.w);assert.equal(f.h,original.h);assert.equal(f.y,original.y);assert.equal(f.z,original.z);
    assert(Math.abs(f.x-original.x)<=ART_RAIL_MAX_SHIFT+1e-8);
    assert(f.x-f.w/2>=min-1e-8&&f.x+f.w/2<=max+1e-8);
    if(i>0)assert(motion[i-1].x+motion[i-1].w/2<=f.x-f.w/2+1e-8);
    if(progress===1)assert.deepEqual(f,original);
    if(Math.abs(f.x-original.x)>.01)moved++;
   }
  }
 }
 assert(moved>0);
});
test('rail starts when the modal closes and cancels stale or substituted offers, reduced motion and altered quote identity',()=>{
 const rows=selectArtRows([good,{...good,listingId:2}],now,20);
 const pending=createArtRailTransition(rows,1,now);
 assert(pending);assert.equal(pending.startedAt,null);
 assert.equal(advanceArtRail(pending,rows,now+100,false).transition,pending);
 const first=advanceArtRail(pending,rows,now+150,true);
 assert.equal(first.progress,0);assert.equal(first.transition.startedAt,now+150);
 assert.equal(advanceArtRail(first.transition,rows,now+150+ART_RAIL_DURATION_MS/2).progress,.5);
 assert.equal(advanceArtRail(first.transition,rows,now+150+ART_RAIL_DURATION_MS).transition,null);
 for(const changed of [[rows[1],rows[0]],[rows[0]],[{...rows[0],priceAtomic:'1'},rows[1]],[{...rows[0],identifier:'ART-abcdef-02'},rows[1]],[{...rows[0],checkedAt:now+1},rows[1]]]){
  assert.equal(advanceArtRail(pending,changed,now+200).transition,null);
 }
 assert.equal(advanceArtRail(pending,rows,now+60001).transition,null);
 assert.equal(createArtRailTransition(rows,1,now,true),null);
 assert.equal(advanceArtRail(first.transition,rows,now+200,true,true).transition,null);
 assert.equal(createArtRailTransition([],1,now),null);
});
