/**
 * Isolated, data-driven campaign runtime for xArtists.
 * Generic technical code only: no embedded campaign, network, wallet, assets, or launch route.
 * Coordinates are local X/Z metres with Y vertical. Imported pack validation is strict.
 */
export const CAMPAIGN_SCHEMA=3;
export const PLAYER_RADIUS=.26;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:0));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const vec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(finite);
const text=(x,max=600)=>typeof x==='string'&&x.length>0&&x.length<=max;
const exists=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const shapeSet=new Set(['box','sphere','cylinder','cone','torus','pyramid','boulder','stalactite','arch']);
export function validateCampaign(pack){
 if(!pack||pack.schema!==CAMPAIGN_SCHEMA||!text(pack.id,80)||!text(pack.revision,120)||!pack.scenes||!pack.materials||!pack.characters||!Array.isArray(pack.missions)||!pack.missions.length)throw Error('Invalid campaign schema');
 const scenes=Object.values(pack.scenes),chars=pack.characters,missionIds=new Set(),stageIds=new Set();
 if(scenes.length>200||pack.missions.length>200||Object.keys(chars).length>100)throw Error('Campaign limits');
 for(const [id,m] of Object.entries(pack.materials)){
  if(!text(id,80)||!vec(m.color,3)||m.color.some(c=>c<0||c>1))throw Error('Invalid material');
 }
 for(const [id,c] of Object.entries(chars)){
  if(!text(id,80)||!text(c.name,80)||!finite(c.height)||c.height<1||c.height>2.5||!['skin','shirt','pants','hair','accent'].every(k=>vec(c[k],3)&&c[k].every(x=>x>=0&&x<=1)))throw Error('Invalid character');
 }
 for(const s of scenes){
  if(!text(s.id,80)||!exists(pack.scenes,s.id)||pack.scenes[s.id]!==s||!vec(s.bounds,4)||!(s.bounds[0]<s.bounds[1]&&s.bounds[2]<s.bounds[3])||!vec(s.spawn,3)||!Array.isArray(s.objects)||s.objects.length>5000||!Array.isArray(s.points))throw Error('Invalid scene');
  const objIds=new Set(),points=new Set();
  for(const o of s.objects){
   if(!text(o.id,140)||objIds.has(o.id)||!vec(o.center,3)||!vec(o.size,3)||o.size.some(x=>x<=0||x>500)||!shapeSet.has(o.shape)||!exists(pack.materials,o.material)||typeof o.solid!=='boolean'||(o.rotation!==undefined&&!finite(o.rotation)))throw Error('Invalid object');
   objIds.add(o.id);
  }
  for(const p of s.points){
   if(!text(p.id,100)||points.has(p.id)||!vec(p.position,2)||!text(p.label,140))throw Error('Invalid point');
   points.add(p.id);
  }
  if(!isWalkable(s,s.spawn[0],s.spawn[1]))throw Error('Blocked spawn');
 }
 for(const m of pack.missions){
  if(!text(m.id,80)||missionIds.has(m.id)||!text(m.title,140)||!Array.isArray(m.stages)||!m.stages.length)throw Error('Invalid mission');missionIds.add(m.id);
  for(const st of m.stages){
   if(!text(st.id,100)||stageIds.has(st.id)||!exists(pack.scenes,st.set)||!text(st.title,160)||!text(st.intro,600)||!Array.isArray(st.tasks)||!st.tasks.length||st.tasks.length>20||!Array.isArray(st.npcs)||st.npcs.length>10)throw Error('Invalid stage');stageIds.add(st.id);
   const s=pack.scenes[st.set],npcIds=new Set(),taskIds=new Set(),pointIds=new Set(s.points.map(p=>p.id));
   for(const n of st.npcs){
    if(!text(n.id,100)||npcIds.has(n.id)||!exists(chars,n.character)||!Array.isArray(n.path)||!n.path.length||n.path.length>20||!n.path.every(p=>vec(p,2)&&isWalkable(s,p[0],p[1],.18))||!finite(n.speed)||n.speed<0||n.speed>1.8)throw Error('Invalid NPC');
    for(let i=1;i<n.path.length;i++)if(!segmentWalkable(s,n.path[i-1],n.path[i],.18))throw Error('Blocked NPC path');
    npcIds.add(n.id);
   }
   for(const t of st.tasks){
    if(!text(t.id,100)||taskIds.has(t.id)||!['inspect','talk','arrive','collect','choice'].includes(t.kind)||!text(t.label,180)||!text(t.result,600)||!finite(t.radius)||t.radius<.6||t.radius>3.0)throw Error('Invalid task');
    if(t.kind==='talk'){if(!npcIds.has(t.npc)||!Array.isArray(t.dialogue)||!t.dialogue.length||t.dialogue.length>12||!t.dialogue.every(l=>text(l.speaker,100)&&text(l.text,600)))throw Error('Invalid dialogue');}
    else if(!pointIds.has(t.point))throw Error('Invalid task point');
    if(t.kind==='collect'&&(!text(t.evidence?.title,160)||!text(t.evidence?.note,600)))throw Error('Invalid evidence');
    if(t.kind==='choice'&&(!text(t.question,300)||!Array.isArray(t.options)||t.options.length<2||t.options.length>5||!t.options.every(o=>text(o,240))||new Set(t.options).size!==t.options.length||!Number.isInteger(t.correct)||t.correct<0||t.correct>=t.options.length||!text(t.feedback,300)))throw Error('Invalid choice');
    taskIds.add(t.id);
   }
  }
 }
 return pack;
}
export function isWalkable(scene,x,z,r=PLAYER_RADIUS){
 if(!finite(x)||!finite(z)||!finite(r)||r<0)return false;const [x0,x1,z0,z1]=scene.bounds;if(x<x0+r||x>x1-r||z<z0+r||z>z1-r)return false;
 return !scene.objects.some(o=>{
  if(!o.solid)return false;const [cx,cy,cz]=o.center,[w,h,d]=o.size;
  if(cy+h/2<.10||cy-h/2>1.75)return false;
  const a=o.rotation||0,dx=x-cx,dz=z-cz,xx=dx*Math.cos(a)-dz*Math.sin(a),zz=dx*Math.sin(a)+dz*Math.cos(a);
  return Math.hypot(xx-clamp(xx,-w/2,w/2),zz-clamp(zz,-d/2,d/2))<r;
 });
}
export function segmentWalkable(scene,a,b,r=.18){
 const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.10));
 for(let i=0;i<=n;i++){const t=i/n;if(!isWalkable(scene,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,r))return false;}return true;
}
export function movePlayer(scene,p,control,dt){
 const t=clamp(dt,0,.1),yaw=p.yaw+clamp(control.turn,-1,1)*2.1*t,pitch=clamp(p.pitch+clamp(control.tilt,-1,1)*1.5*t,-1.25,1.25);
 let f=clamp(control.forward,-1,1),s=clamp(control.strafe,-1,1);const n=Math.max(1,Math.hypot(f,s));f/=n;s/=n;
 const dx=(Math.sin(yaw)*f+Math.cos(yaw)*s)*2.75*t,dz=(-Math.cos(yaw)*f+Math.sin(yaw)*s)*2.75*t,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065));let x=p.x,z=p.z;
 for(let i=0;i<steps;i++){let nx=x+dx/steps,nz=z+dz/steps;if(isWalkable(scene,nx,z))x=nx;if(isWalkable(scene,x,nz))z=nz;}
 return {x,z,yaw,pitch};
}
function stagePosition(pack,missionIndex,stageIndex){
 const stage=pack.missions[missionIndex]?.stages[stageIndex];if(!stage)throw Error('Unknown stage');
 const scene=pack.scenes[stage.set],sp=scene.spawn;
 return {missionIndex,stageIndex,taskIndex:0,player:{x:sp[0],z:sp[1],yaw:sp[2],pitch:0},elapsed:0,cinematicElapsed:0,mode:'cinematic',dialogueIndex:0,message:'',paused:false,done:false};
}
export function createCampaign(pack,missionId=null,stageIndex=0){
 const missionIndex=missionId===null?0:pack.missions.findIndex(m=>m.id===missionId);
 if(missionIndex<0)throw Error('Unknown mission');return {...stagePosition(pack,missionIndex,stageIndex),cleared:[]};
}
export function currentStage(pack,state){return pack.missions[state.missionIndex].stages[state.stageIndex]}
export function currentScene(pack,state){return pack.scenes[currentStage(pack,state).set]}
export function currentTask(pack,state){return currentStage(pack,state).tasks[state.taskIndex]??null;}
export function npcPose(npc,elapsed,reducedMotion=false){
 // Ping-pong route; no teleport at the far end. Pause at both endpoints.
 const route=npc.path;if(route.length===1||npc.speed===0||reducedMotion){return {x:route[0][0],z:route[0][1],heading:0,phase:0,walking:false};}
 const lengths=route.slice(1).map((b,i)=>Math.hypot(b[0]-route[i][0],b[1]-route[i][1])),total=lengths.reduce((a,b)=>a+b,0);
 if(total<.001)return {x:route[0][0],z:route[0][1],heading:0,phase:0,walking:false};
 const run=total/npc.speed,pause=1.6,period=2*(run+pause),time=((Math.max(0,elapsed)%period)+period)%period;
 let distance,back=false,walking;
 if(time<pause){distance=0;walking=false;}else if(time<pause+run){distance=(time-pause)*npc.speed;walking=true;}
 else if(time<2*pause+run){distance=total;walking=false;back=true;}else{distance=total-(time-2*pause-run)*npc.speed;walking=true;back=true;}
 let i=0;while(i<lengths.length-1&&distance>lengths[i]){distance-=lengths[i++];}
 const a=route[i],b=route[i+1],f=lengths[i]?clamp(distance/lengths[i],0,1):0,heading=Math.atan2(b[0]-a[0],-(b[1]-a[1]))+(back?Math.PI:0);
 return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,heading,phase:elapsed*8,walking};
}
export function taskTarget(pack,state,{reducedMotion=false}={}){
 const t=currentTask(pack,state);if(!t)return null;const st=currentStage(pack,state),s=currentScene(pack,state);
 if(t.kind==='talk'){const npc=st.npcs.find(n=>n.id===t.npc),pose=npcPose(npc,state.elapsed,reducedMotion);return {x:pose.x,z:pose.z,label:t.label,radius:t.radius,npc:npc.id};}
 const p=s.points.find(x=>x.id===t.point);return {x:p.position[0],z:p.position[1],label:t.label,radius:t.radius};
}
export function isInRange(pack,state,options={}){
 const t=taskTarget(pack,state,options);return Boolean(t&&Math.hypot(state.player.x-t.x,state.player.z-t.z)<=t.radius);
}
function complete(pack,state,result){
 const i=state.taskIndex+1,stage=currentStage(pack,state);
 return {...state,taskIndex:i,mode:i>=stage.tasks.length?'stage-complete':'play',cleared:i>=stage.tasks.length?[...new Set([...state.cleared,stage.id])]:state.cleared,dialogueIndex:0,message:result};
}
export function interactCampaign(pack,state,options={}){
 if(state.mode!=='play'||state.paused||state.done)return state;
 const t=currentTask(pack,state);if(!t||!isInRange(pack,state,options))return {...state,message:'Approchez-vous du repère de l’objectif.'};
 if(t.kind==='talk')return {...state,mode:'dialogue',dialogueIndex:0,message:''};
 if(t.kind==='choice')return {...state,mode:'choice',message:''};
 return complete(pack,state,t.result);
}
export function continueDialogue(pack,state){
 if(state.mode!=='dialogue'||state.paused)return state;const t=currentTask(pack,state);
 if(state.dialogueIndex+1<t.dialogue.length)return {...state,dialogueIndex:state.dialogueIndex+1};
 return complete(pack,state,t.result);
}
export function answerCampaignChoice(pack,state,option){
 if(state.mode!=='choice'||state.paused||state.done)return state;
 const t=currentTask(pack,state);
 if(t?.kind!=='choice'||!Number.isInteger(option)||option<0||option>=t.options.length)return state;
 if(option!==t.correct)return {...state,message:t.feedback};
 return complete(pack,state,t.result);
}
export function getDialogueLine(pack,state){return state.mode==='dialogue'?currentTask(pack,state).dialogue[state.dialogueIndex]:null;}
export function skipCinematic(state){return state.mode==='cinematic'?{...state,mode:'play',cinematicElapsed:3}:state;}
export function togglePause(state){return {...state,paused:!state.paused};}
export function stepCampaign(pack,state,controls={},dt=0){
 if(state.paused||state.done||state.mode==='dialogue'||state.mode==='choice'||state.mode==='stage-complete')return state;
 const t=clamp(dt,0,.10),elapsed=state.elapsed+t;
 if(state.mode==='cinematic'){const ct=state.cinematicElapsed+t;return {...state,elapsed,cinematicElapsed:ct,mode:ct>=3?'play':'cinematic'};}
 return {...state,elapsed,player:movePlayer(currentScene(pack,state),state.player,controls,t)};
}
export function advanceStage(pack,state){
 if(state.mode!=='stage-complete'||state.paused||state.done)return state;
 const current=currentStage(pack,state).id,cleared=[...new Set([...state.cleared,current])];
 let mi=state.missionIndex,si=state.stageIndex+1;
 if(si>=pack.missions[mi].stages.length){mi++;si=0;}
 if(mi>=pack.missions.length)return {...state,mode:'complete',done:true,cleared,message:'Parcours terminé.'};
 return {...stagePosition(pack,mi,si),cleared};
}
export function campaignProgress(pack,state){return {completed:state.cleared.length,total:pack.missions.reduce((n,m)=>n+m.stages.length,0),tasksDone:state.taskIndex,tasksTotal:currentStage(pack,state).tasks.length};}
export function cameraPose(state,reducedMotion=false){
 const p=state.player;if(state.mode!=='cinematic'||reducedMotion)return p;
 const t=clamp(state.cinematicElapsed/3,0,1);return {...p,yaw:p.yaw+Math.sin(t*Math.PI)*.24,pitch:p.pitch+Math.sin(t*Math.PI)*.05};
}
export function encodeCheckpoint(pack,state){
 return JSON.stringify({schema:CAMPAIGN_SCHEMA,id:pack.id,revision:pack.revision,missionIndex:state.missionIndex,stageIndex:state.stageIndex,taskIndex:state.taskIndex,player:state.player,cleared:state.cleared,done:state.done});
}
export function decodeCheckpoint(pack,raw){
 try{
  const c=JSON.parse(raw);if(c.schema!==CAMPAIGN_SCHEMA||c.id!==pack.id||c.revision!==pack.revision||!Number.isInteger(c.missionIndex)||!Number.isInteger(c.stageIndex)||!Number.isInteger(c.taskIndex)||!Array.isArray(c.cleared))return null;
  let state=stagePosition(pack,c.missionIndex,c.stageIndex),st=currentStage(pack,state),scene=currentScene(pack,state),p=c.player;
  if(c.taskIndex<0||c.taskIndex>st.tasks.length||!p||![p.x,p.z,p.yaw,p.pitch].every(finite)||!isWalkable(scene,p.x,p.z)||Math.abs(p.pitch)>1.25)return null;
  const valid=new Set(pack.missions.flatMap(m=>m.stages.map(s=>s.id)));if(c.cleared.some(id=>!valid.has(id)))return null;
  const done=c.done===true&&c.missionIndex===pack.missions.length-1&&c.stageIndex===pack.missions.at(-1).stages.length-1&&c.taskIndex===st.tasks.length;
  return {...state,player:{x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch},taskIndex:c.taskIndex,cleared:[...new Set(c.cleared)],done,mode:done?'complete':c.taskIndex===st.tasks.length?'stage-complete':'play'};
 }catch{return null;}
}
