import {createCampaignSurfaceMesh} from './mission-campaign-surface.mjs';
import {destinationBeacon} from './city-wayfinding.mjs';
import {helpResident,favorTarget,compileAdventure,consequences,recordDecision,crossPassage,saveAdventure,restoreAdventure,ending,startRide,stepRide,drawRide,rideCue} from './mission-adventure.mjs';
/** Private story player, no embedded narrative or persistence. */
import {cityDoor} from './mission-city-doors.mjs';
import {parseStoryManifest,buildStoryCampaign,MAX_STORY_BYTES,readStoryAction,storyJournal,nextStoryStage} from './mission-campaign-story.mjs';
import {locationGroups,projectLocation} from './mission-campaign-location-atlas.mjs';
import {createCampaign,skipCinematic,stepCampaign,interactCampaign,continueDialogue,answerCampaignChoice,getDialogueLine,currentStage,currentTask,taskTarget,isInRange,npcPose} from './mission-campaign-core.mjs';
import {createMeshCollector,addCampaignSet,addCampaignCharacter} from './mission-campaign-mesh.mjs';
import {LIGHTING_PRESETS,filmDirection,buildOpeningFilm,sampleOpeningFilm,playerFilmCamera,dialogueFilmCamera,directedActorPose} from './mission-campaign-director.mjs';

import {parseAmbientBank,createAmbientMixer,ambienceForLocation,MAX_AMBIENT_BYTES} from './mission-campaign-ambient.mjs';

const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const svg=(tag,attrs={},text)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e};
const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const text=(id,value)=>{$(id).textContent=value};
const canvas=$('world'),buttons=[...document.querySelectorAll('[data-key]')],held=new Set();
const quiet=window.matchMedia('(prefers-reduced-motion: reduce)');
let story=null,pack=null,state=null,reader=false,filterGroup=null,preview=null,revision=0,mapZoom=1,mapCenter=[540,270],mapDrag=null,last=0;
let filmEnabled=!quiet.matches,opening=null,filmPlan=null,direction=null,performanceClock=0,lastShot='';
const renderer=rendererFor(canvas);
let soundRevision=0;
const mixer=createAmbientMixer({onChange:syncSound});
function syncSound(){
 const s=mixer.snapshot();
 $('sound-toggle').disabled=!story||!s.hasBank||s.activating;
 $('sound-toggle').setAttribute('aria-pressed',String(s.enabled));
 text('sound-toggle',s.activating?'Activation…':s.enabled?'Couper le son':'Activer le son');
 text('sound-status',s.status);text('sound-label',s.label);
}
function loadAmbientBank(raw){mixer.setBank(parseAmbientBank(raw));syncSound()}
$('sound-toggle').onclick=()=>{if(mixer.snapshot().enabled)mixer.disable();else void mixer.enable()};
$('sound-volume').oninput=e=>mixer.setVolume(Number(e.target.value)/100);
$('sound-bank').onchange=async()=>{const f=$('sound-bank').files?.[0];if(!f)return;const version=++soundRevision;try{if(f.size>MAX_AMBIENT_BYTES)throw Error('Banque sonore trop volumineuse');const raw=await f.text();if(version===soundRevision)loadAmbientBank(raw)}catch(e){if(version===soundRevision)text('sound-status','Import refusé : '+(e.message||'fichier invalide'))}};
function renderCast(s){
 const el=$('cast-list');el.replaceChildren();$('cast-box').hidden=!s;
 if(!s)return;
 for(const id of s.cast){const c=pack.characters[id],item=document.createElement('div'),name=document.createElement('strong');item.className='cast-item';name.textContent=c.name;item.append(name);if(c.appearance){const note=document.createElement('p');note.textContent=c.appearance.note;item.append(note)}el.append(item)}
}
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
 const {groups,unplaced}=locationGroups(story.atlas);text('counts',story.atlas.locations.length+' lieux · '+groups.length+' repères · '+unplaced.length+' dans Culture City');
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
  strong.textContent=s.chapter+' · '+s.title;small.textContent=l.title+' · '+s.period+(l.anchor?'':' · Culture City / '+cityDoor(l));badge.className='state';badge.textContent=state.cleared.includes(s.id)?'✓':i===state.stageIndex?'En cours':'À venir';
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
function filmUI(){
 const active=Boolean(story&&state),can=active&&!reader&&renderer.ready&&!quiet.matches;
 $('cinema-toggle').disabled=!can;$('cinema-toggle').setAttribute('aria-pressed',String(filmEnabled&&can));text('cinema-toggle',filmEnabled&&can?'Cinéma activé':'Cinéma désactivé');
 $('replay-film').disabled=!can||!filmEnabled||!filmPlan?.duration||Boolean(opening)||state?.mode!=='play';
 $('skip-film').hidden=!opening;$('film-progress').hidden=!opening;
 text('film-status',quiet.matches?'Mouvement réduit':opening?'Ouverture cinématographique':filmEnabled&&active?'Plans et portraits automatiques':'');
 const framed=Boolean(opening||can&&filmEnabled&&state?.mode==='dialogue');
 const dialogueFrame=framed&&!opening&&state?.mode==='dialogue';$('viewport').classList.toggle('is-film',framed);$('viewport').classList.toggle('is-dialogue',dialogueFrame);$('shot-caption').hidden=!framed;$('film-subtitle').hidden=!dialogueFrame;
 if(!framed){$('film-fade').style.opacity='0';lastShot='';}
 else if(!opening){text('shot-label','Portrait · dialogue');text('shot-index','');$('film-fade').style.opacity='0';lastShot='dialogue';}
}
function endOpening(){if(!opening)return;opening=null;held.clear();lastShot='';filmUI();renderState()}
function beginOpening(){if(!filmEnabled||quiet.matches||reader||!renderer.ready||!filmPlan?.duration||state?.mode!=='play')return;opening={elapsed:0};held.clear();lastShot='';filmUI();renderState()}
$('cinema-toggle').onclick=()=>{filmEnabled=!filmEnabled;if(!filmEnabled)endOpening();filmUI();renderState()};
$('replay-film').onclick=beginOpening;$('skip-film').onclick=endOpening;
function setReader(v){if(v){toggleView(false);ride=null}reader=v;endOpening();held.clear();syncReader();filmUI();renderState()}
$('reader-mode').onclick=()=>setReader(!reader);
quiet.addEventListener?.('change',()=>{if(quiet.matches){filmEnabled=false;endOpening()}filmUI();renderState()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.ready=false;setReader(true);text('film-status','Rendu 3D indisponible : mode lecture. Rechargez la page pour réessayer.')});
function syncDoor(loc){
 const frame=window.frameElement;
 if(frame?.getAttribute('src')==='./mission-campaign-story.html'){
  frame.dispatchEvent(new CustomEvent('story-door',{detail:cityDoor(loc)}));
  $('back-link').hidden=true;
 }
}

