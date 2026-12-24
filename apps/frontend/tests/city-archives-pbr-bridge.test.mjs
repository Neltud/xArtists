import test from 'node:test';
import assert from 'node:assert/strict';
import {createArchivesPbrBridge,archivePbrEligible,archiveMeshFrame} from '../public/game/city-archives-pbr-bridge.mjs';
function fixture({enabled=true,loadFail=false,drawFail=false,delay=false}={}){
 const children=[],world={dataset:{},parentNode:{insertBefore(canvas){children.push(canvas)}}};
 let loads=0,draws=0,disposes=0,sizes=0,cancels=0,loss,resolveLoad;
 const documentRef={createElement(){return {hidden:false,style:{},setAttribute(){},remove(){children.splice(children.indexOf(this),1)}}}};
 const fetcher=async (_url,{signal})=>{loads++;signal.addEventListener('abort',()=>cancels++);if(loadFail)throw Error('no manifest');if(delay)await new Promise(r=>resolveLoad=r);return {ok:true,json:async()=>({})}};
 const importRenderer=async()=>({createArchivesRenderer:async(_c,_u,_m,_s,onLoss)=>{loss=onLoss;return {resize(){sizes++},render(){draws++;if(drawFail)throw Error('bad frame')},dispose(){disposes++}}}});
 const bridge=createArchivesPbrBridge({world,overlay:{},enabled,documentRef,fetcher,importRenderer});
 const frame={view:[],projection:[],width:100,height:100,makeMeshes:()=>({})},tick=()=>new Promise(r=>setImmediate(r));
 return {world,children,bridge,frame,tick,counts:()=>({loads,draws,disposes,sizes,cancels}),lose:()=>loss(),finish:()=>resolveLoad()};
}
test('default disabled means zero fetch, canvas, or GPU calls',async()=>{const f=fixture({enabled:false});assert.equal(f.bridge.frame(f.frame),false);await f.tick();assert.deepEqual(f.counts(),{loads:0,draws:0,disposes:0,sizes:0,cancels:0});assert.equal(f.children.length,0);});
test('opt-in retains fallback pending first render, hides on inspection and disposes on leave',async()=>{const f=fixture();assert.equal(f.bridge.frame(f.frame),false);assert.equal(f.children[0].hidden,true);await f.tick();assert.equal(f.bridge.frame(f.frame),true);assert.equal(f.children[0].hidden,false);assert.equal(f.world.dataset.archivesPbr,'visible');assert.equal(f.bridge.frame(null),false);assert.equal(f.children[0].hidden,true);assert.equal(f.bridge.frame(f.frame),true);assert.equal(f.counts().sizes,1);f.bridge.leave();assert.equal(f.children.length,0);assert.equal(f.counts().disposes,1);});
test('late fetch cannot show an obsolete room',async()=>{const f=fixture({delay:true});f.bridge.frame(f.frame);f.bridge.leave();f.finish();await f.tick();assert.equal(f.children.length,0);assert.equal(f.world.dataset.archivesPbr,'idle');assert.equal(f.counts().draws,0);});
test('asset failure, render failure and context loss restore fallback',async()=>{for(const opts of [{loadFail:true},{drawFail:true},{}]){const f=fixture(opts);f.bridge.frame(f.frame);await f.tick();const visible=f.bridge.frame(f.frame);if(!opts.loadFail&&!opts.drawFail){assert.equal(visible,true);f.lose();}else assert.equal(visible,false);assert.equal(f.children.length,0);assert.equal(f.world.dataset.archivesPbr,'fallback');assert.equal(f.bridge.frame(f.frame),false);}});
test('eligibility excludes door transitions, floor changes, inspection, wide, terminal, low graphics',()=>{const x={archive:true,cameraInside:true};assert.equal(archivePbrEligible(x),true);for(const key of ['stair','inspection','screen','wide','cutaway','nearDoor','low'])assert.equal(archivePbrEligible({...x,[key]:true}),false);assert.equal(archivePbrEligible({...x,cameraInside:false}),false);});
test('mesh conversion keeps geometry and explicit normals and converts display colour to linear',()=>{const m={p:[0,0,0,1,0,0,0,1,0],c:Array(9).fill(.5),normalOverrides:[{start:0,normals:[0,0,1]}]};const out=archiveMeshFrame(m,(_p,n)=>n.fill(1));assert.deepEqual(Array.from(out.positions),m.p);assert.deepEqual(Array.from(out.normals.slice(0,3)),[0,0,1]);assert.ok(Math.abs(out.colors[0]-.214041)<1e-5);});
