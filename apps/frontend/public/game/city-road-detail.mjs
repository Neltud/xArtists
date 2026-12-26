// Original authored road finish. The traffic spline, collisions and routes
// remain the authoritative map; rendering follows the same centre-lines.
// All road furniture is flush or lower than the existing avatar ground plane.
import {blocked,blockedVehicle} from './city-map.mjs';
import {roadAccessPlan} from './city-road-access.mjs';
const EPS=1e-8,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
function segments(path){
 let start=0;return path.slice(1).map((b,i)=>{const a=path[i],l=dist(a,b),d=l>EPS?[(b[0]-a[0])/l,(b[1]-a[1])/l]:[1,0];const s={a,b,l,start,d,n:[-d[1],d[0]]};start+=l;return s}).filter(s=>s.l>EPS);
}
const length=s=>s.reduce((sum,p)=>sum+p.l,0);
function along(s,t){const p=s.find(p=>t<=p.start+p.l)||s.at(-1),v=clamp(t-p.start,0,p.l);return {p:[p.a[0]+p.d[0]*v,p.a[1]+p.d[1]*v],d:p.d,n:p.n};}
function nearSegment(p,s){const t=clamp(dot([p[0]-s.a[0],p[1]-s.a[1]],s.d),0,s.l);return dist(p,[s.a[0]+s.d[0]*t,s.a[1]+s.d[1]*t]);}
export function roadOffsetPath(path,offset){
 const ss=segments(path);if(!ss.length)return [];
 const out=[];
 for(let i=0;i<=ss.length;i++){
  const prev=ss[Math.max(0,i-1)],next=ss[Math.min(ss.length-1,i)],p=i===ss.length?prev.b:next.a;
  const n=[prev.n[0]+next.n[0],prev.n[1]+next.n[1]],len=Math.hypot(...n);
  const unit=len>EPS?n.map(x=>x/len):next.n,scale=offset/Math.max(.55,dot(unit,next.n));
  out.push([p[0]+unit[0]*scale,p[1]+unit[1]*scale]);
 }return out;
}
function junctions(data){
 const result=[];
 for(let i=0;i<data.length;i++)for(let j=i+1;j<data.length;j++)for(const a of data[i].s)for(const b of data[j].s){
  const k=cross(a.d,b.d);if(Math.abs(k)<.32)continue;
  const delta=[b.a[0]-a.a[0],b.a[1]-a.a[1]],t=cross(delta,b.d)/k,u=cross(delta,a.d)/k;
  if(t<-.001||u<-.001||t>a.l+.001||u>b.l+.001)continue;
  const p=[a.a[0]+a.d[0]*t,a.a[1]+a.d[1]*t];
  if(result.some(q=>q.a===i&&q.b===j&&dist(q.p,p)<.65))continue;
  result.push({a:i,b:j,p,ta:a.start+t,tb:b.start+u});
 }return result;
}
const isWide=r=>r.width>=6.8;
export function roadDetailPlan(roads){
 const data=roads.map(r=>({...r,s:segments(r.path)})),joints=junctions(data),lines=[],walks=[],drains=[];
 for(const [index,r] of data.entries()){
  const l=length(r.s);if(!l)continue;
  const atJunction=(p,padding=.4)=>data.some((q,i)=>i!==index&&q.s.some(s=>nearSegment(p,s)<q.width*.5+padding));
  // Continuous road centre dashes with a fixed cadence across polyline vertices.
  if(isWide(r)){
   for(let t=2;t+2.6<l;t+=7.0){
    const a=along(r.s,t),b=along(r.s,t+2.6),mid=along(r.s,t+1.3);
    if([a,mid,b].some(q=>atJunction(q.p,1.3)))continue;
    lines.push({road:r.id,kind:'centre',a:a.p,b:b.p,width:.13});
   }
  }
  for(const side of [-1,1]){
   const off=p=>[p.p[0]+p.n[0]*(r.width*.5-.20)*side,p.p[1]+p.n[1]*(r.width*.5-.20)*side];
   for(let t=0;t<l-.2;t+=2.8){
    const a=along(r.s,t),b=along(r.s,Math.min(l,t+2.8)),mid=along(r.s,Math.min(l,t+1.4));
    if([a,mid,b].map(off).some(p=>atJunction(p,1.25)))continue;
    lines.push({road:r.id,kind:'edge',a:off(a),b:off(b),width:.09});
    if(Math.round(t/2.8)%6===1&&t>3&&t<l-3){
     const n=mid.n.map(v=>v*side),p=[mid.p[0]+n[0]*(r.width*.5-.45),mid.p[1]+n[1]*(r.width*.5-.45)];
     if(!atJunction(p,1.6))drains.push({road:r.id,p,d:mid.d,n:mid.n});
    }
   }
  }
 }
 for(const j of joints){
  const idx=isWide(data[j.a])?j.a:isWide(data[j.b])?j.b:-1;if(idx<0)continue;
  const r=data[idx],other=data[idx===j.a?j.b:j.a],t=idx===j.a?j.ta:j.tb;
  if(!other.id.startsWith('connector-'))continue; // designed pedestrian crossings, not every road meeting
  const l=length(r.s),offset=other.width*.5+3.0,select=t+offset<l-3?t+offset:t-offset;
  if(select<3||select>l-3)continue;
  const q=along(r.s,select);if(walks.some(w=>dist(w.p,q.p)<5))continue;
  walks.push({road:r.id,p:q.p,d:q.d,n:q.n,width:r.width-.45});
 }
 return {roads:data,junctions:joints,lines,walks,drains};
}
function strip(m,a,b,ya,yb,color){
 for(let i=1;i<a.length;i++){
  const p=a[i-1],q=a[i],r=b[i],s=b[i-1];
  m.quad([p[0],ya,p[1]],[q[0],ya,q[1]],[r[0],yb,r[1]],[s[0],yb,s[1]],color);
 }
}
function flatRect(m,p,d,n,halfLength,halfWidth,y,color){
 const v=(a,b)=>[p[0]+d[0]*a+n[0]*b,y,p[1]+d[1]*a+n[1]*b];
 m.quad(v(-halfLength,-halfWidth),v(halfLength,-halfWidth),v(halfLength,halfWidth),v(-halfLength,halfWidth),color);
}
function ribbon(m,a,b,w,y,col){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<EPS)return;flatRect(m,[(a[0]+b[0])/2,(a[1]+b[1])/2],[dx/l,dz/l],[-dz/l,dx/l],l/2,w/2,y,col);}
export function addRealRoads(m,roads,mat){
 const plan=roadDetailPlan(roads),pavers=mat([.48,.46,.41],'paving'),asphalt=mat([.265,.278,.287],'asphalt'),stone=mat([.55,.52,.45],'limestone'),gutter=mat([.30,.32,.32],'stone'),paint=mat([.82,.81,.72],'plaster'),edgePaint=mat([.65,.63,.54],'plaster'),iron=mat([.22,.25,.26],'metal'),black=mat([.085,.10,.11],'metal');
 for(const [i,r] of plan.roads.entries()){
  const y=.074+i*.00055,half=r.width*.5;
  strip(m,roadOffsetPath(r.path,half+1.38),roadOffsetPath(r.path,-half-1.38),.037,.037,pavers);
  strip(m,roadOffsetPath(r.path,half),roadOffsetPath(r.path,-half),y,y,asphalt);
  for(const side of [-1,1]){
   // Continuous stone gutter stays below the existing walkable surface.
   const atOther=p=>plan.roads.some(q=>q.id!==r.id&&q.s.some(s=>nearSegment(p,s)<q.width*.5+1.1));
   // Long straight stadium boulevard uses larger continuous granite curb runs.
   const curbStep=r.id==='stadium-approach'?3.5:2.5;
   for(const s of r.s)for(let t=0;t<s.l-.1;t+=curbStep){
    const stop=Math.min(s.l,t+curbStep),p=[s.a[0]+s.d[0]*t,s.a[1]+s.d[1]*t],q=[s.a[0]+s.d[0]*stop,s.a[1]+s.d[1]*stop];
    const off=(a,d)=>[a[0]+s.n[0]*d*side,a[1]+s.n[1]*d*side],a=off(p,half+.12),b=off(q,half+.12);
    if([a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]].some(atOther))continue;
    // Gutter and kerb stop before crossings, without impeding vehicles.
    strip(m,[off(p,half+.08),off(q,half+.08)],[off(p,half-.24),off(q,half-.24)],y+.004,y+.004,gutter);
    // A real low chamfered granite kerb: 6 cm above the asphalt at most.
    strip(m,[a,b],[off(p,half+.31),off(q,half+.31)],y+.046,y+.046,stone);
    strip(m,[a,b],[a,b],y,y+.046,stone);
   }
  }
 }
 for(const l of plan.lines)ribbon(m,l.a,l.b,l.width,.091,l.kind==='centre'?paint:edgePaint);
 // Stone pedestrian parvis drawn only where the actual existing vehicle
 // collider protects the road centre. Keep walkable surfaces flush; no
 // invented wall or new vehicle collision. Brass termini clarify the limit.
 const parvis=mat([.64,.55,.42],'limestone'),boundary=mat([.85,.70,.46],'paving');
 for(const section of roadAccessPlan(roads,blocked,blockedVehicle).filter(s=>s.kind==='pedestrian-protected')){
  ribbon(m,section.a,section.b,section.width,.101,parvis);
  const a=section.a,b=section.b,l=section.length,d=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-d[1],d[0]];
  for(const p of [a,b])flatRect(m,p,d,n,.055,section.width*.44,.104,boundary);
 }
 for(const w of plan.walks){
  const stripe=.52,step=.86,count=Math.floor(w.width/step);
  for(let i=0;i<count;i++){const n=(i-(count-1)/2)*step,p=[w.p[0]+w.n[0]*n,w.p[1]+w.n[1]*n];flatRect(m,p,w.d,w.n,1.18,stripe/2,.095,paint);}
 }
 for(const d of plan.drains){
  flatRect(m,d.p,d.d,d.n,.37,.22,.094,iron);
  for(let i=-3;i<=3;i++){const p=[d.p[0]+d.d[0]*i*.09,d.p[1]+d.d[1]*i*.09];flatRect(m,p,d.d,d.n,.024,.18,.096,black)}
 }
 return plan;
}

