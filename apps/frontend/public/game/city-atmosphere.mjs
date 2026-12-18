// Local procedural atmosphere and contact effects. No external weather feed.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const hash=(n)=>{let x=n>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296};
const wrap=(x,n)=>((x%n)+n)%n;
const states=[
 {name:'Ciel dégagé',cloud:.13,rain:0,fog:.04,wind:.25,wet:0},
 {name:'Nuages',cloud:.64,rain:0,fog:.15,wind:.45,wet:0},
 {name:'Pluie',cloud:.88,rain:.70,fog:.36,wind:.65,wet:.82},
 {name:'Brume',cloud:.76,rain:0,fog:.72,wind:.13,wet:.26},
 {name:'Averse orageuse',cloud:.98,rain:1,fog:.54,wind:1,wet:1},
 {name:'Neige',cloud:.83,rain:0,fog:.30,wind:.42,wet:.30,snow:1},
];
export function weatherAt(seconds,seed=1){
 const t=Math.max(0,Number.isFinite(seconds)?seconds:0),period=95,index=Math.floor(t/period),phase=t%period;
 const pick=i=>i<0?states[0]:states[Math.min(states.length-1,Math.floor(hash(seed+i*997+19)*states.length))];
 const a=pick(index-1),b=pick(index),blend=smooth(clamp(phase/18,0,1));
 const result={name:blend<.5?a.name:b.name};
 for(const k of ['cloud','rain','fog','wind','wet','snow'])result[k]=mix(a[k]||0,b[k]||0,blend);
 // One slow daylight pulse during an occasional simulated storm; no strobe.
 result.lightning=b===states[4]&&phase>23?Math.max(0,1-Math.abs(phase-55)/1.8)*.16:0;
 return result;
}
export function cameraLook(center,eye,offset){
 const dx=center[0]-eye[0],dz=center[2]-eye[2],dy=center[1]-eye[1],horizontal=Math.max(.001,Math.hypot(dx,dz)),distance=Math.hypot(horizontal,dy);
 const pitch=clamp(Math.atan2(dy,horizontal)+(Number.isFinite(offset)?offset:0),-1.42,1.42);
 return [eye[0]+dx/horizontal*Math.cos(pitch)*distance,eye[1]+Math.sin(pitch)*distance,eye[2]+dz/horizontal*Math.cos(pitch)*distance];
}
export function airTrafficAt(seconds,seed=1,weather=states[0],low=false){
 const t=Math.max(0,Number.isFinite(seconds)?seconds:0),out=[];
 const count=weather.rain>.7||weather.snow>.7?0:low?5:12;
 for(let i=0;i<count;i++){
  const group=Math.floor(i/6),a=t*.10+group*2.7;
  const x=38+Math.cos(a)*62+Math.sin(i*2.3)*8,z=26+Math.sin(a)*62+Math.cos(i*2.3)*8;
  out.push({kind:'bird',x,y:48+group*8+Math.sin(i+t*.8)*2,z,heading:Math.atan2(-Math.sin(a),-Math.cos(a)),wing:Math.sin(t*7+i)*.44,scale:.66+hash(seed+i)*.32});
 }
 for(let i=0;i<(low?1:2);i++){
  const direction=i?-1:1,x=wrap(t*12+i*207+hash(seed)*200,560)-280;
  out.push({kind:'plane',x:x*direction,y:100+i*26,z:28+i*94,heading:direction*Math.PI/2,scale:1.6});
 }
 // Rare fictional observation, no real-world claim.
 const cycle=Math.floor(t/240),phase=wrap(t+hash(seed+11)*200,240);
 if(weather.cloud<.84&&phase>205&&phase<225&&hash(seed+cycle*31)>.45){
  const u=(phase-205)/20;
  out.push({kind:'ufo',x:-75+u*230,y:76+Math.sin(u*Math.PI)*12,z:65+Math.sin(u*Math.PI*2)*20,heading:Math.PI/2,scale:1.4});
 }
 return out;
}
export function appendAirTraffic(m,actors){
 const dark=[.20,.22,.28],white=[.85,.88,.94],light=Object.assign([.39,.94,.92],{material:[6,.55,0]});
 for(const a of actors){
  const s=a.scale,c=Math.cos(a.heading),d=Math.sin(a.heading);
  const p=(x,y,z)=>[a.x+(x*c-z*d)*s,a.y+y*s,a.z+(x*d+z*c)*s];
  const tri=(x,y,z,col)=>m.tri(p(...x),p(...y),p(...z),col);
  if(a.kind==='bird'){
   for(const side of [-1,1])tri([0,0,-.32],[side*.75,a.wing,.18],[0,0,.24],dark);
   tri([-.10,0,.30],[.10,0,.30],[0,.06,-.48],dark);
  }else if(a.kind==='plane'){
   // Oriented low-poly fuselage with tapered nose/tail and engine nacelles.
   const ring=(z,r,i)=>[Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r+.05,z];
   const sections=[[-2.8,.04],[-2.28,.34],[-1.3,.39],[1.35,.35],[2.25,.18],[2.70,.03]];
   for(let j=1;j<sections.length;j++)for(let i=0;i<8;i++){
    const [z,r]=sections[j-1],[Z,R]=sections[j],q=ring(z,r,i),b=ring(z,r,i+1),c=ring(Z,R,i+1),d=ring(Z,R,i);
    tri(q,b,c,white);tri(q,c,d,white);
   }
   for(const side of [-1,1]){
    tri([0,0,-.8],[side*2.5,.04,.8],[0,0,.5],white);
    tri([side*.65,-.08,-.32],[side*1.25,-.08,.12],[side*.65,-.08,.62],dark);
    tri([side*.65,-.08,-.32],[side*.85,-.37,.20],[side*1.25,-.08,.12],white);
    tri([0,.02,1],[side*.9,.02,1.65],[0,.02,1.8],white);
   }
   tri([-.18,.20,-2.5],[.18,.20,-2.5],[0,.20,2],white);
   tri([0,0,1.8],[0,1.15,1.55],[0,0,.8],white);
  }else{
   m.prism(a.x,a.y,a.z,2.1*s,.24*s,dark,16,1.65*s);
   m.prism(a.x,a.y+.24*s,a.z,.95*s,.48*s,white,12,.45*s);
   for(let i=0;i<8;i++){const t=i*Math.PI/4;m.prism(a.x+Math.cos(t)*1.6*s,a.y-.08,a.z+Math.sin(t)*1.6*s,.10*s,.11,light,4)}
  }
 }
}
export function appendRain(m,weather,player,seconds,seed,low,buildings){
 if(weather.rain<.08)return;
 const count=Math.floor((low?38:110)*weather.rain),color=Object.assign([.49,.62,.75],{material:[6,.55,0]});
 for(let i=0;i<count;i++){
  const x=player.x+wrap(hash(seed+i*7)*28+seconds*weather.wind*1.7,28)-14,z=player.z+hash(seed+i*7+1)*28-14;
  const y=wrap(hash(seed+i*7+2)*18-seconds*18,18)+.1;
  if(buildings.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.depth/2&&y<b.height))continue;
  m.tri([x,y,z],[x+.035,y,z+.035],[x-weather.wind*.22,y+.56,z+.05],color);
  if(y<.65&&i%3===0)m.tri([x-.12,.04,z],[x+.12,.04,z],[x,.04,z+.12],color);
 }
}
export function contactMaterial(point,buildings){
 const b=buildings.find(b=>Math.abs(point.x-b.x)<=b.w/2+2.6&&Math.abs(point.z-b.z)<=b.depth/2+2.6);
 return b?(b.group==='intelligence'||b.group==='create'?'metal':'stone'):'road';
}
export function impactAt(before,after,attempted,material,seconds){
 if(![before.x,before.z,after.x,after.z,attempted,seconds].every(Number.isFinite)||attempted<.025)return null;
 const actual=Math.hypot(after.x-before.x,after.z-before.z);
 if(actual>=attempted*.65)return null;
 return {x:after.x,z:after.z,at:seconds,material,strength:clamp(1-actual/attempted,.2,1)};
}
export function appendImpactEffects(m,events,seconds,low){
 for(const e of events){
  const t=seconds-e.at;if(t<0||t>.65)continue;
  const metal=e.material==='metal',glass=e.material==='glass',wood=e.material==='wood',color=metal?[1,.59,.19]:glass?[.66,.86,.92]:wood?[.58,.35,.17]:e.material==='road'?[.38,.40,.43]:[.67,.59,.47];
  for(let i=0;i<(low?3:7);i++){
   const a=i*2.399+e.at*4,r=t*(1.4+e.strength),x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r,y=Math.max(.05,.25+t*(2+i*.12)-t*t*5);
   const size=glass?.12:wood?.18:.06;
   m.tri([x,y,z],[x+size,y+.02,z+.03],[x-.03,y+(wood?.05:.11),z+.05],color.map(v=>v*(1-t*.65)));
  }
 }
}

