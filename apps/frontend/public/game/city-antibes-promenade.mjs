// Terrasses des horizons: original game scenery, not another artwork or
// a surveyed real place. Five gradual UTC openings after Antibes unlocks.
// The floor/rails, collision, nav and date state use one authored plan.
import {ANTIBES_RISE,antibesTransform} from './city-antibes.mjs';
import {materialColor} from './city-luxury.mjs';
export const PROMENADE_ID='antibes-promenade';
export const PROMENADE_EPOCH='2027-01-03';
export const PROMENADE_SEGMENTS=5;
const SEAM=8.4,STEP=6,END=32.4,TERRACE_END=42.4,Z=-54,HALF=2;
const r=(x0,z0,x1,z1)=>Object.freeze([x0,z0,x1,z1]);
export const PROMENADE_FULL_RECTS=Object.freeze([r(SEAM,Z-HALF,END,Z+HALF),r(END,-59,TERRACE_END,-49)]);
const UPPER=r(-3.4,-59,SEAM,-48),EPS=1e-8;
export function promenadeDay(date,clearance=true){
 const epoch=Date.parse(PROMENADE_EPOCH+'T00:00:00Z'),time=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+'T00:00:00Z'):NaN;
 const valid=Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date;
 const open=clearance===true&&valid?Math.max(0,Math.min(PROMENADE_SEGMENTS,Math.floor((time-epoch)/86400000)+1)):0;
 const rects=open?[r(SEAM,Z-HALF,SEAM+Math.min(open,4)*STEP,Z+HALF),...(open===5?[PROMENADE_FULL_RECTS[1]]:[])]:[];
 const end=open===5?TERRACE_END:SEAM+open*STEP;
 return Object.freeze({date:valid?date:null,open,end,rects:Object.freeze(rects),clearance:clearance===true});
}
const inside=(q,x,z)=>x>=q[0]-EPS&&x<=q[2]+EPS&&z>=q[1]-EPS&&z<=q[3]+EPS;
const dist=(q,x,z)=>Math.hypot(Math.max(q[0]-x,0,x-q[2]),Math.max(q[1]-z,0,z-q[3]));
export function promenadeTouches(x,z,radius=0){return Number.isFinite(radius)&&radius>=0&&PROMENADE_FULL_RECTS.some(q=>dist(q,x,z)<=radius+EPS);}
export function promenadeLocalGround(x,z,state){return state?.open&&state.rects.some(q=>inside(q,x,z))?ANTIBES_RISE:null;}
// Exact disc containment in a rectilinear union. The upper plaza, narrow
// path and last terrace are one surface; no fictitious cap collider at a seam.
export function promenadeClear(x,z,radius,state){
 if(!state?.open||![x,z,radius].every(Number.isFinite)||radius<0||!promenadeTouches(x,z,radius))return false;
 const rects=[UPPER,...state.rects],xs=[...new Set(rects.flatMap(q=>[q[0],q[2]]))].sort((a,b)=>a-b),zs=[...new Set(rects.flatMap(q=>[q[1],q[3]]))].sort((a,b)=>a-b);
 if(!rects.some(q=>inside(q,x,z))||x-radius<xs[0]-EPS||x+radius>xs.at(-1)+EPS||z-radius<zs[0]-EPS||z+radius>zs.at(-1)+EPS)return false;
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const q=[xs[i-1],zs[j-1],xs[i],zs[j]],cx=(q[0]+q[2])/2,cz=(q[1]+q[3])/2;
  if(!rects.some(v=>inside(v,cx,cz))&&dist(q,x,z)<radius-EPS)return false;
 }
 return true;
}
export function promenadeTrack(state){
 if(!state?.open)return [];
 return Object.freeze([{x:0,z:Z},{x:SEAM,z:Z},{x:state.end-1.1,z:Z}].map(Object.freeze));
}
export function promenadeWorldRects(state,placement){
 return state?.rects?.map(q=>worldRect(q,placement))||[];
}
export function worldRect(q,placement){
 const pts=[[q[0],q[1]],[q[0],q[3]],[q[2],q[1]],[q[2],q[3]]].map(([x,z])=>antibesTransform({x,z},placement));
 return Object.freeze([Math.min(...pts.map(v=>v.x)),Math.min(...pts.map(v=>v.z)),Math.max(...pts.map(v=>v.x)),Math.max(...pts.map(v=>v.z))]);
}
export function promenadeFullWorldRect(placement){
 const q=PROMENADE_FULL_RECTS.map(r=>worldRect(r,placement));
 return Object.freeze([Math.min(...q.map(v=>v[0])),Math.min(...q.map(v=>v[1])),Math.max(...q.map(v=>v[2])),Math.max(...q.map(v=>v[3]))]);
}
export function promenadeSite(state,placement){
 const last=promenadeTrack(state).at(-1);if(!last)return null;
 return Object.freeze({id:PROMENADE_ID,name:'Terrasses des horizons · '+state.open+'/'+PROMENADE_SEGMENTS,openAir:true,door:Object.freeze(antibesTransform({...last,y:ANTIBES_RISE},placement))});
}
const M=materialColor, stone=M([.69,.62,.49],'limestone'), coping=M([.85,.78,.62],'stone'),tile=M([.70,.65,.55],'paving'), joint=M([.37,.35,.30],'stone'), foliage=M([.28,.43,.27],'wood'), dark=M([.24,.30,.22],'wood');
// Path is a raised solid terrace on the actual Antibes structural plane.
// Rails stand just outside walkable surfaces. No unseen barrier, no mountain
// or other collision/visual overlap; future sections are neither drawn nor
// included as reachable map pins.
export function addPromenadeLocal(m,state,{detail=true}={}){
 if(!state?.open)return;
 const Y=ANTIBES_RISE,slab=q=>m.box((q[0]+q[2])/2,-.12,(q[1]+q[3])/2,q[2]-q[0],Y+.12,q[3]-q[1],stone);
 const rail=(x,z,w,d)=>{m.box(x,Y,z,w,.86,d,stone);m.box(x,Y+.86,z,w+.07,.11,d+.07,coping);};
 const paving=q=>{
  const n=Math.ceil((q[2]-q[0])/1.2),k=Math.ceil((q[3]-q[1])/1.2),w=(q[2]-q[0])/n,d=(q[3]-q[1])/k;
  if(!detail){m.quad([q[0],Y+.006,q[3]],[q[2],Y+.006,q[3]],[q[2],Y+.006,q[1]],[q[0],Y+.006,q[1]],tile);return;}
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
   const x=q[0]+i*w,z=q[1]+j*d,tone=.96+.025*((i+j)%3),c=M([.66*tone,.60*tone,.50*tone],'paving');
   m.quad([x+.01,Y+.006,z+d-.01],[x+w-.01,Y+.006,z+d-.01],[x+w-.01,Y+.006,z+.01],[x+.01,Y+.006,z+.01],c);
  }
 };
 const path=state.rects[0],mid=(path[0]+path[2])/2;
 slab(path);paving(path);for(const side of [-1,1])rail(mid,Z+side*(HALF+.12),path[2]-path[0],.24);
 const terrace=state.rects[1];
 if(terrace){
  slab(terrace);paving(terrace);
  rail((terrace[0]+terrace[2])/2,-59.12,terrace[2]-terrace[0],.24);
  rail((terrace[0]+terrace[2])/2,-48.88,terrace[2]-terrace[0],.24);
  rail(terrace[2]+.12,Z,.24,10.48);
  for(const z of [-57.5,-50.5])rail(terrace[0]-.12,z,.24,3);
  // Two architectural planted towers sit OUTSIDE the playable edge. Not
  // a hidden interactive spot or another inaccessible fake building.
  if(detail)for(const z of [-59.65,-48.35]){
   const x=terrace[0]+6;
   // Supported carved planter and tapered, faceted cypress rather than
   // cubes floating in space. Everything lies outside the pedestrian rail.
   m.box(x,-.12,z,.82,Y+.12,.78,stone);m.box(x,Y,z,.82,.47,.78,stone);
   m.box(x,Y+.47,z,.90,.09,.86,coping);m.box(x,Y+.56,z,.14,1.55,.14,dark);
   const rings=[[Y+.72,.24],[Y+1.05,.37],[Y+1.56,.31],[Y+2.03,.22],[Y+2.52,.08]],N=8;
   for(let i=1;i<rings.length;i++)for(let j=0;j<N;j++){
    const vertex=(ring,k)=>{const a=k*Math.PI*2/N,r=ring[1]*(.94+.08*Math.sin(k*2.7));return [x+r*Math.cos(a),ring[0],z+r*Math.sin(a)]};
    m.quad(vertex(rings[i-1],j),vertex(rings[i-1],j+1),vertex(rings[i],j+1),vertex(rings[i],j),foliage);
   }
   for(let j=0;j<N;j++){const a=j*Math.PI*2/N,b=(j+1)*Math.PI*2/N;m.tri([x,Y+2.69,z],[x+.08*Math.cos(a),Y+2.52,z+.08*Math.sin(a)],[x+.08*Math.cos(b),Y+2.52,z+.08*Math.sin(b)],foliage);}
  }
 }else rail(path[2]+.12,Z,.24,4.48);
}
// Expected extra triangles under the production rotation adapter, including
// the single original upper-plaza parapet split (one added 5-face box).
export function promenadeGeometryTriangles(state,detail=true){
 if(!state?.open)return 0;
 let n=10;addPromenadeLocal({box(){n+=10},quad(){n+=2},tri(){n++}},state,{detail});return n;
}
