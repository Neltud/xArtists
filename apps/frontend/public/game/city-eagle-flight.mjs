// Fictional local game equipment. No physical flight model or hardware.
import {materialColor} from './city-luxury.mjs';
export const FLIGHT_HEIGHT=4.5, FLIGHT_SPEED=8, FLIGHT_CLEARANCE=3.1;
export const restingFlight=()=>({mode:'ground',height:0});
export const flying=s=>s.mode!=='ground';
export function toggleFlight(s,ready){return flying(s)?{...s,mode:'landing'}:ready?{mode:'climb',height:.001}:s}
export function boostFlight(s){return flying(s)&&s.mode!=='landing'?{...s,mode:'climb'}:s}
export function stepFlight(s,dt,moving,canLand){
 if(!flying(s)||!Number.isFinite(dt)||dt<=0||dt>.1)return s;
 if(s.mode==='climb'){const h=Math.min(FLIGHT_HEIGHT,s.height+3*dt);return {mode:h===FLIGHT_HEIGHT?'glide':'climb',height:h}}
 if(s.mode==='glide')return {...s,height:Math.max(1.3,s.height-(moving?.55:0)*dt)};
 const h=Math.max(canLand?0:1.3,s.height-2*dt);
 return h===0?restingFlight():{mode:'landing',height:h};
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
 const active=flying(state),fold=active?.18:1.03,t=seconds*(state.mode==='climb'?9:3.4),beat=active&&!reduced?Math.sin(t)*(state.mode==='climb'?.36:.11):0;
 const co=Math.cos(facing),si=Math.sin(facing),world=([a,b,c])=>[x+a*co+c*si,ground+b,z-a*si+c*co];
 const gold=materialColor([.90,.69,.32],'metal'),dark=materialColor([.13,.16,.22],'metal'),silver=materialColor([.66,.72,.80],'metal'),lit=materialColor([.34,.83,.96],'light');
 const quad=(a,b,c,d,col)=>m.quad(world(a),world(b),world(c),world(d),col);
 const tri=(a,b,c,col)=>m.tri(world(a),world(b),world(c),col);
 quad([-.25,1.43,-.24],[.25,1.43,-.24],[.22,.91,-.25],[-.22,.91,-.25],dark);
 quad([-.15,1.34,-.255],[.15,1.34,-.255],[.10,1.06,-.255],[-.10,1.06,-.255],gold);
 for(const side of [-1,1]){
  const root=[side*.24,1.40,-.22],angle=fold+beat;
  const span=active?1:.42;const point=(u,v,w)=>[root[0]+side*span*(u*Math.cos(angle)+v*Math.sin(angle)),root[1]+span*(-u*Math.sin(angle)+v*Math.cos(angle)),root[2]+span*w];
  const hinge=(u,v,w)=>point(u,v,w);
  const tip=(u,v,w)=>{const a=active?beat*.65:.62;return point(.86+u*Math.cos(a)+v*Math.sin(a),.12-u*Math.sin(a)+v*Math.cos(a),-.09+w)};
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
