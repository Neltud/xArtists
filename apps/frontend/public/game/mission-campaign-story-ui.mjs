/** Private story player, no embedded narrative or persistence. */
import {parseStoryManifest,buildStoryCampaign,MAX_STORY_BYTES,readStoryAction,storyJournal,nextStoryStage} from './mission-campaign-story.mjs';
import {locationGroups,projectLocation} from './mission-campaign-location-atlas.mjs';
import {createCampaign,skipCinematic,stepCampaign,interactCampaign,continueDialogue,answerCampaignChoice,getDialogueLine,currentStage,currentTask,taskTarget,isInRange,npcPose} from './mission-campaign-core.mjs';
import {createMeshCollector,addCampaignSet,addCampaignCharacter} from './mission-campaign-mesh.mjs';

const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const svg=(tag,attrs={},text)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e};
const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const text=(id,value)=>{$(id).textContent=value};
const canvas=$('world'),buttons=[...document.querySelectorAll('[data-key]')],held=new Set();
const quiet=window.matchMedia('(prefers-reduced-motion: reduce)');
let story=null,pack=null,state=null,reader=false,filterGroup=null,preview=null,revision=0,mapZoom=1,mapCenter=[540,270],mapDrag=null,last=0;
const renderer=rendererFor(canvas);
for(let x=0;x<=1080;x+=90)$('grid').append(svg('line',{x1:x,y1:0,x2:x,y2:540,class:'grid'}));
for(let y=0;y<=540;y+=90)$('grid').append(svg('line',{x1:0,y1:y,x2:1080,y2:y,class:'grid'}));
fetch('./heritage/world-atlas/land.json',{credentials:'omit'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(land=>{
 $('land').setAttribute('d',land.map(r=>r.map(([x,y],i)=>{const [a,b]=projectLocation(x,y);return (i?'L':'M')+a.toFixed(2)+','+b.toFixed(2)}).join('')+'Z').join(''));
}).catch(()=>{});
function mapView(){
 const w=1080/mapZoom,h=540/mapZoom;
 mapCenter=[Math.max(w/2,Math.min(1080-w/2,mapCenter[0])),Math.max(h/2,Math.min(540-h/2,mapCenter[1]))];$('map').setAttribute('viewBox',[mapCenter[0]-w/2,mapCenter[1]-h/2,w,h].join(' '));
 const scale=w/Math.max(1,$('map').clientWidth);
 for(const m of $('markers').children){m.querySelector('.hit').setAttribute('r',Math.max(12,22*scale));m.querySelector('.dot').setAttribute('r',Math.max(3,10*scale));m.querySelector('text').setAttribute('font-size',Math.max(3,11*scale))}
 $('zoom-plus').disabled=mapZoom>=8;$('zoom-minus').disabled=mapZoom<=1;
}
const current=()=>story?.stages[state?.stageIndex];
const location=id=>story?.atlas.locations.find(l=>l.id===id);
function locate(){const l=location(current()?.location);if(!l?.anchor)return;mapCenter=projectLocation(l.anchor.lon,l.anchor.lat);mapZoom=4;mapView()}
$('zoom-plus').onclick=()=>{mapZoom=Math.min(8,mapZoom*2);mapView()};
$('zoom-minus').onclick=()=>{mapZoom=Math.max(1,mapZoom/2);mapView()};
$('zoom-world').onclick=()=>{mapZoom=1;mapCenter=[540,270];mapView()};
$('map-locate').onclick=locate;
$('map').addEventListener('pointerdown',e=>{if(mapZoom<=1||e.target.closest?.('.pin'))return;mapDrag={id:e.pointerId,x:e.clientX,y:e.clientY};$('map').setPointerCapture(e.pointerId)});
$('map').addEventListener('pointermove',e=>{if(!mapDrag||mapDrag.id!==e.pointerId)return;const s=1080/mapZoom/Math.max(1,$('map').clientWidth);mapCenter[0]-=(e.clientX-mapDrag.x)*s;mapCenter[1]-=(e.clientY-mapDrag.y)*s;mapDrag={id:e.pointerId,x:e.clientX,y:e.clientY};mapView()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('map').addEventListener(event,()=>mapDrag=null);
window.addEventListener('resize',mapView);
function showPreview(i){
 if(!story)return;preview=i;const s=story.stages[i],l=location(s.location);
 $('preview').hidden=false;text('preview-title',s.chapter+' · '+s.title);text('preview-text',l.title+' — '+s.period+'. '+s.intro);
 text('preview-status',state.cleared.includes(s.id)?'Étape terminée.':i===state.stageIndex?'Étape active.':'Étape à venir. Terminez les missions dans l’ordre.');
}
function renderMap(){
 const markers=$('markers'),list=$('list'),focus=document.activeElement?.dataset?.step;
 markers.replaceChildren();list.replaceChildren();
 if(!story){text('counts','0 lieu');list.textContent='Importez une campagne pour commencer.';return}
 const {groups,unplaced}=locationGroups(story.atlas);text('counts',story.atlas.locations.length+' lieux · '+groups.length+' repères · '+unplaced.length+' non situés');
 for(const g of groups){
  const [x,y]=projectLocation(g.lon,g.lat),active=g.locations.some(l=>l.id===current()?.location);
  const marker=svg('g',{class:'pin'+(active?' active':''),role:'button',tabindex:'0','aria-label':g.locations.map(l=>l.title).join(', ')});
  marker.append(svg('circle',{cx:x,cy:y,r:22,class:'hit'}),svg('circle',{cx:x,cy:y,r:12,class:'dot'}),svg('text',{x,y},g.locations.length));
  const select=()=>{filterGroup=g.id;$('filter').value='';showPreview(story.stages.findIndex(s=>g.locations.some(l=>l.id===s.location)));renderMap()};
  marker.onclick=select;marker.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}};markers.append(marker);
 }
 const allowed=filterGroup?new Set(groups.find(g=>g.id===filterGroup)?.locations.map(l=>l.id)??[]):null,query=norm($('filter').value.trim());
 story.stages.forEach((s,i)=>{
  const l=location(s.location);
  if((allowed&&!allowed.has(l.id))||(query&&!norm([s.chapter,s.title,s.period,l.title,l.region].join(' ')).includes(query)))return;
  const b=document.createElement('button');b.type='button';b.className='stage-row'+(i===state.stageIndex?' active':'');b.dataset.step=String(i);if(i===state.stageIndex)b.setAttribute('aria-current','step');
  const label=document.createElement('span'),strong=document.createElement('strong'),small=document.createElement('small'),badge=document.createElement('span');
  strong.textContent=s.chapter+' · '+s.title;small.textContent=l.title+' · '+s.period+(l.anchor?'':' · non situé');badge.className='state';badge.textContent=state.cleared.includes(s.id)?'✓':i===state.stageIndex?'En cours':'À venir';
  label.append(strong,small);b.append(label,badge);b.onclick=()=>showPreview(i);list.append(b);
 });
 if(!list.children.length)list.textContent='Aucun résultat.';
 mapView();if(focus)[...list.children].find(e=>e.dataset.step===focus)?.focus({preventScroll:true});
}
$('filter').oninput=()=>{filterGroup=null;renderMap()};$('all').onclick=()=>{filterGroup=null;$('filter').value='';renderMap()};
$('preview-back').onclick=()=>{preview=null;$('preview').hidden=true;filterGroup=null;$('filter').value='';renderMap();$('list').querySelector('[aria-current="step"]')?.scrollIntoView({block:'nearest'})};
function renderJournal(){
 const entries=story&&state?storyJournal(story,state):[];text('journal-count',entries.length+' entrée'+(entries.length===1?'':'s'));const el=$('journal');el.replaceChildren();
 if(!entries.length){el.textContent='Les notes apparaissent à mesure de la progression.';return}
 for(const e of entries){const a=document.createElement('article'),h=document.createElement('strong'),p=document.createElement('p');h.textContent=e.chapter+' · '+e.title;p.textContent=e.note;a.append(h,p);el.append(a)}
}
function syncReader(){
 $('play-panel').classList.toggle('reader-mode',reader);$('reader-mode').setAttribute('aria-pressed',String(reader));
 text('reader-mode',reader?'Revenir en 3D':'Mode lecture accessible');$('reader-mode').disabled=!story||!renderer.ready;
 $('reader-help').hidden=!reader;$('keyboard-help').hidden=reader;
}
function setReader(v){reader=v;held.clear();syncReader();renderState()}
$('reader-mode').onclick=()=>setReader(!reader);
function header(){
 const s=current(),l=location(s.location);
 text('chapter','Scène '+s.chapter+' · '+s.period);text('scene-title',s.title);text('scene-meta',l.title+' · '+l.region+' · fiction');text('transition',s.transition.label);text('scene-intro',s.intro);
 $('story-head').classList.remove('arrival');void $('story-head').offsetWidth;$('story-head').classList.add('arrival');
 renderer.load(pack.scenes[s.location],pack.materials);held.clear();preview=null;$('preview').hidden=true;filterGroup=null;$('filter').value='';
 renderMap();renderState();renderJournal();syncReader();$('map-locate').disabled=!l.anchor;
}
function renderState(){
 const enabled=Boolean(state&&story),play=enabled&&state.mode==='play',mode=state?.mode;
 $('mission-panel').hidden=!enabled||mode==='complete';$('dialogue').hidden=mode!=='dialogue';$('choice').hidden=mode!=='choice';$('stage-done').hidden=!['stage-complete','complete'].includes(mode);
 for(const b of buttons)b.disabled=!play||reader||!renderer.ready;
 $('reset-camera').disabled=!play||reader||!renderer.ready;$('focus-map').disabled=!enabled;
 $('interact').disabled=!play||reader||!renderer.ready;$('reader-action').hidden=!reader||!play;
 $('filter').disabled=$('all').disabled=$('clear').disabled=$('restart').disabled=!enabled;
 if(!enabled)return;
 const s=current(),task=currentTask(pack,state),done=state.cleared.length,total=story.stages.length;
 text('progress',done+' / '+total+' étapes terminées · étape '+(state.stageIndex+1));$('meter').setAttribute('aria-valuenow',String(Math.round(done/total*100)));$('meter-fill').style.width=(done/total*100)+'%';
 text('task-count',Math.min(state.taskIndex,2)+' / 2 objectifs');text('objective',task?.label||'Objectifs terminés');text('scene-status',state.message||(!renderer.ready?'Mode lecture disponible.':''));
 if(mode==='dialogue'){const line=getDialogueLine(pack,state);text('speaker',line.speaker);text('line',line.text);text('dialogue-next',state.dialogueIndex+1===task.dialogue.length?'Terminer le dialogue':'Continuer')}
 if(mode==='choice'){
  text('question',task.question);const options=$('options');options.replaceChildren();
  task.options.forEach((option,i)=>{const b=document.createElement('button');b.textContent=option;b.onclick=()=>update(answerCampaignChoice(pack,state,i));options.append(b)});text('choice-feedback',state.message||'');
 }
 if(mode==='stage-complete'||mode==='complete'){
  const lastStage=state.stageIndex===total-1;text('done-title',mode==='complete'?'Campagne terminée':'Étape terminée');text('done-note',mode==='complete'?'Toutes les étapes ont été parcourues. Le journal reste disponible dans cet onglet.':s.mission.note);
  text('next-transition',mode==='complete'?'':lastStage?'Fin du parcours':story.stages[state.stageIndex+1].transition.label);
  $('next-stage').hidden=mode==='complete';text('next-stage',lastStage?'Terminer la campagne':'Scène suivante');
 }
 updateDistance();
}
function updateDistance(){
 if(!pack||!state||state.mode!=='play'){text('distance','');return}
 if(reader){text('distance','Lecture : déplacement remplacé par une action accessible.');text('reader-action',currentTask(pack,state)?.kind==='talk'?'Lire le dialogue':'Accomplir l’objectif');return}
 const t=taskTarget(pack,state,{reducedMotion:quiet.matches}),near=isInRange(pack,state,{reducedMotion:quiet.matches});
 const d=Math.hypot(t.x-state.player.x,t.z-state.player.z),delta=Math.atan2(t.x-state.player.x,-(t.z-state.player.z))-state.player.yaw,angle=Math.atan2(Math.sin(delta),Math.cos(delta));
 text('distance',(near?'À portée':Math.round(d)+' m · '+(Math.abs(angle)<.35?'devant vous':Math.abs(angle)>2.6?'derrière vous':angle>0?'à droite':'à gauche'))+' · '+(t.npc?'PNJ':'repère doré'));
 text('interact',near?'Interagir maintenant':'Approcher le repère');
}
function update(next){
 if(!state||next===state)return;const cleared=state.cleared.length;state=next;held.clear();renderState();
 if(state.cleared.length!==cleared){renderMap();renderJournal()}
}
function interact(){
 if(!state||state.mode!=='play')return;
 update(reader?readStoryAction(pack,state):interactCampaign(pack,state,{reducedMotion:quiet.matches}));
}
$('interact').onclick=interact;$('reader-action').onclick=interact;$('dialogue-next').onclick=()=>update(continueDialogue(pack,state));
$('next-stage').onclick=()=>{if(!state)return;const next=nextStoryStage(pack,state);if(next===state)return;const old=state.stageIndex;state=next;if(old!==state.stageIndex){header();$('story-head').scrollIntoView({block:'start'});}else{renderState();renderJournal()}};
$('reset-camera').onclick=()=>{if(!state||state.mode!=='play')return;const p=pack.scenes[current().location].spawn;state={...state,player:{x:p[0],z:p[1],yaw:p[2],pitch:0}};held.clear();updateDistance()};
$('focus-map').onclick=()=>$('filter').focus();
function loadStory(raw){
 const parsed=parseStoryManifest(raw),compiled=buildStoryCampaign(parsed);story=parsed;pack=compiled;state=skipCinematic(createCampaign(pack,'story'));
 reader=!renderer.ready;text('page-title',story.title);text('load-status',story.stages.length+' étapes, '+story.atlas.locations.length+' lieux, '+story.characters.length+' profils de personnages importés localement.');$('load-status').classList.remove('error');header();
}
function clear(){
 revision++;story=pack=state=null;reader=false;held.clear();filterGroup=preview=null;mapZoom=1;mapCenter=[540,270];renderer.clear();
 $('manifest').value='';$('filter').value='';$('preview').hidden=true;text('page-title','Campagne narrative locale');text('load-status','Aucune campagne importée.');$('load-status').classList.remove('error');text('chapter','Parcours narratif');text('scene-title','Décor 3D');text('scene-meta','En attente du manifeste.');text('transition','');text('scene-intro','');text('progress','0 étape terminée');$('meter-fill').style.width='0%';$('meter').setAttribute('aria-valuenow','0');$('map-locate').disabled=true;renderMap();mapView();renderState();renderJournal();syncReader();
}
$('manifest').onchange=async()=>{const file=$('manifest').files?.[0];if(!file)return;const v=++revision;try{if(file.size>MAX_STORY_BYTES)throw Error('Fichier trop volumineux');const raw=await file.text();if(v!==revision)return;loadStory(raw)}catch(e){if(v!==revision)return;clear();text('load-status','Import refusé : '+(e.message||'fichier invalide'));$('load-status').classList.add('error')}};
$('clear').onclick=clear;$('restart').onclick=()=>{if(!story)return;state=skipCinematic(createCampaign(pack,'story'));header()};
const keys={ArrowUp:'forward',w:'forward',z:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',ArrowRight:'right',a:'strafeL',q:'strafeL',d:'strafeR'};
window.addEventListener('keydown',e=>{if(!state||e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement||e.target?.closest?.('.pin'))return;const key=keys[e.key]||keys[e.key.toLowerCase()];if(key&&state.mode==='play'&&!reader){e.preventDefault();held.add(key)}else if(e.key.toLowerCase()==='e'){e.preventDefault();if(state.mode==='dialogue')update(continueDialogue(pack,state));else interact()}});
window.addEventListener('keyup',e=>{const key=keys[e.key]||keys[e.key.toLowerCase()];if(key)held.delete(key)});
window.addEventListener('blur',()=>held.clear());
for(const b of buttons){const key=b.dataset.key,release=()=>{held.delete(key);b.setAttribute('aria-pressed','false')};b.addEventListener('pointerdown',e=>{if(!state||b.disabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);held.add(key);b.setAttribute('aria-pressed','true')});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,release)}
let drag=null;
canvas.addEventListener('pointerdown',e=>{if(!state||reader||state.mode!=='play')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus()});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||state?.mode!=='play')return;state={...state,player:{...state.player,yaw:state.player.yaw+(e.clientX-drag.x)*.006,pitch:Math.max(-1.1,Math.min(1.1,state.player.pitch+(e.clientY-drag.y)*.004))}};drag.x=e.clientX;drag.y=e.clientY});
for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,()=>drag=null);
function rendererFor(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl)return {ready:false,load(){},clear(){},draw(){}};
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('shader');return s};
 try{
  const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p,n,c;uniform mat4 vp;varying vec3 col,normal,pos;void main(){pos=p;normal=n;col=c;gl_Position=vp*vec4(p,1.);}');
  const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 col,normal,pos;uniform vec3 eye;void main(){vec3 n=normalize(normal);float light=.43+.53*max(dot(n,normalize(vec3(-.6,.9,.4))),0.);float contact=mix(.78,1.,smoothstep(0.,.6,max(pos.y,0.)));vec3 lit=pow(max(col*light*contact,vec3(0.)),vec3(.75));float fog=clamp(1.-exp(-distance(pos,eye)*.027),0.,.65);gl_FragColor=vec4(mix(lit,vec3(.11,.18,.20),fog),1.);}');
  const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('program');gl.useProgram(prog);
  const staticBuffer=gl.createBuffer(),actorBuffer=gl.createBuffer();
  const attrs=[['p',0],['n',12],['c',24]].map(([name,offset])=>[gl.getAttribLocation(prog,name),offset]);for(const [a] of attrs)gl.enableVertexAttribArray(a);
  function bind(buf){gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(const [a,offset] of attrs)gl.vertexAttribPointer(a,3,gl.FLOAT,false,40,offset)}
  const vp=gl.getUniformLocation(prog,'vp'),eyeU=gl.getUniformLocation(prog,'eye');let count=0,actorCount=0,actorStamp=-1,actorKey='';
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  const mm=(a,b)=>{const out=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)out[col*4+row]+=a[k*4+row]*b[col*4+k];return out};
  function resize(){const w=Math.max(1,Math.min(1200,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.5)))),h=Math.max(1,Math.round(w*10/16));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h)}
  function clear(){count=actorCount=0;actorStamp=-1;actorKey='';resize();gl.clearColor(.055,.105,.13,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  function load(scene,mats){const m=createMeshCollector();addCampaignSet(m,scene,mats,{detail:false});const data=m.data();bind(staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);count=data.length/10;actorStamp=-1;actorKey=''}
  function draw(pack,state,now){
   resize();gl.clearColor(.11,.18,.20,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!count||!state)return;
   const player=state.player,near=.08,far=110,f=1/Math.tan(.90/2),aspect=canvas.width/canvas.height,pr=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
   const eye=[player.x,1.63,player.z],yaw=player.yaw,pitch=player.pitch,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
   const v=new Float32Array([right[0],up[0],-forward[0],0,right[1],up[1],-forward[1],0,right[2],up[2],-forward[2],0,-dot(right,eye),-dot(up,eye),dot(forward,eye),1]);
   gl.uniformMatrix4fv(vp,false,mm(pr,v));gl.uniform3fv(eyeU,eye);bind(staticBuffer);gl.drawArrays(gl.TRIANGLES,0,count);
   const st=currentStage(pack,state),key=st.id+':'+state.taskIndex+':'+state.mode;
   if(key!==actorKey||(!quiet.matches&&now-actorStamp>90)){
    const m=createMeshCollector(),target=taskTarget(pack,state,{reducedMotion:quiet.matches});
    for(const n of st.npcs){let pose=npcPose(n,state.elapsed,quiet.matches);if(n===st.npcs[0])pose={...pose,heading:Math.atan2(player.x-pose.x,-(player.z-pose.z)),gesture:state.mode==='dialogue'};addCampaignCharacter(m,pack.characters[n.character],pose,{detail:false})}
    if(target){const c=[.95,.72,.24];m.box(target.x,.025,target.z,1.7,.035,.075,c);m.box(target.x,.025,target.z,.075,.035,1.7,c);if(target.npc)m.box(target.x,2.04,target.z,.22,.22,.22,c)}
    const data=m.data();bind(actorBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);actorCount=data.length/10;actorKey=key;actorStamp=now;
   }
   bind(actorBuffer);gl.drawArrays(gl.TRIANGLES,0,actorCount);
  }
  clear();return {ready:true,load,draw,clear};
 }catch{return {ready:false,load(){},draw(){},clear(){}}}
}
function frame(now){
 const dt=Math.max(0,Math.min(.06,(now-(last||now))/1000));last=now;
 if(state&&!reader&&renderer.ready){const pressed=k=>held.has(k)?1:0;state=stepCampaign(pack,state,{forward:pressed('forward')-pressed('back'),strafe:pressed('strafeR')-pressed('strafeL'),turn:pressed('right')-pressed('left')},dt);renderer.draw(pack,state,now);if(state.mode==='play')updateDistance()}
 requestAnimationFrame(frame);
}
renderState();syncReader();mapView();requestAnimationFrame(frame);
