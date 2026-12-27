import test from 'node:test';
import assert from 'node:assert/strict';
import {generateSurfacePack,surfaceHeight,SURFACE_PACK_SIZE as N} from '../public/game/city-surface-pack.mjs';
test('the original surface map tiles exactly and is deterministic',()=>{
 for(let i=0;i<N;i++){assert.equal(surfaceHeight(-1,i),surfaceHeight(N-1,i));assert.equal(surfaceHeight(i,N),surfaceHeight(i,0));}
 const m=generateSurfacePack();assert.equal(m.length,N*N*4);assert.deepEqual(m,generateSurfacePack());
});
test('normal, roughness and cavity channels encode meaningful distinct bounded variations',()=>{
 const m=generateSurfacePack(),ranges=Array.from({length:4},()=>[255,0]),pairs=new Set();
 for(let i=0;i<m.length;i+=4){for(let j=0;j<4;j++){ranges[j][0]=Math.min(ranges[j][0],m[i+j]);ranges[j][1]=Math.max(ranges[j][1],m[i+j])}pairs.add(m[i+2]+':'+m[i+3]);assert(Math.hypot(m[i]/127.5-1,m[i+1]/127.5-1)<1.001)}
 assert(ranges[0][0]<119&&ranges[0][1]>136);assert(ranges[1][0]<119&&ranges[1][1]>136);
 assert(ranges[2][1]-ranges[2][0]>50);assert(ranges[3][0]>=173&&ranges[3][1]>ranges[3][0]);assert(pairs.size>100);
});
