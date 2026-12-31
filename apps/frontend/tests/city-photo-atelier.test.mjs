import test from 'node:test';
import assert from 'node:assert/strict';
import {cropPhoto,validPhoto,supports} from '../public/game/city-photo-atelier.mjs';
test('three catalog concepts remain non-orderable',()=>{
 assert.deepEqual(supports.map(s=>s.sku),['XART-PRINT','XART-POSTER','XART-CANVAS']);
 assert.ok(supports.every(s=>!s.checkoutEnabled&&s.stock===null));
});
test('photo cropping stays inside portrait and landscape sources without stretching',()=>{
 for(const [w,h] of [[400,300],[300,400],[100,100]])for(const ratio of [1,4/3,2/3])for(const zoom of [1,2,3])for(const x of [-1,0,1])for(const y of [-1,0,1]){
  const [l,t,a,b]=cropPhoto(w,h,ratio,zoom,x,y);
  assert(l>=-1e-8&&t>=-1e-8&&l+a<=w+1e-8&&t+b<=h+1e-8);
  assert(Math.abs(a/b-ratio)<1e-8);
 }
 assert.throws(()=>cropPhoto(0,10,1,1,0,0));
 assert.throws(()=>cropPhoto(100,10,1,1,2,0));
});
test('only bounded raster files accepted',()=>{
 for(const type of ['image/png','image/jpeg','image/webp'])assert(validPhoto({type,size:8388608}));
 for(const file of [null,{type:'image/svg+xml',size:50},{type:'image/png',size:0},{type:'image/png',size:8388609}])assert(!validPhoto(file));
});
