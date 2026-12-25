// Original deterministic local exhibition match. No external data or financial state.
export const DT=1/30;
export const SPORTS=Object.freeze({
 football:Object.freeze({name:'Football',halfX:24,halfZ:14,goal:3.1,goalY:2.35,count:6,seconds:90,range:15,speed:5.6,ball:.23}),
 basketball:Object.freeze({name:'Basketball',halfX:14,halfZ:8,goal:.48,goalY:3.05,count:5,seconds:75,range:6.8,speed:4.7,ball:.24})
});
export const TEAMS=Object.freeze([{name:'Aigles d’Argent',color:[.72,.80,.89],trim:[.22,.28,.39]},{name:'Atlas Violet',color:[.46,.30,.93],trim:[.88,.84,1]},{name:'Titans d’Ivoire',color:[.94,.76,.44],trim:[.44,.25,.12]},{name:'Comètes d’Azur',color:[.10,.64,.86],trim:[.78,.93,1]}]);
export const FIXTURES=Object.freeze([[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]].map(a=>Object.freeze(a)));
const club=(m,side)=>TEAMS[m.clubs[side]];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const dir=team=>team===0?1:-1;
const rnd=m=>{m.seed=(Math.imul(m.seed,1664525)+1013904223)>>>0;return m.seed/4294967296};
function closest(players,center){return players.reduce((a,b)=>!a||distance(b,center)<distance(a,center)?b:a,null)}
function formation(s,i,team){
 const signs=team===0?1:-1;
 const roles=s.count===6?[[-.85,0],[-.50,-.49],[-.50,.49],[-.12,0],[.24,-.42],[.24,.42]]:[[-.54,0],[-.30,-.60],[-.30,.60],[.16,-.45],[.16,.45]];
 return {x:signs*roles[i][0]*s.halfX,z:roles[i][1]*s.halfZ};
}
function restart(m,team,reason){
 for(const p of m.players){const base=formation(m.spec,p.role,p.team);Object.assign(p,base,{vx:0,vz:0,motion:0,facing:p.team===0?Math.PI/2:-Math.PI/2});}
 const p=m.players.find(p=>p.team===team&&p.role===(m.spec.count===6?3:0));p.x=-dir(team)*.55;p.z=0;
 m.ball={x:p.x,z:0,y:m.spec.ball,owner:p.id,flight:null};m.delay=.8;m.possession=0;m.tackleDelay=m.sport==='basketball'?2.35:1.20;m.event=reason;
}
export function createMatch(sport='football',seed=20261222,clubs=FIXTURES[0]){
 const spec=SPORTS[sport];if(!spec||!Array.isArray(clubs)||clubs.length!==2||clubs[0]===clubs[1]||clubs.some(i=>!Number.isInteger(i)||!TEAMS[i]))throw Error('Rencontre indisponible');
 const players=[];
 for(let team=0;team<2;team++)for(let role=0;role<spec.count;role++)players.push({id:team*spec.count+role,team,role,x:0,z:0,vx:0,vz:0,facing:0,motion:0});
 const m={sport,spec,clubs:[...clubs],initialSeed:seed>>>0,seed:seed>>>0,tick:0,score:[0,0],shots:[0,0],passes:[0,0],steals:[0,0],players,ball:null,delay:0,possess:0,tackleDelay:0,event:'Coup d’envoi',finished:false};
 restart(m,0,'Coup d’envoi');return m;
}
export function controlledPlayer(m){const o=m.players[m.ball.owner];return o?.team===0?o:closest(m.players.filter(p=>p.team===0&&!(m.sport==='football'&&p.role===0)),m.ball);}
function run(p,target,speed,s){
 const dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz),pace=Math.min(speed,dist*3);
 p.vx=dist>.02?dx/dist*pace:0;p.vz=dist>.02?dz/dist*pace:0;
 if(pace>.1)p.facing=Math.atan2(p.vx,p.vz);
 p.x=clamp(p.x+p.vx*DT,-s.halfX+.42,s.halfX-.42);p.z=clamp(p.z+p.vz*DT,-s.halfZ+.42,s.halfZ-.42);p.motion=pace/s.speed;
}
function makeFlight(m,owner,to,kind,points=0,targetId=null){
 const start={x:m.ball.x,z:m.ball.z,y:m.ball.y};const dist=distance(start,to);
 const duration=kind==='shot'?(m.sport==='basketball'?.84+dist*.036:.22+dist*.037):.20+dist*.045;
 m.ball.owner=null;m.ball.flight={start,to,kind,team:owner.team,points,targetId,elapsed:0,duration,arc:kind==='shot'?(m.sport==='basketball'?2.4:.75):m.sport==='basketball'?.70:.28};
 m.possession=0;m.delay=0;m.tackleDelay=.4;
}
function pass(m,owner){
 const s=m.spec,others=m.players.filter(p=>p.team===owner.team&&p.id!==owner.id&&!(m.sport==='football'&&p.role===0));
 const opponent=m.players.filter(p=>p.team!==owner.team);
 const ranked=others.map(p=>({p,value:dir(owner.team)*(p.x-owner.x)*.8+Math.min(5,distance(p,closest(opponent,p)))-distance(p,owner)*.24+(rnd(m)-.5)*.8})).sort((a,b)=>b.value-a.value);
 const target=ranked[0]?.p;if(!target)return false;
 makeFlight(m,owner,{x:target.x,z:target.z,y:s.ball},'pass',0,target.id);m.passes[owner.team]++;m.event='Passe · '+club(m,owner.team).name;return true;
}
function shoot(m,owner){
 const s=m.spec,team=owner.team,goalX=dir(team)*s.halfX,dist=Math.hypot(goalX-owner.x,owner.z);
 const pressure=distance(owner,closest(m.players.filter(p=>p.team!==team),owner));
 const error=(rnd(m)-.5)*2;
 let target,points;
 if(m.sport==='football'){
  const spread=.65+dist*.09+Math.max(0,2.4-pressure)*.75;
  target={x:goalX,z:error*spread,y:clamp(.65+(rnd(m)-.5)*1.8+.035*dist,.26,3.0)};points=1;
 }else{
  const spread=.12+dist*.056+Math.max(0,1.8-pressure)*.19;
  target={x:goalX-dir(team)*.68+error*spread,z:(rnd(m)-.5)*2*spread,y:s.goalY};points=dist>6?3:2;
 }
 makeFlight(m,owner,target,'shot',points);m.shots[team]++;m.event=(m.sport==='football'?'Tir':'Lancer')+' · '+club(m,team).name;
}
function acquire(m,p,reason){
 m.ball.owner=p.id;m.ball.flight=null;m.ball.x=p.x;m.ball.z=p.z;m.ball.y=m.spec.ball;m.possession=0;m.delay=.18;m.tackleDelay=m.sport==='basketball'?1.25:.65;m.event=reason;
}
function fly(m){
 const b=m.ball,f=b.flight,s=m.spec;f.elapsed+=DT;const t=clamp(f.elapsed/f.duration,0,1);
 b.x=f.start.x+(f.to.x-f.start.x)*t;b.z=f.start.z+(f.to.z-f.start.z)*t;b.y=f.start.y+(f.to.y-f.start.y)*t+4*f.arc*t*(1-t);
 // An intercepted low pass is genuinely transferred to the nearby opponent.
 if(f.kind==='pass'&&t>.24&&t<.92&&b.y<1.6){
  const rival=closest(m.players.filter(p=>p.team!==f.team),b);
  if(distance(rival,b)<.54){m.steals[rival.team]++;acquire(m,rival,'Interception · '+club(m,rival.team).name);return;}
 }
 if(t<1)return;
 if(f.kind==='shot'){
  let success;
  if(m.sport==='football'){
   const keeper=m.players.find(p=>p.team!==f.team&&p.role===0);
   success=Math.abs(b.z)<s.goal&&b.y<s.goalY&&!(Math.abs(keeper.z-b.z)<.62&&b.y<1.7);
  }else success=Math.hypot(b.x-(dir(f.team)*s.halfX-dir(f.team)*.68),b.z)<s.goal;
  if(success){m.score[f.team]+=f.points;restart(m,1-f.team,(m.sport==='football'?'BUUUT !':'PANIER !')+' · '+club(m,f.team).name);return;}
  const opponent=closest(m.players.filter(p=>p.team!==f.team),b);acquire(m,opponent,m.sport==='football'?'Tir repoussé':'Rebond défensif');return;
 }
 const target=m.players[f.targetId],rival=closest(m.players.filter(p=>p.team!==f.team),b);
 acquire(m,distance(target,b)<distance(rival,b)+.8?target:rival,'Ballon récupéré');
}
export function stepMatch(m,input={}){
 if(m.finished)return m;
 if(++m.tick>=m.spec.seconds/DT){m.finished=true;m.event='Fin du match';return m}
 const s=m.spec,owner=m.players[m.ball.owner],selected=input.play?controlledPlayer(m):null;
 if(m.delay>0)m.delay-=DT;if(m.tackleDelay>0)m.tackleDelay-=DT;
 for(const p of m.players){
  let target=formation(s,p.role,p.team),speed=s.speed*.78;
  if(p===selected){
   const dx=clamp(Number(input.x)||0,-1,1),dz=clamp(Number(input.z)||0,-1,1),l=Math.max(1,Math.hypot(dx,dz));
   target={x:p.x+dx/l*3,z:p.z+dz/l*3};speed=s.speed;
  }else if(p===owner){
   target={x:dir(p.team)*(s.halfX-1.6),z:clamp(p.z*.82,-s.goal*2,s.goal*2)};speed=s.speed*(m.sport==='basketball'?.84:.73);
  }else if(m.sport==='football'&&p.role===0){
   target={x:dir(p.team)*(-s.halfX+1.05),z:clamp(m.ball.z*.53,-s.goal+.45,s.goal-.45)};speed=s.speed*.58;
  }else{
   const allies=m.players.filter(q=>q.team===p.team&&q!==owner&&!(m.sport==='football'&&q.role===0));
   if((!owner||owner.team!==p.team)&&closest(allies,m.ball)===p){target={x:m.ball.x,z:m.ball.z};speed=s.speed*(m.sport==='basketball'?.90:.94)}
   else{target.x=clamp(target.x+m.ball.x*.40,-s.halfX+1.4,s.halfX-1.4);target.z=clamp(target.z+m.ball.z*.19,-s.halfZ+1.2,s.halfZ-1.2)}
  }
  run(p,target,speed,s);
 }
 // Resolve very close athletes without modifying tactical positions or direction.
 for(let i=0;i<m.players.length;i++)for(let j=i+1;j<m.players.length;j++){
  const a=m.players[i],b=m.players[j],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
  if(l>1e-5&&l<.58){const push=(.58-l)*.23;a.x-=dx/l*push;a.z-=dz/l*push;b.x+=dx/l*push;b.z+=dz/l*push}
 }
 for(const p of m.players){p.x=clamp(p.x,-s.halfX+.4,s.halfX-.4);p.z=clamp(p.z,-s.halfZ+.4,s.halfZ-.4)}
 if(m.ball.flight){fly(m);return m}
 if(!owner)return m;
 const sign=dir(owner.team);m.ball.x=owner.x+Math.sin(owner.facing)*.39;m.ball.z=owner.z+Math.cos(owner.facing)*.39;m.ball.y=m.sport==='basketball'?.28+.67*Math.abs(Math.sin(m.tick*.29)):.23;
 m.possession+=DT;
 const rival=closest(m.players.filter(p=>p.team!==owner.team),owner);
 if(m.tackleDelay<=0&&distance(rival,owner)<(m.sport==='basketball'?.86:.73)&&m.possession>(m.sport==='basketball'?.72:.32)){m.steals[rival.team]++;acquire(m,rival,'Ballon repris · '+club(m,rival.team).name);return m}
 if(m.delay>0)return m;
 const goalDist=Math.hypot(sign*s.halfX-owner.x,owner.z);
 if(owner===selected){
  if(input.shoot)shoot(m,owner);else if(input.pass)pass(m,owner);
 }else if(goalDist<s.range&&m.possession>.50){shoot(m,owner)}
 else if((m.possession>(m.sport==='basketball'?2.4:1.55)&&distance(rival,owner)<2.9)||m.possession>3.7){pass(m,owner)}
 return m;
}
export function recordResult(table,match){
 if(!match.finished)return table;
 const rows=table.map((r,clubIndex)=>{
  const i=match.clubs.indexOf(clubIndex);if(i<0)return r;
  const a=match.score[i],b=match.score[1-i],w=a>b,d=a===b;
  return {...r,played:r.played+1,win:r.win+Number(w),draw:r.draw+Number(d),loss:r.loss+Number(a<b),for:r.for+a,against:r.against+b,points:r.points+(w?3:d?1:0)};
 });
 return rows;
}
export const emptyTable=()=>TEAMS.map(t=>({name:t.name,played:0,win:0,draw:0,loss:0,for:0,against:0,points:0}));
