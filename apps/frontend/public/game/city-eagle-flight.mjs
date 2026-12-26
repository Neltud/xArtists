// Fictional local game equipment. No physical flight model or hardware.
import {materialColor} from './city-luxury.mjs';
import {PEDESTRIAN_CLEARANCE} from './city-pedestrian-contact.mjs';
export const FLIGHT_HEIGHT=4.5, FLIGHT_SPEED=8, FLIGHT_CLEARANCE=3.1;
export const restingFlight=()=>({mode:'ground',height:0});
export const flying=s=>s.mode!=='ground';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=2*Math.PI;
const rate=mode=>mode==='climb'?9:mode==='glide'?3.4:2.7;
const effort=mode=>mode==='climb'?.46:mode==='glide'?.16:.12;
export function toggleFlight(s,ready){return flying(s)?{...s,mode:'landing'}:ready?{mode:'climb',height:.001,phase:0,stroke:0,vy:0,power:0,impulse:.95,bank:0,pitch:0}:s}
export function boostFlight(s){return flying(s)&&s.mode!=='landing'?{...s,mode:'climb',impulse:.42}:s}
// Conservative authored game-body bounds (the tallest costume is ~2m;
// local body scaling permits up to 1.12). They are not aircraft clearances.
export const RESIDENT_BODY_HEIGHT=2.05, FLIGHT_BODY_MARGIN=.025;
const finiteGround=(ground,p)=>{const y=ground(p);return Number.isFinite(y)?y:0};
function residentBodyHeight(resident){
 const scale=Array.isArray(resident?.bodyScale)&&Number.isFinite(resident.bodyScale[1])?clamp(resident.bodyScale[1],.86,1.12):1;
 return RESIDENT_BODY_HEIGHT*scale;
}
export function flightBodyOverlaps(player,height,resident,ground=()=>0){
 const foot=finiteGround(ground,player)+Math.max(0,height),bottom=finiteGround(ground,resident),top=bottom+residentBodyHeight(resident);
 return foot<top+FLIGHT_BODY_MARGIN&&foot+RESIDENT_BODY_HEIGHT>bottom-FLIGHT_BODY_MARGIN;
}
export function flightContactCitizens(from,to,height,citizens,ground=()=>0){
 return citizens.filter(p=>flightBodyOverlaps(from,height,p,ground)||flightBodyOverlaps(to,height,p,ground));
}
export function residentLandingFloor(player,citizens,ground=()=>0){
 const base=finiteGround(ground,player);let floor=0;
 for(const p of citizens)if(Math.hypot(p.x-player.x,p.z-player.z)<PEDESTRIAN_CLEARANCE){
  floor=Math.max(floor,finiteGround(ground,p)+residentBodyHeight(p)+FLIGHT_BODY_MARGIN-base);
 }
 return floor;
}
export function stepFlight(s,dt,moving,canLand,residentFloor=0){
 if(!flying(s)||!Number.isFinite(dt)||dt<=0||dt>.1)return s;
 // The arms and wing hinges share one continuous simulation phase, including
 // a boost or an energy-forced landing. No wall-clock animation while paused.
 const phase=((Number.isFinite(s.phase)?s.phase:0)+rate(s.mode)*dt)%TAU;
 const before=Number.isFinite(s.stroke)?s.stroke:effort(s.mode),stroke=before+clamp(effort(s.mode)-before,-1.7*dt,1.7*dt);
 if(s.mode==='climb'){const h=Math.min(FLIGHT_HEIGHT,s.height+3*dt);return {mode:h===FLIGHT_HEIGHT?'glide':'climb',height:h,phase,stroke}}
 const floor=Number.isFinite(residentFloor)?clamp(residentFloor,0,FLIGHT_HEIGHT):0;
 // Do not sink feet into a resident beneath the player. If a resident
 // arrives while the player is already lower, hold the present height
 // and allow horizontal escape rather than teleporting upward.
 if(s.mode==='glide')return {...s,height:Math.max(Math.min(s.height,Math.max(1.3,floor)),s.height-(moving?.55:0)*dt),phase,stroke};
 const limit=Math.max(canLand?0:1.3,floor);
 const h=Math.max(floor>0?Math.min(s.height,limit):limit,s.height-2*dt);
 return h===0?restingFlight():{mode:'landing',height:h,phase,stroke};
}
// V2 local game controls. All values are invented for responsive animation,
// not human flight engineering. A short accessibility tap and a held input
// both request the same bounded effort. Release always returns to glide.
export function stepControlledFlight(s,dt,{flap=false,moving=false,canLand=false,residentFloor=0,side=0,forward=0,reserve=100}={}){
 if(!flying(s)||!Number.isFinite(dt)||dt<=0||dt>.1)return s;
 const floor=clamp(Number.isFinite(residentFloor)?residentFloor:0,0,FLIGHT_HEIGHT),impulse=Math.max(0,(Number(s.impulse)||0)-dt),land=s.mode==='landing'||reserve<=0;
 const requested=!land&&reserve>=15&&(flap||impulse>0)&&s.height<FLIGHT_HEIGHT-.005;
 const p=clamp(Number(s.power)||0,0,1),power=p+clamp((requested?1:0)-p,-3.6*dt,4.2*dt);
 const desired=land?-1.65:requested?2.75:moving?-.48:-.78;
 let vy=clamp(Number(s.vy)||0,-1.8,2.85);vy+=clamp(desired-vy,-4.8*dt,4.8*dt);
 // No forced rise over a nearby resident: hold present altitude until clear.
 const limit=canLand?0:Math.min(s.height,Math.max(1.3,floor)),minY=Math.min(s.height,Math.max(limit,floor));
 let height=clamp(s.height+vy*dt,minY,FLIGHT_HEIGHT);
 if(height>=FLIGHT_HEIGHT-1e-8||height<=minY+1e-8&&vy<0)vy=0;
 if(height<=.00001&&canLand&&!requested&&!land&&power>.08)height=.00001;
 else if(height<=.00001&&canLand&&!requested)return restingFlight();
 const mode=land?'landing':requested?'climb':'glide',phase=((Number(s.phase)||0)+(2.45+7.0*power)*dt)%TAU;
 const stroke=(Number(s.stroke)||0)+clamp((.10+.36*power)-(Number(s.stroke)||0),-2.2*dt,2.2*dt);
 const bank=(Number(s.bank)||0)+clamp(clamp(Number(side)||0,-1,1)*.25-(Number(s.bank)||0),-1.6*dt,1.6*dt);
 const pitch=(Number(s.pitch)||0)+clamp(clamp((Number(forward)||0)*.10+vy*.035,-.18,.18)-(Number(s.pitch)||0),-1.4*dt,1.4*dt);
 return {mode,height,vy,phase,stroke,power,impulse,bank,pitch};
}
export function controlledEagleReserve(current,dt,state){
 if(!flying(state))return eagleReserve(current,dt,state);const safe=clamp(Number.isFinite(current)?current:100,0,100);
 if(!Number.isFinite(dt)||dt<=0||dt>.1)return safe;
 const power=clamp(Number(state.power)||0,0,1),cost=state.mode==='landing'?0:1.0+6.0*power;
 return Math.max(0,safe-cost*dt);
}
// Accelerate toward camera-relative steering, then brake or coast. A landing
// remains steerable but cannot reach full glide speed. No root teleports.
export function eagleHorizontalVelocity(vx,vz,x,z,yaw,state,dt){
 if(![vx,vz,x,z,yaw,dt].every(Number.isFinite)||dt<=0||dt>.1)return {x:0,z:0};
 const length=Math.max(1,Math.hypot(x,z)),cap=state.mode==='landing'?3.2:state.height<1?4.6:state.mode==='climb'?6.4:FLIGHT_SPEED;
 const tx=(x*Math.cos(yaw)+z*Math.sin(yaw))/length*cap,tz=(-x*Math.sin(yaw)+z*Math.cos(yaw))/length*cap;
 const distance=Math.hypot(tx-vx,tz-vz),max=(state.mode==='landing'?10:Math.hypot(tx,tz)<Math.hypot(vx,vz)?7.4:10)*dt;
 const k=distance>max?max/distance:1;return {x:vx+(tx-vx)*k,z:vz+(tz-vz)*k};
}
export function acceptedEagleVelocity(v,from,to,dt){
 if(![v.x,v.z,from.x,from.z,to.x,to.z,dt].every(Number.isFinite)||dt<=0)return {x:0,z:0};
 const x=(to.x-from.x)/dt,z=(to.z-from.z)/dt;if(Math.hypot(x,z)>Math.hypot(v.x,v.z)+.08)return {x:0,z:0};return {x,z};
}
export function eagleCameraFrame(center,eye,state,wide,blocked=()=>false){
 const c=[center[0],center[1]+state.height,center[2]],e=[eye[0],eye[1]+state.height,eye[2]];if(wide)return {center:c,eye:e};
 // Widen enough to keep both wings in the frame, but never expand through
 // a wall. Keep the existing collision-resolved camera as the fallback.
 const spread=.12+.13*clamp(state.height/FLIGHT_HEIGHT,0,1);
 for(let t=1;t<=5;t++){const k=spread*t/5,x=eye[0]+(eye[0]-center[0])*k,z=eye[2]+(eye[2]-center[2])*k;if(blocked(x,z,.18))break;e[0]=x;e[2]=z;}
 return {center:c,eye:e};
}
// One fictional visual pose; the skeletal arms and both articulated wings
// consume these same phase, beat and deployment values. No aircraft model.
export function eagleFlightPose(state,seconds=0,reduced=false){
 const active=flying(state),deploy=active?clamp(state.height/.65,0,1):0;
 const phase=Number.isFinite(state.phase)?state.phase:(Number.isFinite(seconds)?seconds:0)*rate(state.mode);
 const amplitude=Number.isFinite(state.stroke)?clamp(state.stroke,0,.46):effort(state.mode),beat=active&&!reduced?Math.sin(phase)*amplitude*deploy:0;
 const fold=1.03-.85*deploy;
 return {active,phase,deploy,beat,fold,span:.42+.58*deploy,armElevation:.045+deploy*1.355-beat,bank:active&&!reduced?clamp(Number(state.bank)||0,-.25,.25):0,pitch:active?clamp(Number(state.pitch)||0,-.18,.18):0};
}
// Fictional endurance points: game balance only, not a physiological or aircraft model.
export function eagleReserve(current,dt,state){
 const safe=Number.isFinite(current)?Math.max(0,Math.min(100,current)):100;
 if(!Number.isFinite(dt)||dt<=0||dt>.1)return safe;
 const change=state.mode==='climb'?-7:state.mode==='glide'?-1.5:state.mode==='landing'?0:5;
 return Math.max(0,Math.min(100,safe+change*dt));
}
export function forceRestFlight(state,reserve){
 return flying(state)&&reserve<=0?{...state,mode:'landing'}:state;
}
export function moveFlight(p,dx,dz,blocked){
 const len=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(len/.14));let next={x:p.x,z:p.z};
 for(let i=0;i<steps;i++){
  const x=next.x+dx/steps,z=next.z+dz/steps;
  if(!blocked(x,z))next={x,z};
  else if(!blocked(x,next.z))next.x=x;
  else if(!blocked(next.x,z))next.z=z;
 }
 return next;
}
// Two mirrored, hinged sculptural wings, attached to the avatar's back in its local frame.
export function eagleWingMesh(m,{x,z,ground,facing,seconds,state,reduced=false}){
 const {active,fold,beat,span,deploy,bank}=eagleFlightPose(state,seconds,reduced);
 const co=Math.cos(facing),si=Math.sin(facing),world=([a,b,c])=>[x+a*co+c*si,ground+b,z-a*si+c*co];
 const gold=materialColor([.90,.69,.32],'metal'),dark=materialColor([.13,.16,.22],'metal'),silver=materialColor([.66,.72,.80],'metal'),lit=materialColor([.34,.83,.96],'light');
 const quad=(a,b,c,d,col)=>m.quad(world(a),world(b),world(c),world(d),col);
 const tri=(a,b,c,col)=>m.tri(world(a),world(b),world(c),col);
 quad([-.25,1.43,-.24],[.25,1.43,-.24],[.22,.91,-.25],[-.22,.91,-.25],dark);
 quad([-.15,1.34,-.255],[.15,1.34,-.255],[.10,1.06,-.255],[-.10,1.06,-.255],gold);
 for(const side of [-1,1]){
  const root=[side*.24,1.40,-.22],angle=fold+beat+side*bank*.65;
  const point=(u,v,w)=>[root[0]+side*span*(u*Math.cos(angle)+v*Math.sin(angle)),root[1]+span*(-u*Math.sin(angle)+v*Math.cos(angle)),root[2]+span*w];
  const hinge=(u,v,w)=>point(u,v,w);
  const tip=(u,v,w)=>{const a=.62*(1-deploy)+beat*.65;return point(.86+u*Math.cos(a)+v*Math.sin(a),.12-u*Math.sin(a)+v*Math.cos(a),-.09+w)};
  quad(root,hinge(.88,.16,-.10),hinge(.83,-.24,-.26),hinge(.05,-.27,-.18),dark);
  quad(hinge(.03,.02,.025),hinge(.88,.16,-.075),hinge(.77,.03,-.07),hinge(.05,-.08,-.035),gold);
  quad(hinge(.83,.11,-.10),tip(1.12,-.07,-.29),tip(.80,-.24,-.35),hinge(.82,-.10,-.18),silver);
  for(let i=0;i<8;i++){const u=i*.143,feather=.48+.35*(i/7);
   const a=tip(u,.01,-.10),b=tip(u+.16,-.02,-.16),c=tip(u+.15,-feather,-.35),d=tip(u+.03,-feather+.10,-.27);
   quad(a,b,c,d,i%2?silver:dark);tri(a,c,tip(u+.07,-.16,-.17),gold);
  }
  for(let i=0;i<4;i++){const u=.12+i*.17;quad(hinge(u,-.11,-.18),hinge(u+.15,-.12,-.19),hinge(u+.17,-.50,-.29),hinge(u+.03,-.43,-.26),silver)}
  const pulse=active?(reduced?.75:.62+.35*Math.sin(seconds*14)):0.32;
  const glow=materialColor([.15*pulse,.75*pulse,pulse],'light');
  quad(hinge(.06,.018,-.22),hinge(.63,.08,-.22),hinge(.63,.023,-.235),hinge(.06,-.04,-.235),glow);
  if(active){for(let i=0;i<4;i++){const k=i*.10;tri(hinge(.08+k,-.28,-.24),hinge(.13+k,-.28,-.24),hinge(.105+k,-.38-(i%2)*pulse*.14,-.27),lit)}}
 }
}
