import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ambientPreferenceKey,createAmbientPreference,readAmbientPreference} from '../public/game/city-ambient-preference.mjs';
function setup(initial,options={}){
 let val=initial,starts=0,stops=0,active,states=[];
 const storage={getItem:k=>{assert.equal(k,ambientPreferenceKey);return val},setItem:(k,v)=>{assert.equal(k,ambientPreferenceKey);val=v}};
 const audio={toggle:()=>{starts++;return options.start?.()??Promise.resolve(true)},stop:()=>{stops++;return Promise.resolve(false)}};
 const c=createAmbientPreference({storage,createAudio:()=>audio,canStart:options.canStart,onState:s=>states.push(s),onAudio:a=>active=a});
 return {c,states,storage,counts:()=>({starts,stops,active,val})};
}
test('default preference on with no audio before a trusted gesture',async()=>{
 const x=setup(null);assert.deepEqual(x.c.state(),{enabled:true,phase:'waiting'});
 assert.equal(x.counts().starts,0);await x.c.gesture(false);assert.equal(x.counts().starts,0);
 assert.equal(await x.c.gesture(true),true);assert.equal(x.c.state().phase,'running');await x.c.gesture(true);assert.equal(x.counts().starts,1);
});
test('stored mute survives reload and gesture; explicit re-enable creates one start',async()=>{
 const x=setup('off');await x.c.gesture(true);assert.equal(x.counts().starts,0);
 await x.c.toggle(true);assert.equal(x.counts().starts,1);assert.equal(x.counts().val,'on');
 await x.c.toggle(true);assert.equal(x.counts().val,'off');assert.equal(x.counts().active,null);assert.equal(x.counts().stops,1);
 assert.equal(readAmbientPreference(x.storage),false);await x.c.gesture(true);assert.equal(x.counts().starts,1);
});
test('mute while native start pending prevents late playback and duplicate start',async()=>{
 let finish;const x=setup(null,{start:()=>new Promise(r=>{finish=r})});const p=x.c.gesture(true);await x.c.gesture(true);assert.equal(x.counts().starts,1);
 await x.c.toggle(true);finish(true);assert.equal(await p,false);assert.equal(x.counts().active,null);assert.deepEqual(x.c.state(),{enabled:false,phase:'off'});
});
test('temporary unavailability does not autoplay or create repeated contexts',async()=>{
 let can=false;const x=setup(null,{canStart:()=>can,start:()=>Promise.resolve(false)});await x.c.gesture(true);assert.equal(x.counts().starts,0);
 can=true;await x.c.gesture(true);await x.c.gesture(true);assert.equal(x.counts().starts,1);assert.equal(x.c.state().phase,'unavailable');
});
test('suspend stops audio but keeps preference and next gesture can restart',async()=>{
 const x=setup(null);await x.c.gesture(true);x.c.suspend();assert.equal(x.counts().active,null);assert.equal(x.c.state().phase,'waiting');assert.equal(x.counts().val,null);
 await x.c.gesture(true);assert.equal(x.counts().starts,2);
});
test('storage unavailable still defaults to on and does not throw',()=>{
 assert.equal(readAmbientPreference({getItem(){throw Error('blocked')}}),true);
 assert.equal(readAmbientPreference(null),true);
});
