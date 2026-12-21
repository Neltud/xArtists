import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {inflateSync} from 'node:zlib';
import {renderPricePanel} from '../src/render-price-panel.mjs';
function decode(png){
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const chunks=[];
 for(let i=8;i<png.length;){
  const n=png.readUInt32BE(i);
  chunks.push({name:png.toString('ascii',i+4,i+8),data:png.subarray(i+8,i+8+n)});
  i+=n+12;
 }
 assert.deepEqual(chunks.map(x=>x.name),['IHDR','IDAT','IEND']);
 assert.equal(chunks[0].data.readUInt32BE(0),512);
 assert.equal(chunks[0].data.readUInt32BE(4),256);
 assert.equal(chunks[0].data[8],8);
 assert.equal(chunks[0].data[9],2);
 const pixels=inflateSync(chunks[1].data);
 assert.equal(pixels.length,(512*3+1)*256);
 return pixels;
}
const sample={symbol:'BTC',price:93250.55,observedAt:'2026-12-21T13:15:00+01:00'};
test('encodes a deterministic 512 by 256 PNG containing only raster chunks',()=>{
 const png=renderPricePanel(sample);
 assert.deepEqual(png,renderPricePanel(sample));
 assert.deepEqual(png,renderPricePanel({...sample,observedAt:'2026-12-21T12:15:27Z'}));
 const pixels=decode(png);
 const at=(x,y)=>[...pixels.subarray(y*1537+x*3+1,y*1537+x*3+4)];
 assert.deepEqual(at(40,0),[172,116,255]); // heading accent
 assert.deepEqual(at(40,218),[207,184,250]); // lit glyph in COINMARKETCAP.COM
 assert.notDeepEqual(decode(renderPricePanel({...sample,price:93251.55})),pixels);
 assert.notDeepEqual(decode(renderPricePanel({...sample,symbol:'ETH'})),pixels);
});
test('refuses unsupported symbols, non-numeric or unbounded values, and unzoned dates',()=>{
 for(const delta of [{symbol:'SOL'},{symbol:'btc'},{price:'100'},{price:Infinity},{price:NaN},{price:0},{price:-1},{price:1e9},{observedAt:'2026-12-21T12:15:00'},{observedAt:'invalid'}])
  assert.throws(()=>renderPricePanel({...sample,...delta}),TypeError);
 assert.doesNotThrow(()=>renderPricePanel({symbol:'EGLD',price:.0016,observedAt:Date.UTC(2026,11,21,12)}));
});
