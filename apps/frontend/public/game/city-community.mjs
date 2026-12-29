import {household,interior} from './city-households.mjs';
import {personality} from './city-social.mjs';

const jobs=['Reliure','Illustration','Scénographie','Médiation culturelle','Photographie','Céramique','Édition','Restauration d’art'];
const events=['Marché de croquis','Atelier partagé','Préparation d’exposition','Collecte de fournitures'];
const pair=(a,b)=>[a,b].sort().join('/');
const clamp=n=>Math.min(10,Math.max(-10,n));
export const relation=n=>n>=3?'Amitié':n<=-3?'Rivalité':'Connaissance';
const prefix='xa.community.v1.';
const commuter=id=>/^citizen-(?:[0-9]|1[0-4])$/.test(id);

export function shift(traits,hour){
 const start=7+Math.floor(traits.energy*4),end=start+8;
 return {start,end,duty:hour>=start&&hour<end};
}

export function occupation(p,hour,venues){
 const traits=p.traits??personality(p.id);
 const work=venues.find(v=>v.id===(p.work||p.place||p.destination))||
  venues.find(v=>v.id==='museum');
 const home=venues.find(v=>v.id===(household(p.id)?.place||p.home))||venues.filter(v=>v.group===work.group)[0]||work;
 const {start,end,duty}=shift(traits,hour);
 return {work,home,start,end,duty,job:jobs[Math.floor(traits.curiosity*jobs.length)],
  task:duty?'En service':hour>=22||hour<6?'Repos':'Temps libre'};
}

