// Original one-shot walking effects, not music or a real-world audio recording.
// A contact is emitted only by collision-accepted level walking, never by
// requested input, a pose-only settling movement, or a room/rebase reset.
export function acceptedFootfall(previous,next){
 if(!previous||!next||previous.scope!==next.scope||
    !Number.isSafeInteger(previous.steps)||next.steps!==previous.steps+1||
    !Number.isFinite(previous.distance)||!Number.isFinite(next.distance)||
    next.distance<=previous.distance||!Number.isFinite(next.speed)||next.speed<=0||
    (next.next!==0&&next.next!==1)||!next.feet?.[1-next.next]?.planted)return null;
 return {side:1-next.next,speed:Math.max(.15,Math.min(4.5,next.speed))};
}

// The buffers are generated once, only inside an already opted-in AudioContext.
// A damped heel impulse and brief filtered texture distinguish the two surfaces.
// No live microphone, files, downloads, repeating audio, or separate context.
export function createFootfallAudio(ctx,destination){
 const rate=ctx?.sampleRate;
 if(!destination||!Number.isInteger(rate)||rate<8000||rate>192000)return {play:()=>false};
 let buffers,lastAt=-Infinity;
 try{
  buffers=[false,true].map(inside=>{
   const duration=inside?.19:.14,length=Math.floor(rate*duration),buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0);
   let seed=inside?7529:4343,low=0;
   for(let i=0;i<length;i++){
    const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const raw=seed/4294967296*2-1;low=.76*low+.24*raw;
    const attack=Math.min(1,t/.004),release=Math.max(0,Math.min(1,(duration-t)/.028));
    const heel=Math.sin(Math.PI*2*(inside?90:72)*t)*Math.exp(-t/(inside?.031:.024));
    const texture=(inside?low*.67+(raw-low)*.33:low*.35+(raw-low)*.65)*Math.exp(-t/(inside?.044:.036));
    data[i]=(heel*.47+texture*(inside?.34:.53))*attack*release;
   }
   return buffer;
  });
 }catch{return {play:()=>false}}
 return {play(contact,inside=false){
  if(ctx.state!=='running'||!contact||![0,1].includes(contact.side)||!Number.isFinite(contact.speed)||contact.speed<=0||!Number.isFinite(ctx.currentTime))return false;
  const t=ctx.currentTime;
  // A slow frame may simulate several accepted contacts at one audio timestamp:
  // do not stack a burst of same-time sounds.
  if(t-lastAt<.11)return false;
  try{
   const strength=Math.max(0,Math.min(1,(contact.speed-.15)/4.35));
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffers[inside?1:0];source.loop=false;
   source.playbackRate.value=.93+.16*strength+(contact.side===0?-.025:.025);
   gain.gain.value=.26+.26*strength;
   source.connect(gain);gain.connect(destination);
   source.onended=()=>{source.disconnect();gain.disconnect()};
   source.start(t);lastAt=t;return true;
  }catch{return false}
 }};
}
