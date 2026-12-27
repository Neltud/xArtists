import {STEP} from './city-performance.mjs';
// One bounded pedagogical body in the pedestrian sculpture garden.
// SI units, fixed step; a 2.5D rigid-sphere approximation, not a city-wide solver.
export const physicsPractice=Object.freeze({
 id:'physics-practice',name:'Atelier de physique · boule d’essai',openAir:true,
 x:-30,z:-97,radius:3.20,door:Object.freeze({x:-30,z:-93.35}),
 mass:2.4,ballRadius:.42,gravity:9.81,ground:.15,
 restitutionGround:.40,restitutionRim:.45,restitutionPlayer:.35,rollingFriction:.17,
});
const P=physicsPractice,R=P.ballRadius,FLOOR=P.ground+R,LIMIT=P.radius-R,MAX_SPEED=8;
const PLAYER_RADIUS=.65,PLAYER_MASS=75,EPS=1e-7;
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const within=(x,z)=>Math.hypot(x-P.x,z-P.z)<=LIMIT+EPS;
const blockedAt=(blocked,x,z)=>{try{return typeof blocked!=='function'||blocked(x,z,R)}catch{return true}};
const clearAt=(blocked,x,z)=>within(x,z)&&!blockedAt(blocked,x,z);
const overlap=(x,z,y,p)=>finitePoint(p)&&Math.hypot(x-p.x,z-p.z)<R+PLAYER_RADIUS-EPS
 && y+R>(p.footY??P.ground)&&y-R<(p.footY??P.ground)+1.65;
const valid=b=>b&&[b.x,b.y,b.z,b.vx,b.vy,b.vz,b.travel,b.contacts,b.bounces,b.rimHits,b.lastImpulse].every(Number.isFinite)
 && b.y>=FLOOR-EPS&&b.y<FLOOR+4&&Math.hypot(b.vx,b.vz)<=MAX_SPEED+EPS&&Math.abs(b.vy)<=12&&Array.isArray(b.q)&&b.q.length===4&&b.q.every(Number.isFinite)&&Math.abs(Math.hypot(...b.q)-1)<.01;
