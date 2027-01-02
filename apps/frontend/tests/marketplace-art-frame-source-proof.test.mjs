import test from 'node:test';import assert from 'node:assert/strict';import {roomFor,nearbyRoomPortal,nearMuseumExit} from '../public/game/city-rooms.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {artWallFrames} from '../public/game/city-art-wall.mjs';
import {insideBlocked,nearbyStation,nearTerminal} from '../public/game/city-life.mjs';
import {nearbyTreasure} from '../public/game/city-treasure.mjs';
import {selectRenderedArtFrame,readableFrame} from '../public/game/city-art-frame.mjs';
import {parseNeltudManifest,neltudExhibitPage} from '../public/game/city-neltud-exhibits.mjs';
import manifest from '../public/game/art/neltud-catalog-v1.mjs';
const catalog=parseNeltudManifest(manifest),time=100000;
test('exact source 327-record archive, each actual room page and actual identifiers bind visible four slots, no sale inferred',()=>{
 assert.equal(catalog.rows.length,327);
 for(const id of ['museum','maison','gallery-builder','collective-gallery']){
  const room=roomFor(buildings.find(b=>b.id===id),'hall'),rows=neltudExhibitPage(catalog,id,0).rows,frames=artWallFrames(room).map((rect,i)=>({rect,row:rows[i],kind:'archive'})),counts=[];
  for(const item of frames){let valid=0;for(let dx=-1.05;dx<=1.05;dx+=.2)for(let dz=.9;dz<=2.4;dz+=.2){let player={x:item.rect.x+dx,z:item.rect.z+dz};if(insideBlocked(room,player.x,player.z,.65)||nearbyStation(room,player)||nearTerminal(room,player)||nearbyRoomPortal(room,player)||nearMuseumExit(room,player)||nearbyTreasure(room,player))continue;const hit=selectRenderedArtFrame({room,player,yaw:0,rows,rendered:{room,frames,at:time},now:time});if(hit?.rect.slot===item.rect.slot){valid++;assert.equal(hit.row,item.row);const v=readableFrame(hit,time);assert.equal(v.identifier,item.row.identifier);assert.equal(v.status,'archive');assert.equal(v.listingId,null);assert.equal(v.priceEgld,undefined);}}
   assert(valid>0,id+' slot '+item.rect.slot);counts.push(valid);
  }
  console.log('actual catalogue',id,rows.map(r=>r.identifier),counts);
 }
});