// Swept contact against traffic envelopes. If already overlapping, allow exit,
// rather than trapping the player in a passing vehicle's decorative path.
export function trafficContact(from,to,radius,traffic){
 const dx=to.x-from.x,dz=to.z-from.z,length=dx*dx+dz*dz;
 if(![from.x,from.z,to.x,to.z,radius].every(Number.isFinite)||radius<0||length<1e-10)return false;
 return traffic.some(v=>{
  const r=radius+1.7,ax=from.x-v.x,az=from.z-v.z,bx=to.x-v.x,bz=to.z-v.z;
  const start=ax*ax+az*az,end=bx*bx+bz*bz;
  if(start<r*r&&end>start)return false;
  const t=clamp(-(ax*dx+az*dz)/length,0,1);
  return (ax+t*dx)**2+(az+t*dz)**2<r*r;
 });
}

export function windAt(seconds,weather){
 const t=Number.isFinite(seconds)?seconds:0,w=clamp(Number.isFinite(weather.wind)?weather.wind:0,0,1);
 return {x:w*(.45+.30*Math.sin(t*.61)+.15*Math.sin(t*1.91)),z:w*(.22+.25*Math.cos(t*.43))};
}
// Dynamic garden canopies share the trunk positions of the static garden mesh.
export function appendWindCanopies(m,gardens,seconds,weather,reduced=false,low=false){
 const wind=windAt(reduced?0:seconds,weather),n=low?8:12;
 for(const g of gardens)for(const side of [-1,1])for(const dz of [-3.6,3.6]){
  const x=g.x+side*5.8,z=g.z+dz,phase=Math.sin((reduced?0:seconds)*1.8+x*.7+z*.3),wx=wind.x*(.45+.18*phase),wz=wind.z*(.45+.18*phase);
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
   const P=(t,r,h,f)=>[x+Math.cos(t)*r+wx*f,h,z+Math.sin(t)*r+wz*f];
   const shade=.88+.12*Math.sin(a+.7),green=[.19*shade,.34*shade,.23*shade];
   m.quad(P(a,.83,1.8,0),P(b,.83,1.8,0),P(b,1.22,2.55,.3),P(a,1.22,2.55,.3),green);
   m.quad(P(a,1.22,2.55,.3),P(b,1.22,2.55,.3),P(b,.22,4.05,1),P(a,.22,4.05,1),green);
   m.tri(P(a,.22,4.05,1),P(b,.22,4.05,1),[x+wx,4.16,z+wz],green);
  }
 }
}
export function appendSnow(m,weather,player,seconds,seed,low,buildings){
 if(!(weather.snow>.08))return;
 const count=Math.floor((low?24:72)*weather.snow),wind=windAt(seconds,weather),color=[.85,.9,.98];
 for(let i=0;i<count;i++){
  const x=player.x+wrap(hash(seed+i*13)*24+seconds*.7,24)-12,z=player.z+wrap(hash(seed+i*13+1)*24+seconds*.3,24)-12,y=wrap(hash(seed+i*13+2)*16-seconds*2,16)+.12;
  if(buildings.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.depth/2&&y<b.height))continue;
  const r=.035+hash(seed+i)*.04;
  m.tri([x-r,y,z],[x+r,y,z],[x+wind.x*.06,y+r*2,z+wind.z*.06],color);
  m.tri([x,y-r,z-r],[x,y-r,z+r],[x,y+r,z],color);
 }
}
export function appendPuddles(m,roads,player,weather,seed,low,seconds=0){
 if(weather.wet<.18||weather.snow>.65)return;
 const color=Object.assign([.10,.16,.22],{material:[8,.12,.08]});
 let count=0;
 for(let j=0;j<roads.length;j++){
  const road=roads[j];
  for(let i=1;i<road.path.length;i++){
   const [x0,z0]=road.path[i-1],[x1,z1]=road.path[i],t=.23+hash(seed+j*37+i)*.54,x=mix(x0,x1,t),z=mix(z0,z1,t);
   if(Math.hypot(x-player.x,z-player.z)>32||count>=(low?6:14))continue;
   const r=Math.min(road.width*.24,1.4)*weather.wet;
   const a=hash(seed+i+j*41)*Math.PI;
   const P=(theta,k=1)=>[x+Math.cos(theta+a)*r*k,.083,z+Math.sin(theta+a)*r*.58*k];
   for(let q=0;q<10;q++)m.tri([x,.083,z],P(q*Math.PI/5,.82+.18*hash(q+i*13)),P((q+1)%10*Math.PI/5,.82+.18*hash((q+1)%10+i*13)),color);
   if(weather.rain>.2&&!low){
    const ripple=wrap(seconds*.8+hash(seed+i+j),1)*r,ring=Object.assign([.28,.39,.48],{material:[8,.24,.08]});
    for(let q=0;q<8;q++){
     const A=q*Math.PI/4,B=(q+1)*Math.PI/4,point=(theta,s)=>[x+Math.cos(theta)*s,.085,z+Math.sin(theta)*s*.58];
     m.quad(point(A,ripple),point(B,ripple),point(B,Math.max(0,ripple-.025)),point(A,Math.max(0,ripple-.025)),ring);
    }
   }
   count++;
  }
 }
}
