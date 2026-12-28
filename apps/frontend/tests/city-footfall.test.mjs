import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {acceptedFootfall,createFootfallAudio} from '../public/game/city-footfall.mjs';
import {createHumanLocomotion,stepHumanLocomotion,HUMAN_WALK_SPEED,HUMAN_INDOOR_SPEED} from '../public/game/city-human-locomotion.mjs';

test('walking contact corresponds one-to-one with real planted step increments, not held input',()=>{
 for(const speed of [HUMAN_WALK_SPEED,HUMAN_INDOOR_SPEED]){
  const dt=1/120,scope='hall';let state=createHumanLocomotion({x:0,z:0,facing:0},scope);
  const contacts=[];
  for(let i=1;i<=360;i++){
   const prev=state;state=stepHumanLocomotion(prev,{x:0,z:speed*i*dt,facing:0},dt,scope);
   const sound=acceptedFootfall(prev,state);
   assert.equal(!!sound,state.steps===prev.steps+1);
   if(sound){assert(state.feet[sound.side].planted);contacts.push(sound)}
  }
  assert(contacts.length>=6&&contacts.length<=25);
  assert(contacts.some(s=>s.side===0)&&contacts.some(s=>s.side===1));
  assert(contacts.every(x=>x.speed>.15&&x.speed<=4.5));
  const count=state.steps;
  for(let i=0;i<240;i++){
   const prev=state;
   state=stepHumanLocomotion(prev,state.root,dt,scope);
   assert.equal(acceptedFootfall(prev,state),null);
  }
  assert.equal(state.steps,count);
  assert.equal(acceptedFootfall(state,stepHumanLocomotion(state,state.root,dt,'upper')),null);
  assert.equal(acceptedFootfall(state,stepHumanLocomotion(state,{x:18,z:18,facing:0},dt,scope)),null);
 }
});

test('one-shot sound is generated only for admitted contacts; no duplicate timestamp burst',()=>{
 const sources=[],gains=[],buffers=[],destination={};
 const ctx={sampleRate:48000,state:'running',currentTime:0,
  createBuffer(ch,length,rate){assert.equal(ch,1);assert.equal(rate,48000);const data=new Float32Array(length),buffer={data,getChannelData:()=>data};buffers.push(buffer);return buffer},
  createBufferSource(){let s={loop:true,playbackRate:{value:1},connect(x){this.output=x},start(t){this.started=t},disconnect(){this.closed=true}};sources.push(s);return s},
  createGain(){let g={gain:{value:1},connect(x){this.output=x},disconnect(){this.closed=true}};gains.push(g);return g}
 };
 const audio=createFootfallAudio(ctx,destination);
 assert.equal(buffers.length,2);
 assert.equal(sources.length,0);
 assert(buffers.every(b=>b.data.length<=9121&&b.data[0]===0&&b.data.some(v=>Math.abs(v)>.04)&&b.data.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)));
 assert.notEqual(buffers[0].data.length,buffers[1].data.length);
 assert.equal(audio.play(null),false);
 assert.equal(audio.play({side:8,speed:3}),false);
 ctx.state='suspended';assert.equal(audio.play({side:0,speed:3}),false);
 ctx.state='running';assert.equal(audio.play({side:0,speed:3}),true);
 assert.equal(audio.play({side:1,speed:3}),false);
 ctx.currentTime=.05;assert.equal(audio.play({side:1,speed:3}),false);
 ctx.currentTime=.3;assert.equal(audio.play({side:1,speed:4.5},true),true);
 assert.equal(sources.length,2);
 assert.equal(sources[0].buffer,buffers[0]);assert.equal(sources[1].buffer,buffers[1]);
 assert(sources.every(s=>!s.loop&&s.playbackRate.value>=.9&&s.playbackRate.value<=1.12));
 assert(gains.every(g=>g.output===destination&&g.gain.value>=.26&&g.gain.value<=.52));
 sources[0].onended();assert(sources[0].closed&&gains[0].closed);
 assert.equal(createFootfallAudio({sampleRate:Infinity},destination).play({side:0,speed:1}),false);
});

test('city only calls footfalls in collision-accepted fixed-step walking; optional existing context only',()=>{
 const city=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 const audio=readFileSync(new URL('../public/game/city-luxury.mjs',import.meta.url),'utf8');
 assert.match(city,/if\(inside\?\.stair\|\|recovery\|\|isAirborne\(jump\)\)playerLocomotion=null;\s*else\{[\s\S]{1,200}const previousFeet=playerLocomotion;/);
 assert.match(city,/stepHumanLocomotion\(previousFeet,\{x:player\.x,z:player\.z,facing:avatarFacing\(heading\)\},STEP,footScope\(\)\);\s*if\(ambience&&!document\.hidden\)\{const contact=acceptedFootfall\(previousFeet,playerLocomotion\);if\(contact\)ambience\.footstep\(contact,!!inside\)/);
 assert.match(audio,/nodes=\{ctx,source,filter,master,water,waterGain,panner,footfalls:createFootfallAudio\(ctx,master\)\}/);
 assert.match(audio,/footstep\(contact,inside=false\)\{return nodes\?\.footfalls\.play\(contact,inside\)\?\?false\}/);
});
