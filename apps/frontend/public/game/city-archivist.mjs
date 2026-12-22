import {mysteryName,readMysteryMemory} from './city-ambient-life.mjs';
import {insideBlocked} from './city-life.mjs';

export const archivistName=mysteryName;
const stand=Object.freeze({x:1.75,z:8.45});
const radius=2.40;
const wrap=(v,p)=>((v%p)+p)%p;
export function museumArchivist(room,observer,seconds=0,reduced=false){
 if(room?.id!=='museum'||room.architecture!=='museum-corridor'||insideBlocked(room,stand.x,stand.z))return null;
 const close=observer&&[observer.x,observer.z].every(Number.isFinite)&&Math.hypot(observer.x-stand.x,observer.z-stand.z)<=radius;
 const facing=close&&!reduced?Math.atan2(observer.x-stand.x,observer.z-stand.z):-1;
 return {...stand,name:archivistName,closedDistance:radius,close:!!close,facing,seconds:reduced?1.8:seconds,activity:'Attend près de l’entrée'};
}

export function archivistExpression(seconds){
 const t=Number.isFinite(seconds)?seconds:0,walk=wrap(t,6.45);
 const pulse=center=>Math.max(0,1-Math.abs(center-walk)/.105);
 const blink=1-.93*Math.max(pulse(4.27),pulse(4.50)*.70);
 const talkPhase=.5+.5*Math.sin(t*1.6);
 return {blink,mouth:.0025+.0027*talkPhase,brow:Math.sin(t*1.35)*.0028,gaze:Math.sin(t*.74)*.0025};
}

export function archivistMuseumResponse(progress,memory){
 const count=readMysteryMemory(JSON.stringify(memory)).encounters;
 const looked=progress?.inspected?.some?.(id=>typeof id==='string'&&id.startsWith('museum'));
 const welcome=count===0?'Approche. La lumière dit où regarder, pas ce qu’il faut voir.':
  looked?'Tu as pris le temps de regarder. Les détails deviennent des indices quand on les relie.':
  'Te revoilà. Approche-toi d’un cartel dans la galerie : le musée se lit de près.';
 const text=count===0?welcome+' Commence par la galerie 01.':welcome;
 return {role:archivistName,text,destination:null,memory:{encounters:Math.min(999,count+1)}};
}
