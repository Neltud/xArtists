// Fictional local game equipment. No physical flight model or hardware.
import {materialColor} from './city-luxury.mjs';
import {PEDESTRIAN_CLEARANCE} from './city-pedestrian-contact.mjs';
export const FLIGHT_HEIGHT=4.5, FLIGHT_SPEED=8, FLIGHT_CLEARANCE=3.1;
export const restingFlight=()=>({mode:'ground',height:0});
export const flying=s=>s.mode!=='ground';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=2*Math.PI;
const rate=mode=>mode==='climb'?9:mode==='glide'?3.4:2.7;
const effort=mode=>mode==='climb'?.46:mode==='glide'?.16:.12;
export function toggleFlight(s,ready){return flying(s)?{...s,mode:'landing'}:ready?{mode:'climb',height:.001,phase:0,stroke:0}:s}
export function boostFlight(s){return flying(s)&&s.mode!=='landing'?{...s,mode:'climb'}:s}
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
// One fictional visual pose; the skeletal arms and both articulated wings
// consume these same phase, beat and deployment values. No aircraft model.
export function eagleFlightPose(state,seconds=0,reduced=false){
 const active=flying(state),deploy=active?clamp(state.height/.65,0,1):0;
 const phase=Number.isFinite(state.phase)?state.phase:(Number.isFinite(seconds)?seconds:0)*rate(state.mode);
 const amplitude=Number.isFinite(state.stroke)?clamp(state.stroke,0,.46):effort(state.mode),beat=active&&!reduced?Math.sin(phase)*amplitude*deploy:0;
 const fold=1.03-.85*deploy;
 return {active,phase,deploy,beat,fold,span:.42+.58*deploy,armElevation:.045+deploy*1.355-beat};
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
 const {active,fold,beat,span,deploy}=eagleFlightPose(state,seconds,reduced);
 const co=Math.cos(facing),si=Math.sin(facing),world=([a,b,c])=>[x+a*co+c*si,ground+b,z-a*si+c*co];
 const gold=materialColor([.90,.69,.32],'metal'),dark=materialColor([.13,.16,.22],'metal'),silver=materialColor([.66,.72,.80],'metal'),lit=materialColor([.34,.83,.96],'light');
 const quad=(a,b,c,d,col)=>m.quad(world(a),world(b),world(c),world(d),col);
 const tri=(a,b,c,col)=>m.tri(world(a),world(b),world(c),col);
 quad([-.25,1.43,-.24],[.25,1.43,-.24],[.22,.91,-.25],[-.22,.91,-.25],dark);
 quad([-.15,1.34,-.255],[.15,1.34,-.255],[.10,1.06,-.255],[-.10,1.06,-.255],gold);
 for(const side of [-1,1]){
  const root=[side*.24,1.40,-.22],angle=fold+beat;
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
