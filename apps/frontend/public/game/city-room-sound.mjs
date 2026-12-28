// Non-musical procedural room ambience. The existing opt-in noise source
// doubles as a nearby acoustic emitter; no recordings or remote services.
const spectra=Object.freeze({
 rack:[430,.9,.20],console:[540,.8,.17],screen:[610,.7,.13],scanner:[780,.9,.18],press:[320,.8,.22],
 archive:[260,.65,.13],vault:[185,.7,.12],desk:[390,.6,.11],easel:[680,.55,.13],
 bench:[330,.55,.09],lounge:[285,.55,.09],globe:[480,.6,.12],display:[520,.6,.12],
 sculpture:[350,.55,.10],vitrine:[460,.6,.10],model:[570,.7,.14]
});
export function roomSoundscape(room,player,hour=12){
 if(!room||!player||![player.x,player.z].every(Number.isFinite)||!Array.isArray(room.objects))return null;
 let emitter=null,distance=Infinity;
 for(const o of room.objects){
  if(![o.x,o.z,o.h].every(Number.isFinite))continue;
  const d=Math.hypot(o.x-player.x,o.z-player.z);
  if(d<distance){emitter=o;distance=d;}
 }
 if(!emitter)return null;
 const [hz,q,level]=spectra[emitter.kind]||[420,.65,.10];
 const seed=[...String(room.id)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const variation=.86+(seed%997)/997*.28,night=hour<6||hour>=18;
 return {x:emitter.x,y:Math.max(.5,Math.min(1.7,emitter.h*.7)),z:emitter.z,frequency:hz*variation,Q:q,
  gain:distance>12?0:level*(night?.72:1),floor:95+seed%71,refDistance:2.2};
}