function bodyAt(x,z){return{x,y:FLOOR+.72,z,vx:0,vy:0,vz:0,q:[0,0,0,1],travel:0,contacts:0,bounces:0,rimHits:0,lastImpulse:0};}
// Only initialize/reset on a free point; if occupied or blocked everywhere
// the body stays absent until safe. No teleport into a pedestrian.
export function resetPracticeBall(blocked,player=null){
 const starts=[[P.x,P.z],...Array.from({length:8},(_,i)=>[P.x+Math.cos(i*Math.PI/4)*1.8,P.z+Math.sin(i*Math.PI/4)*1.8])];
 const at=starts.find(([x,z])=>clearAt(blocked,x,z)&&(!finitePoint(player)||Math.hypot(x-player.x,z-player.z)>R+PLAYER_RADIUS+.25));
 return at?bodyAt(...at):null;
}
export function practiceNear(p){return finitePoint(p)&&Math.hypot(p.x-P.x,p.z-P.z)<=P.radius+PLAYER_RADIUS+.25}
function rollQuat(q,dx,dz){
 const len=Math.hypot(dx,dz);if(len<EPS)return q;
 const a=len/(2*R),s=Math.sin(a),w=Math.cos(a),x=dz/len*s,z=-dx/len*s;
 const [qx,qy,qz,qw]=q;
 const next=[w*qx+x*qw-z*qy,w*qy+z*qx-x*qz,w*qz+z*qw+x*qy,w*qw-x*qx-z*qz];
 const norm=Math.hypot(...next);return next.map(v=>v/norm);
}
function reflect(vx,vz,nx,nz,restitution){
 const dot=vx*nx+vz*nz;
 return dot<0?[vx,vz]:[vx-(1+restitution)*dot*nx,vz-(1+restitution)*dot*nz];
}
function speedCap(vx,vz){const l=Math.hypot(vx,vz),s=l>MAX_SPEED?MAX_SPEED/l:1;return[vx*s,vz*s]}
// Semi-implicit gravity/ground impulse, linear rolling resistance and solid
// envelope contacts. Position always stays within the visible practice rim.
export function stepPracticeBall(b,dt=STEP,{blocked,player=null}={}){
 if(dt!==STEP)return b;
 if(!valid(b)||!clearAt(blocked,b.x,b.z))return resetPracticeBall(blocked,player);
 if(b.vx===0&&b.vz===0&&b.vy===0&&b.y===FLOOR)return b;
 let {x,y,z,vx,vy,vz,bounces,rimHits}=b;
 vy-=P.gravity*dt;y+=vy*dt;
 if(y<=FLOOR){
  y=FLOOR;if(vy<-.55){vy=-vy*P.restitutionGround;bounces++}else vy=0;
  const speed=Math.hypot(vx,vz),loss=Math.min(speed,P.rollingFriction*P.gravity*dt);
  if(speed>.0001){const f=(speed-loss)/speed;vx*=f;vz*=f}else vx=vz=0;
  if(Math.hypot(vx,vz)<.012)vx=vz=0;
 }
 let nx=x+vx*dt,nz=z+vz*dt;
 const r=Math.hypot(nx-P.x,nz-P.z);
 if(r>LIMIT){
  const u=(nx-P.x)/r,v=(nz-P.z)/r;nx=P.x+u*LIMIT;nz=P.z+v*LIMIT;
  [vx,vz]=reflect(vx,vz,u,v,P.restitutionRim);rimHits++;
 }
 // Bounded 0.067 m substeps at speed cap; axis fallback never bypasses
 // the same world collision query used for street movement.
 if(!clearAt(blocked,nx,nz)){
  if(clearAt(blocked,nx,z)){nz=z;vz=-vz*P.restitutionRim}
  else if(clearAt(blocked,x,nz)){nx=x;vx=-vx*P.restitutionRim}
  else{nx=x;nz=z;vx=-vx*P.restitutionRim;vz=-vz*P.restitutionRim}
 }
 if(overlap(nx,nz,y,player)){
  const old=Math.hypot(x-player.x,z-player.z),next=Math.hypot(nx-player.x,nz-player.z);
  // A pre-existing overlap may separate; do not allow penetration to deepen.
  if(next<old+EPS){
   const l=old||1,u=(player.x-x)/l,v=(player.z-z)/l;
   [vx,vz]=reflect(vx,vz,u,v,P.restitutionPlayer);nx=x;nz=z;
  }
 }
 const dx=nx-x,dz=nz-z;
 return{...b,x:nx,y,z:nz,vx,vy,vz,bounces,rimHits,travel:b.travel+Math.hypot(dx,dz),q:y<=FLOOR+EPS?rollQuat(b.q,dx,dz):b.q};
}
// Continuous swept horizontal capsule against the sphere's projection.
// A kinematic 75 kg avatar transfers an impulse to the 2.4 kg ball and
// stops at the actual contact boundary until the ball has moved away.
export function pushPracticeBall(ball,from,to,dt=STEP,footY=P.ground){
 if(!valid(ball)||!finitePoint(from)||!finitePoint(to)||dt!==STEP
   ||ball.y+R<=footY||ball.y-R>=footY+1.65)return{ball,point:to,contact:false};
 const dx=to.x-from.x,dz=to.z-from.z,a=dx*dx+dz*dz;
 if(a<EPS)return{ball,point:to,contact:false};
 const ox=from.x-ball.x,oz=from.z-ball.z,r=R+PLAYER_RADIUS,c=ox*ox+oz*oz-r*r;
 let t;
 if(c<=0){if(Math.hypot(to.x-ball.x,to.z-ball.z)>=Math.hypot(ox,oz)-EPS)return{ball,point:to,contact:false};t=0}
 else{
  const k=2*(ox*dx+oz*dz),disc=k*k-4*a*c;
  if(disc<0)return{ball,point:to,contact:false};
  t=(-k-Math.sqrt(disc))/(2*a);
  if(t<0||t>1)return{ball,point:to,contact:false};
 }
 const stop=Math.max(0,t-1e-4),point={x:from.x+dx*stop,z:from.z+dz*stop};
 const gap=Math.hypot(ball.x-point.x,ball.z-point.z)||1,nx=(ball.x-point.x)/gap,nz=(ball.z-point.z)/gap;
 const relative=(dx/dt-ball.vx)*nx+(dz/dt-ball.vz)*nz;
 if(relative<=0)return{ball,point,contact:false};
 const impulse=(1+P.restitutionPlayer)*relative/(1/P.mass+1/PLAYER_MASS);
 const [vx,vz]=speedCap(ball.vx+impulse/P.mass*nx,ball.vz+impulse/P.mass*nz);
 const delivered=P.mass*Math.max(0,(vx-ball.vx)*nx+(vz-ball.vz)*nz);
 return{ball:{...ball,vx,vz,contacts:ball.contacts+1,lastImpulse:delivered},point,contact:true};
}
// Three original physical-control targets, all inside the existing pedestrian pad.
// A score is a local practice result, not an XP, token or financial reward.
export const practiceTargets=Object.freeze([[1.85,0],[-.92,-1.60],[-.92,1.60]].map(([x,z])=>Object.freeze({x:P.x+x,z:P.z+z,radius:.52})));
export function newPracticeChallenge(){return {done:0,lastContacts:0,lastTravel:0}}
export function advancePracticeChallenge(state,ball,active=true){
 if(!state||!Number.isInteger(state.done)||state.done<0||state.done>practiceTargets.length||!Number.isFinite(state.lastContacts)||!Number.isFinite(state.lastTravel))state=newPracticeChallenge();
 if(!valid(ball)||ball.contacts<state.lastContacts||ball.travel<state.lastTravel)return newPracticeChallenge();
 if(!active||state.done===practiceTargets.length)return state;
 const goal=practiceTargets[state.done];
 if(ball.contacts<=state.lastContacts||ball.travel-state.lastTravel<.15||ball.y>FLOOR+.05||Math.hypot(ball.vx,ball.vz)<.05||Math.hypot(ball.x-goal.x,ball.z-goal.z)>goal.radius)return state;
 return {done:state.done+1,lastContacts:ball.contacts,lastTravel:ball.travel};
}
export function practiceChallengeHint(state){
 return state.done===practiceTargets.length?'3/3 · Défi réussi : inertie et frottements · E recommencer':`Cible ${state.done+1}/3 · pousse la boule vers l’anneau doré · E recommencer`;
}
export function practiceHint(ball){
 if(!ball)return 'Atelier physique · zone occupée · E réessayer';
 const speed=Math.hypot(ball.vx,ball.vz);
 const phase=ball.y>FLOOR+.02?'chute / rebond':speed>.04?'roule à '+speed.toFixed(1).replace('.',',')+' m/s':'au repos';
 return 'Boule 2,4 kg · '+phase+' · pousse à pied · E remettre';
}
function rotate(q,p){
 const [x,y,z,w]=q,[a,b,c]=p,tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);
 return[a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx];
}
// Render the visible safety rim and actual simulated position/orientation.
// Detail budget is limited to this one small object, only in the nearby scene.
export function appendPracticePhysics(m,ball,materialColor,detail=true,challenge=null){
 const band=materialColor([.23,.32,.34],'stone'),edge=materialColor([.69,.55,.27],'metal'),n=detail?22:14,lo=P.ground+.012,hi=P.ground+.18;
 const rim=(i,r,y)=>[P.x+Math.cos(i*Math.PI*2/n)*r,y,P.z+Math.sin(i*Math.PI*2/n)*r];
 const pad=materialColor([.37,.42,.39],'paving');
 for(let i=0;i<n;i++){
  m.tri([P.x,P.ground,P.z],rim(i+1,P.radius,P.ground),rim(i,P.radius,P.ground),pad);
  const a=rim(i,P.radius,hi),b=rim(i+1,P.radius,hi),c=rim(i+1,P.radius+.12,hi),d=rim(i,P.radius+.12,hi);
  m.quad(a,b,c,d,i%2?edge:band);
  m.quad(rim(i,P.radius,lo),rim(i+1,P.radius,lo),b,a,band);
  m.quad(d,c,rim(i+1,P.radius+.12,lo),rim(i,P.radius+.12,lo),band);
 }
 // Flat, non-colliding inlays; gold is next, green completed, slate upcoming.
 if(challenge){
  const seg=detail?12:8;
  for(const [index,goal] of practiceTargets.entries()){
   const tone=materialColor(index<challenge.done?[.28,.86,.54]:index===challenge.done?[1,.78,.28]:[.43,.57,.65],'paving');
   const point=(i,r)=>[goal.x+Math.cos(i*Math.PI*2/seg)*r,P.ground+.028,goal.z+Math.sin(i*Math.PI*2/seg)*r];
   for(let i=0;i<seg;i++)m.quad(point(i,goal.radius-.10),point(i+1,goal.radius-.10),point(i+1,goal.radius+.06),point(i,goal.radius+.06),tone);
  }
 }
 if(!valid(ball))return;
 const longs=detail?14:8,lats=detail?8:5;
 const tones=[materialColor([.69,.72,.69],'stone'),materialColor([.24,.39,.45],'stone'),materialColor([.85,.64,.27],'stone')];
 const point=(i,j)=>{
  const t=-Math.PI/2+i*Math.PI/lats,a=j*2*Math.PI/longs;
  const [x,y,z]=rotate(ball.q,[R*Math.cos(t)*Math.cos(a),R*Math.sin(t),R*Math.cos(t)*Math.sin(a)]);
  return[ball.x+x,ball.y+y,ball.z+z]
 };
 for(let i=0;i<lats;i++)for(let j=0;j<longs;j++){
  const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
  const color=tones[j%7===0?2:i===Math.floor(lats/2)?1:0];
  if(i<lats-1)m.tri(a,b,c,color);
  if(i>0)m.tri(a,c,d,color);
 }
}
