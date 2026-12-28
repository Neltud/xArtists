import {GIZA_OBJECTIVES} from './education-data.mjs';
// Independent, session-only educational progress. No XP, persistence,
// wallet, transaction or camera authority.
export function createGizaEducation(){let active=false,index=0,inspected=false,feedback='idle';const completed=new Set();let done=false;
 const snapshot=()=>Object.freeze({active,index,total:GIZA_OBJECTIVES.length,objective:GIZA_OBJECTIVES[index],inspected,feedback,completed:Object.freeze([...completed]),done});
 return Object.freeze({snapshot,
  start(){if(done){index=0;inspected=false;completed.clear();done=false;}active=true;feedback=completed.has(GIZA_OBJECTIVES[index].id)?'correct':inspected?'inspected':'ready';return snapshot()},
  exit(){active=false;feedback='idle';return snapshot()},
  inspect(target){if(!active||done)return snapshot();const o=GIZA_OBJECTIVES[index];if(!o.targets.includes(target)){feedback='other';return snapshot()}inspected=true;feedback='inspected';return snapshot()},
  answer(choice){if(!active||done||!inspected||!Number.isInteger(choice)||choice<0||choice>2)return snapshot();const o=GIZA_OBJECTIVES[index];if(completed.has(o.id))return snapshot();if(choice===o.correct){completed.add(o.id);feedback='correct'}else feedback='retry';return snapshot()},
  next(){if(!active||done||!completed.has(GIZA_OBJECTIVES[index].id))return snapshot();if(index===GIZA_OBJECTIVES.length-1){done=true;feedback='complete';return snapshot()}index++;inspected=false;feedback='ready';return snapshot()}
 });
}
