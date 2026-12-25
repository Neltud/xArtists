// Metric, local eleven-a-side exhibition. Separate from historical v1/v2.
// This is an original deterministic game, not a feed or regulated competition.
import {TEAMS,FIXTURES,DT} from './arena-match.mjs';
export const FOOTBALL_ENGINE_VERSION='xa-arena-football-v3';
export const FOOTBALL_V3_SPORTS=Object.freeze({football:Object.freeze({name:'Football',halfX:52.5,halfZ:34,goal:3.66,goalY:2.44,count:11,seconds:90,range:25,speed:7.0,ball:.11,metric:true})});
const S=FOOTBALL_V3_SPORTS.football,sign=t=>t===0?1:-1,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),teamName=(m,t)=>TEAMS[m.clubs[t]].name;
export const FOOTBALL_CLUB_STYLES=Object.freeze([{name:'Équilibre',pace:1,width:1,press:1,passBias:0},{name:'Possession',pace:.97,width:.94,press:.97,passBias:2},{name:'Bloc compact',pace:.96,width:.84,press:1.04,passBias:-1},{name:'Ailes rapides',pace:1.03,width:1.06,press:1.02,passBias:1}].map(Object.freeze));
const formation=[[-49,0],[-31,-23],[-35,-8],[-35,8],[-31,23],[-10,-19],[-6,0],[-10,19],[15,-24],[19,0],[15,24]];
const base=p=>({x:formation[p.role][0]*sign(p.team),z:formation[p.role][1]});
const nearest=(a,p)=>a.reduce((best,q)=>!best||dist(q,p)<dist(best,p)?q:best,null);
const random=m=>{m.seed=(Math.imul(m.seed,1664525)+1013904223)>>>0;return m.seed/4294967296};
const rivals=(m,t)=>m.players.filter(p=>p.team!==t),allies=(m,t)=>m.players.filter(p=>p.team===t);
export function createFootballV3(sport='football',seed=20261222,clubs=FIXTURES[0]){
 if(sport!=='football'||!Array.isArray(clubs)||clubs.length!==2||clubs[0]===clubs[1]||clubs.some(i=>!Number.isInteger(i)||!TEAMS[i]))throw Error('Rencontre indisponible');
 const players=[];for(let team=0;team<2;team++)for(let role=0;role<11;role++)players.push({id:team*11+role,team,role,x:0,z:0,vx:0,vz:0,motion:0,facing:sign(team)*Math.PI/2});
 const m={engineVersion:FOOTBALL_ENGINE_VERSION,sport,spec:S,clubs:[...clubs],initialSeed:seed>>>0,seed:seed>>>0,tick:0,score:[0,0],shots:[0,0],passes:[0,0],steals:[0,0],players,ball:null,delay:0,possession:0,tackleDelay:0,event:'Coup d’envoi',finished:false};kickoff(m,0,'Coup d’envoi');return m;
}
function own(m,p,reason,delay=.16){m.ball={x:p.x,z:p.z,y:S.ball,owner:p.id,flight:null,vx:0,vz:0,lastTeam:p.team};m.possession=0;m.delay=delay;m.tackleDelay=.45;m.event=reason;}
function kickoff(m,team,reason){for(const p of m.players)Object.assign(p,base(p),{vx:0,vz:0,motion:0,facing:sign(p.team)*Math.PI/2});const p=m.players.find(p=>p.team===team&&p.role===9);p.x=-sign(team)*.55;p.z=0;own(m,p,reason,.75);m.tackleDelay=1.2;}
export function controlledFootballV3(m){const o=m.players[m.ball.owner];return o?.team===0?o:nearest(m.players.filter(p=>p.team===0&&p.role!==0),m.ball);}
function run(p,target,pace){const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),v=Math.min(pace,d*2.7),tx=d>.02?dx/d*v:0,tz=d>.02?dz/d*v:0;const k=Math.min(1,DT*6);p.vx+=(tx-p.vx)*k;p.vz+=(tz-p.vz)*k;const speed=Math.hypot(p.vx,p.vz);if(speed>.12){const f=Math.atan2(p.vx,p.vz),delta=Math.atan2(Math.sin(f-p.facing),Math.cos(f-p.facing));p.facing+=clamp(delta,-7*DT,7*DT);}p.x=clamp(p.x+p.vx*DT,-S.halfX+.42,S.halfX-.42);p.z=clamp(p.z+p.vz*DT,-S.halfZ+.42,S.halfZ-.42);p.motion=Math.min(1,speed/S.speed);}
function lane(p,q,op){const dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz;let clear=8;for(const r of op){const t=((r.x-p.x)*dx+(r.z-p.z)*dz)/Math.max(.001,d2);if(t>.10&&t<.96)clear=Math.min(clear,Math.hypot(r.x-p.x-dx*t,r.z-p.z-dz*t));}return clear;}
export function footballPassOptions(m,p){const op=rivals(m,p.team),sg=sign(p.team);return allies(m,p.team).filter(q=>q.id!==p.id&&q.role!==0).map(q=>{const progress=sg*(q.x-p.x),length=dist(q,p),space=dist(q,nearest(op,q)),clear=lane(p,q,op),value=progress*.57+Math.min(space,10)*.72+Math.min(clear,5)*1.25-length*.17-Math.max(0,1.3-clear)*5-Math.max(0,2-space)*2.6;return {p:q,value,progress,length,space,clear};}).sort((a,b)=>b.value-a.value||a.p.id-b.p.id);}
export function footballTargets(m){const targets=new Map(),ball=m.ball,o=m.players[ball.owner],possession=o?.team??ball.flight?.team??null;
 for(const t of [0,1]){const profile=FOOTBALL_CLUB_STYLES[m.clubs[t]],sg=sign(t),all=allies(m,t),op=rivals(m,t),active=possession===t,forward=sg*ball.x,field=all.filter(p=>p.role!==0),press=active?[]:field.slice().sort((a,b)=>dist(a,ball)-dist(b,ball)||a.id-b.id).slice(0,1),available=new Set(op.filter(p=>p.role>0&&p!==o));
  for(const p of all){let q=base(p),pace=5.1,role='shape';if(p.role===0){const incoming=ball.flight?.kind==='shot'&&ball.flight.team!==t;q={x:sg*(-S.halfX+1.9),z:clamp(incoming&&ball.flight.elapsed>.18?ball.z*.83:ball.z*.12,-3.15,3.15)};pace=incoming?3.5:3.1;role='keeper';}
   else if(p===o){const rival=nearest(op,p),pressure=dist(rival,p),avoid=pressure<3?(p.z>=rival.z?1:-1)*(3-pressure)*2:0;q={x:sg*(S.halfX-4),z:clamp(p.z*.74+avoid,-18,18)};pace=5.9;role='carrier';}
   else if(ball.flight?.targetId===p.id){q={x:ball.flight.to.x,z:ball.flight.to.z};pace=6.7;role='receiver';}
   else if(press.includes(p)){q={x:ball.x+(ball.vx||0)*.13,z:ball.z+(ball.vz||0)*.13};pace=6.8;role='press';}
   else if(active){if(p.role<=4){q.x=sg*clamp(formation[p.role][0]+forward*.40,-46,6);q.z=formation[p.role][1]+ball.z*.15;role='rest-defence';}
    else if(p.role<=7){q.x=sg*clamp(forward-9+(p.role===6?0:3),-40,41);q.z=formation[p.role][1]+ball.z*.22;role='support';}
    else{q.x=sg*clamp(forward+11+(p.role===9?3:0),-35,46);q.z=p.role===9?clamp(-ball.z*.25,-10,10):formation[p.role][1]*(forward>25?.72:1);role='wide-run';}pace=6.0;}
   else{const mark=[...available].sort((a,b)=>dist(a,p)-dist(b,p)||a.id-b.id)[0];if(mark){available.delete(mark);q={x:mark.x-sg*2.4,z:mark.z*.82+ball.z*.12};if(p.role<=4)q.x=sg*Math.min(sg*q.x,clamp(-27+forward*.32,-45,-6));role='mark';}else{q.x+=ball.x*.28;q.z+=ball.z*.18;role='cover';}pace=5.9;}
   targets.set(p.id,{x:clamp(q.x,-51.8,51.8),z:clamp(q.z*(role==='wide-run'||role==='support'||role==='rest-defence'?profile.width:1),-33.2,33.2),pace:pace*(role==='press'?profile.press:profile.pace),role});
  }
 }return targets;
}
function kick(m,p,to,kind,targetId=null){const b=m.ball,d=Math.max(.5,dist(b,to));m.ball.owner=null;m.ball.lastTeam=p.team;m.ball.flight={kind,team:p.team,points:kind==='shot'?1:0,targetId,start:{x:b.x,z:b.z,y:b.y},to,elapsed:0,duration:d/(kind==='shot'?26:17),arc:kind==='shot'?1.0:.15};m.ball.vx=(to.x-b.x)/m.ball.flight.duration;m.ball.vz=(to.z-b.z)/m.ball.flight.duration;m.possession=0;m.delay=0;}
function pass(m,p){const q=footballPassOptions(m,p)[0]?.p;if(!q)return;kick(m,p,{x:clamp(q.x+q.vx*.12,-52.7,52.7),z:clamp(q.z+q.vz*.12,-34.2,34.2),y:S.ball},'pass',q.id);m.passes[p.team]++;m.event='Passe · '+teamName(m,p.team);}
function shot(m,p){const sg=sign(p.team),d=Math.hypot(sg*S.halfX-p.x,p.z),pressure=dist(p,nearest(rivals(m,p.team),p)),spread=.72+d*.065+Math.max(0,2.4-pressure)*.4;const keeper=m.players.find(q=>q.role===0&&q.team!==p.team),aim=keeper.z>=0?-2.45:2.45;const z=aim+(random(m)-.5)*2*spread,y=.3+random(m)*1.85;kick(m,p,{x:sg*(S.halfX+.26),z,y},'shot');m.shots[p.team]++;m.event='Tir · '+teamName(m,p.team);}
function restartOut(m,t,x,z,reason,keeper=false){const p=keeper?allies(m,t).find(q=>q.role===0):nearest(allies(m,t).filter(q=>q.role!==0),{x,z});p.x=clamp(x,-51.5,51.5);p.z=clamp(z,-33.35,33.35);p.vx=p.vz=0;own(m,p,reason,.7);}
function out(m,b,f){if(Math.abs(b.x)>S.halfX+S.ball){const attack=b.x>0?0:1,def=1-attack;if(f?.kind==='shot'&&f.team===attack&&Math.abs(b.z)+S.ball<S.goal&&b.y+S.ball<S.goalY){m.score[attack]++;kickoff(m,def,'BUUUT ! · '+teamName(m,attack));return true;}if(b.lastTeam===def){restartOut(m,attack,Math.sign(b.x)*51.6,Math.sign(b.z||1)*33.2,'Corner · '+teamName(m,attack));}else restartOut(m,def,Math.sign(b.x)*47,clamp(b.z,-4,4),'Sortie de but · '+teamName(m,def),true);return true;}if(Math.abs(b.z)>S.halfZ+S.ball){const t=1-b.lastTeam;restartOut(m,t,b.x,Math.sign(b.z)*33.3,'Touche · '+teamName(m,t));return true;}return false;}
function flightStep(m){const b=m.ball,f=b.flight;f.elapsed+=DT;const u=clamp(f.elapsed/f.duration,0,1);b.x=f.start.x+(f.to.x-f.start.x)*u;b.z=f.start.z+(f.to.z-f.start.z)*u;b.y=f.start.y+(f.to.y-f.start.y)*u+4*f.arc*u*(1-u);
 if(out(m,b,f))return;
 if(f.elapsed>.14){const candidates=m.players.filter(p=>p.team!==f.team||(f.kind==='pass'&&p.id===f.targetId));const p=nearest(candidates,b);const keeper=p.role===0,reach=keeper&&Math.abs(p.x)>40?1.02:.65;if(dist(p,b)<reach&&b.y<(keeper?2.45:.85)){if(p.team!==f.team)m.steals[p.team]++;own(m,p,keeper?'Arrêt du gardien · '+teamName(m,p.team):p.team===f.team?'Contrôle · '+teamName(m,p.team):'Interception · '+teamName(m,p.team));return;}}
 if(u<1)return;if(f.kind==='shot'){// a goal-line miss always leaves play; no teleport to arbitrary nearest player
  restartOut(m,1-f.team,sign(f.team)*47,clamp(b.z,-4,4),'Sortie de but · '+teamName(m,1-f.team),true);return;}
 const target=m.players[f.targetId];if(target&&dist(target,b)<1.9){own(m,target,'Contrôle · '+teamName(m,target.team));return;}
 b.flight=null;b.y=S.ball;b.vx*=.28;b.vz*=.28;m.event='Ballon libre';}
