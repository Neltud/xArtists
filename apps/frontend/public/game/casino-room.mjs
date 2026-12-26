import {buildCasinoRoom} from './casino-room-geometry.mjs';
import {createCasinoRenderer,paintCasinoDemoScreen} from './casino-room-renderer.mjs';
import {REEL_DEMOS,DEMO_SCENES,reelDemoKey,initialReelDemoState,readReelDemoState,pointsForDemo,nextReelDemo,currentReelDemo,reelDemoFrame,demoRules,demoResultText} from './slot-reel-demo.mjs';

export const casinoSpawn=Object.freeze({x:0,z:5.15});
const radius=.32;
export function isCasinoBlocked(room,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x<room.bounds.minX||x>room.bounds.maxX||z<room.bounds.minZ||z>room.bounds.maxZ)return true;
 return room.colliders.some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(z-o.z)<o.d/2+radius);
}
export function stepCasino(room,from,dx,dz){
 if(![dx,dz].every(Number.isFinite))return {...from};
 const travel=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(Math.min(travel,.55)/.12));
 const scale=travel>.55?.55/travel:1;
 let {x,z}=from;
 for(let i=0;i<steps;i++){
  const X=x+dx*scale/steps,Z=z+dz*scale/steps;
  if(!isCasinoBlocked(room,X,z))x=X;
  if(!isCasinoBlocked(room,x,Z))z=Z;
 }
 return {x,z};
}
// The render clock may run slower than the input clock on modest devices.
// Integrate a bounded visible-frame interval in collision-checked substeps;
// do not silently reduce walking speed to 3.25 * 0.05 m per rendered frame.
export function walkCasinoFrame(room,from,yaw,x,forward,dt){
 if(![yaw,x,forward,dt].every(Number.isFinite)||dt<=0)return {...from};
 const elapsed=Math.min(.25,dt),steps=Math.ceil(elapsed/.05),l=Math.max(1,Math.hypot(x,forward)),factor=3.25*elapsed/steps/l;
 const dx=(x*Math.cos(yaw)+forward*Math.sin(yaw))*factor,dz=(x*Math.sin(yaw)-forward*Math.cos(yaw))*factor;
 let next=from;for(let i=0;i<steps;i++)next=stepCasino(room,next,dx,dz);return next;
}
export function aimCasinoCabinet(room,player,yaw,pitch){
 if(!Number.isFinite(yaw)||!Number.isFinite(pitch)||Math.abs(pitch)>.48)return null;
 let found=null,distance=2.65;
 for(const c of room.cabinets){
  const dx=c.screen.x-player.x,dz=c.screen.z-player.z,len=Math.hypot(dx,dz);
  if(dz>=-.16||len>=distance||len<.01||(dx*Math.sin(yaw)-dz*Math.cos(yaw))/len<.76)continue;
  found=c;distance=len;
 }
 return found;
}

