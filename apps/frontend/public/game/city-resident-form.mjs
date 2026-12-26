// Original fictional anatomy variants, seeded only from the existing artwork
// identity. This is not reconstructed anatomy or a claim of portrait likeness.
// Skin, color and gait are independent of ethnicity or art motifs.
const BODIES=Object.freeze([
 ['compact',[.91,.88,.94],.006,.018,.02],['slender',[.89,1.08,.91],-.014,-.018,-.015],
 ['broad',[1.04,.98,1.06],.010,.018,.012],['long-leg',[.95,1.10,.94],-.009,-.016,-.016],
 ['rounded',[1.03,.94,1.08],-.006,.028,.028],['upright',[.95,1.02,1.00],.006,-.007,.008],
 ['petite',[.89,.90,.91],-.010,-.014,-.014],['athletic',[1.02,1.04,.97],.013,-.012,.011]
]);
const HEADS=Object.freeze([
 ['oval',.96,1.03,.96,.96],['angular',1.04,.97,1.02,1.13],['long',.91,1.11,1.04,.84],
 ['round',1.12,.93,1.01,1.08],['tapered',1.02,1.00,.97,.72],['strong-jaw',1.04,.99,1.08,1.22]
]);
const HAIR=Object.freeze(['close','swept','bob','crest','braid','waves','bun','shaved']);
const CLOTHES=Object.freeze(['visitor','vintage','curator','future','architect','solar','nocturne','explorer']);
const COLORS=Object.freeze([[.10,.075,.08],[.29,.17,.10],[.48,.35,.21],[.13,.14,.17],[.37,.37,.36],[.14,.20,.25]]);
function mix(n){n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;}
const cache=Object.freeze(Array.from({length:291},(_,i)=>{
 const index=i+1,a=mix(index+51),b=mix(index+191),c=mix(index+719),d=mix(index+1931);
 const [body,scale,shoulder,hem,depth]=BODIES[a%BODIES.length],[head,headWidth,headHeight,headDepth,jaw]=HEADS[b%HEADS.length];
 const hair=HAIR[c%HAIR.length],top=hair==='crest'?1.875:hair==='waves'?1.86:1.84;
 // Keep tall headwear and walking bob inside the same two-metre visual envelope.
 const cappedHeight=Math.min(scale[1],2.015/(1.46+(top-1.46)*headHeight+.028));
 return Object.freeze({index,body,scale:Object.freeze([scale[0],cappedHeight,scale[2]]),shoulder,hem,depth,head,headWidth,headHeight,headDepth,jaw,
  hair,hairColor:Object.freeze(COLORS[(c>>>8)%COLORS.length]),outfit:CLOTHES[d%CLOTHES.length],
  cadence:.89+((b>>>8)%13)*.018,stride:.60+((d>>>8)%13)*.009,arm:.69+((a>>>8)%13)*.024});
}));
export const residentForm=index=>Number.isSafeInteger(index)&&index>=1&&index<=cache.length?cache[index-1]:null;
