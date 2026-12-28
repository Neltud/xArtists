// Local scripted resident conversation. Camera/face animation only; no
// movement, model replacement, account, AI generation, or network access.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot=(a,b)=>a.x*b.x+a.z*b.z;
const length=p=>Math.hypot(p.x,p.z);
function clearRay(a,b,blocked){const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.13));for(let i=0;i<=n;i++){const t=i/n;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.16))return false;}return true;}
export function conversationShot(player,resident,{aspect=1.6,blocked=()=>true,ground=()=>0,residentHeight=1.72,playerHeight=1.72,residentRadius=.36,playerRadius=.36,residentFocusHeight}={}){
 if(!finite(player)||!finite(resident)||!Number.isFinite(aspect)||aspect<.35||aspect>4)return null;
 const delta={x:resident.x-player.x,z:resident.z-player.z},distance=length(delta);
 if(distance<.45||distance>2.8)return null;
 const axis={x:delta.x/distance,z:delta.z/distance},side={x:-axis.z,z:axis.x},mid={x:(player.x+resident.x)/2,z:(player.z+resident.z)/2};
 const py=ground(player),ry=ground(resident);if(![py,ry].every(Number.isFinite)||Math.abs(py-ry)>.85)return null;
 const heights=[residentHeight,playerHeight].map(h=>Number.isFinite(h)?clamp(h,.45,2.8):1.72);
 const radii=[playerRadius,residentRadius].map(r=>Number.isFinite(r)?clamp(r,.20,1.3):.36);
 const fov=Math.PI/3,preferred=Math.max(2.8,(distance*.65+Math.max(.65,...radii.map(r=>r+.24)))/(Math.tan(fov/2)*aspect),Math.max(...heights)*1.25);
 for(const d of [preferred,preferred+.6,preferred+1.2,preferred+1.8]){
  if(d>7.5)continue;
  for(const s of [-1,1])for(const offset of [.56,.30,.75]){
   // Camera sits on the player's side so the speaking resident's face is
   // legible. Both real actors remain at their accepted simulation positions.
   const dir={x:side.x*s-axis.x*offset,z:side.z*s-axis.z*offset},n=length(dir),eye={x:mid.x+dir.x*d/n,z:mid.z+dir.z*d/n};
   if(!clearRay(eye,player,blocked)||!clearRay(eye,resident,blocked))continue;
   const ey=ground(eye);if(!Number.isFinite(ey)||Math.abs(ey-(py+ry)/2)>1.05)continue;
   // Full-body height remains the framing/clearance bound; a non-human
   // speaker may specify its actual face/beak height independently.
   const residentFocus=Number.isFinite(residentFocusHeight)?clamp(residentFocusHeight,.30,heights[0]):.73*heights[0];
   const focusY=.5*(py+ry)+.5*(residentFocus+.73*heights[1]);
   const center=[mid.x,focusY,mid.z],camera=[eye.x,Math.max(ey+.6,focusY+.38),eye.z];
   // Frustum test for actual shoulders and head positions in horizontal
   // plane, with generous margin for portrait screens and bottom subtitles.
   const forward={x:mid.x-eye.x,z:mid.z-eye.z},norm=length(forward),f={x:forward.x/norm,z:forward.z/norm},right={x:f.z,z:-f.x};
   const visible=[player,resident].every((p,i)=>{const a={x:p.x-eye.x,z:p.z-eye.z},depth=dot(a,f);return depth>.8&&(Math.abs(dot(a,right))+radii[i])<depth*Math.tan(fov/2)*aspect*.92});
   if(!visible)continue;
   return {eye:camera,center,fov,residentFacing:Math.atan2(player.x-resident.x,player.z-resident.z),playerFacing:Math.atan2(resident.x-player.x,resident.z-player.z)};
  }
 }
 return null;
}
const SPEECH_LANGS=Object.freeze(['fr','en','es','de','ru','uk','zh','ar']);
const normalizeSpeech=s=>typeof s==='string'?s.replaceAll('_','-').toLowerCase():'';
export function localDialogueVoice(synthesis,locale='fr-FR'){
 const requested=normalizeSpeech(locale),language=requested.split('-')[0];if(!SPEECH_LANGS.includes(language))return null;
 try{return (synthesis?.getVoices?.()||[]).filter(v=>v.localService===true&&normalizeSpeech(v.lang).split('-')[0]===language).sort((a,b)=>Number(normalizeSpeech(b.lang)===requested)-Number(normalizeSpeech(a.lang)===requested)||String(a.name).localeCompare(String(b.name)))[0]||null}catch{return null}
}
export function localFrenchVoice(synthesis){return localDialogueVoice(synthesis,'fr-FR')}
export function voiceExcerpt(text,max=320){
 const clean=typeof text==='string'?text.replace(/\s+/g,' ').trim():'';
 if(clean.length<=max)return {text:clean,excerpt:false};
 const segment=clean.slice(0,max),last=Math.max(segment.lastIndexOf('. '),segment.lastIndexOf('! '),segment.lastIndexOf('? '));
 const space=segment.lastIndexOf(' '),cut=last>=60?last+1:space>0?space:segment.length;
 return {text:segment.slice(0,cut).trim(),excerpt:true};
}
// Optional native speech. Only a proven device-local matching language voice is selected.
// Word boundaries improve the approximate viseme envelope, but are not
// phoneme timing. With no boundary events use a short speaking rhythm only
// after the browser reports that audio really started; never fake a voice.
export function createLocalDialogueVoice({synthesis=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,now=()=>performance.now(),schedule=(fn,ms)=>setTimeout(fn,ms),unschedule=id=>clearTimeout(id),onState=()=>{}}={}){
 let state='idle',current=null,started=0,boundary=-Infinity,boundaries=0,timer=null,token=0;
 const set=(status,detail='')=>{state=status;onState({state,detail,boundaries})};
 const clear=()=>{if(timer!==null)unschedule(timer);timer=null};
 function finish(status,detail,shouldCancel=false){
  const was=current;current=null;token++;clear();started=0;boundary=-Infinity;
  if(shouldCancel&&was)try{synthesis?.cancel?.()}catch{}
  set(status,detail);
 }
 return {
  available:(locale='fr-FR')=>!!Utterance&&!!localDialogueVoice(synthesis,locale),
  get active(){return state==='pending'||state==='speaking'},
  get status(){return state},
  start(text,locale='fr-FR'){
   if(current)finish('idle','',true);
   const v=localDialogueVoice(synthesis,locale),line=voiceExcerpt(text);boundaries=0;boundary=-Infinity;
   if(!v||!Utterance||!line.text||typeof synthesis?.speak!=='function'){set('unavailable',normalizeSpeech(locale).split('-')[0]==='fr'?'Voix française locale indisponible · sous-titres seuls.':'Voix locale indisponible pour cette langue · sous-titres seuls.');return false;}
   let u;try{u=new Utterance(line.text);u.voice=v;u.lang=v.lang;u.rate=.96;u.pitch=1;u.volume=.9;}catch{set('unavailable','Lecture indisponible · sous-titres seuls.');return false;}
   const k=++token;current=u;
   const owns=()=>current===u&&token===k;
   u.onstart=()=>{if(!owns())return;started=now();set('speaking',line.excerpt?'Voix locale · extrait · lèvres approximatives.':'Voix locale · lèvres approximatives.');};
   u.onboundary=()=>{if(!owns()||state!=='speaking')return;boundary=now();boundaries++;};
   u.onend=()=>{if(owns())finish('idle','Lecture terminée.');};
   u.onerror=()=>{if(owns())finish('unavailable','Lecture indisponible · sous-titres seuls.');};
   set('pending','Préparation de la voix locale…');
   timer=schedule(()=>{if(owns())finish('unavailable','Lecture interrompue · sous-titres seuls.',true);},60000);
   try{synthesis.speak(u);return true}catch{finish('unavailable','Lecture indisponible · sous-titres seuls.');return false}
  },
  stop(){if(current)finish('idle','Voix arrêtée.',true);else if(state!=='idle')set('idle','');},
  mouth(reduced=false){
   if(reduced||state!=='speaking')return 0;
   const t=Math.max(0,now()-started),rhythm=.28+.64*Math.abs(Math.sin(t*.022));
   if(!boundaries)return clamp(rhythm,0,1);
   const gap=now()-boundary;if(gap>1000)return 0;
   return clamp(rhythm*Math.exp(-Math.max(0,gap-140)/380),0,1);
  }
 };
}

// Routing choice is read-only. Dialogue never changes solved/visited/XP.
// The caller applies exactly one explicit UI action to its existing GPS.
export function dialogueRouteChoice({action,adviceId=null,missionId=null,storyActive=false,allowResume=false,validIds=[]}={}){
 const id=action==='advice'?adviceId:action==='mission'&&(storyActive||allowResume)?missionId:null;
 if(typeof id!=='string'||!validIds.includes(id))return null;
 return {id,pauseStory:action==='advice'&&storyActive&&id!==missionId};
}
