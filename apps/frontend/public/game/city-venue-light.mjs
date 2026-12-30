import {artDirection} from './city-place-art-direction.mjs';

// White balance per venue and room. Preserve the authored luminance of the
// district while picking up the tint of lamps, wall stone and woodwork.
const cache=new WeakMap();
const luminance=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
export function venueLight(room,district){
 const art=artDirection(room?.id);
 if(!art)return district;
 const previous=cache.get(room);
 if(previous?.source===district)return previous.rgb;
 const lamp=room.zone==='upper'?.52:room.zone==='wing'?.64:.74;
 const surface=room.zone==='wing'?art.trim:art.stone;
 const mix=art.lamp.map((v,i)=>lamp*v+(1-lamp)*surface[i]);
 const y=Math.max(.12,luminance(mix));
 const balance=district.map((v,i)=>v*.72+.28*mix[i]/y);
 const gain=luminance(district)/luminance(balance);
 const rgb=Object.freeze(balance.map(v=>Math.max(.66,Math.min(1.18,v*gain))));
 cache.set(room,{source:district,rgb});
 return rgb;
}
