// Exposition automobile fictive : simulation locale déterministe à 30 Hz.
// Les pilotes PNJ utilisent un contrôleur de trajectoire, pas de résultat pré-écrit.
export const DT=1/30, LAP_COUNT=2, ROAD_HALF=6.2;
const TAU=Math.PI*2, clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mod=(n,d)=>((n%d)+d)%d;
function spline(a,b,c,d,t){const t2=t*t,t3=t2*t;return ((1-t)**3*a+(3*t3-6*t2+4)*b+(-3*t3+3*t2+3*t+1)*c+t3*d)/6*1.14}
const definitions={
  coast:{name:'Circuit des Deux Caps',subtitle:'Littoral · courbes rapides · chicane',points:[[-85,-40],[-25,-74],[64,-64],[92,-20],[66,8],[91,48],[30,71],[-56,63],[-96,21]],height:.9,palette:[.17,.30,.23]},
  heights:{name:'Circuit du Haut Belvédère',subtitle:'Collines · épingles · relief',points:[[-80,-35],[-16,-72],[58,-63],[84,-39],[49,-10],[84,20],[63,62],[-9,70],[-57,35],[-91,54],[-107,9]],height:2.6,palette:[.25,.36,.19]}
};
export const CIRCUITS=Object.freeze(Object.fromEntries(Object.entries(definitions).map(([id,d])=>[id,Object.freeze({...d,points:Object.freeze(d.points.map(p=>Object.freeze(p)))})])));
export const CREWS=Object.freeze([
  {name:'Aigles d’Argent',color:[.69,.75,.83],trim:[.19,.25,.35]},
  {name:'Atlas Violet',color:[.48,.23,.90],trim:[.84,.77,.99]},
  {name:'Titans d’Ivoire',color:[.91,.65,.27],trim:[.39,.22,.11]},
  {name:'Comètes d’Azur',color:[.05,.60,.83],trim:[.75,.91,1]}
].map(Object.freeze));
export const DRIVERS=Object.freeze(['Maya','Léo','Iris','Noé','Aya','Sam','Alma','Eden']);
const cache=new Map();
export function makeTrack(id='coast'){
  if(cache.has(id))return cache.get(id);const spec=CIRCUITS[id];if(!spec)throw Error('Circuit inconnu');
  const ps=spec.points,points=[],n=ps.length;
  for(let i=0;i<n;i++)for(let j=0;j<64;j++){
    const a=ps[(i+n-1)%n],b=ps[i],c=ps[(i+1)%n],d=ps[(i+2)%n],t=j/64,u=(i+t)/n;
    points.push({x:spline(a[0],b[0],c[0],d[0],t),z:spline(a[1],b[1],c[1],d[1],t),y:spec.height*(.65*Math.sin(TAU*u)+.35*Math.sin(2*TAU*u+.6))});
  }
  let length=0;
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
    const dt=Math.hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/dt,tz=(b.z-a.z)/dt;
    p.tx=tx;p.tz=tz;p.s=length;
    const ax=p.x-a.x,az=p.z-a.z,bx=b.x-p.x,bz=b.z-p.z,ab=Math.hypot(ax,az),bc=Math.hypot(bx,bz),ac=Math.hypot(b.x-a.x,b.z-a.z);
    p.curve=2*(ax*bz-az*bx)/(ab*bc*ac||1);
    length+=Math.hypot(b.x-p.x,b.z-p.z,b.y-p.y);
  }
  const track=Object.freeze({id,spec,points:Object.freeze(points.map(Object.freeze)),length,half:ROAD_HALF});cache.set(id,track);return track;
}
export function trackAt(track,s,d=0){
  s=mod(s,track.length);const p=track.points;let lo=0,hi=p.length;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(p[mid].s<=s)lo=mid;else hi=mid}
  const a=p[lo],b=p[(lo+1)%p.length],end=lo===p.length-1?track.length:b.s,k=clamp((s-a.s)/(end-a.s||1),0,1);
  let tx=a.tx+(b.tx-a.tx)*k,tz=a.tz+(b.tz-a.tz)*k;const n=Math.hypot(tx,tz)||1;tx/=n;tz/=n;
  return {x:a.x+(b.x-a.x)*k+tz*d,z:a.z+(b.z-a.z)*k-tx*d,y:a.y+(b.y-a.y)*k,tx,tz,curve:a.curve+(b.curve-a.curve)*k};
}
const rng=s=>{let n=s>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}};
const lanes=[-3.85,0,3.85];
export function createRace(id='coast',seed=241226){
 const track=makeTrack(id),r=rng(seed),grid=Array.from({length:8},(_,i)=>i);
 // Seeded starting order, never predetermined finish order.
 for(let i=7;i>0;i--){const j=Math.floor(r()*(i+1));[grid[i],grid[j]]=[grid[j],grid[i]]}
 const cars=grid.map((driver,i)=>({id:driver,crew:driver>>1,name:DRIVERS[driver],s:-6-(i>>1)*8.15,d:i%2?2.45:-2.45,v:0,vd:0,steer:0,lane:i%2?lanes[2]:lanes[0],max:29+r()*5,grip:7.8+r()*2.2,acc:5.0+r()*.9,brake:8.6+r()*1.7,nerve:r(),lap:0,lastLine:null,lastLap:null,bestLap:null,finish:null}));
 return {track,seed:seed>>>0,tick:0,countdown:90,cars,finished:false,passes:0,event:'Grille · huit pilotes, quatre écuries',started:false};
}
function gapAhead(a,b,length){return mod(b.s-a.s,length)}
function safeSpeed(track,p){
 // Brake before a bend using braking-distance envelope across forward samples.
 let cap=p.max;
 for(let look=0;look<=50;look+=5){
   const q=trackAt(track,p.s+look),turn=Math.abs(q.curve),curveCap=Math.sqrt(p.grip/Math.max(.00025,turn));
   cap=Math.min(cap,Math.sqrt(Math.min(p.max,curveCap)**2+2*p.brake*.72*look));
 }
 return clamp(cap,8,p.max);
}
function chooseLane(m,p,snapshot){
 const length=m.track.length,here=trackAt(m.track,p.s+11);
 const ideal=Math.abs(here.curve)>.013?clamp(-here.curve*85,-3.85,3.85):0;
 let best=p.lane,bestScore=-Infinity;
 for(const lane of lanes){
  let score=-Math.abs(lane-ideal)*.40-Math.abs(lane-p.d)*.28+(lane===p.lane?.45:0);
  for(const other of snapshot){
   if(other.id===p.id)continue;
   const f=gapAhead(p,other,length),b=gapAhead(other,p,length);
   if(Math.abs(lane-other.d)<2.7){
    if(f<9||b<8){score-=40;continue}
    if(f<35)score-=((35-f)/35)*(6+Math.max(0,p.v-other.v)*.7);
    if(b<14&&other.v>p.v)score-=4;
   }
  }
  if(score>bestScore){bestScore=score;best=lane}
 }
 return best;
}
export function standings(m){
 return [...m.cars].sort((a,b)=>a.finish!==null&&b.finish!==null?a.finish-b.finish||a.id-b.id:a.finish!==null?-1:b.finish!==null?1:b.s-a.s||a.id-b.id);
}
export function teamStandings(m){
 const ordered=standings(m);return CREWS.map((crew,id)=>({id,name:crew.name,points:ordered.reduce((n,p,i)=>n+(p.crew===id&&p.finish!==null?[15,12,10,8,6,4,2,1][i]:0),0),finished:m.cars.filter(p=>p.crew===id&&p.finish!==null).length})).sort((a,b)=>b.points-a.points||a.id-b.id);
}
export function stepRace(m){
 if(m.finished)return m;
 if(m.countdown>0){m.countdown--;m.event=m.countdown?'Départ dans '+Math.ceil(m.countdown*DT)+' s':'Feu vert';return m}
 m.started=true;m.tick++;
 const snapshot=m.cars.map(p=>({...p})),length=m.track.length;
 const oldOrder=standings(m).map(p=>p.id);
 // Process ahead vehicles first to avoid moving into an occupied lane.
 for(const p of [...m.cars].sort((a,b)=>b.s-a.s||a.id-b.id)){
   const cooling=p.finish!==null;
   if((m.tick+p.id*7)%15===0||p.v<.1)p.lane=chooseLane(m,p,snapshot);
   const target=clamp(p.lane,-4.55,4.55);
   // Smooth lateral steering with bounded velocity and acceleration.
   let vd=clamp((target-p.d)*1.45,-2.1,2.1);
   const occupied=snapshot.some(q=>q.id!==p.id&&Math.min(gapAhead(p,q,length),gapAhead(q,p,length))<8.5&&Math.abs(q.d-(p.d+vd*.55))<2.1&&Math.abs(q.d-p.d)>Math.abs(q.d-(p.d+vd*.55)));
   if(occupied)vd=0;
   p.vd+=clamp(vd-p.vd,-3.9*DT,3.9*DT);
   p.steer=clamp(Math.atan2(p.vd,Math.max(3,p.v)),-.25,.25);
   let nextD=clamp(p.d+p.vd*DT,-4.65,4.65),targetV=Math.min(cooling?12:Infinity,safeSpeed(m.track,p));
   // Safe following gap, relative speed and real braking. Cars can overtake
   // only by finding a free lane, no teleportation or fictional score bonus.
   for(const q of snapshot){
     if(q.id===p.id||Math.abs(q.d-nextD)>2.25)continue;
     const gap=gapAhead(p,q,length),laneScale=Math.max(.65,1+trackAt(m.track,p.s).curve*nextD);
     if(gap<48)targetV=Math.min(targetV,Math.max(0,q.v+(gap*laneScale-(5.3+.43*p.v))*.66));
   }
   p.v=clamp(p.v+clamp(targetV-p.v,-p.brake*DT,p.acc*DT),0,p.max);
   // Frenet progress correcting for inner/outer lane length.
   const laneScale=Math.max(.65,1+trackAt(m.track,p.s).curve*nextD);
   let ds=p.v*DT/laneScale;
   for(const q of m.cars){
     if(q.id===p.id)continue;
     const gap=gapAhead(p,q,length);
     if(gap<12&&Math.abs(q.d-nextD)<2.15)ds=Math.min(ds,Math.max(0,gap-5.0/laneScale));
     const rear=gapAhead(q,p,length);
     if(Math.min(gap,rear)<8.0&&Math.abs(q.d-nextD)<2.15&&Math.abs(q.d-p.d)>=2.15){nextD=p.d;p.vd=0;p.steer=0}
   }
   const oldS=p.s;
   p.s+=ds;p.d=nextD;
   if(oldS<0&&p.s>=0)p.lastLine=(m.tick-1+(0-oldS)/(p.s-oldS))*DT;
   const prev=Math.max(0,Math.floor(oldS/length)),lap=Math.max(0,Math.floor(p.s/length));
   if(!cooling&&lap>prev){
    const t=(m.tick-1+(lap*length-oldS)/(p.s-oldS))*DT;
    p.lap=lap;p.lastLap=t-p.lastLine;p.bestLap=p.bestLap===null?p.lastLap:Math.min(p.bestLap,p.lastLap);p.lastLine=t;
    if(lap===LAP_COUNT){p.finish=t;m.event=p.name+' · arrivée après '+t.toFixed(2)+' s'}
    else m.event=p.name+' · tour '+lap+'/'+LAP_COUNT;
   }
 }
 const ordered=standings(m).map(p=>p.id);if(ordered[0]!==oldOrder[0]){m.passes++;m.event='Dépassement en tête · '+m.cars.find(c=>c.id===ordered[0]).name}
 if(m.cars.every(p=>p.finish!==null)){m.finished=true;m.event='Drapeau à damier · classement calculé à la course'}
 return m;
}
export function carPose(track,p){
 const q=trackAt(track,p.s,p.d);return {...q,heading:Math.atan2(q.tx,q.tz)+p.steer};
}
