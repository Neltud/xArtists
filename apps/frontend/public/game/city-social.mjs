// Stable fictional traits. Physical form only affects locomotion.
import {residentForm} from './city-resident-form.mjs';

export function personality(id){
 let seed=2166136261;
 for(const ch of String(id))seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 function draw(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 return Object.freeze({patience:draw(),empathy:draw(),confidence:draw(),
  curiosity:draw(),energy:draw(),sociability:draw()});
}

export function locomotion(p){
 const form=residentForm(p.artIndex);
 const kind=({'local-230':'bound','local-233':'swim','local-234':'glide'})[p.id]??'walk';
 const pace=kind==='walk'?(form?.cadence??1)*(form?.scale[1]??1):kind==='bound'?1.1:kind==='swim'?.94:.87;
 return {kind,pace};
}

// Monotone distance curves with zero velocity at both ends.
// The bird takes three short strides, the fish surges twice, the cube coasts.
export function progress(kind,u){
 const a=u*Math.PI*2;
 if(kind==='glide')return u-Math.sin(a)/(2*Math.PI);
 const smooth=u*u*(3-2*u);
 const pulses=kind==='bound'?3:kind==='swim'?2:0;
 if(!pulses)return smooth;
 const period=2*Math.PI*pulses;
 return smooth-(kind==='bound'?.25:.14)*Math.sin(period*smooth)/period;
}

export function progressRate(kind,u){
 const a=u*Math.PI*2;
 if(kind==='glide')return 1-Math.cos(a);
 const pulses=kind==='bound'?3:kind==='swim'?2:0;
 const rate=6*u*(1-u);
 if(!pulses)return rate;
 return rate*(1-(kind==='bound'?.25:.14)*Math.cos(2*Math.PI*pulses*u*u*(3-2*u)));
}

export function response(traits,stress){
 const tension=stress+.34*traits.confidence-.42*traits.patience;
 if(tension>.77)return traits.confidence>.48?'protest':'withdraw';
 if(traits.empathy+.35*traits.sociability>.83)return 'mediate';
 return tension>.4?'yield':'listen';
}

// Each crowd owns its memory. One decision per actor per 200 ms, using
// neighbors already selected by the collision grid. No global pair scan.
export function socialEngine(bond=()=>0){
 const memory=new Map();
 let pruneAt=0;
 return function react(p,neighbors,time){
  if(time>=pruneAt){
   for(const [id,m] of memory)if(time-m.seen>30)memory.delete(id);
   pruneAt=time+5;
  }
  if(!p.id)return null;
  let m=memory.get(p.id);
  if(!m){
   m={traits:p.traits??personality(p.id),seen:time,next:time,stress:0,until:0,cool:0};
   memory.set(p.id,m);
  }
  m.seen=time;
  if(p.recoiling||p.partner||p.meeting||p.gathering){
   m.contact=null;m.until=0;
   return null;
  }
  if(time<m.until){
   if(neighbors.some(b=>b.p.id===m.action.with&&!b.p.recoiling&&!b.p.partner))return m.action;
   m.until=0;
  }
  if(time<m.next)return null;
  const dt=Math.min(.35,time-m.next+.2);
  m.next=time+.2;
  let other=null,range=1.18;
  for(const b of neighbors){
   if(!b.p.id||b.p.partner||b.p.recoiling||b.p.gathering||(!b.p.moving&&!p.moving))continue;
   const d=Math.hypot(p.x-b.x,p.z-b.z);
   if(d<range){range=d;other=b;}
  }
  m.stress=Math.max(0,m.stress-dt*(.09+.13*m.traits.patience));
  if(!other||time<m.cool){
   m.contact=null;
   return null;
  }
  if(m.contact!==other.p.id){m.contact=other.p.id;m.duration=0;}
  m.duration+=dt;
  if(m.duration<.35+.65*m.traits.patience)return null;
  const repeated=m.last===m.contact&&time-m.at<12;
  m.stress=Math.min(1,m.stress+(repeated?.72:.46));
  const affinity=bond(p.id,m.contact);
  const mode=response(m.traits,m.stress-.065*affinity);
  m.last=m.contact;m.at=time;m.contact=null;
  m.until=time+.65+.55*m.traits.sociability;
  m.cool=m.until+2+2*m.traits.patience;
  const force={protest:.06,withdraw:.52,yield:.34,mediate:.22,listen:.12}[mode];
  const angle=Math.atan2(other.x-p.x,other.z-p.z);
  m.action={mode,with:other.p.id,gesture:mode==='protest'||mode==='mediate'?'talk':'listen',
   dx:-Math.sin(angle)*force,dz:-Math.cos(angle)*force};
  return m.action;
 };
}