// Muted local plaza finishes instead of the former dark empty base. Green
// planting mosaics are walkable, low surfaces; no hidden obstacles or claims.
const districtGround=Object.freeze({
 explore:[.48,.43,.42],create:[.49,.47,.42],intelligence:[.40,.43,.46],
 finance:[.53,.47,.38],workspace:[.47,.49,.43],community:[.44,.50,.40]
});
export function urbanCourtPlan(districts,roads,blocked,parcels=[]){
 const r=roads.map(o=>({width:o.width,s:segments(o.path)})),result=[];
 for(const d of districts){
  const [x0,z0,x1,z1]=d.rect;
  for(let z=z0+9;z<z1-6;z+=13)for(let x=x0+8;x<x1-6;x+=12){
   if(result.filter(c=>c.district===d.id).length>=2)continue;
   if(blocked(x,z,3.8)||r.some(o=>o.s.some(s=>nearSegment([x,z],s)<o.width*.5+4.0)))continue;
   if(parcels.some(p=>{const [a,b,c,e]=p.rect;return x+3.4>a&&x-3.4<c&&z+3.4>b&&z-3.4<e}))continue;
   if(result.some(q=>dist(q.p,[x,z])<9))continue;
   result.push({district:d.id,p:[x,z],radius:2.7});
  }
 }return result;
}
export function addUrbanDistrictGround(m,districts,roads,blocked,parcels,mat){
 for(const d of districts){
  const [x0,z0,x1,z1]=d.rect;
  m.box((x0+x1)/2,-.051,(z0+z1)/2,x1-x0,.016,z1-z0,mat(districtGround[d.id]||districtGround.workspace,'paving'));
 }
 const grass=mat([.27,.39,.25],'stone'),limestone=mat([.65,.58,.44],'limestone'),bronze=mat([.57,.44,.28],'metal');
 for(const c of urbanCourtPlan(districts,roads,blocked,parcels)){
  const [x,z]=c.p;
  m.prism(x,.006,z,c.radius,.013,limestone,24);
  m.prism(x,.019,z,c.radius-.19,.012,bronze,24);
  m.prism(x,.031,z,c.radius-.30,.008,grass,24);
  // Paved stone paths through the ornamental green mosaic remain walkable.
  m.box(x,.039,z,c.radius*1.78,.008,.62,limestone);
  m.box(x,.039,z,.62,.008,c.radius*1.78,limestone);
 }
}
