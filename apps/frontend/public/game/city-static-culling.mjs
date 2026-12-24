// Conservative static-world frustum culling. Never modifies vertex data,
// material, order, quality, resolution, collisions, or animation. A range is
// skipped only when its expanded AABB is completely outside a clip plane.
export const STATIC_CULL_RANGE_TRIANGLES=4096;
// Matches streetWind's maximum .043+.267 and the foliage shader's maximum
// h*h*(3-2*h)*flutter=1. The margin covers GPU Float32 clip arithmetic.
const WIND_MAX=.31,BOUNDS_MARGIN=.003,PLANE_MARGIN=.03;
export function buildStaticCullRanges(positions,material,triangles=STATIC_CULL_RANGE_TRIANGLES){
 if(!positions||!material||positions.length%9||material.length!==positions.length||
 !Number.isInteger(triangles)||triangles<1||triangles>65536)return null;
 const ranges=[],count=positions.length/3,step=triangles*9;
 for(let base=0;base<positions.length;base+=step){
  const end=Math.min(positions.length,base+step),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let wind=0;
  for(let i=base;i<end;i+=3){
   for(let j=0;j<3;j++){const v=positions[i+j];if(!Number.isFinite(v))return null;lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)}
   if(material[i]>20.5&&material[i]<21.5){const weight=material[i+2];if(!Number.isFinite(weight))return null;wind=Math.max(wind,Math.abs(weight)*WIND_MAX)}
  }
  for(const j of [0,2]){lo[j]-=wind+BOUNDS_MARGIN;hi[j]+=wind+BOUNDS_MARGIN}
  lo[1]-=BOUNDS_MARGIN;hi[1]+=BOUNDS_MARGIN;
  ranges.push({first:base/3,count:(end-base)/3,lo,hi});
 }
 return {count,ranges};
}
function multiply(a,b){
 const p=new Float64Array(16);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)p[c*4+r]+=a[k*4+r]*b[c*4+k];
 return p;
}
export function staticCameraPlanes(view,projection){
 if(view?.length!==16||projection?.length!==16||![...view,...projection].every(Number.isFinite))return null;
 const clip=multiply(projection,view),row=r=>[clip[r],clip[4+r],clip[8+r],clip[12+r]],w=row(3),planes=[];
 for(let axis=0;axis<3;axis++)for(const s of [-1,1]){
  const a=row(axis),p=w.map((x,i)=>x+s*a[i]),n=Math.hypot(p[0],p[1],p[2]);
  if(!Number.isFinite(n)||n<1e-12)return null;planes.push(p.map(x=>x/n));
 }
 return planes;
}
export function staticVisibleRanges(plan,view,projection,count){
 const fallback=()=>count>0?[{first:0,count}]:[];
 if(!plan||plan.count!==count||!Array.isArray(plan.ranges))return fallback();
 const planes=staticCameraPlanes(view,projection);if(!planes)return fallback();
 const out=[];
 for(const a of plan.ranges){
  // Plane support point is the furthest AABB corner toward the inside.
  // If even that point is outside, every point (including triangles that
  // cross another plane) is outside the same plane. No occlusion assumption.
  const reject=planes.some(([x,y,z,w])=>x*(x>=0?a.hi[0]:a.lo[0])+y*(y>=0?a.hi[1]:a.lo[1])+z*(z>=0?a.hi[2]:a.lo[2])+w< -PLANE_MARGIN);
  if(reject)continue;const prev=out.at(-1);
  if(prev&&prev.first+prev.count===a.first)prev.count+=a.count;
  else out.push({first:a.first,count:a.count});
 }
 return out;
}
