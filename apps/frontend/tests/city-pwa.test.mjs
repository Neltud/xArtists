import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerGameWorker} from '../public/game/city-pwa.mjs';
function fixture({ready='complete',secure=true,embedded=false}={}){
 const calls=[],listeners=new Map(),doc={readyState:ready,visibilityState:'visible',addEventListener:(k,fn)=>listeners.set(k,fn)};
 const win={isSecureContext:secure,location:{origin:'https://xartists.art'},addEventListener:(k,fn,opts)=>{assert(opts.once);listeners.set(k,fn)}};
 win.top=embedded?{}:win;
 const nav={serviceWorker:{register:async(...a)=>{calls.push(a);return {update:async()=>calls.push('update')}}}};
 return {win,doc,nav,calls,listeners,moduleUrl:'https://xartists.art/game/city-pwa.mjs'};
}
const flush=()=>new Promise(r=>setImmediate(r));
test('guest top-level game registers the existing root worker; updates but never reloads',async()=>{
 const x=fixture();assert(registerGameWorker(x));await flush();
 assert.deepEqual(x.calls,[['https://xartists.art/service-worker.js',{updateViaCache:'none'}],'update']);
 x.doc.visibilityState='hidden';x.listeners.get('visibilitychange')();assert.equal(x.calls.length,2);
 x.doc.visibilityState='visible';x.listeners.get('visibilitychange')();assert.equal(x.calls.length,3);
});
test('defer registration until document load; block iframe, insecure and other origins',async()=>{
 const x=fixture({ready:'loading'});assert(registerGameWorker(x));assert.equal(x.calls.length,0);x.listeners.get('load')();await flush();assert.equal(x.calls.length,2);
 for(const opts of [{embedded:true},{secure:false}]){const y=fixture(opts);assert(!registerGameWorker(y));assert.equal(y.calls.length,0)}
 const y=fixture();assert(!registerGameWorker({...y,moduleUrl:'https://example.net/game/city-pwa.mjs'}));assert(!registerGameWorker({...y,nav:{}}));
});
test('single stable install identity, same root start, direct Jouer shortcut and actual game link',()=>{
 const m=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));
 assert.equal(m.id,'/');assert.equal(m.start_url,'/');assert.equal(m.scope,'/');assert.equal(m.display,'standalone');assert.equal(m.shortcuts[0].url,'/game/');
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 assert(html.includes('rel="manifest" href="/manifest.webmanifest"'));assert(html.includes('src="./city-pwa.mjs"'));
});
