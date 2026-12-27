// Optional arcade exercise, entirely fictional: no currency, real flight model,
// server ranking, rewards or changes to the existing corridor/landing safety.
export const FLIGHT_TRIAL_START=Object.freeze({x:5,z:0});
export const FLIGHT_TRIAL_GATES=Object.freeze([8.5,13,18].map(x=>Object.freeze({x,z:x*3/28})));
const end=FLIGHT_TRIAL_GATES.at(-1),finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const flightTrialIdle=()=>({phase:'idle',count:0,time:0});
export const flightTrialActive=s=>s.phase==='ready'||s.phase==='flying';
// An armed exercise survives a momentary movement/traffic nudge at its
// checked start. The actual takeoff still requires braking and free ground.
export function flightTrialCanRemainReady(car,flight,clear){return finite(car)&&Number.isFinite(car.speed)&&flight.phase==='ground'&&distance(car,FLIGHT_TRIAL_START)<=2&&clear(car)&&FLIGHT_TRIAL_GATES.every(clear);}
export function flightTrialCanStart(car,flight,clear){return flightTrialCanRemainReady(car,flight,clear)&&Math.abs(car.speed)<=.8;}
export function startFlightTrial(car,flight,clear){return flightTrialCanStart(car,flight,clear)?{phase:'ready',count:0,time:0}:flightTrialIdle();}
export function advanceFlightTrial(s,before,after,oldFlight,newFlight,dt){
 if(!flightTrialActive(s)||!finite(before)||!finite(after)||!Number.isFinite(dt)||dt<=0)return s;
 if(s.phase==='ready')return oldFlight.phase==='ground'&&newFlight.phase==='climb'?{...s,phase:'flying'}:s;
 const q={...s,time:s.time+Math.min(dt,.05)};
 if(newFlight.phase==='ground')return {...q,phase:oldFlight.phase==='landing'&&q.count===FLIGHT_TRIAL_GATES.length&&distance(after,end)<=1.8?'complete':'cancelled'};
 // A gate requires a forward, physically accepted crossing at cruise altitude.
 // The narrow course matches the existing road; teleports cannot score.
 const gate=FLIGHT_TRIAL_GATES[q.count];
 const dx=after.x-before.x;
 if(gate&&oldFlight.phase==='cruise'&&newFlight.phase==='cruise'&&newFlight.height>=4.9&&dx>0&&distance(before,after)<=.65&&before.x<gate.x&&after.x>=gate.x){
  const z=before.z+(after.z-before.z)*(gate.x-before.x)/dx;
  if(Math.abs(z-gate.z)<=1.45)q.count++;
 }
 return q;
}
export function flightTrialHint(s){
 if(s.phase==='ready')return 'Défi aérien prêt · R pour décoller';
 if(s.phase==='flying')return s.count===3?'3/3 · Arrête-toi dans le cercle doré puis R':'Défi aérien · '+s.count+'/3 · traverse le portail doré';
 if(s.phase==='complete')return 'Défi aérien réussi · 3/3 · '+s.time.toFixed(1)+' s';
 if(s.phase==='cancelled')return 'Défi interrompu · retourne au départ pour réessayer';
 return '';
}
// Simple marker built from luminous segments; not a solid collider. Only one
// gate is displayed, keeping the route readable and the triangle budget low.
export function appendFlightTrialMarker(m,s,material){
 if(!flightTrialActive(s))return 0;
 const gate=FLIGHT_TRIAL_GATES[s.count]??end,c=material([.92,.74,.24],'light'),n=24;
 let tris=0;const at=(a,r)=>s.count===3?[gate.x+Math.cos(a)*r,.075,gate.z+Math.sin(a)*r]:[gate.x,5+Math.cos(a)*r,gate.z+Math.sin(a)*r];
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;const r=s.count===3?1.8:1.55;
  const p=at(a,r),q=at(b,r),u=at(b,r-.11),v=at(a,r-.11);
  m.quad(p,q,u,v,c);m.quad(v,u,q,p,c);tris+=4;
 }
 return tris;
}
