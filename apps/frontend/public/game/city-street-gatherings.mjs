import {personality} from './city-social.mjs';
// Local, deterministic street programming. Sources are original authored scenes.
const site=(id,x,z,title,destination,names)=>Object.freeze({id,x,z,title,destination,names:Object.freeze(names)});
export const streetGatherings=Object.freeze([
 site('light-court',-11,-8,'Parvis des lanternes','lab',['Camille','Imani','Sacha']),
 site('studio-court',-46,-9,'Cercle des croquis','studio',['Nora','Émile','Léonie']),
 site('finance-court',45,9,'Salon du boulevard','dao',['Idriss','Lou','Gabriel']),
 site('civic-court',112,-10,'Halte des voyageurs','account',['Mina','Nassim','Cléo'])
]);
const residents=[
 {color:[.69,.32,.18],skin:[.73,.51,.36],style:'curator'},
 {color:[.24,.47,.44],skin:[.46,.29,.21],style:'visitor'},
 {color:[.40,.33,.62],skin:[.88,.69,.56],style:'architect'}
];
const speakers=new Map(streetGatherings.map(s=>[s,s.names.map((_,i)=>personality('gather-'+s.id+'-'+i))]));
const RADIUS=1.04,ring=2.23,TAU=Math.PI*2;
const wrap=t=>((t%48)+48)%48;
export function streetGatheringBlocked(x,z,r){
 return streetGatherings.some(s=>(x-s.x)**2+(z-s.z)**2<(RADIUS+r)**2);
}
export function gatheringResidents(time,blocked){
 const clock=Number.isFinite(time)?time:0,result=[];
 for(const [index,s] of streetGatherings.entries()){
  const phase=wrap(clock+index*8);
  const slot=Math.floor(phase/12);
  for(let i=0;i<3;i++){
   // Small arrivals around the ring, without walking through its planter or
   // another person's authored slot. Position, talk and car sweeps share it.
   const u=wrap(phase+i*1.6+.6*speakers.get(s)[i].energy),t=Math.max(0,Math.min(1,(u-36)/7));
   const progress=t*t*(3-2*t);
   const shift=.33*Math.sin(progress*Math.PI);
   const direction=.38+index*.17+i*TAU/3+shift;
   const x=s.x+Math.cos(direction)*ring,z=s.z+Math.sin(direction)*ring;
   if(blocked(x,z,.65))continue;
   const moving=t>0&&t<1,lead=(slot%3)===i;
   const gesture=moving?'none':lead?['talk','sketch','observe','talk'][slot]:speakers.get(s)[i].curiosity>.7?'observe':'listen';
   const turn=progress<.5?1:-1;
   const face=moving?Math.atan2(-Math.sin(direction)*turn,-Math.cos(direction)*turn):Math.atan2(s.x-x,s.z-z);
   result.push({...residents[i],id:'gather-'+s.id+'-'+i,name:s.names[i],gathering:s,phase:i*2.7+index,
    x,z,facing:face,moving,speed:moving?.19:0,gesture,activity:moving?'Rejoint le groupe':
     ['Échange au parvis','Carnet ouvert','Observe les détails','Raconte la ville'][slot],destination:s.destination});
  }
 }
 return result;
}
export function streetGatheringDialogue(p){
 if(!p?.gathering)return null;
 const s=p.gathering;
 const text={sketch:'On dessine les détails qu’on ne remarque pas en passant trop vite.',
  observe:'Regarde au-dessus des vitrines : la lumière change chaque façade.',
  talk:'On retrouve les voisins ici avant de continuer la visite.',
  listen:'Prends un moment avec nous. Le quartier se découvre aussi en écoutant.',
  none:'Je rejoins le groupe près du petit jardin.'};
 return {role:p.name+' · '+s.title,text:text[p.gesture]||text.talk,destination:s.destination};
}
export function addStreetGatherings(m,mat){
 const brick=mat([.37,.19,.125],'stone'),tread=mat([.55,.37,.25],'paving');
 const bronze=mat([.73,.51,.27],'metal'),lamp=mat([.99,.64,.29],'light');
 const warmPavers=mat([.35,.27,.25],'paving'),soil=mat([.20,.12,.08],'stone');
 const leafColors=[[.25,.43,.24],[.31,.48,.26],[.44,.50,.23]];
 for(const s of streetGatherings){
  m.prism(s.x,.018,s.z,2.77,.013,warmPavers,18);
  m.prism(s.x,.036,s.z,1.04,.36,brick,14,.91);
  m.prism(s.x,.39,s.z,.95,.065,tread,14,.935);
  m.prism(s.x,.46,s.z,.79,.018,soil,12);
  for(let i=0;i<5;i++){
   const a=i*TAU/5;
   m.prism(s.x+Math.cos(a)*.38,.47,s.z+Math.sin(a)*.38,.24,.31,leafColors[i%3],6,.12);
  }
  // Slim illuminated slats remain wholly inside the collision ring.
  for(const a of [-.9,.9,Math.PI]){
   const x=s.x+Math.cos(a)*.69,z=s.z+Math.sin(a)*.69;
   m.prism(x,.36,z,.067,.65,bronze,6);
   m.prism(x,.98,z,.097,.135,lamp,6,.086);
   m.prism(x,1.115,z,.105,.032,bronze,6,.079);
  }
 }
}
