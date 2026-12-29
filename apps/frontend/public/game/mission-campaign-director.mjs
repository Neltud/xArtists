/** Deterministic cinematic direction for private story packs. No story, assets or audio. */
import {isWalkable,segmentWalkable,currentStage,npcPose} from './mission-campaign-core.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const frozen=o=>Object.freeze(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Array.isArray(v)?Object.freeze(v):v])));
export const LIGHTING_PRESETS=Object.freeze(Object.fromEntries(Object.entries({
 dawn:{label:'Aube dorée',top:[.22,.39,.57],horizon:[.88,.63,.40],fog:[.66,.57,.45],key:[1,.79,.51],fill:[.48,.65,.85],rim:[1,.57,.26],dir:[-.65,.48,.35],ambient:.44,power:.91,density:.022,exposure:1.04},
 day:{label:'Lumière du jour',top:[.24,.49,.73],horizon:[.72,.80,.83],fog:[.64,.72,.76],key:[1,.94,.79],fill:[.59,.77,1],rim:[.84,.93,1],dir:[-.5,.82,.4],ambient:.52,power:.84,density:.012,exposure:1.03},
 dusk:{label:'Crépuscule',top:[.14,.20,.43],horizon:[.82,.38,.26],fog:[.43,.30,.39],key:[1,.64,.34],fill:[.47,.52,.86],rim:[1,.41,.22],dir:[-.8,.29,.45],ambient:.37,power:.85,density:.025,exposure:1.04},
 night:{label:'Nuit bleue',top:[.035,.059,.13],horizon:[.16,.24,.35],fog:[.12,.19,.28],key:[.65,.80,1],fill:[.42,.51,.73],rim:[.92,.71,.43],dir:[-.45,.65,.52],ambient:.25,power:.72,density:.025,exposure:1.15},
 amber:{label:'Intérieur ambré',top:[.12,.095,.075],horizon:[.33,.24,.16],fog:[.24,.19,.15],key:[1,.77,.48],fill:[.66,.62,.56],rim:[1,.62,.27],dir:[-.45,.82,.3],ambient:.38,power:.9,density:.012,exposure:1.08},
 cold:{label:'Éclairage froid',top:[.075,.13,.20],horizon:[.32,.42,.49],fog:[.22,.30,.36],key:[.71,.88,1],fill:[.55,.65,.72],rim:[.65,.85,1],dir:[-.35,.84,.42],ambient:.42,power:.88,density:.016,exposure:1.04},
 cavern:{label:'Clair-obscur des galeries',top:[.035,.046,.09],horizon:[.18,.19,.24],fog:[.13,.14,.19],key:[.95,.65,.35],fill:[.42,.55,.69],rim:[.59,.76,1],dir:[-.67,.52,.53],ambient:.26,power:.84,density:.038,exposure:1.12},
 archive:{label:'Mémoire sépia',top:[.20,.18,.16],horizon:[.56,.48,.36],fog:[.43,.37,.31],key:[.94,.83,.62],fill:[.72,.70,.63],rim:[.90,.73,.47],dir:[-.45,.75,.48],ambient:.43,power:.72,density:.027,exposure:1.02},
 dream:{label:'Lumière onirique',top:[.22,.20,.40],horizon:[.69,.55,.76],fog:[.50,.43,.63],key:[.95,.81,1],fill:[.54,.67,.95],rim:[.77,.57,1],dir:[-.6,.75,.30],ambient:.50,power:.72,density:.05,exposure:1.05},
 tribunal:{label:'Lumière d’audience',top:[.15,.18,.21],horizon:[.43,.43,.40],fog:[.34,.35,.34],key:[1,.91,.77],fill:[.69,.76,.83],rim:[.96,.84,.58],dir:[-.28,.88,.36],ambient:.47,power:.74,density:.009,exposure:1.02}
}).map(([k,v])=>[k,frozen(v)])));
export const FILM_FRAMINGS=Object.freeze(['wide','intimate','discovery','ensemble','solemn']);
export const FILM_EXPRESSIONS=Object.freeze(['calm','hope','concern','grief','resolve','wonder','question','relief']);
export const FILM_PACES=Object.freeze(['gentle','standard','brisk']);
const lightingNames=new Set(Object.keys(LIGHTING_PRESETS)),framingNames=new Set(FILM_FRAMINGS),expressionNames=new Set(FILM_EXPRESSIONS),paceNames=new Set(FILM_PACES);
const isText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
export function validateFilmDirection(direction,lineCount){
 if(direction===undefined)return undefined;
 if(!direction||typeof direction!=='object'||Array.isArray(direction)||Object.keys(direction).some(k=>!['lighting','framing','expression','pace','lineExpressions','note'].includes(k))||!lightingNames.has(direction.lighting)||!framingNames.has(direction.framing)||!expressionNames.has(direction.expression)||!paceNames.has(direction.pace)||!isText(direction.note,180)||!Array.isArray(direction.lineExpressions)||direction.lineExpressions.length!==lineCount||!direction.lineExpressions.every(e=>expressionNames.has(e)))throw Error('Direction cinématographique invalide');
 return Object.freeze({...direction,lineExpressions:Object.freeze([...direction.lineExpressions])});
}
export function filmDirection(stage,loc){
 if(stage.direction)return stage.direction;
 const type=loc?.archetype,kind=stage.transition.kind;
 const lighting=kind==='dream'?'dream':kind==='archive'?'archive':type==='cave'?'cavern':type==='court'?'tribunal':type==='garden'||type==='street'||type==='mountain'?'day':type==='coast'||type==='desert'?'dawn':['lab','airport','transit','medical','office','civic'].includes(type)?'cold':'amber';
 const expression=kind==='dream'?'wonder':kind==='memory'?'concern':kind==='epilogue'?'hope':'calm';
 return frozen({lighting,framing:kind==='travel'?'wide':kind==='archive'?'solemn':'intimate',expression,pace:'standard',lineExpressions:stage.dialogue.map(()=>expression),note:'Plans d’établissement et dialogue.'});
}
const camera=(eye,target,fov)=>({x:eye[0],y:eye[1],z:eye[2],yaw:Math.atan2(target[0]-eye[0],-(target[2]-eye[2])),pitch:Math.atan2(target[1]-eye[1],Math.max(.001,Math.hypot(target[0]-eye[0],target[2]-eye[2]))),fov});
export function playerFilmCamera(player){return {...player,y:1.63,fov:.90}}
const xz=p=>[p[0],p[2]];
function safeShot(scene,from,to,lookFrom,lookTo){
 if(!segmentWalkable(scene,xz(from),xz(to),.22))return false;
 for(const t of [0,.25,.5,.75,1]){const e=mix(from,to,t),a=mix(lookFrom,lookTo,t);if(!isWalkable(scene,e[0],e[2],.22)||!segmentWalkable(scene,xz(e),xz(a),.12))return false}
 return true;
}
export function buildOpeningFilm(scene,stage,direction){
 const spawn=scene.spawn,eye=[spawn[0],1.63,spawn[1]],actor=stage.npcs[0].path[0],target=[actor[0],1.40,actor[1]];
 const observation=scene.points.find(p=>p.id==='observation')?.position||[0,-9];
 const pacing=direction.pace==='gentle'?1.25:direction.pace==='brisk'?.8:1;
 const shots=[];
 function add(label,from,to,a,b,fov,duration){
  if(!safeShot(scene,from,to,a,b))return false;
  shots.push(Object.freeze({label,from:Object.freeze(from),to:Object.freeze(to),a:Object.freeze(a),b:Object.freeze(b),fov,duration:duration*pacing}));return true;
 }
 // Camera endpoints lie inside the authored walking corridor; no player state changes.
 const focus=[0,1.15,0],front=[0,2.1,11.8],drift=[.42,1.92,9.3];
 const wide=direction.framing==='wide'||direction.framing==='ensemble';
 add('Plan d’établissement',front,drift,focus,wide?[0,1.65,-4]:target,wide?1.06:.92,2.3);
 if(direction.framing==='discovery'){
  add('Plan du repère',[.15,1.9,-4.1],[-.25,1.6,-6.2],[observation[0],.28,observation[1]],[observation[0],.28,observation[1]],.78,2.1);
 }else{
  const side=direction.framing==='ensemble'?-1:1;
  add(direction.framing==='solemn'?'Plan fixe de l’interlocuteur':direction.framing==='ensemble'?'Plan de rencontre':'Portrait de l’interlocuteur',
   [actor[0]+side*.12,1.67,actor[1]+(direction.framing==='ensemble'?3.4:2.6)],[actor[0]+side*.42,1.56,actor[1]+(direction.framing==='ensemble'?2.9:1.9)],target,target,direction.framing==='ensemble'?.82:.59,2.4);
 }
 const forward=[eye[0]+Math.sin(spawn[2])*4,1.63,eye[2]-Math.cos(spawn[2])*4];
 if(!add('Retour au joueur',[eye[0],1.63,eye[2]-.9],eye,forward,forward,.90,1.5)){
  // Always keep a stationary, valid player viewpoint if an unusual private set is imported.
  const finalForward=[eye[0]+Math.sin(spawn[2])*.4,1.63,eye[2]-Math.cos(spawn[2])*.4];
  add('Retour au joueur',eye,eye,finalForward,finalForward,.90,1);
 }
 return Object.freeze({shots:Object.freeze(shots),duration:shots.reduce((n,s)=>n+s.duration,0)});
}
export function sampleOpeningFilm(film,seconds){
 if(!film?.shots.length||seconds>=film.duration)return null;
 let t=Math.max(0,Number.isFinite(seconds)?seconds:0),i=0;
 while(i<film.shots.length-1&&t>=film.shots[i].duration)t-=film.shots[i++].duration;
 const s=film.shots[i],f=clamp(t/s.duration,0,1),k=smooth(f);
 const fadeIn=1-smooth(t/.32),fadeOut=i===film.shots.length-1?0:1-smooth((s.duration-t)/.32);
 return {camera:camera(mix(s.from,s.to,k),mix(s.a,s.b,k),s.fov),label:s.label,shotIndex:i+1,totalShots:film.shots.length,fade:Math.max(fadeIn,fadeOut)};
}
export function dialogueFilmCamera(pack,state,storyStage,direction,t=0,reduced=false){
 if(state.mode!=='dialogue'||reduced)return playerFilmCamera(state.player);
 const stage=currentStage(pack,state),scene=pack.scenes[stage.set],speaker=storyStage.dialogue[state.dialogueIndex]?.speaker;
 const actor=stage.npcs.find(n=>n.character===speaker)||stage.npcs[0],p=npcPose(actor,state.elapsed),h=pack.characters[actor.character].height;
 const target=[p.x,h*.81,p.z];
 const distance=direction.framing==='ensemble'?2.65:direction.framing==='intimate'||direction.framing==='solemn'?1.85:2.15;
 const candidates=[[.35,distance],[-.45,distance],[0,distance+.25],[.45,-distance],[-.50,-distance-.15]];
 const drift=Math.sin(t*.36)*.055;
 for(const [x,z] of candidates){const eye=[p.x+x+drift,h*.85+.12,p.z+z];if(safeShot(scene,eye,eye,target,target))return camera(eye,target,direction.framing==='ensemble'?.72:.58)}
 return playerFilmCamera(state.player);
}
/** Independent performance clock: lips and blinks animate even while core dialogue freezes movement. */
export function directedActorPose(pack,state,npc,storyStage,direction,view,seconds,opening=false,reduced=false){
 const stage=currentStage(pack,state),base=npcPose(npc,state.elapsed,reduced),speaking=state.mode==='dialogue'&&storyStage.dialogue[state.dialogueIndex]?.speaker===npc.character;
 const line=direction.lineExpressions[state.dialogueIndex]||direction.expression;
 const expression=speaking?line:state.mode==='dialogue'?'calm':direction.expression;
 const actorIndex=stage.npcs.indexOf(npc),target=state.mode==='dialogue'&&!speaking?stage.npcs.find(n=>n.character===storyStage.dialogue[state.dialogueIndex]?.speaker):null;
 const look=target?npcPose(target,state.elapsed,reduced):view;
 let heading=base.heading;
 if(!base.walking||state.mode==='dialogue'||opening)heading=Math.atan2(look.x-base.x,-(look.z-base.z));
 const t=reduced?0:Math.max(0,seconds),phase=t*5.7+actorIndex*.86;
 const blinkPhase=(t+actorIndex*1.67)%4.7,blink=reduced?0:Math.max(0,1-Math.abs(blinkPhase-.17)/.17);
 const mouth=speaking&&!reduced?.12+.67*Math.abs(Math.sin(t*7.7)*Math.sin(t*3.1+.4)):0;
 const emph=speaking&&!reduced?Math.max(0,Math.sin(t*2.35+.3))*(expression==='resolve'||expression==='hope'?.72:.44):0;
 return {...base,heading,expression,phase:base.walking?base.phase:phase,speaking,blink,mouth,gesture:emph,breath:reduced?0:.008*Math.sin(t*1.8+actorIndex),headPitch:reduced?0:(expression==='grief'?-.09:expression==='wonder'?.065:0)+(speaking?.035*Math.sin(t*2.6):0)};
}