function launchCasino(){
 const $=id=>document.getElementById(id);
 const room=buildCasinoRoom(),canvas=$('roomCanvas'),output=$('roomCredits'),status=$('roomStatus'),spin=$('roomSpin');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),key=reelDemoKey;
 let state=initialReelDemoState(),renderer,raf,last=null,dirty=true,heard=false,audio=null,busy=false,target=null;
 try{state=readReelDemoState(localStorage.getItem(key))}catch{}
 const player={...casinoSpawn};let yaw=0,pitch=.014,moveTime=0;
 const keys=new Set(),pointers=new Map(),paintings=new Map();let look=null;
 const names=['primordial','lune-argent','atelier-neon'],colors=['#efd094','#b6d2fb','#a9e3be'];
 function setStatus(s){if(status.textContent!==s)status.textContent=s}
 function drawScreen(id,frame=null){
  const cabinet=room.cabinets.find(c=>c.id===id),i=names.indexOf(cabinet?.machineId),machine=REEL_DEMOS[cabinet?.machineId],col=colors[i],base=paintings.get(id)||document.createElement('canvas');
  const current=currentReelDemo(cabinet.machineId,state);
  const surface=frame||{grid:current.grid,winningLines:current.winningLines,bonus:current.bonus,revealed:5,progress:current.preview?'Aperçu · 0/4':'Exemple '+current.played+'/'+DEMO_SCENES};
  base.width=480;base.height=252;
  paintCasinoDemoScreen(base.getContext('2d'),machine,col,surface);
  paintings.set(id,base);renderer.paint(id,base);dirty=true;
 }
 function update(){
  const next=aimCasinoCabinet(room,player,yaw,pitch);
  if(target?.id!==next?.id){
   target=next;
   if(!busy){setStatus(target?'Face à '+REEL_DEMOS[target.machineId].name+'.':'Approche une machine.');$('roomBonus').hidden=!(target&&currentReelDemo(target.machineId,state).bonus);}
  }
  const played=target?state.turns[target.machineId]:0,complete=played>=DEMO_SCENES;
  spin.disabled=busy||!target||complete;
  spin.textContent=target?(complete?'Séquence terminée':'Voir exemple '+(played+1)+'/'+DEMO_SCENES+' · '+REEL_DEMOS[target.machineId].name):'Voir un exemple';
  output.value=String(pointsForDemo(state));
  $('roomRules').textContent=target?demoRules(target.machineId):'5 rouleaux · 4 exemples fixes par machine.';
  $('roomProgress').textContent=target?played+'/'+DEMO_SCENES+' exemples consultés':'Choisis une machine';
 }
 function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
 function tap(){
  if(!heard||audio?.state!=='running')return;
  const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(360,t);gain.gain.setValueAtTime(.052,t);gain.gain.exponentialRampToValueAtTime(.001,t+.11);
  osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.12);
 }
 function run(){
  if(spin.disabled||busy||!target)return;
  const id=target.id,result=nextReelDemo(target.machineId,state);if(!result)return;
  busy=true;tap();update();setStatus('Exemple fixe : '+result.name+'…');
  const finish=()=>{
   if(!renderer)return;
   state=result.state;save();
   for(const cabinet of room.cabinets)if(cabinet.machineId===result.id)drawScreen(cabinet.id);
   busy=false;update();setStatus(demoResultText(result));
   $('roomBonus').hidden=!result.bonus;
   $('roomBonus').textContent=result.bonus?'Illustration bonus · cinq symboles spéciaux alignés. Aucun gain.':'';
  };
  $('roomBonus').hidden=true;
  if(reduce.matches){finish();return;}
  const show=(revealed,tick)=>{if(renderer)drawScreen(id,{grid:reelDemoFrame(result,revealed,tick),winningLines:[],revealed,bonus:false,progress:'Exemple '+(result.index+1)+'/'+DEMO_SCENES})};
  show(0,0);
  for(let i=1;i<5;i++)setTimeout(()=>show(i,i),i*125);
  setTimeout(finish,625);
 }
 function fallback(){
  if(raf)cancelAnimationFrame(raf);renderer=null;
  $('roomFallback').hidden=false;$('roomDock').hidden=true;
  canvas.removeAttribute('tabindex');canvas.dataset.ready='false';canvas.setAttribute('aria-busy','false');
  setStatus('Version sans 3D disponible.');
 }
 try{renderer=createCasinoRenderer(canvas,room);}
 catch{fallback();return;}
 for(const cabinet of room.cabinets)drawScreen(cabinet.id);
 update();
 const bindings={arrowup:'forward',w:'forward',z:'forward',arrowdown:'back',s:'back',arrowleft:'left',a:'left',q:'left',arrowright:'right',d:'right'};
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||!renderer)return;
  const k=e.key.toLowerCase();
  if(Object.hasOwn(bindings,k)){keys.add(k);e.preventDefault();}
  else if(k==='e'&&!e.repeat){run();e.preventDefault();}
  else if(k==='pageup'||k==='pagedown'){pitch=Math.min(.57,Math.max(-.57,pitch+(k==='pageup'?.12:-.12)));dirty=true;update();e.preventDefault();}
 });
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 function release(){keys.clear();pointers.clear();look=null;last=null;}
 window.addEventListener('blur',release);document.addEventListener('visibilitychange',release);
 for(const button of document.querySelectorAll('[data-move]')){
  button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,button.dataset.move);e.preventDefault();});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,e=>pointers.delete(e.pointerId));
 }
 canvas.addEventListener('pointerdown',e=>{if(look)return;canvas.setPointerCapture(e.pointerId);look={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};});
 canvas.addEventListener('pointermove',e=>{
  if(look?.id!==e.pointerId)return;
  const dx=e.clientX-look.x,dy=e.clientY-look.y;
  yaw=(yaw-dx*.006)%(2*Math.PI);pitch=Math.min(.57,Math.max(-.57,pitch+dy*.005));
  look.x=e.clientX;look.y=e.clientY;look.moved+=Math.abs(dx)+Math.abs(dy);dirty=true;update();
 });
 canvas.addEventListener('pointerup',e=>{if(look?.id!==e.pointerId)return;look=null;});
 for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(look?.id===e.pointerId)look=null;});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
 spin.onclick=run;
 $('roomReset').onclick=()=>{if(busy)return;state=initialReelDemoState();save();for(const cabinet of room.cabinets)drawScreen(cabinet.id);$('roomBonus').hidden=true;update();setStatus('Exemples réinitialisés.');};
 $('roomSound').onclick=async()=>{
  if(heard)heard=false;
  else try{audio??=new AudioContext();await audio.resume();heard=true;}catch{setStatus('Son indisponible.');}
  $('roomSound').setAttribute('aria-pressed',String(heard));$('roomSound').textContent=heard?'Son activé':'Son coupé';tap();
 };
 // Resize and input invalidate the frame; a static room does not redraw at 60 fps.
 const resize=new ResizeObserver(()=>{dirty=true;});resize.observe(canvas);
 function frame(t){
  if(!renderer)return;
  const dt=last===null?0:Math.min(.25,Math.max(0,(t-last)/1000));last=t;
  const set=new Set([...keys].map(k=>bindings[k]).concat([...pointers.values()]));
  const x=Number(set.has('right'))-Number(set.has('left')),z=Number(set.has('forward'))-Number(set.has('back'));
  if(x||z){
   const next=walkCasinoFrame(room,player,yaw,x,z,dt);
   if(next.x!==player.x||next.z!==player.z){Object.assign(player,next);moveTime+=dt;dirty=true;update();}
  }
  if(dirty){renderer.frame([player.x,1.66+(reduce.matches?0:Math.sin(moveTime*10)*.022),player.z],yaw,pitch);dirty=false;if(canvas.dataset.ready!=='true'){canvas.dataset.ready='true';canvas.setAttribute('aria-busy','false');}}
  raf=requestAnimationFrame(frame);
 }
 raf=requestAnimationFrame(frame);
 window.addEventListener('pagehide',event=>{if(event.persisted)return;cancelAnimationFrame(raf);resize.disconnect();renderer?.dispose();renderer=null;},{once:true});
}
if(typeof document!=='undefined')launchCasino();
