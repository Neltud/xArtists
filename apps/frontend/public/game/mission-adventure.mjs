import {parseStoryManifest,buildStoryCampaign,MAX_STORY_BYTES} from './mission-campaign-story.mjs';
import {npcPose,currentStage,encodeCheckpoint,decodeCheckpoint,isWalkable,segmentWalkable,validateCampaign} from './mission-campaign-core.mjs';

const requireValue=condition=>{if(!condition)throw Error('Campagne ou sauvegarde incompatible')};
const validText=s=>typeof s==='string'&&s.trim().length>0&&s.length<=200&&!/[\x00-\x1f]/.test(s);
const props=['key','tablet','frame','lamp','clock','bust','chalk','map','case','mic','book','letter','ring','crystal','bench','mirror','signal','tiles','fire','capsule','pillar','drawing','train','bed','keys','car','screen','files','globe','ticket','beacon','cup','radio','poster','meter','blanket','stars','antenna','desk','scale','witness','urn','seal','tear'];
const fields=(o,names)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>names.includes(k));
export function compileAdventure(raw){
 requireValue(typeof raw==='string'&&new TextEncoder().encode(raw).length<=MAX_STORY_BYTES);
 const doc=JSON.parse(raw),options=doc.adventure;
 delete doc.adventure;
 const story=parseStoryManifest(JSON.stringify(doc)),pack=buildStoryCampaign(story);
 if(options===undefined)return {story,pack,rules:[]};
 requireValue(fields(options,['version','beats'])&&options.version===1&&Array.isArray(options.beats)&&options.beats.length===story.stages.length);
 const stages=pack.missions[0].stages;
 requireValue(new Set(stages.map(s=>s.set)).size===stages.length);
 const rules=options.beats.map((b,i)=>{
  requireValue(fields(b,['id','prop','fork','passage','ride','favor'])&&b.id===stages[i].id&&props.includes(b.prop));
  if(b.fork!==undefined){
   const f=b.fork;
   requireValue(fields(f,['prompt','answers','people','echo','lines'])&&validText(f.prompt)&&Number.isInteger(f.echo)&&f.echo>i&&f.echo<stages.length);
   for(const a of [f.answers,f.people,f.lines])requireValue(Array.isArray(a)&&a.length===2&&a.every(validText)&&a[0]!==a[1]);
   requireValue(f.people.every(p=>Object.hasOwn(pack.characters,p)));
  }
  if(b.favor!==undefined){
   const keys=['request','item','thanks'];
   requireValue(fields(b.favor,keys)&&keys.every(k=>validText(b.favor[k]))&&stages[i].npcs.length>=2);
  }
  if(b.ride!==undefined)requireValue(['rail','chase'].includes(b.ride));
  if(b.passage!==undefined)requireValue(b.passage===true&&i+1<stages.length&&options.beats[i+1]?.passage===undefined&&
   ['mountain','cave'].every((type,n)=>story.atlas.locations.find(l=>l.id===stages[i+n].set).archetype===type));
  return b;
 });
 pack.revision='adventure-1';
 for(const [i,b] of rules.entries()){
  const st=stages[i],scene=pack.scenes[st.set];
  dress(scene,b.prop);
  if(b.favor)requireValue(segmentWalkable(scene,st.npcs[1].path[0],[0,-4],.26));
  for(const n of st.npcs){
   const [x,z]=n.path[0],end=[x,z-1.15];
   if(segmentWalkable(scene,[x,z],end,.26)&&n!==st.npcs[0]){n.path=[[x,z],end];n.speed=.58}
  }
 }
 for(const [i,b] of rules.entries())if(b.passage)join(pack.scenes[stages[i].set],pack.scenes[stages[i+1].set]);
 validateCampaign(pack);
 return {story,pack,rules};
}

function join(a,b){
 // Express both halves of a continuous 72 m route in their native local frames.
 const parts=[...a.objects,...b.objects.map(o=>({...o,center:[o.center[0],o.center[1],o.center[2]-40]}))];
 const slab=(x,y,z,w,h,d,material,solid=false)=>parts.push({shape:'box',center:[x,y,z],size:[w,h,d],material,solid});
 slab(0,-.16,-20,24,.30,8,'rock');
 slab(0,5.25,-35.4,23,.5,39.2,'rock');
 for(const sign of [-1,1]){
  slab(sign*7,2.4,-20,10,5,8,'rock',true);
  for(let z=-16;z>=-24;z-=2){
   slab(sign*1.94,1.9,z,.15,3.8,.22,'steel',true);
   slab(sign*1.83,.5,z,.06,.12,1.7,'electric');
   slab(0,3.85,z,4.0,.22,.21,'steel');
  }
 }
 for(const [scene,offset] of [[a,0],[b,40]]){
  scene.bounds=[-12,12,-56+offset,16+offset];
  scene.objects=parts.map((o,i)=>({...o,id:'link-'+i,center:[o.center[0],o.center[1],o.center[2]+offset]}));
 }
 requireValue(segmentWalkable(a,[0,12],[0,-49],.26));
}
export function crossPassage(game,previous,next){
 if(!game.rules[previous.stageIndex]?.passage||next.stageIndex!==previous.stageIndex+1)return next;
 const p={...previous.player,z:previous.player.z+40};
 requireValue(isWalkable(game.pack.scenes[currentStage(game.pack,next).set],p.x,p.z));
 return {...next,player:p};
}

