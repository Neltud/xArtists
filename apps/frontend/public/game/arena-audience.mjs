// Fictional local audience. The actual row/seat anchors come from the stadium
// mesh, only real score changes and shot state drive reactions. No game writes.
export const AUDIENCE_MAX_ANIMATED=96;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dim=(c,k)=>c.map(v=>v*k),hash=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
const skins=[[.68,.46,.32],[.34,.21,.15],[.78,.59,.43],[.50,.34,.25],[.64,.52,.40]],hair=[[.09,.075,.065],[.30,.18,.09],[.56,.43,.28],[.22,.23,.25]],casual=[[.49,.33,.23],[.25,.36,.44],[.77,.68,.50],[.35,.47,.36],[.36,.27,.39],[.19,.25,.31],[.82,.81,.76]];
// Stable occupancy pattern, a few empty seats in every section, never invent a
// physical person's identity. Animated groups are spread across all four sides.
export function audienceSeat(anchor){const key=hash((anchor.row+1)*100003+(anchor.bay+1)*307+anchor.slot*31);if(key%100>=68)return null;return Object.freeze({...anchor,key,side:Math.floor(anchor.bay/16)%2,support:key%9<7,animated:false});}
export function planAudience(seats){const chosen=[...seats].sort((a,b)=>a.key-b.key).slice(0,AUDIENCE_MAX_ANIMATED),active=new Set(chosen.map(s=>s.key));return {still:seats.filter(s=>!active.has(s.key)),animated:chosen};}
export function createAudienceState(){return {match:null,score:[0,0],tick:0,team:null,scoredAt:-Infinity};}
export function observeAudience(state,match){
 if(state.match!==match||match.tick<state.tick||match.score.some((v,i)=>v<state.score[i])){Object.assign(state,{match,score:[...match.score],tick:match.tick,team:null,scoredAt:-Infinity});}
 else{const team=match.score.findIndex((v,i)=>v>state.score[i]);if(team>=0){state.scoredAt=match.tick;state.team=team;}state.score=[...match.score];state.tick=match.tick;}
 const age=(match.tick-state.scoredAt)/30;return {team:age>=0&&age<3?state.team:null,energy:age>=0&&age<3?1-age/3:0,shot:match.ball.flight?.kind==='shot',time:match.tick/30};
}
export function spectatorPose(seat,event){const phase=seat.key%91*.17,wiggle=Math.sin(event.time*4.3+phase),win=event.team!==null&&seat.support&&seat.side===event.team,loss=event.team!==null&&seat.support&&!win;return {lift:win?event.energy*(.26+.09*wiggle):loss?-.06*event.energy:.012*wiggle,reach:win?.70*event.energy:0,lean:.016*wiggle+(event.shot?.045:loss?.05*event.energy:0),clap:win?Math.abs(wiggle)*event.energy:0};}
export function appendSpectators(m,seats,clubs,event=null){
 for(const a of seats){const n=a.key,skin=skins[n%skins.length],top=hair[(n>>>4)%hair.length],shirt=a.support?mix(clubs[a.side],casual[(n>>>7)%casual.length],.16+.22*((n>>>11)%3)/2):casual[(n>>>10)%casual.length],dark=dim(shirt,.70),p=event?spectatorPose(a,event):{lift:0,reach:0,lean:0,clap:0};
  const w=.155+(n%13)*.0035,h=.35+((n>>>5)%7)*.010,y=a.y+.20+p.lift,v=-.015-p.lean,P=(u,Y,z)=>[a.x+a.ux*u+a.nx*z,Y,a.z+a.uz*u+a.nz*z];
  const A=P(-w,y,v-.11),B=P(w,y,v-.11),C=P(w,y,v+.10),D=P(-w,y,v+.10),l=P(-w*.86,y+h,v-.08),r=P(w*.86,y+h,v-.08),lb=P(-w*.86,y+h,v+.065),rb=P(w*.86,y+h,v+.065);
  m.quad(A,B,r,l,shirt);m.quad(C,D,lb,rb,dark);m.tri(A,l,D,dim(shirt,.83));m.tri(D,l,lb,dim(shirt,.83));m.tri(B,C,r,dim(shirt,.90));m.tri(C,rb,r,dim(shirt,.90));m.quad(l,r,rb,lb,shirt);
  // Bent legs at the seat, a real shaded upper body and head cap.
  m.quad(P(-w,y-.035,v-.12),P(w,y-.035,v-.12),P(w*.83,y-.075,v-.29),P(-w*.83,y-.075,v-.29),[.17,.20,.23]);
  const cy=y+h+.14,R=.10+(n%5)*.004,H=.12,ht=P(0,cy+H,v),bt=P(0,cy-H,v),L=P(-R,cy,v),F=P(0,cy,v-.125),Rt=P(R,cy,v),Bk=P(0,cy,v+.10);
  for(const [a,b] of [[L,F],[F,Rt],[Rt,Bk],[Bk,L]]){m.tri(ht,a,b,top);m.tri(bt,b,a,skin);}
  if(event){for(const sign of [-1,1]){const elbow=P(sign*(w+.085),y+h-.14+p.reach*.55,v-.07),hand=P(sign*(w+.06-p.clap*.15),y+h-.20+p.reach,v-.20),shoulder=P(sign*w,y+h-.04,v);m.beam(shoulder,elbow,.048,shirt,0,3);m.beam(elbow,hand,.033,skin,0,3);}}
 }
}
