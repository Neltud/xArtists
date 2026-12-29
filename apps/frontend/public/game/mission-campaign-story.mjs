/** Private story overlay. Only generic schema and compilation; no narrative embedded. */
import {parseLocationManifest,buildLocationCampaign,MAX_MANIFEST_BYTES} from './mission-campaign-location-atlas.mjs';
import {validateCampaign,isWalkable,segmentWalkable,currentTask,currentStage,taskTarget,interactCampaign,continueDialogue,answerCampaignChoice,advanceStage,skipCinematic} from './mission-campaign-core.mjs';

import {validateFilmDirection} from './mission-campaign-director.mjs';

import {validateCharacterAppearance,ACCENT_COLORS} from './mission-campaign-character-design.mjs';

export const STORY_SCHEMA='xartists.private-story.v1';
export const MAX_STORY_BYTES=512*1024;
const ID=/^[a-z0-9][a-z0-9-]{0,69}$/;
const kinds=new Set(['cut','memory','return','travel','dream','archive','epilogue']);
const taskKinds=new Set(['inspect','collect','choice']);
const styles=new Set(['short','long','cap']);
const validId=s=>typeof s==='string'&&ID.test(s);
const str=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\u0000-\u001f\u007f]/.test(s);
const need=(v,why)=>{if(!v)throw Error(why)};
function keys(o,allowed){need(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k)),'Champs narratifs invalides')}
const palette=[
 [[.73,.54,.39],[.17,.29,.34],[.10,.14,.20],[.18,.13,.10],[.87,.69,.32]],
 [[.57,.36,.25],[.37,.19,.26],[.14,.20,.25],[.12,.09,.07],[.67,.82,.77]],
 [[.85,.66,.48],[.18,.35,.27],[.22,.25,.30],[.32,.19,.12],[.90,.73,.43]],
 [[.65,.43,.30],[.21,.26,.45],[.12,.17,.24],[.14,.12,.10],[.65,.78,.91]],
 [[.91,.73,.55],[.45,.36,.21],[.21,.23,.27],[.39,.23,.13],[.80,.87,.71]],
 [[.41,.26,.19],[.31,.43,.47],[.14,.17,.20],[.10,.08,.07],[.91,.62,.38]],
 [[.79,.59,.45],[.45,.47,.49],[.15,.20,.25],[.43,.39,.33],[.92,.88,.72]]
];
export function parseStoryManifest(raw){
 need(typeof raw==='string'&&new TextEncoder().encode(raw).length<=MAX_STORY_BYTES,'Fichier narratif trop volumineux');
 let p;try{p=JSON.parse(raw)}catch{throw Error('JSON narratif invalide')}
 keys(p,['schema','id','title','atlas','characters','stages']);
 need(p.schema===STORY_SCHEMA&&validId(p.id)&&str(p.title,140),'Schéma narratif invalide');
 const serialized=JSON.stringify(p.atlas);need(new TextEncoder().encode(serialized||'').length<=MAX_MANIFEST_BYTES,'Atlas trop volumineux');
 const atlas=parseLocationManifest(serialized),locs=new Set(atlas.locations.map(l=>l.id));
 need(Array.isArray(p.characters)&&p.characters.length>0&&p.characters.length<=80,'Personnages invalides');
 const chars=new Set(),characters=p.characters.map(c=>{
  keys(c,['id','name','palette','style','height','appearance']);
  need(validId(c.id)&&!chars.has(c.id)&&str(c.name,80)&&Number.isInteger(c.palette)&&c.palette>=0&&c.palette<palette.length&&styles.has(c.style)&&typeof c.height==='number'&&Number.isFinite(c.height)&&c.height>=1.2&&c.height<=2.1,'Personnage invalide ou dupliqué');
  const appearance=validateCharacterAppearance(c.appearance);chars.add(c.id);return Object.freeze({...c,...(appearance?{appearance}:{})});
 });
 need(Array.isArray(p.stages)&&p.stages.length>0&&p.stages.length<=150,'Étapes invalides');
 const ids=new Set(),covered=new Set();
 const stages=p.stages.map(s=>{
  keys(s,['id','chapter','location','title','period','transition','intro','cast','dialogue','mission','direction']);
  need(validId(s.id)&&!ids.has(s.id)&&locs.has(s.location)&&str(s.chapter,64)&&str(s.title,140)&&str(s.period,80)&&str(s.intro,500),'Étape invalide ou dupliquée');
  ids.add(s.id);covered.add(s.location);
  keys(s.transition,['kind','label']);need(kinds.has(s.transition.kind)&&str(s.transition.label,180),'Transition invalide');
  need(Array.isArray(s.cast)&&s.cast.length>0&&s.cast.length<=3&&new Set(s.cast).size===s.cast.length&&s.cast.every(c=>chars.has(c)),'Distribution invalide');
  need(Array.isArray(s.dialogue)&&s.dialogue.length>=2&&s.dialogue.length<=8,'Dialogue invalide');
  const dialogue=s.dialogue.map(l=>{keys(l,['speaker','text']);need((s.cast.includes(l.speaker)||l.speaker==='player')&&str(l.text,500),'Réplique invalide');return Object.freeze({...l})});
  need(dialogue.some(l=>l.speaker===s.cast[0]),'PNJ principal sans réplique');
  const direction=validateFilmDirection(s.direction,dialogue.length);
  keys(s.mission,['kind','label','note','question','options','correct','feedback']);
  const m=s.mission;need(taskKinds.has(m.kind)&&str(m.label,160)&&str(m.note,500),'Mission invalide');
  if(m.kind==='choice')need(str(m.question,240)&&Array.isArray(m.options)&&m.options.length>=2&&m.options.length<=4&&new Set(m.options).size===m.options.length&&m.options.every(o=>str(o,160))&&Number.isInteger(m.correct)&&m.correct>=0&&m.correct<m.options.length&&str(m.feedback,200),'Choix invalide');
  else need(['question','options','correct','feedback'].every(k=>m[k]===undefined),'Choix inattendu');
  return Object.freeze({...s,...(direction?{direction}:{}),transition:Object.freeze({...s.transition}),cast:Object.freeze([...s.cast]),dialogue:Object.freeze(dialogue),mission:Object.freeze({...m,...(m.options?{options:Object.freeze([...m.options])}:{})})});
 });
 need(covered.size===locs.size,'Chaque lieu doit figurer dans le parcours');
 return Object.freeze({schema:STORY_SCHEMA,id:p.id,title:p.title,atlas,characters:Object.freeze(characters),stages:Object.freeze(stages)});
}
export function buildStoryCampaign(story){
 const visits=buildLocationCampaign(story.atlas),scenes=visits.scenes;
 const characters=Object.fromEntries(story.characters.map(c=>{const [skin,shirt,pants,hair,accent]=palette[c.palette];return [c.id,{name:c.name,height:c.height,style:c.style,skin,shirt,pants,hair,accent:c.appearance?ACCENT_COLORS[c.appearance.accent]:accent,...(c.appearance?{appearance:c.appearance}:{})}]}));
 const stages=story.stages.map(s=>{
  const scene=scenes[s.location];
  const positions=[[1.15,5],[-1.4,1.3],[1.35,-3]];
  const npcs=s.cast.map((character,i)=>{
   const a=positions[i],b=[a[0],a[1]-1.2];
   need(isWalkable(scene,a[0],a[1],.26)&&segmentWalkable(scene,[0,12],a,.26),'Rencontre inaccessible');
   const path=i===0||!segmentWalkable(scene,a,b,.26)?[a]:[a,b];
   return {id:'actor-'+i,character,path,speed:path.length===1?0:.55};
  });
  const task=s.mission,mission={id:'mission',kind:task.kind,point:'observation',radius:1.55,label:task.label,result:task.note};
  if(task.kind==='collect')mission.evidence={title:s.title,note:task.note};
  if(task.kind==='choice')Object.assign(mission,{question:task.question,options:task.options,correct:task.correct,feedback:task.feedback});
  return {id:s.id,set:s.location,title:s.title,intro:s.intro,npcs,tasks:[
   {id:'encounter',kind:'talk',npc:'actor-0',radius:1.8,label:'Parler à '+characters[s.cast[0]].name,result:'Dialogue terminé. Rejoignez le repère doré.',dialogue:s.dialogue.map(l=>({speaker:l.speaker==='player'?'Vous':characters[l.speaker].name,text:l.text}))},mission
  ]};
 });
 return validateCampaign({schema:3,id:story.id,revision:'private-story-v1',scenes,materials:visits.materials,characters,missions:[{id:'story',title:story.title,stages}]});
}
/** Explicit accessible reading mode: bypass movement only, never dialogue/choice ordering. */
export function readStoryAction(pack,state){
 if(state.mode==='dialogue')return continueDialogue(pack,state);
 if(state.mode!=='play')return state;
 const t=taskTarget(pack,state,{reducedMotion:true});
 if(!t||!isWalkable(pack.scenes[currentStage(pack,state).set],t.x,t.z))return state;
 return interactCampaign(pack,{...state,player:{...state.player,x:t.x,z:t.z}},{reducedMotion:true});
}
export function storyJournal(story,state){
 const ids=new Set(state.cleared);
 return story.stages.filter(s=>ids.has(s.id)).map(s=>({id:s.id,chapter:s.chapter,title:s.title,note:s.mission.note}));
}
export function nextStoryStage(pack,state){return skipCinematic(advanceStage(pack,state))}
