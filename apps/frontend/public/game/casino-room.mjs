import {buildCasinoRoom} from './casino-room-geometry.mjs';
import {createCasinoRenderer} from './casino-room-renderer.mjs';
import {MACHINES,initialSlotState,spinMachine} from './slot-engine.mjs';

export const casinoSpawn=Object.freeze({x:0,z:5.15});
const radius=.32;
export function isCasinoBlocked(room,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x<-5.65||x>5.65||z<-8.65||z>6.58)return true;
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
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),key='culture-city-slot-demo-v1';
 let state=initialSlotState(),renderer,raf,last=null,dirty=true,heard=false,audio=null,busy=false,target=null;
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved&&Number.isInteger(saved.credits)&&saved.credits>=0&&saved.credits<=9999)state={credits:saved.credits};
 }catch{}
 const player={...casinoSpawn};let yaw=0,pitch=.014,moveTime=0;
 const keys=new Set(),pointers=new Map(),paintings=new Map();let look=null;
 const names=['primordial','lune-argent','atelier-neon'],colors=['#efd094','#b6d2fb','#a9e3be'];
 const glyphs=[['◈','◆','✹','▲','◇'],['☾','◐','✦','♜','✧'],['△','◉','╱','▪','✶']];
 function setStatus(s){if(status.textContent!==s)status.textContent=s}
 function drawScreen(id,{grid=null,lines=[],active=-1,revealed=3}={}){
  const i=names.indexOf(id),machine=MACHINES[id],col=colors[i],base=paintings.get(id)||document.createElement('canvas');
  base.width=480;base.height=252;
  const g=base.getContext('2d');const fill=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h)};
  fill(0,0,480,252,'#131019');fill(8,8,464,236,'#211b25');fill(8,8,464,4,col);
  g.fillStyle=col;g.font='600 25px system-ui';g.fillText(machine.name,23,43);
  const win=new Set(lines.flat()),cells=grid||Array.from({length:9},(_,j)=>machine.symbols[(j+j%3)%5]);
  for(let j=0;j<9;j++){
   const x=23+j%3*148,y=57+Math.floor(j/3)*53;
   fill(x,y,134,45,win.has(j)?'#5b5347':active===j%3?'#3b3041':'#302733');
   if(win.has(j))fill(x,y+43,134,2,col);
   if(j%3>=revealed){fill(x+14,y+20,104,4,col+'55');continue;}
   g.fillStyle=col;g.font='25px Georgia';g.fillText(glyphs[i][machine.symbols.indexOf(cells[j])],x+9,y+29);
   g.fillStyle='#eee4dc';g.font='13px system-ui';g.fillText(cells[j],x+39,y+28);
  }
  g.fillStyle='#c2b5bf';g.font='14px system-ui';g.fillText('DEMONSTRATION GRATUITE',23,234);
  paintings.set(id,base);renderer.paint(id,base);dirty=true;
 }
 function update(){
  const next=aimCasinoCabinet(room,player,yaw,pitch);
  if(target?.id!==next?.id){
   target=next;
   if(!busy)setStatus(target?(state.credits?'Face à '+MACHINES[target.id].name+'.':'Crédits épuisés. Réinitialise la démo.'):'Approche une machine.');
  }
  spin.disabled=busy||!target||!state.credits;
  spin.textContent=target?'Lancer · '+MACHINES[target.id].name:'Lancer';
  output.value=String(state.credits);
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
  const id=target.id,result=spinMachine(id,state);busy=true;tap();update();setStatus('Tirage…');
  const finish=()=>{
   if(!renderer)return;
   state={credits:result.credits};save();drawScreen(id,{grid:result.grid,lines:result.winningLines});
   busy=false;update();
   setStatus(result.win?'+'+result.win+' crédits fictifs.':'Aucune ligne gagnante.');
  };
  if(reduce.matches){finish();return;}
  drawScreen(id,{grid:result.grid,active:0,revealed:0});
  setTimeout(()=>{if(renderer)drawScreen(id,{grid:result.grid,active:1,revealed:1});},130);
  setTimeout(()=>{if(renderer)drawScreen(id,{grid:result.grid,active:2,revealed:2});},260);
  setTimeout(finish,420);
 }
 function fallback(){
  if(raf)cancelAnimationFrame(raf);renderer=null;
  $('roomFallback').hidden=false;$('roomDock').hidden=true;
  canvas.removeAttribute('tabindex');canvas.dataset.ready='false';canvas.setAttribute('aria-busy','false');
  setStatus('Version sans 3D disponible.');
 }
 try{renderer=createCasinoRenderer(canvas,room);}
 catch{fallback();return;}
 for(const name of names)drawScreen(name);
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
 $('roomReset').onclick=()=>{if(busy)return;state=initialSlotState();save();update();setStatus('Nouvelle démo.');};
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
