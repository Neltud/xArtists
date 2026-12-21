import test from 'node:test';
import assert from 'node:assert/strict';
import {archivistExpression,archivistMuseumResponse,museumArchivist} from '../public/game/city-archivist.mjs';
import {characterMesh} from '../public/game/city-character.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {insideBlocked,nearTerminal,nearbyStation} from '../public/game/city-life.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
const museum=buildings.find(b=>b.id==='museum'),hall=roomFor(museum);
function mesh(){
 const out={p:[],mat:[],tri(a,b,c,k){this.p.push(...a,...b,...c);this.mat.push(k.material?.[0]??0)},
 quad(a,b,c,d,k){this.tri(a,b,c,k);this.tri(a,c,d,k)},
 box(x,y,z,w,h,d,k){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],top=v=>[v[0],v[1]+h,v[2]];
 this.quad(a,b,top(b),top(a),k);this.quad(b,c,top(c),top(b),k);this.quad(c,e,top(e),top(c),k);this.quad(e,a,top(a),top(e),k);this.quad(top(a),top(b),top(c),top(e),k)}};
 return out;
}
test('Archivist at museum entry is walkable, local to the corridor, and has bounded interaction',()=>{
 const n=museumArchivist(hall,hall.entry,10);
 assert(n?.close&&!insideBlocked(hall,n.x,n.z));
 assert(!nearTerminal(hall,n)&&!nearbyStation(hall,n));
 assert(hall.portals.every(p=>Math.hypot(n.x-p.x,n.z-p.z)>3));
 assert.equal(museumArchivist(hall,{x:0,z:-8},10).close,false);
 assert.equal(museumArchivist(roomFor(museum,'wing'),hall.entry),null);
 assert.equal(museumArchivist(hall,hall.entry,12,true).seconds,1.8);
});
test('face blink and gaze are bounded; dialogue remembers only local visits',()=>{
 assert(archivistExpression(4.27).blink<.15);
 assert.equal(archivistExpression(2).blink,1);
 for(const t of [-9,Infinity,42,1e5])assert(Object.values(archivistExpression(t)).every(Number.isFinite));
 const a=archivistMuseumResponse(null,{encounters:0}),b=archivistMuseumResponse({inspected:['museum-hall-1']},a.memory);
 assert.match(a.text,/galerie 01/);assert.match(b.text,/indices/);
 assert.equal(a.destination,null);assert.deepEqual(b.memory,{encounters:2});
 assert.equal(archivistMuseumResponse(null,{encounters:999}).memory.encounters,999);
});
test('featured original portrait uses bounded triangles, a lower LOD and attributed materials',()=>{
 const opts={x:0,z:0,facing:.4,style:'mystery',seconds:2,phase:29.1,color:[.2,.3,.4]};
 const fine=mesh(),cheap=mesh(),blink=mesh();
 const f=characterMesh(fine,opts),c=characterMesh(cheap,{...opts,detail:false});
 characterMesh(blink,{...opts,seconds:4.27});
 assert(f>c*1.65&&f<3800);
 assert(fine.p.every(Number.isFinite)&&fine.normalOverrides.every(x=>x.normals.every(Number.isFinite)));
 assert(fine.mat.includes(19)&&fine.mat.includes(20));
 assert.notDeepEqual(blink.p,fine.p);
});
