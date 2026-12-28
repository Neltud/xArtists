import test from 'node:test';
import assert from 'node:assert/strict';
import {maxCoverageAge,validatedCoverage,coverageForPlace,createWorldCoverageStore} from '../public/game/city-world-coverage.mjs';
const now=Date.parse('2026-12-21T12:31:00Z');
const sample={status:'live',source:{name:'GDELT',url:'https://www.gdeltproject.org/'},observedAt:'2026-12-21T12:15:00Z',items:[{code:'all',count:12},{code:'statement',count:6},{code:'cooperation',count:4},{code:'conflict',count:1}]};
test('only fresh attributed structured counts enter the world strip',()=>{
 const feed=validatedCoverage(sample,now);
 assert.equal(feed.clock,'12:15');
 assert.match(feed.text[0],/^12 événements/);
 for(const bad of [{...sample,status:'unavailable'},{...sample,source:{name:'GDELT',url:'https://example.com/'}},{...sample,observedAt:'2026-12-21T14:00:00Z'},{...sample,items:[sample.items[0],...sample.items.slice(1).map(x=>({...x,count:13}))]},{...sample,items:sample.items.map(x=>({...x,code:'<img>'}))}]){
  assert.equal(validatedCoverage(bad,now),null);
 }
 assert.equal(validatedCoverage(sample,Date.parse(sample.observedAt)+maxCoverageAge+1),null);
});

test('context uses only the relevant structured counts and expires',()=>{
 const feed=validatedCoverage(sample,now);
 assert.match(coverageForPlace('daily',feed,now).text,/12 événements/);
 assert.doesNotMatch(coverageForPlace('daily',feed,now).text,/déclarations/);
 assert.match(coverageForPlace('ads',feed,now).text,/6 déclarations/);
 assert.match(coverageForPlace('lia',feed,now,false).text,/4 recorded cooperation events/);
 assert.match(coverageForPlace('command',feed,now).note,/pas des faits vérifiés/);
 assert.equal(coverageForPlace('museum',feed,now),null);
 assert.equal(coverageForPlace('constructor',feed,now),null);
 assert.equal(coverageForPlace('daily',feed,feed.at+maxCoverageAge+1),null);
 assert.equal(coverageForPlace('daily',null,now),null);
 assert.equal(coverageForPlace('daily',feed,now).source.url,sample.source.url);
});
test('ticker and contextual views share one credential-free request; last listener releases it',async()=>{
 let requests=0,time=now;
 const store=createWorldCoverageStore({now:()=>time,fetchImpl:async(url,options)=>{
  requests++;assert.match(url,/\/v1\/public\/world-coverage$/);
  assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');
  return {ok:true,text:async()=>JSON.stringify(sample)};
 }});
 const a=[],b=[];
 const stopA=store.subscribe(value=>a.push(value)),stopB=store.subscribe(value=>b.push(value));
 try{
  await store.refresh();assert.equal(requests,1);
  assert.equal(a.at(-1),b.at(-1));
  assert.equal(store.current().at,Date.parse(sample.observedAt));
  stopA();assert.ok(store.current());
  time=Date.parse(sample.observedAt)+maxCoverageAge+1;
  assert.equal(store.current(),null);
 }finally{stopA();stopB()}
 assert.equal(store.current(),null);
 await store.refresh();assert.equal(requests,1);
});
test('hidden document does not request until visible, and invalid feed never appears',async()=>{
 const events=new Map(),doc={hidden:true,addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
 let requests=0;
 const store=createWorldCoverageStore({doc,now:()=>now,fetchImpl:async()=>{
  requests++;return {ok:true,text:async()=>JSON.stringify({...sample,status:'unavailable'})};
 }});
 const stop=store.subscribe(()=>{});
 try{
  await store.refresh();assert.equal(requests,0);
  doc.hidden=false;events.get('visibilitychange')();
  await store.refresh();assert.equal(requests,1);assert.equal(store.current(),null);
 }finally{stop()}
 assert.equal(events.size,0);
});