export function recordDecision(game,state,history,option){
 const i=state.stageIndex;
 requireValue(state.mode==='stage-complete'&&game.rules[i]?.fork&&[0,1].includes(option)&&!Object.hasOwn(history,i));
 return {...history,[i]:option};
}
export function consequences(game,history,index){
 const trust=Object.fromEntries(game.story.characters.map(c=>[c.id,0])),lines=[];
 for(const [i,b] of game.rules.entries()){
  if(i<=index&&b.favor&&history['favor-'+i]===3)trust[game.story.stages[i].cast[1]]++;
  if(!b.fork||!Object.hasOwn(history,i)||i>index)continue;
  const n=history[i],f=b.fork;
  trust[f.people[n]]+=2;trust[f.people[1-n]]--;
  if(f.echo===index)lines.push(f.lines[n]);
 }
 return {trust,lines};
}
export function saveAdventure(game,state,history){
 return JSON.stringify({v:1,checkpoint:encodeCheckpoint(game.pack,state),history});
}
export function restoreAdventure(game,raw){
 requireValue(typeof raw==='string'&&raw.length<=65536);
 const {v,checkpoint,history}=JSON.parse(raw);
 requireValue(v===1&&typeof checkpoint==='string'&&fields(history,game.rules.flatMap((b,i)=>b.favor?[String(i),'favor-'+i]:[String(i)])));
 const state=decodeCheckpoint(game.pack,checkpoint);
 requireValue(state&&state.missionIndex===0);
 const count=state.stageIndex+Number(state.taskIndex===2);
 requireValue(state.cleared.length===count&&state.cleared.every((s,i)=>s===game.story.stages[i].id));
 for(const [i,b] of game.rules.entries()){
  if(Object.hasOwn(history,'favor-'+i))requireValue(i<=state.stageIndex&&[1,2,3].includes(history['favor-'+i]));
  if(Object.hasOwn(history,i))requireValue(b.fork&&i<count&&[0,1].includes(history[i]));
  else if(b.fork)requireValue(i>=state.stageIndex&&!state.done);
 }
 return {state,history};
}