function loose(m){const b=m.ball;b.x+=b.vx*DT;b.z+=b.vz*DT;b.vx*=.96;b.vz*=.96;if(out(m,b,null))return;const p=nearest(m.players,b);if(dist(p,b)<1.25)own(m,p,'Ballon récupéré · '+teamName(m,p.team));}
export function stepFootballV3(m,input={}){if(m.finished)return m;if(++m.tick>=S.seconds/DT){m.finished=true;m.event='Fin du match';return m;}if(m.tick===Math.floor(S.seconds/DT/2)){kickoff(m,1,'Mi-temps · reprise '+teamName(m,1));return m;}const o=m.players[m.ball.owner],selected=input.play?controlledFootballV3(m):null,plan=footballTargets(m);m.delay=Math.max(0,m.delay-DT);m.tackleDelay=Math.max(0,m.tackleDelay-DT);
 for(const p of m.players){const q=plan.get(p.id);if(p===selected){const x=clamp(Number(input.x)||0,-1,1),z=clamp(Number(input.z)||0,-1,1),l=Math.max(1,Math.hypot(x,z));run(p,{x:p.x+x/l*4,z:p.z+z/l*4},S.speed);}else run(p,q,q.pace);}
 for(let i=0;i<22;i++)for(let j=i+1;j<22;j++){const a=m.players[i],b=m.players[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>.00001&&d<.72){const push=(.72-d)*.24;a.x-=dx/d*push;a.z-=dz/d*push;b.x+=dx/d*push;b.z+=dz/d*push;}}
 for(const p of m.players){p.x=clamp(p.x,-52.08,52.08);p.z=clamp(p.z,-33.58,33.58);}
 if(m.ball.flight){flightStep(m);return m;}if(!o){loose(m);return m;}const b=m.ball;b.x=o.x+Math.sin(o.facing)*.39;b.z=o.z+Math.cos(o.facing)*.39;b.y=S.ball;b.vx=o.vx;b.vz=o.vz;m.possession+=DT;const rival=nearest(rivals(m,o.team),o),pressure=dist(o,rival),d=Math.hypot(sign(o.team)*S.halfX-o.x,o.z);
 if(m.tackleDelay===0&&pressure<.83&&m.possession>.38){m.steals[rival.team]++;own(m,rival,'Ballon repris · '+teamName(m,rival.team));return m;}if(m.delay>0)return m;if(o===selected){if(input.shoot)shot(m,o);else if(input.pass)pass(m,o);return m;}
 const best=footballPassOptions(m,o)[0],bias=FOOTBALL_CLUB_STYLES[m.clubs[o.team]].passBias,clear=best&&best.clear>1.3&&best.space>1.9;
 if(o.role===0&&m.possession>.7){pass(m,o);return m;}if(d<25&&Math.abs(o.z)<19&&m.possession>.52&&(pressure>1.7||d<12)){shot(m,o);return m;}
 if(clear&&m.possession>.85&&(best.progress>7-bias&&pressure<5||pressure<2.6||best.progress>15-bias)){pass(m,o);return m;}if(m.possession>4.0)pass(m,o);return m;
}
