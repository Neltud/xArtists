import {createFootballV3,stepFootballV3} from './arena-football-v3.mjs';
const makeMatch=(sport,seed,clubs)=>sport==='football'?createFootballV3(sport,seed,clubs):createMatch(sport,seed,clubs);
import {SPORTS,TEAMS,FIXTURES,DT,createMatch,stepMatch,controlledPlayer,emptyTable,recordResult} from './arena-match.mjs';
import {recordInput,buildMatchProof,hashMatchProof} from './arena-proof.mjs';
import {createArenaRenderer} from './arena-render.mjs';
const $=id=>document.getElementById(id);
$('cityBack').hidden=window.parent!==window;
let sport='football',fixture=0,match=makeMatch(sport,20261222,FIXTURES[0]),table=emptyTable(),running=false,playing=false,wide=false,stand=-1,recorded=false,renderer=null,last=0,carry=0,lastPaint=0;
let inputLog=[];
const held=new Set(),touch=new Map(),commands={pass:false,shoot:false};
const dir={arrowup:'up',z:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',q:'left',a:'left',arrowright:'right',d:'right'};
function css(c){return 'rgb('+c.map(v=>Math.round(v*255)).join(',')+')'}
try{renderer=createArenaRenderer($('arena'))}catch{$('arena').hidden=true;$('fallback').hidden=false}
function resetInput(){held.clear();touch.clear();commands.pass=commands.shoot=false}
function standHud(){const labels=['Nord','Est','Sud','Ouest'];$('standView').disabled=playing||!renderer;$('standView').setAttribute('aria-pressed',String(stand>=0));$('standView').textContent=stand>=0?'Tribune · '+labels[stand]:'Visiter les tribunes';$('stadiumScale').textContent=(sport==='football'?'Terrain 105 × 68 m · 11 contre 11 · exhibition locale 90 s':'Terrain 28 × 16 m · match local 5 contre 5')+(renderer?' · 4 vues des tribunes.':' · vue tactique.');}
function newMatch(){
 stand=-1;standHud();
 match=makeMatch(sport,20261222+fixture*39,FIXTURES[fixture]);recorded=false;running=false;carry=0;inputLog=[];$('proof').disabled=true;$('proofStatus').textContent='Disponible à la fin du match. Aucun enregistrement réseau. Ne constitue pas une attestation de consensus.';resetInput();$('start').textContent='Démarrer';$('start').disabled=false;$('next').disabled=true;draw();hud();
}
function updateTable(){
 const rows=[...table].sort((a,b)=>b.points-a.points||(b.for-b.against)-(a.for-a.against)||b.for-a.for||a.name.localeCompare(b.name));$('table').replaceChildren();
 for(const r of rows){const tr=document.createElement('tr');for(const value of [r.name,r.played,r.win,r.draw,r.loss,r.for,r.against,r.points]){const td=document.createElement('td');td.textContent=value;tr.append(td)}$('table').append(tr)}
}
function hud(){
 const a=TEAMS[match.clubs[0]],b=TEAMS[match.clubs[1]];
 $('homeName').textContent=a.name;$('awayName').textContent=b.name;$('homeColor').style.background=css(a.color);$('awayColor').style.background=css(b.color);
 $('score').textContent=match.score.join(' : ');const t=Math.min(match.spec.seconds,Math.floor(match.tick*DT));
 $('clock').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 if($('event').textContent!==match.event)$('event').textContent=match.event;
 for(const [id,title,key] of [['shots','Tirs','shots'],['passes','Passes','passes'],['steals','Récupérations','steals']])$(id).textContent=title+' '+match[key].join(' · ');
 $('arena').dataset.engineVersion=match.engineVersion;$('arena').dataset.tick=String(match.tick);$('arena').dataset.score=match.score.join(':');
 if(match.finished&&!recorded){recorded=true;running=false;$('proof').disabled=false;table=recordResult(table,match);updateTable();$('start').disabled=true;$('next').disabled=fixture+1>=FIXTURES.length;$('start').textContent='Terminé';if(fixture+1>=FIXTURES.length)$('event').textContent='Fin du championnat · consulte le classement';resetInput()}
}
function fallback(){
 const c=$('fallback'),g=c.getContext('2d'),s=match.spec,W=c.width,H=c.height,p=(x,z)=>[W/2+x/s.halfX*(W/2-25),H/2+z/s.halfZ*(H/2-25)];
 g.fillStyle=match.sport==='football'?'#215b3e':'#ac7445';g.fillRect(0,0,W,H);g.strokeStyle='#e7e7e6';g.lineWidth=2;g.strokeRect(25,25,W-50,H-50);g.beginPath();g.moveTo(W/2,25);g.lineTo(W/2,H-25);g.stroke();g.beginPath();g.arc(W/2,H/2,48,0,Math.PI*2);g.stroke();
 for(const a of match.players){const [x,y]=p(a.x,a.z);g.fillStyle=css(TEAMS[match.clubs[a.team]].color);g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fill()}
 const [x,y]=p(match.ball.x,match.ball.z);g.fillStyle='#ffecac';g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fill();if(playing){const a=controlledPlayer(match);if(a){const [u,v]=p(a.x,a.z);g.strokeStyle='#ffecac';g.beginPath();g.arc(u,v,14,0,Math.PI*2);g.stroke()}}
}
function draw(){if(renderer){try{renderer.frame(match,playing,wide,stand);return}catch{renderer=null;$('arena').hidden=true;$('fallback').hidden=false;standHud()}}fallback()}
$('sport').onchange=()=>{sport=Object.hasOwn(SPORTS,$('sport').value)?$('sport').value:'football';fixture=0;table=emptyTable();updateTable();newMatch()};
$('start').onclick=()=>{if(match.finished)return;running=!running;$('start').textContent=running?'Pause':'Reprendre';if(!running)resetInput()};
$('next').onclick=()=>{if(!match.finished||fixture+1>=FIXTURES.length)return;fixture++;newMatch()};
$('mode').onclick=()=>{playing=!playing;stand=-1;standHud();$('mode').textContent=playing?'Joueur':'Spectateur';$('mode').setAttribute('aria-pressed',String(playing));$('controls').hidden=!playing;resetInput();draw()};
$('standView').onclick=()=>{if(!renderer||playing)return;stand=stand===3?-1:stand+1;standHud();draw()};
$('camera').onclick=()=>{stand=-1;standHud();wide=!wide;$('camera').setAttribute('aria-pressed',String(wide));$('camera').textContent=wide?'Vue cinéma':'Vue large';draw()};
$('pass').onclick=()=>{if(playing&&running)commands.pass=true};$('shoot').onclick=()=>{if(playing&&running)commands.shoot=true};
window.addEventListener('keydown',e=>{if(!playing||!running||e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|BUTTON|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(dir[k]){e.preventDefault();held.add(k)}else if(k==='p'||k===' '){e.preventDefault();if(!e.repeat)commands[k==='p'?'pass':'shoot']=true}});
window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{resetInput();last=0;carry=0;if(document.hidden&&running){running=false;$('start').textContent='Reprendre'}});
for(const button of document.querySelectorAll('[data-dir]')){button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(playing&&running)touch.set(e.pointerId,button.dataset.dir)};for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>touch.delete(e.pointerId))}
function step(){const d=new Set([...held].map(k=>dir[k]).concat([...touch.values()]));const input=recordInput(inputLog,match.tick,{play:playing,x:Number(d.has('right'))-Number(d.has('left')),z:Number(d.has('down'))-Number(d.has('up')),pass:commands.pass,shoot:commands.shoot});(sport==='football'?stepFootballV3:stepMatch)(match,input);commands.pass=commands.shoot=false}
function frame(now){
 if(running){carry+=last?Math.min(.2,(now-last)/1000):0;let n=0;while(carry>=DT&&n++<6){step();carry-=DT;if(match.finished)break}}
 last=now;if(running&&now-lastPaint>33||match.finished&&!recorded){draw();hud();lastPaint=now}requestAnimationFrame(frame)
}
$('proof').onclick=async()=>{if(!match.finished)return;const proof=buildMatchProof(match,inputLog);try{const sha256=await hashMatchProof(proof),blob=new Blob([JSON.stringify({proof,sha256},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='arene-trois-lunes-'+proof.sport+'-resultat.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);$('proofStatus').textContent='Empreinte locale de simulation · SHA-256 '+sha256;}catch{$('proofStatus').textContent='Empreinte cryptographique indisponible sur cet appareil.'}};
updateTable();newMatch();window.addEventListener('resize',()=>{if(!running)draw()});requestAnimationFrame(frame);
