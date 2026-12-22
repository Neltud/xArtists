import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {readWorldCoverage,summarizeWorldCoverage} from '../src/worldCoverage.mjs';
function row(id,stamp,kind,quad){
 const c=Array(61).fill('');c[0]=id;c[28]=kind;c[29]=quad;c[59]=stamp;c[60]='https://publisher.example/do-not-export';return c.join('\t');
}
function zip(stamp,text){
 const data=Buffer.from(text),compressed=deflateRawSync(data),name=Buffer.from(stamp+'.export.CSV'),h=Buffer.alloc(30);
 h.writeUInt32LE(0x04034b50);h.writeUInt16LE(8,8);h.writeUInt32LE(compressed.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
 return Buffer.concat([h,name,compressed]);
}
const now=()=>Date.parse('2026-12-21T12:36:00Z'),newest='20261221123000',prior='20261221121500';
const index=stamp=>`60 0123456789abcdef0123456789abcdef http://data.gdeltproject.org/gdeltv2/${stamp}.export.CSV.zip\n`;
test('counts and attribution only, strictly validates interval and deduplicates export records',()=>{
 const items=summarizeWorldCoverage([row('10001',prior,'01','1'),row('10001',prior,'01','1'),row('10002',prior,'04','1'),row('10003',prior,'14','3'),row('10000',newest,'01','1')].join('\n'),prior);
 assert.deepEqual(items.map(x=>x.count),[3,1,1,1]);
 assert(!JSON.stringify(items).includes('publisher'));
});
test('HTTPS only: fresh preceding batch falls back when index advertises a not-yet-reachable archive',async()=>{
 const requests=[];
 const r=await readWorldCoverage({now,fetchImpl:async(url,opts)=>{
  requests.push(url);assert(url.startsWith('https://data.gdeltproject.org/gdeltv2/'));assert.equal(opts.redirect,'error');
  return new Response(url.endsWith('.txt')?index(newest):url.includes(prior)?zip(prior,row('10001',prior,'01','1')):'',{status:url.includes(newest)?404:200});
 }});
 assert.equal(requests.length,3);assert.equal(r.status,'live');assert.equal(r.observedAt,'2026-12-21T12:15:00.000Z');assert.equal(r.source.name,'GDELT');
});
test('an announced next quarter-hour never appears early; use only its fresh predecessor',async()=>{
 const soon='20261221124500',requests=[];
 const r=await readWorldCoverage({now,fetchImpl:async(url)=>{
  requests.push(url);
  return new Response(url.endsWith('.txt')?index(soon):zip(newest,row('10001',newest,'01','1')));
 }});
 assert.equal(r.status,'live');assert.equal(r.observedAt,'2026-12-21T12:30:00.000Z');
 assert.equal(requests.length,2);assert(requests[1].includes(newest));assert(!requests.some(url=>url.includes(soon)));
 const far=await readWorldCoverage({now,fetchImpl:async(url)=>{
  assert(url.endsWith('.txt'));return new Response(index('20261221130000'));
 }});
 assert.equal(far.status,'unavailable');
});
test('fails closed on old, malformed or out-of-scope upstream responses',async()=>{
 for(const stale of [index('20261221114500'),index(newest).replace('data.gdeltproject.org','example.org'),index('20260231123000')]){
  let count=0;assert.equal((await readWorldCoverage({now,fetchImpl:async()=>{count++;return new Response(stale)}})).status,'unavailable');assert.equal(count,1);
 }
 const r=await readWorldCoverage({now,fetchImpl:async(url)=>new Response(url.endsWith('.txt')?index(newest):'invalid archive')});
 assert.equal(r.status,'unavailable');assert.deepEqual(r.items,[]);
});

import {createWorldCoverageCache} from '../src/worldCoverage.mjs';
test('disabled never calls the provider; concurrent reads share only one enabled refresh',async()=>{
 let time=Date.parse('2026-12-21T12:36:00Z'),calls=0;
 const snap=createWorldCoverageCache({now:()=>time,read:async()=>{
  calls++;return {status:'live',observedAt:'2026-12-21T12:30:00Z',source:{name:'GDELT',url:'https://www.gdeltproject.org/'},items:[{code:'all',count:3}]};
 }});
 assert.equal((await snap()).status,'unavailable');
 assert.equal(calls,0);
 const a=await Promise.all([snap({enabled:true}),snap({enabled:true}),snap({enabled:true})]);
 assert(a.every(x=>x.status==='live'));assert.equal(calls,1);
 time+=45*60_000;
 assert.equal((await snap({enabled:true})).status,'unavailable');
});
