// Optional synthesized ambience; no network, microphone, recordings or third-party assets.
export function audioMix({inside=false,speed=0,driving=false,paused=false,day=1}={}){
 const v=Math.max(0,Math.min(22,Number.isFinite(speed)?Math.abs(speed):0));
 if(paused)return {ambient:0,engine:0,frequency:42};
 return {ambient:inside?.015:.025+(1-Math.max(0,Math.min(1,day)))*.012,engine:driving?.018+v*.0018:0,frequency:42+v*4.2};
}
export function createCityAudio(){
 let ctx=null,master=null,ambient=null,engine=null,osc=null,enabled=false;
 async function enable(){
  if(!ctx){
   const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;
   ctx=new Audio();master=ctx.createGain();master.gain.value=.45;master.connect(ctx.destination);
   const length=ctx.sampleRate*2,buffer=ctx.createBuffer(1,length,ctx.sampleRate),samples=buffer.getChannelData(0);let noise=0,seed=123;
   for(let i=0;i<length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise=.96*noise+.04*(seed/4294967296*2-1);samples[i]=noise}
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=720;ambient=ctx.createGain();ambient.gain.value=0;source.connect(filter).connect(ambient).connect(master);source.start();
   osc=ctx.createOscillator();osc.type='triangle';osc.frequency.value=42;engine=ctx.createGain();engine.gain.value=0;osc.connect(engine).connect(master);osc.start();
  }
  await ctx.resume();enabled=true;return true;
 }
 function disable(){enabled=false;if(ctx){ambient.gain.setTargetAtTime(0,ctx.currentTime,.04);engine.gain.setTargetAtTime(0,ctx.currentTime,.04)}}
 function tick(state){if(!enabled||!ctx)return;const mix=audioMix(state),t=ctx.currentTime;ambient.gain.setTargetAtTime(mix.ambient,t,.18);engine.gain.setTargetAtTime(mix.engine,t,.10);osc.frequency.setTargetAtTime(mix.frequency,t,.12)}
 function dispose(){disable();if(ctx)ctx.close().catch(()=>{});ctx=null;master=null;ambient=null;engine=null;osc=null}
 return {enable,disable,tick,dispose,get enabled(){return enabled}};
}
