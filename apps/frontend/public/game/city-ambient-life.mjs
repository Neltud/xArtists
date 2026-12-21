// Original, deterministic social encounters. Pure local simulation: no network or LLM.
import {gardenSites,blocked} from './city-map.mjs';

const activities=[
 ['Conversation','talk','Écouter','listen'],
 ['Esquisse collaborative','sketch','Examiner le croquis','listen'],
 ['Observation des oiseaux','observe','Partager une observation','talk'],
 ['Échange d’idées','talk','Consulter le carnet','sketch']
];
const names=['Nila','Solan','Iris','Yun','Mara','Ari','Noé','Zia','Sacha','Aya','Rayan','Lune','Elio','Mina'];
const skins=[[.64,.42,.29],[.86,.67,.53],[.38,.235,.17],[.75,.54,.39],[.49,.31,.23]];
const clothes=[[.31,.48,.54],[.73,.45,.24],[.24,.32,.49],[.48,.29,.45],[.42,.51,.29]];
const anchors=[
 {x:4,z:-8},...gardenSites.map(g=>({x:g.x-2,z:g.z-g.sign*4.5}))
];
export const mysteryName='L’Archiviste des Brumes';
const mysteryAt={x:-4,z:-9};
const mysteryWalkable=!blocked(mysteryAt.x,mysteryAt.z,.65);
const socialSites=anchors.map((anchor,i)=>({i,a:{x:anchor.x-.72,z:anchor.z},b:{x:anchor.x+.72,z:anchor.z}}))
 .filter(({a,b})=>!blocked(a.x,a.z,.65)&&!blocked(b.x,b.z,.65));
const mysteryClues=[
 {destination:'lab',text:'Les oiseaux évitent parfois une lumière que tu ne vois pas. Le laboratoire contient un indice. Observe, ne touche à rien.'},
 {destination:'museum',text:'Chaque œuvre garde une trace de son passage. Cherche les salles du musée : une mémoire y attend ton regard.'},
 {destination:'collective-gallery',text:'Les secrets d’une ville ne sont pas dans ses machines, mais dans ses rencontres. La Galerie collective pourrait t’éclairer.'}
];
export function ambientResidents(seconds){
 const t=Number.isFinite(seconds)?seconds:0,people=[];
 for(const {i,a,b} of socialSites){
  const phase=((t+i*7)%48+48)%48,activity=activities[Math.floor(phase/12)],swap=phase%12>=6;
  for(const [j,p] of [a,b].entries()){
   const k=i*2+j,partner=j===0?b:a,role=swap?1-j:j,act=role*2;
   people.push({...p,id:'social-'+k,name:names[k],partner:'social-'+(i*2+1-j),facing:Math.atan2(partner.x-p.x,partner.z-p.z),
    color:clothes[k%clothes.length],skin:skins[k%skins.length],phase:k*1.73,style:['visitor','curator','architect'][k%3],
    moving:false,speed:0,activity:activity[act],gesture:activity[act+1],social:true,destination:gardenSites[Math.max(0,i-1)].service});
  }
 }
 if(mysteryWalkable){
  people.push({...mysteryAt,id:'mystery-archivist',name:mysteryName,phase:29.1,facing:.3+Math.sin(t*.16)*.45,
   color:[.20,.24,.30],skin:[.64,.48,.38],style:'mystery',moving:false,speed:0,activity:'Observe la ville',gesture:'observe',mystery:true,destination:'lab'});
 }
 return people;
}

// A bounded, private local memory; no free-text collection or external prompts.
export function readMysteryMemory(raw){
 try{const parsed=JSON.parse(raw);return {encounters:Math.max(0,Math.min(999,Math.floor(Number(parsed?.encounters)||0)))}}catch{return {encounters:0}}
}
export function residentResponse(citizen,progress,memory,hour){
 if(citizen.mystery){
  const count=readMysteryMemory(JSON.stringify(memory)).encounters;
  const visited=Array.isArray(progress?.visited)?progress.visited:[];
  const pending=mysteryClues.filter(clue=>!visited.includes(clue.destination));
  const clue=pending.length?pending[count%pending.length]:null;
  const opening=count===0?'Tu m’as enfin remarqué. ':hour<6||hour>=18?'La nuit révèle les détails oubliés. ':'Nous nous retrouvons. ';
  return {role:mysteryName,text:opening+(clue?.text||'Tu as relié trois fragments de la ville. Continue d’observer : les habitants inventent chaque jour de nouvelles histoires.'),destination:clue?.destination||null,memory:{encounters:Math.min(999,count+1)}};
 }
 if(citizen.social){
  const text={talk:'Nous échangeons sur les idées du quartier. Chacun a une histoire à partager.',listen:'J’écoute mon partenaire : on ne crée jamais vraiment seul.',sketch:'Je prépare un croquis inspiré de la ville et de ses habitants.',observe:'Regarde les oiseaux au-dessus du jardin. Leur ballet change avec l’heure.'};
  return {role:citizen.name,text:text[citizen.gesture]||text.talk,destination:citizen.destination,memory};
 }
 return null;
}
