// Fictional educational story for a read-only in-engine cinematic.
// No financial endpoint or wallet action. The vault is a symbolic set prop.
export const HEIST_CAST=Object.freeze({
 braise:{id:'museum-guest-b',genesis:'XA-0037',index:37,name:'Braise'},
 officers:[{id:'scene-officer-a',name:'Agent de la ville'},{id:'scene-officer-b',name:'Agent de la ville'}],
 archivist:{id:'mystery-archivist',name:'L’Archiviste'}
});
export const HEIST_START='2024-05-14';
export function heistAnniversary(on){
 // Internal production note only, never on screen: date announced by the project, not proof of wallet state or security.
 if(typeof on!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(on))return null;
 const n=Date.parse(on+'T00:00:00Z');
 if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==on||n<Date.parse(HEIST_START))return null;
 return {days:(n-Date.parse(HEIST_START))/86400000,attribution:'Depuis le lancement annoncé par EGLDHeist · état du portefeuille non vérifié'};
}
// Internal visual cues for the director, never displayed as text or spoken.
export const heistShots=Object.freeze([
 {id:'descent',duration:10,place:'trading',space:'street',cue:'Soft luminous orb descends in a single descending drone move; amber reflections and dust, no text.',actors:[]},
 {id:'embodiment',duration:8,place:'trading',space:'street',cue:'Orb condenses into the exact Braise silhouette, subtle abstract geometry reconstructs the body.',actors:['braise']},
 {id:'walk',duration:10,place:'trading',space:'street',cue:'Continuous camera settles behind Braise as she walks the financial district entrance path.',actors:['braise']},
 {id:'arrival',duration:8,place:'trading',space:'hall',cue:'Camera glides through a scenic portal, following Braise to a closed symbolic sculpture-vault.',actors:['braise']},
 {id:'refusal',duration:7,place:'trading',space:'hall',cue:'Braise reaches toward the sculpture; simple closed-lock glyph flickers, no interface or operation.',actors:['braise']},
 {id:'officers',duration:8,place:'trading',space:'hall',cue:'Camera arcs around two amused city officers, visible smiles and silent shoulder laughter; Braise smiles.',actors:['braise','scene-officer-a','scene-officer-b']},
 {id:'museum',duration:9,place:'museum',space:'hall',cue:'Abstract visual reconstruction blends the hall into the museum; the camera continues following Braise on foot.',actors:['braise','mystery-archivist']},
 {id:'guardian',duration:7,place:'museum',space:'hall',cue:'The Archivist silently gestures toward a protective pair of interlocking rings, then toward original art.',actors:['braise','mystery-archivist']},
 {id:'art',duration:7,place:'museum',space:'hall',cue:'Camera approaches an original artwork; Braise and light resolve into the artwork without text or interruption.',actors:['braise']}
].map(s=>Object.freeze({...s,actors:Object.freeze(s.actors)})));
export const HEIST_PRESENTATION=Object.freeze({continuousCamera:true,onScreenText:false,dialogue:false,voices:false,music:false,audio:'environment-or-foley-only-if-authorized-plugin'});
export const HEIST_DURATION=heistShots.reduce((sum,s)=>sum+s.duration,0);
export function heistShotAt(seconds){
 const t=Math.max(0,Math.min(HEIST_DURATION,Number.isFinite(seconds)?seconds:0));
 let start=0;
 for(const shot of heistShots){
  if(t<start+shot.duration||shot===heistShots.at(-1))return {shot,start,local:Math.min(shot.duration,t-start)};
  start+=shot.duration;
 }
}
export function heistWalkPath(shot,b,room){
 if(shot.id==='walk')return [{x:b.door.x,z:b.door.z+7},{x:b.door.x,z:b.door.z+1}];
 if(shot.id==='arrival')return [{...room.entry},{x:0,z:room.entry.z-3.5}];
 if(shot.id==='museum')return [{...room.entry},{x:.3,z:8.45}];
 return null;
}
export function sampleHeistWalk(path,seconds,duration){
 if(!path||path.length!==2)return null;
 const [a,b]=path,t=Math.max(0,Math.min(1,seconds/duration));
 // Ease only the outer 12% of the move; integrate velocity exactly so the
 // published endpoints and straight, collision-checked path stay unchanged.
 const edge=.12,den=1-edge,len=Math.hypot(b.x-a.x,b.z-a.z);
 const u=t<edge?(t*t/(2*edge))/den:t>1-edge?1-((1-t)**2/(2*edge))/den:(t-edge/2)/den;
 const rate=t<edge?t/edge:t>1-edge?(1-t)/edge:1;
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,facing:Math.atan2(b.x-a.x,b.z-a.z),speed:len/duration*rate/den,walkDistance:u*len,walkTotal:len};
}
