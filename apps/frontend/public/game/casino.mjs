import {REEL_DEMOS,REELS,ROWS,DEMO_SCENES,reelDemoKey,initialReelDemoState,readReelDemoState,pointsForDemo,nextReelDemo,currentReelDemo,reelDemoFrame,demoRules,demoResultText} from './slot-reel-demo.mjs';
const $=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('.machine')],cells=[],motion=matchMedia('(prefers-reduced-motion: reduce)');
const glyphs={primordial:['◈','◆','✹','▲','◇'],'lune-argent':['☾','◐','✦','♜','✧'],'atelier-neon':['△','◉','╱','▪','✶']};
let id='primordial',state=initialReelDemoState(),busy=false,audio=null,sound=false;
try{state=readReelDemoState(localStorage.getItem(reelDemoKey))}catch{}
for(let i=0;i<REELS*ROWS;i++){
 const li=document.createElement('li'),icon=document.createElement('span'),label=document.createElement('span');
 icon.className='symbol';icon.setAttribute('aria-hidden','true');li.append(icon,label);
 li.style.setProperty('--col',i%REELS);$('slotGrid').append(li);cells.push({li,icon,label});
}
function linesOverlay(lines,winningLines){
 const svg=$('slotPaylines');svg.replaceChildren();
 for(const line of lines){
  const poly=document.createElementNS('http://www.w3.org/2000/svg','polyline');
  poly.setAttribute('points',line.cells.map(j=>(50+100*(j%REELS))+','+(50+100*Math.floor(j/REELS))).join(' '));
  poly.setAttribute('fill','none');poly.dataset.won=String(winningLines.some(l=>l.name===line.name));svg.append(poly);
 }
}
function refresh(frame=null){
 const machine=REEL_DEMOS[id],current=currentReelDemo(id,state),grid=frame?.grid||current.grid,winningLines=frame?.winningLines||current.winningLines;
 const won=new Set(winningLines.flatMap(l=>l.cells)),active=new Set(machine.lines.flatMap(l=>l.cells));
 cells.forEach(({li,icon,label},i)=>{
  icon.textContent=glyphs[id][machine.symbols.indexOf(grid[i])];label.textContent=grid[i];
  li.dataset.line=String(active.has(i));li.dataset.won=String(won.has(i));li.dataset.revealed=String(i%REELS<(frame?.revealed??REELS));
 });
 linesOverlay(machine.lines,winningLines);
 $('slotName').textContent=machine.name;$('slotRules').textContent=demoRules(id);
 $('slotCredits').value=String(pointsForDemo(state));$('slotProgress').textContent=current.played+'/'+DEMO_SCENES+' exemples consultés';
 document.querySelector('main').dataset.machine=id;
 for(const b of buttons){b.setAttribute('aria-pressed',String(b.dataset.id===id));b.disabled=busy;}
 $('slotSpin').disabled=busy||current.played===DEMO_SCENES;
 $('slotSpin').textContent=busy?'Exemple en cours…':current.played===DEMO_SCENES?'Séquence terminée':'Voir exemple '+(current.played+1)+'/'+DEMO_SCENES;
 $('slotReset').disabled=busy;
 $('slotBonus').hidden=busy||!current.bonus;
}
function status(s){$('slotResult').textContent=s;}
function save(){try{localStorage.setItem(reelDemoKey,JSON.stringify(state));}catch{}}
function chime(){
 if(!sound||audio?.state!=='running')return;
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
 osc.frequency.value=350;gain.gain.setValueAtTime(.055,t);gain.gain.exponentialRampToValueAtTime(.001,t+.11);
 osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.12);
}
for(const button of buttons)button.addEventListener('click',()=>{
 if(busy||!Object.hasOwn(REEL_DEMOS,button.dataset.id))return;id=button.dataset.id;refresh();status('Exemples fixes · aucun pari.');
});
$('slotSound').onclick=async()=>{
 if(!sound){
  try{audio??=new AudioContext();await audio.resume();sound=true;}catch{status('Le son est indisponible sur cet appareil.');}
 }else sound=false;
 $('slotSound').setAttribute('aria-pressed',String(sound));$('slotSound').textContent=sound?'Son activé':'Son coupé';chime();
};
$('slotSpin').onclick=()=>{
 if(busy)return;
 const result=nextReelDemo(id,state);if(!result)return;
 busy=true;status('Exemple fixe : '+result.name+'…');chime();
 const settle=()=>{
  state=result.state;save();busy=false;
  delete $('slotGrid').dataset.spin;refresh();
  status(demoResultText(result));
 };
 if(motion.matches){settle();return;}
 $('slotGrid').dataset.spin='true';
 const show=(revealed,tick)=>refresh({grid:reelDemoFrame(result,revealed,tick),winningLines:[],revealed});
 show(0,0);for(let i=1;i<REELS;i++)setTimeout(()=>show(i,i),i*125);setTimeout(settle,625);
};
$('slotReset').onclick=()=>{if(busy)return;state=initialReelDemoState();save();refresh();status('Exemples réinitialisés.');};
refresh();
