// Metric survey tile for a future heritage expedition. Separate from canonical
// city collision until integrated and browser-verified. One world unit = 1 m.
const finite=Number.isFinite;
const require=(ok,msg)=>{if(!ok)throw new TypeError('Heritage terrain: '+msg)};
export function surveyTile(source,placement={x:0,z:0,y:0,yaw:0}){
 const {n,step_m:step,extent_m:extent}=source?.grid??{};
 require(Number.isInteger(n)&&n>=2&&n<=257&&finite(step)&&step>0&&Math.abs(extent-(n-1)*step)<1e-6,'invalid sampling grid');
 require([placement.x,placement.y,placement.z,placement.yaw].every(finite),'invalid placement');
 require(source.points?.length===n*n,'missing points');
 const values=new Float64Array(n*n).fill(NaN),seen=new Set(),h=extent/2;
 let low=Infinity,high=-Infinity,measured=0;
 for(const p of source.points){
  require(Number.isInteger(p.i)&&Number.isInteger(p.j)&&p.i>=0&&p.i<n&&p.j>=0&&p.j<n,'bad grid index');
  require(Math.abs(p.east_m-(p.i*step-h))<1e-5&&Math.abs(p.north_m-(p.j*step-h))<1e-5,'not a metric grid');
  const k=p.j*n+p.i;require(!seen.has(k),'duplicate point');seen.add(k);
  if(p.altitude_m===null)continue;
  require(finite(p.altitude_m),'invalid altitude');values[k]=p.altitude_m;low=Math.min(low,values[k]);high=Math.max(high,values[k]);measured++;
 }
 require(measured>0&&source.measure_count===measured&&source.no_data_count===n*n-measured,'survey evidence mismatch');
 require(Math.abs(low-source.min_m)<1e-6&&Math.abs(high-source.max_m)<1e-6,'datum mismatch');
 const cos=Math.cos(placement.yaw),sin=Math.sin(placement.yaw),p=Object.freeze({...placement});
 function toWorld(east,south,y){return {x:p.x+cos*east+sin*south,z:p.z-sin*east+cos*south,y:p.y+y}}
 function toLocal(x,z){const dx=x-p.x,dz=z-p.z;return {east:cos*dx-sin*dz,south:sin*dx+cos*dz}}
 function point(i,j){const v=values[j*n+i];return finite(v)?toWorld(i*step-h,h-j*step,v-low):null}
 function groundAt(x,z){
  if(!finite(x)||!finite(z))return null;
  const {east,south}=toLocal(x,z), fx=(east+h)/step,fj=(h-south)/step,eps=1e-8;
  if(fx<-eps||fj<-eps||fx>n-1+eps||fj>n-1+eps)return null;
  const clampedX=Math.max(0,Math.min(n-1,fx)),clampedJ=Math.max(0,Math.min(n-1,fj));
  const i=Math.min(n-2,Math.floor(clampedX)),j=Math.min(n-2,Math.floor(clampedJ)),u=clampedX-i,v=clampedJ-j;
  const a=values[j*n+i],b=values[j*n+i+1],c=values[(j+1)*n+i],d=values[(j+1)*n+i+1];
  // Match exact diagonal and triangles from the GLB exporter. Never fill gaps.
  const tri=u+v<=1?[a,b,c]:[b,d,c];
  if(!tri.every(finite))return null;
  const y=u+v<=1?a*(1-u-v)+b*u+c*v:b*(1-v)+c*(1-u)+d*(u+v-1);
  return p.y+y-low;
 }
 function triangles(){
  const out=[];
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
   const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);
   if(a&&b&&c)out.push([a,b,c]);if(b&&d&&c)out.push([b,d,c]);
  }
  return out;
 }
 const corners=[toWorld(-h,-h,0),toWorld(h,-h,0),toWorld(h,h,0),toWorld(-h,h,0)];
 const rect=Object.freeze([Math.min(...corners.map(q=>q.x)),Math.min(...corners.map(q=>q.z)),Math.max(...corners.map(q=>q.x)),Math.max(...corners.map(q=>q.z))]);
 function contains(x,z,r=0){if(![x,z,r].every(finite)||r<0)return false;const {east,south}=toLocal(x,z);return Math.abs(east)+r<=h+1e-8&&Math.abs(south)+r<=h+1e-8&&groundAt(x,z)!==null}
 return Object.freeze({name:source.name,extent,step,measured,datum:low,relief:high-low,rect,placement:p,point,toWorld,toLocal,groundAt,triangles,contains});
}
// A metre-scale footprint from the Ministry of Culture's public description.
// This is an analytical outline, not the surveyed monument, no invented height.
export const ER_GRAH_REFERENCE=Object.freeze({length:140,northWidth:16,southWidth:26,heightUpperBound:2,orientation:'NNW (precise azimuth not verified)',source:'https://archeologie.culture.gouv.fr/megalithes/fr/le-tumulus-der-grah',status:'documented dimensions, original analytical footprint only'});
export function erGrahOutline(){const {length,northWidth,southWidth}=ER_GRAH_REFERENCE;return [[-northWidth/2,-length/2],[northWidth/2,-length/2],[southWidth/2,length/2],[-southWidth/2,length/2]];}