function dress(scene,prop){
 // Keep the inspection point at centre and the exhibit to its right.
 const part=(shape,x,y,z,w,h,d,material,rotation=0)=>scene.objects.push({
  id:'exhibit-'+scene.objects.length,shape,center:[1.32+x,y,-9+z],size:[w,h,d],material,rotation,solid:false
 });
 const box=(...args)=>part('box',...args);
 const ball=(x,y,z,r,m)=>part('sphere',x,y,z,r,r,r,m);
 const bar=(x,y,z,w,h,d,m)=>part('cylinder',x,y,z,w,h,d,m);
 const rim=(x,y,z,r,m)=>part('torus',x,y,z,r,r,r,m);
 const paper=(x,y,z,w,h,m='paper')=>{box(x,y,z,w,h,.05,m);for(let i=0;i<4;i++)box(x,y+.13-i*.08,z+.031,w*(i===3?.42:.74),.017,.01,'navy')};
 if(!['car','train','bed','bench','desk','pillar','capsule','antenna'].includes(prop)){
  box(0,.39,0,.79,.78,.62,'navy');box(0,.8,0,.83,.045,.66,'gold');
 }
 switch(prop){
 case 'key':case 'keys':
  for(const x of prop==='key'?[0]:[-.13,.14]){rim(x,1.48,0,.31,'gold');bar(x,1.13,0,.064,.56,.064,'gold');box(x+.074,.93,0,.19,.075,.06,'gold')}break;
 case 'tablet':case 'letter':case 'ticket':case 'poster':case 'drawing':case 'files':case 'book':case 'map':{
  const w={ticket:.65,letter:.48,tablet:.56,map:1.04,poster:.74,drawing:.71,files:.52,book:.44}[prop];
  const h=prop==='poster'?1.09:prop==='ticket'?.36:.68;
  if(prop==='files')for(let j=1;j<=3;j++)box(.065*j,1.16+j*.05,-j*.07,w,h,.06,'rust');
  paper(0,.83+h/2,0,w,h,prop==='tablet'?'electric':prop==='ticket'?'amber':'paper');
  if(prop==='book')paper(-w,.83+h/2,0,w,h);
  if(['map','drawing'].includes(prop))for(let j=0;j<5;j++)ball(-.24+j*.12,1+j*.08,.05,.077,'redfabric');
  break;
 }
 case 'frame':case 'mirror':case 'screen':case 'meter':
  box(0,1.23,0,1,.8,.14,prop==='mirror'?'gold':'steel');box(0,1.23,.08,.9,.7,.04,prop==='frame'?'paper':prop==='mirror'?'glass':'screen');
  if(prop==='frame'){ball(0,1.32,.12,.29,'wood');box(0,1,.12,.43,.21,.03,'teal')}
  if(prop==='meter'||prop==='screen')for(let j=0;j<9;j++)box(-.34+j*.085,1.2,.11,.047,.12+.38*Math.abs(Math.sin(j)),.04,'electric');
  break;
 case 'clock':case 'ring':case 'globe':case 'seal':
  rim(0,1.27,0,.83,'gold');
  if(prop==='clock'){box(0,1.41,.03,.042,.31,.06,'redfabric');box(.12,1.27,.03,.28,.04,.05,'navy')}
  if(prop==='globe')ball(0,1.27,0,.62,'teal');
  if(prop==='seal')bar(0,1.02,0,.42,.38,.42,'redfabric');
  break;
 case 'lamp':case 'mic':case 'beacon':case 'witness':
  bar(0,1.13,0,.065,.63,.065,'steel');ball(0,1.51,0,prop==='mic'?.18:.38,prop==='mic'?'navy':'lamp');
  if(prop==='beacon')rim(0,1.5,0,.66,'electric');
  if(prop==='witness')box(0,.96,0,.65,.25,.24,'wood');
  break;
 case 'bust':ball(0,1.45,0,.44,'marble');box(0,1.08,0,.59,.47,.35,'stone');break;
 case 'chalk':case 'tiles':for(let i=0;i<5;i++)box(-.28+i*.14,.91+i*.065,0,.12,prop==='tiles'?.14:.048,.24,i%2?'paper':'pink');break;
 case 'crystal':case 'fire':case 'stars':case 'tear':
  for(let i=0;i<(prop==='tear'?1:5);i++){const x=prop==='tear'?0:-.3+i*.15;
   if(prop==='stars')ball(x,1.39+.29*Math.sin(i*2),0,.1,'lamp');
   else part('cone',x,1.22,0,.22,.79+.24*Math.cos(i*3),.2,prop==='fire'?(i%2?'amber':'rust'):'electric')}
  break;
 case 'bench':case 'desk':case 'bed':{
  const h=prop==='desk'?.82:.48;
  box(.26,h,0,1.87,.15,.78,'wood');for(const x of [-.47,.96])box(x,h/2,0,.11,h,.69,'steel');
  if(prop==='bed'){box(.25,h+.16,0,1.87,.16,.78,'paper');box(.94,h+.32,0,.39,.15,.61,'teal')}
  if(prop==='bench')box(.26,.85,-.35,1.87,.59,.1,'wood');break;
 }
 case 'capsule':case 'pillar':
  bar(0,1.1,0,.67,2.2,.67,prop==='pillar'?'marble':'glass');
  for(const y of [.12,1.1,2.1])bar(0,y,0,.82,.1,.82,'gold');
  if(prop==='capsule')rim(0,1.4,.42,.85,'electric');break;
 case 'signal':case 'radio':case 'antenna':
  box(0,1,0,.69,.36,.33,'steel');bar(.24,1.66,0,.028,1,.028,'steel');
  for(let i=0;i<3;i++)ball(-.19+i*.17,1,.19,.074,i?'lamp':'amber');
  if(prop==='antenna'){bar(0,1.6,0,.17,3.2,.17,'steel');for(let i=0;i<4;i++)box(0,2.2+i*.28,0,1.6-.3*i,.052,.08,'electric')}break;
 case 'car':case 'train':
  box(.32,.54,0,1.91,.54,3.55,'navy');box(.32,1,-.29,1.65,prop==='train'?1.36:.58,2.12,'glass');
  for(const x of [-.39,1.03])box(x,.49,1.79,.32,.13,.06,'lamp');break;
 case 'blanket':for(let j=0;j<2;j++)box(0,.9+j*.17,0,.71,.16,.56,j?'paper':'teal');break;
 case 'cup':bar(0,1,0,.34,.36,.34,'paper');rim(.19,1,0,.2,'paper');break;
 case 'scale':bar(0,1.23,0,.056,.78,.056,'gold');box(0,1.61,0,1,.04,.04,'gold');for(const x of [-.4,.4]){bar(x,1.4,0,.02,.4,.02,'steel');bar(x,1.2,0,.29,.05,.29,'gold')}break;
 case 'urn':ball(0,1.17,0,.6,'stone');bar(0,1.5,0,.34,.22,.34,'gold');break;
 }
}


