import {MACHINES,initialSlotState,spinMachine} from './slot-engine.mjs';
const $=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('.machine')],cells=[],motion=matchMedia('(prefers-reduced-motion: reduce)');
const glyphs={primordial:['◈','◆','✹','▲','◇'],'lune-argent':['☾','◐','✦','♜','✧'],'atelier-neon':['△','◉','╱','▪','✶']};
const rules={primordial:'Une ligne : la rangée du milieu.','lune-argent':'Trois lignes : le milieu et les deux diagonales.','atelier-neon':'Trois lignes : les trois rangées horizontales.'};
const storageKey='culture-city-slot-demo-v1';
let id='primordial',state=initialSlotState(),busy=false,audio=null,sound=false;
try{
 const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
 if(saved&&Number.isInteger(saved.credits)&&saved.credits>=0&&saved.credits<=9999)state={credits:saved.credits};
}catch{}
for(let i=0;i<9;i++){
 const li=document.createElement('li'),icon=document.createElement('span'),label=document.createElement('span');
 icon.className='symbol';icon.setAttribute('aria-hidden','true');li.append(icon,label);
 li.style.setProperty('--col',i%3);$('slotGrid').append(li);cells.push({li,icon,label});
}
function demoGrid(){return Array.from({length:9},(_,i)=>MACHINES[id].symbols[(i*3+Math.floor(i/3))%5]);}
function refresh(grid=demoGrid(),winningLines=[]){
 const won=new Set(winningLines.flat()),active=new Set(MACHINES[id].lines.flat());
 cells.forEach(({li,icon,label},i)=>{
  icon.textContent=glyphs[id][MACHINES[id].symbols.indexOf(grid[i])];label.textContent=grid[i];
  li.dataset.line=String(active.has(i));li.dataset.won=String(won.has(i));
 });
 $('slotName').textContent=MACHINES[id].name;$('slotRules').textContent=rules[id];
 $('slotCredits').value=String(state.credits);
 document.querySelector('main').dataset.machine=id;
 for(const b of buttons){b.setAttribute('aria-pressed',String(b.dataset.id===id));b.disabled=busy;}
 $('slotSpin').disabled=busy||!state.credits;$('slotReset').disabled=busy;
}
function status(s){$('slotResult').textContent=s;}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
function chime(){
 if(!sound||audio?.state!=='running')return;
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
 osc.frequency.value=350;gain.gain.setValueAtTime(.055,t);gain.gain.exponentialRampToValueAtTime(.001,t+.11);
 osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.12);
}
for(const button of buttons)button.addEventListener('click',()=>{
 if(busy||!Object.hasOwn(MACHINES,button.dataset.id))return;id=button.dataset.id;refresh();status('Prêt.');
});
$('slotSound').onclick=async()=>{
 if(!sound){
  try{audio??=new AudioContext();await audio.resume();sound=true;}catch{status('Le son est indisponible sur cet appareil.');}
 }else sound=false;
 $('slotSound').setAttribute('aria-pressed',String(sound));$('slotSound').textContent=sound?'Son activé':'Son coupé';chime();
};
$('slotSpin').onclick=()=>{
 if(busy||!state.credits)return;
 let result;
 try{result=spinMachine(id,state);}catch{status('Le tirage n’a pas abouti. Aucun crédit retiré.');return;}
 busy=true;refresh();$('slotGrid').dataset.spin='true';status('Tirage…');chime();
 const settle=()=>{
  state={credits:result.credits};save();busy=false;
  delete $('slotGrid').dataset.spin;refresh(result.grid,result.winningLines);
  const event=result.win?'+'+result.win+' crédits fictifs.':'Aucune ligne gagnante.';
  status(event+(state.credits===0?' Crédits épuisés : la démo peut être réinitialisée.':''));
 };
 if(motion.matches)settle();else setTimeout(settle,550);
};
$('slotReset').onclick=()=>{if(busy)return;state=initialSlotState();save();refresh();status('Nouvelle démo.');};
refresh();