let game=null,historyBook={},ride=null,rideDone=false,spokenAt=0;
const rule=()=>game?.rules[state?.stageIndex];
function toggleView(active){
 if(reader)active=false;
 document.body.classList.toggle('playing',active);
 text('immersive',active?'Quitter la vue':'Vue immersive');
}
$('immersive').onclick=()=>toggleView(!document.body.classList.contains('playing'));
window.addEventListener('keydown',e=>{if(e.key==='Escape')toggleView(false)});
$('checkpoint-out').onclick=()=>{
 if(!game)return;
 const blob=new Blob([saveAdventure(game,state,historyBook)],{type:'application/json'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download='art-hunter-partie.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('checkpoint-in').onchange=async e=>{
 const file=e.target.files?.[0],source=game;
 if(!file||!source)return;
 try{
  if(file.size>65536)throw Error();
  const data=restoreAdventure(source,await file.text());
  if(source!==game)return;
  resumeAdventure(data);text('checkpoint-note','Partie restaurée.');
 }catch{text('checkpoint-note','Sauvegarde incompatible.')}
 finally{e.target.value=''}
};
function resumeAdventure(data){
 historyBook=data.history;state=data.state;
 header(true);if(rule()?.ride&&state.taskIndex===1&&!reader&&!quiet.matches)launchRide();
}
function pendingFork(){
 return state?.mode==='stage-complete'&&rule()?.fork&&!Object.hasOwn(historyBook,state.stageIndex);
}
function renderRelations(){
 const f=rule()?.fork;
 $('fork').hidden=!pendingFork();
 $('fork-actions').replaceChildren();
 if(!game?.rules.length){text('relation','');return}
 if(pendingFork()){
  $('stage-done').hidden=true;text('fork-prompt',f.prompt);
  f.answers.forEach((label,i)=>{
   const b=document.createElement('button');b.textContent=label;
   b.onclick=()=>{if(!pendingFork())return;historyBook=recordDecision(game,state,historyBook,i);renderState()};
   $('fork-actions').append(b);
  });
 }
 const {trust}=consequences(game,historyBook,state.stageIndex);
 text('relation','Confiance · '+story.characters.map(c=>c.name+' '+trust[c.id]).join('   ·   '));
 if(state.done)text('done-note',ending(game,historyBook));
 else if(f&&Object.hasOwn(historyBook,state.stageIndex))text('done-note',current().mission.note+' · '+f.answers[historyBook[state.stageIndex]]);
}
let voicesEnabled=false,utterance=null,wordStart=null;
function stopVoice(){
 if(utterance){utterance=null;window.speechSynthesis.cancel()}
 wordStart=null;
}
const localVoices=()=>window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^fr(-|_|$)/i.test(v.lang))||[];
function speakLine(){
 stopVoice();
 if(!voicesEnabled||state?.mode!=='dialogue'||document.hidden||window.frameElement?.hidden)return;
 const voices=localVoices();
 if(!voices.length)return;
 const line=getDialogueLine(pack,state),id=current().dialogue[state.dialogueIndex].speaker;
 const index=story.characters.findIndex(c=>c.id===id)+1;
 const speech=new window.SpeechSynthesisUtterance(line.text);
 speech.voice=voices[index%voices.length];speech.lang=speech.voice.lang;
 speech.pitch=.94+.055*(index%4);speech.rate=.96;
 speech.onboundary=e=>{if(utterance===speech)wordStart={offset:e.charIndex,time:performanceClock}};
 speech.onend=speech.onerror=()=>{if(utterance===speech){utterance=null;wordStart={offset:line.text.length,time:performanceClock}}};
 utterance=speech;window.speechSynthesis.speak(speech);
}
$('voices').onclick=()=>{
 voicesEnabled=!voicesEnabled&&Boolean(window.SpeechSynthesisUtterance&&localVoices().length);
 text('voices',voicesEnabled?'Couper les voix':localVoices().length?'Voix locales':'Voix française locale indisponible');
 $('voices').setAttribute('aria-pressed',String(voicesEnabled));speakLine();
};
window.addEventListener('blur',stopVoice);
window.addEventListener('pagehide',stopVoice);
window.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
function showFavor(){
 const f=rule()?.favor;
 $('favor').hidden=!f||state.mode!=='play'||!!ride||!!opening;
 if($('favor').hidden)return;
 const p=favorTarget(game,state,historyBook,quiet.matches),button=$('help-resident');
 const name=pack.characters[current().cast[1]].name;
 button.hidden=!p;
 const label=name+' · '+(!p?f.thanks+' (+1)':f.request);
 if($('request').textContent!==label)text('request',label);
 if(!p)return;
 const delta=Math.atan2(p.x-state.player.x,state.player.z-p.z)-state.player.yaw;
 const angle=Math.atan2(Math.sin(delta),Math.cos(delta));
 const hint=Math.abs(angle)<.4?'↑':Math.abs(angle)>2.6?'↓':angle>0?'→':'←';
 button.disabled=!reader&&p.distance>1.8;
 const caption=['Accepter','Prendre','Rapporter'][p.step]+' · '+f.item+(button.disabled?' '+hint+' '+Math.ceil(p.distance)+' m':' (F)');
 if(button.textContent!==caption)button.textContent=caption;
}
function assist(){
 if(!state||ride||opening)return;
 historyBook=helpResident(game,state,historyBook,{reader,reduced:quiet.matches});
 renderRelations();showFavor();
}
$('help-resident').onclick=assist;
function header(resuming=false){
 ride=null;rideDone=state.taskIndex===2;
 $('adventure-tools').hidden=!game.rules.length;
 const echo=consequences(game,historyBook,state.stageIndex).lines;
 const task=currentStage(pack,state).tasks[0];
 task.dialogue[0].text=[...echo,current().dialogue[0].text].join(' ');

 syncDoor(location(current().location));
 const s=current(),l=location(s.location);
 text('chapter','Scène '+s.chapter+' · '+s.period);text('scene-title',s.title);text('scene-meta',l.title+' · '+(l.anchor?l.region:'Culture City / '+cityDoor(l))+' · fiction');text('transition',s.transition.label);text('scene-intro',s.intro);
 $('story-head').classList.remove('arrival');void $('story-head').offsetWidth;$('story-head').classList.add('arrival');
 renderer.load(pack.scenes[s.location],pack.materials);direction=filmDirection(s,l);filmPlan=buildOpeningFilm(pack.scenes[s.location],currentStage(pack,state),direction);opening=null;performanceClock=0;lastShot='';text('direction-note',LIGHTING_PRESETS[direction.lighting].label+' · '+direction.note);text('architecture-note',l.design?.note||'');renderCast(s);mixer.select(ambienceForLocation(l));syncSound();held.clear();preview=null;$('preview').hidden=true;filterGroup=null;$('filter').value='';
 renderMap();renderState();renderJournal();syncReader();filmUI();$('map-locate').disabled=!l.anchor;if(!resuming)beginOpening();
}
function renderState(){
 spokenAt=performanceClock;speakLine();showFavor();
 const enabled=Boolean(state&&story),play=enabled&&state.mode==='play'&&!opening,mode=state?.mode;
 $('mission-panel').hidden=!enabled||mode==='complete'||Boolean(opening);$('dialogue').hidden=mode!=='dialogue';$('choice').hidden=mode!=='choice';$('stage-done').hidden=!['stage-complete','complete'].includes(mode);
 for(const b of buttons)b.disabled=!play||reader||!renderer.ready;
 $('reset-camera').disabled=!play||reader||!renderer.ready;$('focus-map').disabled=!enabled;
 $('interact').disabled=!play||reader||!renderer.ready;$('reader-action').hidden=!reader||!play;
 $('filter').disabled=$('all').disabled=$('clear').disabled=$('restart').disabled=!enabled;
 filmUI();mixer.setDucked(mode==='dialogue');syncSound();if(!enabled)return;
 const s=current(),task=currentTask(pack,state),done=state.cleared.length,total=story.stages.length;
 text('progress',done+' / '+total+' étapes terminées · étape '+(state.stageIndex+1));$('meter').setAttribute('aria-valuenow',String(Math.round(done/total*100)));$('meter-fill').style.width=(done/total*100)+'%';
 if(rule()?.passage&&mode==='stage-complete')text('next-transition','Descends à pied par le tunnel éclairé.');
 text('task-count',Math.min(state.taskIndex,2)+' / 2 objectifs');text('objective',task?.label||'Objectifs terminés');text('scene-status',state.message||(!renderer.ready?'Mode lecture disponible.':''));
 if(mode==='dialogue'){const line=getDialogueLine(pack,state);text('speaker',line.speaker);text('line',line.text);text('subtitle-speaker',line.speaker);text('subtitle-text',line.text);text('dialogue-next',state.dialogueIndex+1===task.dialogue.length?'Terminer le dialogue':'Continuer')}
 if(mode==='choice'){
  text('question',task.question);const options=$('options');options.replaceChildren();
  task.options.forEach((option,i)=>{const b=document.createElement('button');b.textContent=option;b.onclick=()=>update(answerCampaignChoice(pack,state,i));options.append(b)});text('choice-feedback',state.message||'');
 }
 if(mode==='stage-complete'||mode==='complete'){
  const lastStage=state.stageIndex===total-1;text('done-title',mode==='complete'?'Campagne terminée':'Étape terminée');text('done-note',mode==='complete'?'Toutes les étapes ont été parcourues. Le journal reste disponible dans cet onglet.':s.mission.note);
  text('next-transition',mode==='complete'?'':lastStage?'Fin du parcours':story.stages[state.stageIndex+1].transition.label);
  $('next-stage').hidden=mode==='complete';text('next-stage',lastStage?'Terminer la campagne':'Scène suivante');
 }
 if(rule()?.passage&&mode==='stage-complete'&&!reader){
  text('next-stage','Ouvrir la galerie');
  text('next-transition','Avance sous les arches lumineuses pour retrouver ton guide.');
 }
 renderRelations();
 updateDistance();
}
function updateDistance(){
 showFavor();
 if(!pack||!state||state.mode!=='play'||opening){text('distance','');return}
 if(ride){text('objective',ride.mode==='rail'?'Navette · franchis les portiques':'Poursuite · garde le véhicule en vue');text('distance',ride.failed?'Trajet manqué. Appuie sur E pour réessayer.':rideCue(ride));text('interact',ride.failed?'Réessayer':'← → Direction · ↑ Vitesse');return}
 if(reader){text('distance','Lecture : déplacement remplacé par une action accessible.');text('reader-action',currentTask(pack,state)?.kind==='talk'?'Lire le dialogue':'Accomplir l’objectif');return}
 const t=taskTarget(pack,state,{reducedMotion:quiet.matches}),near=isInRange(pack,state,{reducedMotion:quiet.matches});
 const d=Math.hypot(t.x-state.player.x,t.z-state.player.z),delta=Math.atan2(t.x-state.player.x,-(t.z-state.player.z))-state.player.yaw,angle=Math.atan2(Math.sin(delta),Math.cos(delta));
 text('distance',(near?'À portée':Math.round(d)+' m · '+(Math.abs(angle)<.35?'devant vous':Math.abs(angle)>2.6?'derrière vous':angle>0?'à droite':'à gauche'))+' · '+(t.npc?'PNJ':'repère doré'));
 text('interact',near?'Interagir maintenant':'Approcher le repère');
}
function launchRide(){
  const score=consequences(game,historyBook,state.stageIndex).trust[current().cast[0]];
  ride=startRide(rule().ride,score>0);held.clear();renderState();
}
function update(next){
 if(!state||next===state)return;const cleared=state.cleared.length;state=next;held.clear();if(rule()?.ride&&state.taskIndex===1&&!rideDone&&!reader&&!quiet.matches&&state.mode==='play')launchRide();else renderState();
 if(state.cleared.length!==cleared){renderMap();renderJournal()}
}
function interact(){
 if(ride){if(ride.failed)launchRide();return}
 if(!state||state.mode!=='play'||opening)return;
 update(reader?readStoryAction(pack,state):interactCampaign(pack,state,{reducedMotion:quiet.matches}));
}
$('interact').onclick=interact;$('reader-action').onclick=interact;$('dialogue-next').onclick=()=>update(continueDialogue(pack,state));
$('next-stage').onclick=()=>{if(!state||pendingFork())return;const next=nextStoryStage(pack,state);if(next===state)return;const old=state.stageIndex,passage=rule()?.passage&&!reader;
 state=passage?crossPassage(game,state,next):next;
 if(old!==state.stageIndex){header(passage);
 if(!passage)routeFromCity();
 $('story-head').scrollIntoView({block:'start'});}else{renderState();renderJournal()}};
$('reset-camera').onclick=()=>{if(!state||state.mode!=='play'||opening)return;const p=pack.scenes[current().location].spawn;state={...state,player:{x:p[0],z:p[1],yaw:p[2],pitch:0}};held.clear();updateDistance()};
$('focus-map').onclick=()=>$('filter').focus();
function routeFromCity(){
 if(!reader&&game.rules.length&&cityDoor(location(current().location))&&window.frameElement?.getAttribute('src')==='./mission-campaign-story.html'){
  window.frameElement.dispatchEvent(new CustomEvent('story-route'));
 }
}
function loadStory(raw){
 game=compileAdventure(raw);historyBook={};story=game.story;pack=game.pack;state=skipCinematic(createCampaign(pack,'story'));
 reader=!renderer.ready;text('page-title',story.title);text('load-status',story.stages.length+' étapes, '+story.atlas.locations.length+' lieux, '+story.characters.length+' profils de personnages importés localement.');$('load-status').classList.remove('error');header();routeFromCity();
}
function clear(){
 syncDoor(null);game=null;historyBook={};ride=null;toggleView(false);$('fork').hidden=true;$('adventure-tools').hidden=true;text('relation','');
 revision++;soundRevision++;mixer.setBank(null);$('sound-bank').value='';story=pack=state=null;reader=false;opening=filmPlan=direction=null;performanceClock=0;lastShot='';text('direction-note','');text('architecture-note','');renderCast(null);held.clear();filterGroup=preview=null;mapZoom=1;mapCenter=[540,270];renderer.clear();
 $('manifest').value='';$('filter').value='';$('preview').hidden=true;text('page-title','Campagne narrative locale');text('load-status','Aucune campagne importée.');$('load-status').classList.remove('error');text('chapter','Parcours narratif');text('scene-title','Décor 3D');text('scene-meta','En attente du manifeste.');text('transition','');text('scene-intro','');text('progress','0 étape terminée');$('meter-fill').style.width='0%';$('meter').setAttribute('aria-valuenow','0');$('map-locate').disabled=true;renderMap();mapView();renderState();renderJournal();syncReader();filmUI();
}
$('manifest').onchange=async()=>{const file=$('manifest').files?.[0];if(!file)return;const v=++revision;try{if(file.size>MAX_STORY_BYTES)throw Error('Fichier trop volumineux');const raw=await file.text();if(v!==revision)return;loadStory(raw)}catch(e){if(v!==revision)return;clear();text('load-status','Import refusé : '+(e.message||'fichier invalide'));$('load-status').classList.add('error')}};
$('clear').onclick=clear;$('restart').onclick=()=>{if(!story)return;historyBook={};state=skipCinematic(createCampaign(pack,'story'));header();routeFromCity()};
const keys={ArrowUp:'forward',w:'forward',z:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',ArrowRight:'right',a:'strafeL',q:'strafeL',d:'strafeR'};
window.addEventListener('keydown',e=>{if(!state||e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement||e.target?.closest?.('.pin'))return;if(opening){if(e.key==='Escape'||e.key.toLowerCase()==='e'){e.preventDefault();endOpening()}return}const key=keys[e.key]||keys[e.key.toLowerCase()];if(key&&state.mode==='play'&&!reader){e.preventDefault();held.add(key)}else if(e.key.toLowerCase()==='f'&&!e.repeat&&state.mode==='play'){e.preventDefault();assist()}else if(e.key.toLowerCase()==='e'){e.preventDefault();if(state.mode==='dialogue')update(continueDialogue(pack,state));else interact()}});
window.addEventListener('keyup',e=>{const key=keys[e.key]||keys[e.key.toLowerCase()];if(key)held.delete(key)});
window.addEventListener('blur',()=>held.clear());
for(const b of buttons){const key=b.dataset.key,release=()=>{held.delete(key);b.setAttribute('aria-pressed','false')};b.addEventListener('pointerdown',e=>{if(!state||b.disabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);held.add(key);b.setAttribute('aria-pressed','true')});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,release)}
let drag=null;
canvas.addEventListener('pointerdown',e=>{if(!state||reader||state.mode!=='play'||opening)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus()});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||state?.mode!=='play'||opening)return;state={...state,player:{...state.player,yaw:state.player.yaw+(e.clientX-drag.x)*.006,pitch:Math.max(-1.1,Math.min(1.1,state.player.pitch+(e.clientY-drag.y)*.004))}};drag.x=e.clientX;drag.y=e.clientY});
for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,()=>drag=null);
function rendererFor(canvas){
 const unavailable={ready:false,load(){},clear(){},draw(){}};
 let gl;try{gl=canvas.getContext('webgl',{antialias:true,alpha:false})}catch{return unavailable}
 if(!gl)return unavailable;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('shader');return s}
 function program(vs,fs){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('program');return p}
 try{
  const geometry=program(
   'attribute vec3 p,n,c;attribute float e;varying mediump float surface;uniform mat4 vp;varying vec3 col,normal,pos;void main(){surface=e;pos=p;normal=n;col=c;gl_Position=vp*vec4(p,1.);}',
   `precision mediump float;
    varying vec3 col,normal,pos;varying mediump float surface;
    uniform vec3 eye,keyColor,fillColor,rimColor,keyDir,fogColor;
    uniform float ambient,power,density,exposure,vignette;
    uniform vec2 screenSize;
    void main(){
     vec3 n=normalize(normal),towards=normalize(eye-pos),key=normalize(keyDir);
     float direct=max(dot(n,key),0.),bounce=.5+.5*max(n.y,0.);
     float edge=pow(1.-clamp(abs(dot(n,towards)),0.,1.),2.)*max(dot(n,-key),0.);
     float contact=mix(.70,1.,smoothstep(0.,.9,max(pos.y,0.)));
     vec3 light=ambient*fillColor*bounce+power*direct*keyColor+.19*fillColor+.30*edge*rimColor;
     float grain=fract(sin(dot(floor(pos*24.),vec3(3.1,7.7,1.3)))*173.5);
     vec2 uv=abs(n.y)>.75?pos.xz:(abs(n.x)>abs(n.z)?pos.zy:pos.xy);
     float fade=1.-smoothstep(6.,21.,distance(pos,eye));
     float relief=mix(.96,1.04,grain),spec=.06,glow=0.;
     if(abs(surface-1.)<.5||abs(surface-3.)<.5){
      vec2 tile=uv*(surface<2.?vec2(1.6,3.):vec2(1.15));
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 joint=abs(fract(tile)-.5);
      relief*=1.-.39*fade*smoothstep(.462,.493,max(joint.x,joint.y));
      spec=.12;
     }else if(abs(surface-4.)<.5){
      float wood=uv.y*55.+3.*sin(uv.x*2.+uv.y*4.);
      relief*=.94+fade*(.085*sin(wood)+.035*sin(wood*2.7));
     }else if(abs(surface-7.)<.5){
      relief*=.95+.09*sin(uv.y*6.+sin(uv.x*4.))+.1*(grain-.5);
     }else if(abs(surface-8.)<.5){spec=.46;relief+=.14*edge;}
     else if(surface>9.5){glow=.62;}
     float sheen=pow(max(0.,dot(n,normalize(key+towards))),24.)*spec;
     vec3 lin=max((col*(light*relief+glow)+sheen*keyColor)*contact*exposure,vec3(0.));
     vec3 lit=pow(lin,vec3(.76));
     float fog=clamp(1.-exp(-distance(pos,eye)*density),0.,.82);
     vec2 q=gl_FragCoord.xy/max(screenSize,vec2(1.))-.5;
     float edgeDark=1.-vignette*smoothstep(.22,.72,length(q));
     gl_FragColor=vec4(clamp(mix(lit,fogColor,fog)*edgeDark,0.,1.),1.);
    }`);
  const sky=program(
   'attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}',
   `precision mediump float;varying vec2 uv;
    uniform vec3 topColor,horizonColor,glowColor;
    uniform float pitch,azimuth,vignette;
    void main(){
     float y=clamp(uv.y+pitch*.45,0.,1.);
     vec3 grad=mix(horizonColor,topColor,smoothstep(.22,1.,y));
     vec2 sun=vec2(.5+sin(azimuth)*.40,.48-pitch*.24);
     float glow=exp(-length((uv-sun)*vec2(1.0,1.55))*6.)*.20;
     float dark=1.-vignette*smoothstep(.22,.72,length(uv-.5));
     gl_FragColor=vec4(clamp(mix(grad,glowColor,glow)*dark,0.,1.),1.);
    }`);
  const staticBuffer=gl.createBuffer(),actorBuffer=gl.createBuffer(),skyBuffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const aSky=gl.getAttribLocation(sky,'a');
  const attrs=[['p',0],['n',12],['c',24],['e',36]].map(([name,offset])=>[gl.getAttribLocation(geometry,name),offset]);
  const uniform=(p,names)=>Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(p,name)]));
  const g=uniform(geometry,['vp','eye','keyColor','fillColor','rimColor','keyDir','fogColor','ambient','power','density','exposure','vignette','screenSize']);
  const b=uniform(sky,['topColor','horizonColor','glowColor','pitch','azimuth','vignette']);
  function bind(buf){gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(const [a,offset] of attrs){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,offset===36?1:3,gl.FLOAT,false,40,offset)}}
  let count=0,actorCount=0,actorStamp=-1,actorKey='',floorColor=[.32,.37,.36];
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  const mm=(a,b)=>{const out=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)out[col*4+row]+=a[k*4+row]*b[col*4+k];return out};
  function resize(){const w=Math.max(1,Math.min(1200,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.5)))),h=Math.max(1,Math.round(w*10/16));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h)}
  function clear(){count=actorCount=0;actorStamp=-1;actorKey='';resize();gl.clearColor(.055,.105,.13,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  function load(scene,mats){const data=createCampaignSurfaceMesh(scene,mats,createMeshCollector,addCampaignSet,{detail:canvas.clientWidth>=800});gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);count=data.length/10;actorStamp=-1;actorKey='';floorColor=mats[scene.objects[0]?.material]?.color||floorColor}
  function shadow(m,x,z){const c=floorColor.map(v=>v*.60),p=[x,.012,z];for(let i=0;i<16;i++){const a=i*Math.PI/8,b=(i+1)*Math.PI/8;const q=[x+.44*Math.cos(a),.012,z+.29*Math.sin(a)],r=[x+.44*Math.cos(b),.012,z+.29*Math.sin(b)];m.quad(p,q,r,r,c)}}
  function draw(pack,state,now,view,dir,filmActive,clock,openingFrame){
   if(!count||!state||!view||!dir)return;
   resize();const light=LIGHTING_PRESETS[dir.lighting],vignette=filmActive?.18:.07;
   gl.clearColor(...light.horizon,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   // Sky gradient is an actual full-screen pass, not an external image.
   gl.disable(gl.DEPTH_TEST);gl.depthMask(false);for(const [a] of attrs)gl.disableVertexAttribArray(a);
   gl.useProgram(sky);gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.enableVertexAttribArray(aSky);gl.vertexAttribPointer(aSky,2,gl.FLOAT,false,0,0);
   gl.uniform3fv(b.topColor,light.top);gl.uniform3fv(b.horizonColor,light.horizon);gl.uniform3fv(b.glowColor,light.key);
   gl.uniform1f(b.pitch,view.pitch);gl.uniform1f(b.azimuth,view.yaw);gl.uniform1f(b.vignette,vignette);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(aSky);
   gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.useProgram(geometry);
   const near=.08,far=110,f=1/Math.tan(view.fov/2),aspect=canvas.width/canvas.height,pr=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
   const eye=[view.x,view.y,view.z],yaw=view.yaw,pitch=view.pitch,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
   const v=new Float32Array([right[0],up[0],-forward[0],0,right[1],up[1],-forward[1],0,right[2],up[2],-forward[2],0,-dot(right,eye),-dot(up,eye),dot(forward,eye),1]);
   gl.uniformMatrix4fv(g.vp,false,mm(pr,v));gl.uniform3fv(g.eye,eye);gl.uniform3fv(g.keyColor,light.key);gl.uniform3fv(g.fillColor,light.fill);gl.uniform3fv(g.rimColor,light.rim);gl.uniform3fv(g.keyDir,light.dir);gl.uniform3fv(g.fogColor,light.fog);
   gl.uniform1f(g.ambient,light.ambient);gl.uniform1f(g.power,light.power);gl.uniform1f(g.density,light.density);gl.uniform1f(g.exposure,light.exposure);gl.uniform1f(g.vignette,vignette);gl.uniform2f(g.screenSize,canvas.width,canvas.height);
   if(ride){
    const moving=createMeshCollector();drawRide(moving,ride);const vertices=moving.data();
    gl.bindBuffer(gl.ARRAY_BUFFER,actorBuffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
    bind(actorBuffer);gl.drawArrays(gl.TRIANGLES,0,vertices.length/10);actorKey='';return;
   }
   bind(staticBuffer);gl.drawArrays(gl.TRIANGLES,0,count);
   const st=currentStage(pack,state),key=st.id+':'+(historyBook['favor-'+state.stageIndex]||0)+':'+state.taskIndex+':'+state.mode+':'+state.dialogueIndex+':'+(openingFrame?.shotIndex||0)+':'+filmActive;
   if(key!==actorKey||(!quiet.matches&&now-actorStamp>50)){
    const m=createMeshCollector(),target=taskTarget(pack,state,{reducedMotion:quiet.matches});
    for(const n of st.npcs){
     const acting=openingFrame?{...state,elapsed:clock}:state;
     const pose=directedActorPose(pack,acting,n,current(),dir,view,clock,Boolean(openingFrame),quiet.matches);
     if(openingFrame&&n!==st.npcs[0]&&pose.walking)pose.gesture=.24;
     if(pose.speaking)pose.gesture=Math.max(pose.gesture,quiet.matches?0:.3);
     if(pose.speaking&&!quiet.matches){
      const line=getDialogueLine(pack,state).text,t=wordStart?wordStart.offset+(clock-wordStart.time)*13:(clock-spokenAt)*13,letter=line[Math.floor(t)]||' ';
      pose.mouth=/[aeiouyéèàêô]/i.test(letter)?.8:/[\s.,!?;mbp]/i.test(letter)?0:.27;
     }
     shadow(m,pose.x,pose.z);addCampaignCharacter(m,pack.characters[n.character],pose,{detail:filmActive&&(pose.speaking||Boolean(openingFrame)&&n===st.npcs[0])});
    }
    if(target&&state.mode==='play'&&!openingFrame){
     const favor=favorTarget(game,state,historyBook,quiet.matches);
     // Adapt the city's tapered prism contract to the story mesh collector.
     const beaconMesh={prism(x,y,z,r,h,color,n,top=r){
      const point=(i,radius,dy)=>[x+radius*Math.cos(i*2*Math.PI/n),y+dy,z+radius*Math.sin(i*2*Math.PI/n)];
      for(let i=0;i<n;i++){
       const a=point(i,r,0),b=point(i+1,r,0),c=point(i+1,top,h),d=point(i,top,h);
       m.quad(a,d,c,b,color);
       m.quad([x,y,z],a,b,b,color);
       m.quad([x,y+h,z],c,d,d,color);
      }
     }};
     destinationBeacon(beaconMesh,target,()=>0,clock,quiet.matches,false,[.97,.74,.3]);
     if(favor){
      destinationBeacon(beaconMesh,favor,()=>0,clock,quiet.matches,false,[.28,.94,.76]);
      if(favor.step===1){
       const {x,z}=favor;
       m.box(x,.02,z,.55,.37,.38,[.35,.17,.08]);
       for(const dx of [-.19,.19])m.box(x+dx,.015,z,.042,.39,.395,[.83,.59,.26]);
       m.box(x,.2,z+.197,.11,.11,.02,[.28,.94,.76]);
      }
     }
    }
    const data=m.data();gl.bindBuffer(gl.ARRAY_BUFFER,actorBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);actorCount=data.length/10;actorKey=key;actorStamp=now;
   }
   bind(actorBuffer);gl.drawArrays(gl.TRIANGLES,0,actorCount);
  }
  clear();return {ready:true,load,draw,clear};
 }catch{return unavailable}
}
function frame(now){
 const dt=Math.max(0,Math.min(.06,(now-(last||now))/1000));last=now;
 if(state&&!reader&&renderer.ready&&direction&&!window.frameElement?.hidden&&!document.hidden){
  performanceClock+=dt;let view=playerFilmCamera(state.player),shot=null;
  if(opening){
   opening.elapsed+=dt;shot=sampleOpeningFilm(filmPlan,opening.elapsed);
   if(!shot){endOpening()}else{view=shot.camera;$('film-fade').style.opacity=String(shot.fade);$('film-progress-fill').style.width=Math.min(100,opening.elapsed/filmPlan.duration*100)+'%';
    if(lastShot!==shot.label){text('shot-label',shot.label);text('shot-index',shot.shotIndex+' / '+shot.totalShots);lastShot=shot.label}}
  }
  if(ride){
   const key=k=>Number(held.has(k));
   ride=stepRide(ride,{steer:key('right')+key('strafeR')-key('left')-key('strafeL'),brake:key('back'),boost:key('forward')},dt);
   view={x:ride.lane*1.6,y:3.2,z:6.7,yaw:0,pitch:-.22,fov:.94};
   if(ride.finished){ride=null;rideDone=true;held.clear();renderState();view=playerFilmCamera(state.player)}
   else updateDistance();
  }else if(!opening){
   const pressed=k=>held.has(k)?1:0,previous=state;state=stepCampaign(pack,state,{forward:pressed('forward')-pressed('back'),strafe:pressed('strafeR')-pressed('strafeL'),turn:pressed('right')-pressed('left')},dt);
   if(rule()?.passage&&state.player.z< -12)state=previous;
   view=filmEnabled&&state.mode==='dialogue'?dialogueFilmCamera(pack,state,current(),direction,performanceClock,quiet.matches):playerFilmCamera(state.player);
   if(state.mode==='play')updateDistance();
  }
  renderer.draw(pack,state,now,view,direction,Boolean(opening||filmEnabled&&!quiet.matches&&state.mode==='dialogue'),performanceClock,shot);
 }
 requestAnimationFrame(frame);
}
if(window.frameElement?.getAttribute('src')==='./mission-campaign-story.html'){
 document.body.classList.add('in-city');
 window.frameElement.addEventListener('story-visible',e=>{
  held.clear();drag=null;last=0;
  if(!e.detail){mixer.disable();stopVoice()}
 });
}
syncDoor(null);renderState();syncReader();filmUI();mapView();requestAnimationFrame(frame);