export function ending(game,history){
 const {trust}=consequences(game,history,game.rules.length);
 const rank=game.story.characters.slice().sort((a,b)=>trust[b.id]-trust[a.id]);
 const trusted=rank.filter(c=>trust[c.id]>0);
 if(!trusted.length)return 'Les archives restent scellées.';
 if(trusted.length===rank.length)return 'Conseil commun · Tous les témoins signent le registre de la ville.';
 return 'Gardien des archives · '+rank[0].name+' garde la clé. '+rank.at(-1).name+' demande une seconde audience.';
}

// An optional in-scene transit segment. Player controls lateral guidance and braking.
export function startRide(mode,assist=false){
 return {mode,distance:0,lane:0,speed:0,time:0,misses:0,gate:0,limit:mode==='rail'?35:assist?24:20};
}
const lanes=[-1,1,0,-1,1];
export function stepRide(r,input,seconds){
 if(!r||r.finished||r.failed)return r;
 const dt=Math.max(0,Math.min(.1,seconds)),time=r.time+dt;
 const lane=Math.max(-1,Math.min(1,r.lane+Math.max(-1,Math.min(1,input.steer||0))*dt*1.65));
 const speed=Math.max(0,Math.min(10,r.speed+(input.brake?-13:input.boost?7:2)*dt));
 let distance=r.distance+speed*dt,gate=r.gate,misses=r.misses;
 if(gate<lanes.length&&distance>=(gate+1)*20){
  if(Math.abs(lane-lanes[gate])>.54)misses++;
  gate++;
 }
 const finished=distance>=120&&time<=r.limit&&misses<=2;
 return {...r,time,speed,distance,lane,gate,misses,finished,failed:!finished&&(time>r.limit||misses>2)};
}
export function rideCue(r){
 const target=lanes[r.gate],dir=target===undefined?'Arrivée':Math.abs(target-r.lane)<.54?'Cap correct':target<r.lane?'← Gauche':'Droite →';
 return dir+' · '+Math.ceil(120-r.distance)+' m · '+Math.ceil(r.limit-r.time)+' s · '+r.misses+'/3 écarts';
}
export function drawRide(m,r){
 const rail=r.mode==='rail',metal=[.14,.2,.3],gold=[.98,.65,.19],cyan=[.24,.92,.94];
 const box=(x,y,z,w,h,d,c)=>m.box(x,y,z,w,h,d,c);
 box(0,-.2,-50,13,.19,130,metal);
 for(let i=0;i<18;i++){
  const z=8-i*7+r.distance%7;
  for(let side of [-1,1]){
   box(side*5.7,0,z,.23,5,.23,metal);box(side*5.6,2,z,.24,.14,5,cyan);
   box(side*1.5,0,z,.09,.04,3,rail?cyan:gold);
   box(side*7,0,z,2,7+i%4*2,5,metal);
  }
  if(rail)box(0,5,z,12,.12,.19,cyan);
 }
 for(let i=r.gate;i<lanes.length;i++){
  const z=r.distance-(i+1)*20;
  for(const sign of [-1,1])box(lanes[i]*3+sign*1.6,0,z,.15,3,.18,gold);
  box(lanes[i]*3,3,z,3.35,.17,.18,gold);
 }
 const vehicle=(x,z,c)=>{
  box(x,.34,z,1.67,.43,3.2,c);box(x,.77,z,1.44,.55,1.86,[.17,.37,.46]);
  box(x,1.32,z,1.45,.07,1.87,c);
  for(const side of [-1,1]){box(x+side*.58,.56,z+1.62,.39,.11,.08,[.98,.21,.08]);box(x+side*.66,.23,z,.13,.09,3,cyan)}
 };
 vehicle(3*r.lane,0,rail?cyan:gold);
 if(!rail)vehicle(3*Math.sin(r.distance*.12),-11-Math.sin(r.time)*3,[.59,.18,.23]);
}


export function favorTarget(game,state,history,reduced=false){
 const i=state.stageIndex,step=history['favor-'+i]??0;
 if(!game.rules[i]?.favor||step===3||state.mode!=='play')return null;
 const npc=currentStage(game.pack,state).npcs[1];
 const {x,z}=step===1?{x:0,z:-4}:npcPose(npc,state.elapsed,reduced);
 return {x,z,step,distance:Math.hypot(state.player.x-x,state.player.z-z)};
}
export function helpResident(game,state,history,{reader=false,reduced=false}={}){
 const target=favorTarget(game,state,history,reduced);
 if(!target||(!reader&&target.distance>1.8))return history;
 return {...history,['favor-'+state.stageIndex]:target.step+1};
}