// Local fiction only. No account IDs, real currency, rewards or server state.
export function community(storage,now=Date.now){
 const fallback=new Map(),cases=new Map(),noticed=new Map();
 let persistent=!!storage,nextScan=0,lastTripCheck=-Infinity,away=null;
 function read(key){
  try{return JSON.parse((persistent?storage.getItem(prefix+key):fallback.get(key))||'null');}
  catch{return null;}
 }
 function save(key,value){
  const raw=JSON.stringify(value);
  fallback.set(key,raw);
  try{if(persistent)storage.setItem(prefix+key,raw);}catch{persistent=false;}
 }
 function score(key){
  const value=read(key);
  return Number.isInteger(value)?clamp(value):0;
 }
 const reputation=id=>score('rep/'+id);
 const bond=(a,b)=>score('pair/'+pair(a,b));
 function change(id,delta){save('rep/'+id,clamp(reputation(id)+delta));}
 function connect(a,b,delta){
  if(a===b)return;
  save('pair/'+pair(a,b),clamp(bond(a,b)+delta));
  for(const [x,y] of [[a,b],[b,a]])save('contact/'+x,y);
 }
 function contact(id){
  const other=read('contact/'+id);
  return typeof other==='string'?{id:other,value:bond(id,other)}:null;
 }
 function observe(people,t){
  if(t<nextScan)return;
  nextScan=t+.4;
  for(const [key,until] of noticed)if(until<=t)noticed.delete(key);
  for(const [id,c] of cases)if(c.until<=t)cases.delete(id);
  const actors=new Map(people.map(p=>[p.id,p]));
  for(const a of people){
   if(a.partner&&actors.get(a.partner)?.partner===a.id&&a.id<a.partner){
    const friendship=pair(a.id,a.partner);
    if(!noticed.has(friendship)){
     noticed.set(friendship,t+60);
     if(bond(a.id,a.partner)<3)connect(a.id,a.partner,1);
    }
   }
   const b=actors.get(a.interlocutor);
   if(!b||a.recoiling||b.recoiling||a.partner||b.partner)continue;
   const key=pair(a.id,b.id);
   if(noticed.has(key)||cases.has(a.id)||cases.has(b.id))continue;
   noticed.set(key,t+12);
   const dispute=[a.social,b.interlocutor===a.id&&b.social].some(m=>m==='protest'||m==='withdraw');
   if(!dispute){connect(a.id,b.id,1);continue;}
   const witnesses=people.filter(p=>p!==a&&p!==b&&!p.partner&&!p.recoiling&&!cases.has(p.id)
    &&Math.hypot(p.x-a.x,p.z-a.z)<4).slice(0,3);
   const mediator=witnesses.find(w=>(w.traits??personality(w.id)).empathy>.72);
   const members=[a.id,b.id,...witnesses.map(w=>w.id)];
   const incident={members,until:t+24,mediator:mediator?.id};
   connect(a.id,b.id,mediator?1:-2);
   for(const id of members)cases.set(id,incident);
  }
 }
 function gestures(people,t,hour){
  for(const p of people){
   if(p.moving||p.partner||p.gathering||p.recoiling||p.academyRole||p.interlocutor)continue;
   const c=cases.get(p.id);
   if(c&&c.until-t>19){
    p.gesture=p.id===c.mediator||(!c.mediator&&p.id===c.members[0])?'talk':'listen';
   }else if(p.localResident&&p.traits){
    const {duty}=shift(p.traits,hour);
    if(!duty&&p.gesture==='sketch')p.gesture='observe';
    if(duty&&p.traits.curiosity>.65&&p.gesture==='observe')p.gesture='sketch';
   }
  }
 }
 function intervene(id,peaceful){
  const incident=cases.get(id);
  if(!incident)return false;
  const [a,b]=incident.members;
  connect(a,b,peaceful?3:-2);
  for(const member of incident.members){
   cases.delete(member);change(member,peaceful?2:-2);
   for(const relative of household(member)?.members||[]){
    if(!incident.members.includes(relative.id))change(relative.id,peaceful?1:-1);
   }
  }
  return true;
 }
 function apartment(id,option){
  const family=household(id);
  if(!family)return null;
  const key='flat/'+family.unit,room=interior(family.unit,read(key));
  if(option==='color')room.color=(room.color+1)%4;
  if(option==='studio')room.studio=(room.studio+1)%3;
  if(option==='mirror')room.mirrored=!room.mirrored;
  if(option)save(key,room);
  return room;
 }
 function market(id,venue){
  const time=now(),slot=Math.floor(time/300000);
  const phase=slot%4,minute=Math.floor(time/60000)%5;
  const seed=personality(venue+'/'+slot);
  const state=read('market/'+venue);
  const sold=state?.slot===slot&&Number.isInteger(state.sold)?Math.max(0,Math.min(6,state.sold)):0;
  // Reconstruct supply and resident demand from the clock. A late visit
  // sees the same inventory as a tab left open, without background timers.
  const produced=minute>=3?[2,1,0,1][phase]:0;
  const demand=[1,2,3,2][phase];
  const customers=Math.min(4+produced-sold,Math.floor(minute*demand/4));
  const coins=read('coins');
  return {slot,sold,produced,customers,cycle:['Production','Ouverture','Affluence','Clôture'][phase],
   stock:4+produced-sold-customers,coins:Number.isSafeInteger(coins)&&coins>=0?coins:12,
   event:events[Math.floor(seed.energy*events.length)],
   price:Math.max(1,2+Math.floor(seed.curiosity*3)+sold+customers+[0,1,2,-1][phase]-Math.trunc(reputation(id)/4)),
   helped:state?.slot===slot&&state.helped===true};
 }
 function trade(id,venue,action,slot,quote){
  const m=market(id,venue);
  if(slot!==m.slot||action==='buy'&&quote!==undefined&&quote!==m.price)return false;
  const help=action==='help';
  if(help?m.helped:action!=='buy'||!m.stock||m.coins<m.price)return false;
  save('market/'+venue,{slot,sold:m.sold+(help?0:1),helped:m.helped||help});
  save('coins',m.coins+(help?3:-m.price));
  if(!help)save('prints',prints()+1);
  change(id,help?2:1);
  return true;
 }
 function prints(){const n=read('prints');return Number.isSafeInteger(n)&&n>=0?n:0;}
 function trip(){
  const v=read('trip'),t=now();
  return commuter(v?.id)&&Number.isInteger(v.site)&&v.site>=0&&v.site<22&&
   Number.isSafeInteger(v.end)&&v.end>t&&v.end<=t+300000?v:null;
 }
 function depart(id,site){
  if(!commuter(id)||!Number.isInteger(site)||site<0||site>=22||trip())return false;
  save('trip',{id,site,end:now()+300000});lastTripCheck=-Infinity;return true;
 }
 function homecoming(site,host){
  const v=trip();
  if(!v||v.site!==site)return false;
  if(host&&!read('visit/'+site)){
   connect(v.id,host,3);change(v.id,2);save('visit/'+site,true);
  }
  save('trip',null);lastTripCheck=-Infinity;return true;
 }
 function present(people,t){
  if(t-lastTripCheck>=.5||t<lastTripCheck){away=trip()?.id;lastTripCheck=t;}
  return away?people.filter(p=>p.id!==away):people;
 }
 return {apartment,reputation,bond,contact,observe,gestures,intervene,incident:id=>cases.get(id),market,trade,prints,
  trip,depart,homecoming,present,persistent:()=>persistent};
}
export function localCommunity(){
 let store;
 try{store=globalThis.localStorage;}catch{}
 return community(store);
}
