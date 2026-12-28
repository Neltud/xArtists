// Read-only reusable guided visit state. No timer, camera or network authority.
// A renderer may frame a step only in response to an explicit command result.
const xyz=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const clean=(value,max=1200)=>typeof value==='string'?value.slice(0,max):'';
export const GUIDE_PROFILES=Object.freeze([
 Object.freeze({id:'archaeology',name:'Guide archéologie',assignment:'pending',focus:'Mesures, vestiges et limites des sources.'}),
 Object.freeze({id:'architecture',name:'Guide architecture',assignment:'pending',focus:'Volumes, échelle et matériaux.'}),
 Object.freeze({id:'cinema',name:'Guide cinéma',assignment:'pending',focus:'Cadrages, continuité et préparation du film.'})
]);
export function createGuidedVisit(spec){
 if(!spec||typeof spec.id!=='string'||!Array.isArray(spec.steps)||!spec.steps.length||spec.steps.length>40)throw new Error('Invalid visit');
 const ids=new Set();for(const step of spec.steps){if(!step||typeof step.id!=='string'||ids.has(step.id)||typeof step.title!=='string'||typeof step.fact!=='string'||typeof step.source!=='string'||!/^[A-Za-z0-9._/-]+(?:#[\p{L}\p{N}-]+)?$/u.test(step.source)||step.source.startsWith('/')||typeof step.shot!=='string'||!xyz(step.camera)||!xyz(step.target))throw new Error('Invalid step');ids.add(step.id)}
 let phase='idle',index=0,guide=GUIDE_PROFILES[0].id;const scripts=new Map(spec.steps.map(s=>[s.id,{caption:'',dialogue:''}]));
 const snapshot=()=>Object.freeze({phase,index,total:spec.steps.length,guide,guideProfile:GUIDE_PROFILES.find(g=>g.id===guide),step:spec.steps[index],script:Object.freeze({...scripts.get(spec.steps[index].id)}),canBack:index>0,canNext:index<spec.steps.length-1});
 const command=kind=>Object.freeze({command:kind,state:snapshot()});
 return Object.freeze({snapshot,
  selectGuide(id){if(GUIDE_PROFILES.some(g=>g.id===id))guide=id;return command('none')},
  start(){phase='guided';index=0;return command('frame')},
  next(){if(phase!=='guided')return command('none');if(index===spec.steps.length-1){phase='complete';return command('none')}index++;return command('frame')},
  previous(){if(phase!=='guided'||index===0)return command('none');index--;return command('frame')},
  freeWalk(){if(phase==='guided'){phase='free';return command('walk')}return command('none')},
  manualControl(){if(phase==='guided')phase='free';return command('none')},
  resume(){if(phase!=='free')return command('none');phase='guided';return command('frame')},
  exit(){phase='idle';return command('none')},
  setScript({caption,dialogue}={}){scripts.set(spec.steps[index].id,{caption:clean(caption,400),dialogue:clean(dialogue,2400)});return command('none')},
  storyboard(){return {version:1,site:spec.id,guide:{id:guide,assignment:'pending'},status:'draft-user-script-required',noVoiceGenerated:true,steps:spec.steps.map((s,i)=>({sequence:i+1,id:s.id,title:s.title,framing:s.shot,camera:[...s.camera],target:[...s.target],durationSeconds:null,source:s.source,fact:s.fact,caption:scripts.get(s.id).caption,dialogue:scripts.get(s.id).dialogue}))};}
 });
}
