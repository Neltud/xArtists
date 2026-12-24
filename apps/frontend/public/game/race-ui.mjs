import {CIRCUITS,CREWS,DRIVERS,DT,LAP_COUNT,createRace,stepRace,standings,teamStandings,carPose} from './race-simulation.mjs';
import {createRaceRenderer} from './race-render.mjs';
const $=id=>document.getElementById(id);
$('cityBack').hidden=window.parent!==window;
let seed=241226,race=createRace('coast',seed),running=false,speed=1,camera='chase',follow=null,last=0,carry=0,lastPaint=0,lastHud=0,renderer=null;
const cameras=['chase','track','wide'],cameraLabels=['Vue embarquée','Vue piste','Vue aérienne'];
const css=c=>'rgb('+c.map(v=>Math.round(v*255)).join(',')+')';
function time(t,decimals=2){if(t===null)return '—';const unit=10**decimals,rounded=Math.round(t*unit),m=Math.floor(rounded/(60*unit)),s=((rounded%(60*unit))/unit).toFixed(decimals);return String(m).padStart(2,'0')+':'+s.padStart(3+decimals,'0')}
try{renderer=createRaceRenderer($('race'))}catch{$('race').hidden=true;$('fallback').hidden=false}
for(const [i,name] of DRIVERS.entries()){const o=document.createElement('option');o.value=String(i);o.textContent=name+' · '+CREWS[i>>1].name;$('follow').append(o)}
// The circuit never changes during a race; prepaint the static layer once.
// Low-power and 2D clients redraw only the eight moving cars and clock.
const mapCache=new WeakMap();
function drawMap(c,main){
 const g=c.getContext('2d'),W=c.width,H=c.height;let cached=mapCache.get(c);
 if(!cached||cached.track!==race.track||cached.w!==W||cached.h!==H){
  const ps=race.track.points,loX=Math.min(...ps.map(p=>p.x)),hiX=Math.max(...ps.map(p=>p.x)),loZ=Math.min(...ps.map(p=>p.z)),hiZ=Math.max(...ps.map(p=>p.z)),scale=Math.min((W-20)/(hiX-loX),(H-14)/(hiZ-loZ));
  const p=(x,z)=>[W/2+(x-(loX+hiX)/2)*scale,H/2+(z-(loZ+hiZ)/2)*scale],base=document.createElement('canvas');base.width=W;base.height=H;
  const bg=base.getContext('2d');bg.fillStyle=main?'#1b3729':'#101d2d';bg.fillRect(0,0,W,H);const stroke=main?race.track.half*2*scale:5;
  bg.beginPath();ps.forEach((v,i)=>{const a=p(v.x,v.z);i?bg.lineTo(...a):bg.moveTo(...a)});bg.closePath();bg.lineJoin='round';bg.strokeStyle='#e7e4da';bg.lineWidth=stroke+2;bg.stroke();bg.strokeStyle='#485261';bg.lineWidth=stroke;bg.stroke();
  const first=ps[0],at=p(first.x,first.z);bg.fillStyle='#fff';bg.fillRect(at[0]-3,at[1]-3,6,6);cached={track:race.track,w:W,h:H,p,base};mapCache.set(c,cached);
 }
 g.drawImage(cached.base,0,0);
 for(const a of race.cars){const q=carPose(race.track,a),[x,y]=cached.p(q.x,q.z),r=main?6:3;g.fillStyle=css(CREWS[a.crew].color);g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();if(main){g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font='12px system-ui';g.fillText(a.name,x+10,y-7)}}
}
function draw(){if(renderer){try{renderer.frame(race,camera,follow)}catch{renderer=null;$('race').hidden=true;$('fallback').hidden=false}}if(!renderer)drawMap($('fallback'),true);drawMap($('minimap'),false)}
function td(tr,value){const d=document.createElement('td');d.textContent=value;tr.append(d);return d}
function hud(){
 const ordered=standings(race),lead=ordered[0];
 $('circuitName').textContent=race.track.spec.name;$('circuitInfo').textContent=Math.round(race.track.length)+' m · '+race.track.spec.subtitle;$('clock').textContent=time(race.tick*DT,1);$('lap').textContent='Tour '+Math.min(LAP_COUNT,lead.lap+(race.started?1:0))+'/'+LAP_COUNT;
 $('leadName').textContent=lead.name+' · '+CREWS[lead.crew].name;$('velocity').textContent=lead.finish!==null?'Arrivé':Math.round(lead.v*3.6)+' km/h';if($('event').textContent!==race.event)$('event').textContent=race.event;
 const rows=[];for(const [i,p] of ordered.entries()){const tr=document.createElement('tr');td(tr,String(i+1));const name=td(tr,'');name.className='driver';const dot=document.createElement('span');dot.className='dot';dot.style.background=css(CREWS[p.crew].color);name.append(dot,p.name);const s=document.createElement('small');s.textContent=CREWS[p.crew].name;name.append(s);td(tr,p.finish!==null?'✓ '+LAP_COUNT:String(Math.max(0,p.lap)));td(tr,p.finish!==null?'Arrivé':Math.round(p.v*3.6)+' km/h');td(tr,time(p.bestLap));td(tr,time(p.finish));rows.push(tr)}$('results').replaceChildren(...rows);
 const cards=[];for(const t of teamStandings(race)){const d=document.createElement('div');d.className='crew-card';d.style.setProperty('--crew',css(CREWS[t.id].color));d.textContent=t.name;const b=document.createElement('b');b.textContent=String(t.points)+' pts';const s=document.createElement('small');s.textContent=t.finished+'/2 pilotes arrivés';d.append(document.createElement('br'),b,s);cards.push(d)}$('crewScores').replaceChildren(...cards);
 $('race').dataset.tick=String(race.tick);$('race').dataset.finished=String(race.finished);$('race').dataset.circuit=race.track.id;$('race').dataset.leader=String(lead.id);$('race').dataset.arrived=String(race.cars.filter(p=>p.finish!==null).length);
 if(race.finished){running=false;$('start').disabled=true;$('start').textContent='Terminé'}
}
function newRace(newSeed=false){if(newSeed)seed=(seed+7919)>>>0;race=createRace(Object.hasOwn(CIRCUITS,$('circuit').value)?$('circuit').value:'coast',seed);running=false;last=carry=lastHud=0;$('start').disabled=false;$('start').textContent='Démarrer';draw();hud()}
$('circuit').onchange=()=>newRace();$('restart').onclick=()=>newRace(true);
$('start').onclick=()=>{if(race.finished)return;running=!running;$('start').textContent=running?'Pause':'Reprendre';carry=0;last=0;if(!running)hud()};
$('speed').onclick=()=>{const values=[1,2,4,8];speed=values[(values.indexOf(speed)+1)%values.length];$('speed').textContent='Vitesse '+speed+'×'};
$('camera').onclick=()=>{camera=cameras[(cameras.indexOf(camera)+1)%cameras.length];$('camera').textContent=cameraLabels[cameras.indexOf(camera)];draw()};
$('follow').onchange=()=>{follow=$('follow').value===''?null:Number($('follow').value);draw()};
document.addEventListener('visibilitychange',()=>{last=carry=0;if(document.hidden&&running){running=false;$('start').textContent='Reprendre'}});
function frame(now){
 if(running){carry+=last?Math.min(.20,(now-last)/1000)*speed:0;let n=0;while(carry>=DT&&n++<48){stepRace(race);carry-=DT;if(race.finished)break}}
 last=now;if(running&&(now-lastPaint>40||race.finished)){draw();lastPaint=now}if(running&&(now-lastHud>125||race.finished)){hud();lastHud=now}requestAnimationFrame(frame);
}
window.addEventListener('resize',()=>{if(!running)draw()});
newRace();requestAnimationFrame(frame);
