import {triangleGround} from './giza-ground.mjs';
const EPS=1e-7,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
const vadd=(a,b)=>a.map((v,i)=>v+b[i]),vsub=(a,b)=>a.map((v,i)=>v-b[i]),vmul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a),unit=a=>vmul(a,1/(norm(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const SPHINX_VIEW_SAMPLES=Object.freeze({
 // Actual interpreted far asset anchor and its highest mesh vertex verified
 // from sphinx-far.bin; remaining samples conservative model-envelope points.
 head:[323.7087184143,45.7399993134,428.3318352318],
 face:[330,40,430],body:[290,35,430],back:[278,33.5,430],fore:[339,28.5,430],
 bounds:[273.345,25.52,420.16,345.895,45.74,439.26]
});
// Generated from all exact authored LOD mesh vertices; camera envelope only.
export const SPHINX_VIEW_HULL=Object.freeze([[273.16499,25.34,419.97999],[273.16499,25.34,439.44001],[273.16499,36.26892,419.97999],[273.16499,36.26892,439.44001],[282.58805,25.34,419.97999],[282.58805,25.34,439.44001],[282.58805,36.26892,419.97999],[282.58805,36.26892,439.44001],[282.23649,25.34,419.99218],[282.23649,25.34,439.43841],[282.23649,38.08001,419.99218],[282.23649,38.08001,439.43841],[291.66159,25.34,419.99218],[291.66159,25.34,439.43841],[291.66159,38.08001,419.99218],[291.66159,38.08001,439.43841],[291.30457,25.34081,420.26927],[291.30457,25.34081,439.08918],[291.30457,37.9928,420.26927],[291.30457,37.9928,439.08918],[300.72533,25.34081,420.26927],[300.72533,25.34081,439.08918],[300.72533,37.9928,420.26927],[300.72533,37.9928,439.08918],[300.3722,25.34094,423.01343],[300.3722,25.34094,436.39711],[300.3722,37.53235,423.01343],[300.3722,37.53235,436.39711],[309.78888,25.34094,423.01343],[309.78888,25.34094,436.39711],[309.78888,37.53235,423.01343],[309.78888,37.53235,436.39711],[309.4405,25.341,422.8166],[309.4405,25.341,436.4972],[309.4405,45.13781,422.8166],[309.4405,45.13781,436.4972],[318.86814,25.341,422.8166],[318.86814,25.341,436.4972],[318.86814,45.13781,422.8166],[318.86814,45.13781,436.4972],[318.5092,25.34062,420.30359],[318.5092,25.34062,439.11561],[318.5092,45.92,420.30359],[318.5092,45.92,439.11561],[327.93532,25.34062,420.30359],[327.93532,25.34062,439.11561],[327.93532,45.92,420.30359],[327.93532,45.92,439.11561],[327.57868,25.34,420.2754],[327.57868,25.34,439.13289],[327.57868,32.36799,420.2754],[327.57868,32.36799,439.13289],[337.00465,25.34,420.2754],[337.00465,25.34,439.13289],[337.00465,32.36799,420.2754],[337.00465,32.36799,439.13289],[336.66662,25.3403,420.98225],[336.66662,25.3403,438.44098],[336.66662,28.66073,420.98225],[336.66662,28.66073,438.44098],[346.07501,25.3403,420.98225],[346.07501,25.3403,438.44098],[346.07501,28.66073,420.98225],[346.07501,28.66073,438.44098]].map(Object.freeze));
export const mapBounds=t=>[t.xmin,t.zmin,t.xmin+(t.nx-1)*t.spacing,t.zmin+(t.nz-1)*t.spacing];
const inBounds=(t,x,z,margin=0)=>{let [a,b,c,d]=mapBounds(t);return x>=a+margin-EPS&&x<=c-margin+EPS&&z>=b+margin-EPS&&z<=d-margin+EPS};
function crossing(a,b,base,spacing,out){
 if(Math.abs(b-a)<EPS)return;let lo=Math.min(a,b),hi=Math.max(a,b),k0=Math.ceil((lo-base)/spacing),k1=Math.floor((hi-base)/spacing);
 for(let k=k0;k<=k1;k++){let s=(base+k*spacing-a)/(b-a);if(s>EPS&&s<1-EPS)out.push(s)}
}
// Exact on the DISPLAYED piecewise-linear DEM. x,z and x+z grid crossings
// partition the sight segment into linear pieces; vertex clearance suffices.
// This is visibility through the licensed model terrain, NOT field survey.
export function terrainLOS(t,eye,target,{clearance=.12}={}){
 if(!eye?.every(Number.isFinite)||!target?.every(Number.isFinite)||!inBounds(t,eye[0],eye[2])||!inBounds(t,target[0],target[2]))return {visible:false,minClearance:-Infinity};
 let splits=[0,1],delta=vsub(target,eye);crossing(eye[0],target[0],t.xmin,t.spacing,splits);crossing(eye[2],target[2],t.zmin,t.spacing,splits);crossing(eye[0]+eye[2],target[0]+target[2],t.xmin+t.zmin,t.spacing,splits);
 let minClearance=Infinity,at=null;for(let s of splits){let p=vadd(eye,vmul(delta,s)),h=p[1]-triangleGround(t,p[0],p[2]);if(h<minClearance){minClearance=h;at=p}}
 return {visible:minClearance>=clearance-EPS,minClearance,at};
}
function approxTerrainLOS(t,a,b){
 let delta=vsub(b,a),n=Math.max(1,Math.ceil(Math.hypot(delta[0],delta[2])/19)),min=Infinity;
 for(let i=0;i<=n;i++){let s=i/n,x=a[0]+delta[0]*s,z=a[2]+delta[2]*s,y=a[1]+delta[1]*s;let h=y-triangleGround(t,x,z);min=Math.min(min,h);if(h<.1)return false}return min>=.1;
}
// Convex nominal pyramid envelope, excluding the subject itself. Measured
// dimensions in terrain.json; slightly expand 0.4m for stepped face relief.
function pyramidHit(a,b,p){
 let delta=vsub(b,a),lo=0,hi=1,rx=p.width/2+.4,rz=p.depth/2+.4,H=p.original,y=p.baseElevation;
 const planes=[[1,rx/H,0,p.x+rx+rx*y/H],[-1,rx/H,0,-p.x+rx+rx*y/H],[0,rz/H,1,p.z+rz+rz*y/H],[0,rz/H,-1,-p.z+rz+rz*y/H],[0,1,0,y+p.current+.4],[0,-1,0,-y+.4]];
 for(const [nx,ny,nz,c]of planes){let av=nx*a[0]+ny*a[1]+nz*a[2]-c,d=nx*delta[0]+ny*delta[1]+nz*delta[2];if(Math.abs(d)<EPS){if(av>0)return false;continue}let t=-av/d;if(d>0)hi=Math.min(hi,t);else lo=Math.max(lo,t);if(lo>hi)return false}
 return hi>EPS&&lo<1-EPS&&hi-lo>EPS;
}
function boxHit(a,b,f){
 let half=[f.dimensions[0]/2,f.dimensions[1]/2,f.dimensions[2]/2],center=[f.x,f.baseElevation+half[1],f.z],d=vsub(b,a),lo=0,hi=1;
 for(let i=0;i<3;i++){let mn=center[i]-half[i],mx=center[i]+half[i];if(Math.abs(d[i])<EPS){if(a[i]<mn||a[i]>mx)return false;continue}let s=(mn-a[i])/d[i],t=(mx-a[i])/d[i];if(s>t)[s,t]=[t,s];lo=Math.max(lo,s);hi=Math.min(hi,t);if(lo>hi)return false}return lo<1-EPS&&hi>EPS;
}
function pyramidSamples(p){
 let points=[];for(let f of [.06,.21,.42,.68,1]){let h=p.current*f,rx=p.width*.5*(1-h/p.original),rz=p.depth*.5*(1-h/p.original);for(let x of [-rx,rx])for(let z of [-rz,rz])points.push({p:[p.x+x,p.baseElevation+h,p.z+z],f});if(f===1)points.push({p:[p.x,p.baseElevation+h,p.z],f})}
 return points;
}
const sampleSphinx=()=>['head','face','body','back','fore'].map(k=>({p:SPHINX_VIEW_SAMPLES[k],name:k}));
function occluded(data,a,b,subject,includeFeatures=false){return data.pyramids.some(p=>p.id!==subject&&pyramidHit(a,b,p))||includeFeatures&&data.features.some(f=>f.id!==subject&&boxHit(a,b,f))}
function metricVisibility(data,eye,exact=true){
 const los=(p,id,feat=false)=>!occluded(data,eye,p,id,feat)&&(exact?terrainLOS(data.terrain,eye,p).visible:approxTerrainLOS(data.terrain,eye,p));
 let pyramids=data.pyramids.map(p=>{let samples=pyramidSamples(p),visible=samples.filter(q=>los(q.p,p.id));return {id:p.id,apex:visible.some(q=>q.f===1),lowVisible:visible.some(q=>q.f<=.21),visibleFraction:visible.length/samples.length,lowestVisible:visible.length?Math.min(...visible.map(q=>q.f)):1,points:samples.map(q=>q.p),visiblePoints:visible.map(q=>q.p)}})
 let s=sampleSphinx(),v=s.filter(q=>los(q.p,'cc0-4',true));return {pyramids,sphinx:{head:v.some(q=>q.name==='head'||q.name==='face'),body:v.some(q=>q.name==='body'||q.name==='back'),visibleFraction:v.length/s.length,points:s.map(x=>x.p),visiblePoints:v.map(x=>x.p)}};
}
function angularCenter(eye,points){let center=points.reduce((s,p)=>vadd(s,p),[0,0,0]).map(v=>v/points.length);let dy=center[1]-eye[1],dx=center[0]-eye[0],dz=center[2]-eye[2],yaw=Math.atan2(dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));let angles=points.map(p=>{let a=vsub(p,eye),az=Math.atan2(a[0],-a[2]),el=Math.atan2(a[1],Math.hypot(a[0],a[2]));return [Math.atan2(Math.sin(az-yaw),Math.cos(az-yaw)),el]});let lo=Math.min(...angles.map(p=>p[0])),hi=Math.max(...angles.map(p=>p[0])),bottom=Math.min(...angles.map(p=>p[1])),top=Math.max(...angles.map(p=>p[1]));return{yaw:yaw+(lo+hi)/2,pitch:(top+bottom)/2,yawSpan:hi-lo,pitchSpan:top-bottom}};
function basis(yaw,pitch){let forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],right=unit(cross(forward,[0,1,0])),up=unit(cross(right,forward));return {forward,right,up}}
export function project(eye,yaw,pitch,fov,aspect,point){
 let {forward,right,up}=basis(yaw,pitch),a=vsub(point,eye),depth=dot(a,forward),t=Math.tan(rad(fov)/2);if(depth<=0)return null;return{x:dot(a,right)/(depth*t*aspect),y:dot(a,up)/(depth*t),depth}
}
export function fitFraming(eye,points,aspect,{marginX=.12,marginY=.16,maxFov=94,minFov=24}={}){
 if(!Number.isFinite(aspect)||aspect<=0||!points?.length)return null;let {yaw,pitch,yawSpan,pitchSpan}=angularCenter(eye,points),{forward}=basis(yaw,pitch);
 // Iteratively center the projected bbox, not a particular landmark. The
 // slight upper reservation leaves room for the visible return/shot controls.
 for(let i=0;i<3;i++){
  const raw=points.map(p=>project(eye,yaw,pitch,90,aspect,p));if(raw.some(p=>!p))return null;
  let xs=raw.map(p=>p.x),ys=raw.map(p=>p.y),xc=(Math.min(...xs)+Math.max(...xs))/2,yc=(Math.min(...ys)+Math.max(...ys))/2;
  yaw+=Math.atan(xc*aspect)*.88;pitch+=Math.atan(yc)*.88;
 }
 let raw=points.map(p=>project(eye,yaw,pitch,90,aspect,p));if(raw.some(p=>!p))return null;
 let maxX=Math.max(...raw.map(p=>Math.abs(p.x))),maxY=Math.max(...raw.map(p=>Math.abs(p.y))),required=deg(2*Math.atan(Math.max(maxX/(1-marginX),maxY/(1-marginY))));
 let fov=clamp(required,minFov,maxFov);if(required>maxFov+EPS)return null;
 let projected=points.map(p=>project(eye,yaw,pitch,fov,aspect,p)),left=Math.min(...projected.map(p=>p.x)),right=Math.max(...projected.map(p=>p.x)),bottom=Math.min(...projected.map(p=>p.y)),top=Math.max(...projected.map(p=>p.y));
 forward=basis(yaw,pitch).forward;let target=vadd(eye,vmul(forward,500));return {eye:[...eye],target,yaw,pitch,fov,aspect,left,right,bottom,top,required,width:right-left,height:top-bottom,yawSpan,pitchSpan};
}
export function inspectView(data,eye,{exact=true,includeSphinx=true,pyramidIds=['khufu','khafre','menkaure'],aspects=[1.2,390/844]}={}){
 if(!eye.every(Number.isFinite)||!inBounds(data.terrain,eye[0],eye[2],4))return null;
 const h=eye[1]-triangleGround(data.terrain,eye[0],eye[2]);if(h<1.6||h>70)return null;
 // Reject camera placement inside actual nominal footprints.
 if(data.pyramids.some(p=>Math.abs(eye[0]-p.x)<=p.width/2+4&&Math.abs(eye[2]-p.z)<=p.depth/2+4&&eye[1]<=p.baseElevation+p.current+2))return null;
 if(data.features.some(f=>Math.abs(eye[0]-f.x)<f.dimensions[0]/2+3&&Math.abs(eye[2]-f.z)<f.dimensions[2]/2+3&&eye[1]<f.baseElevation+f.dimensions[1]+2))return null;
 const vis=metricVisibility(data,eye,exact),points=vis.pyramids.filter(p=>pyramidIds.includes(p.id)).flatMap(p=>p.points);
 if(includeSphinx)points.push(...SPHINX_VIEW_HULL);
 const fits=aspects.map(aspect=>fitFraming(eye,points,aspect));if(fits.some(x=>!x))return null;
 const separation=fits.map(f=>{let intervals=vis.pyramids.map(p=>{let x=p.visiblePoints.map(q=>project(eye,f.yaw,f.pitch,f.fov,f.aspect,q)?.x).filter(Number.isFinite);return {id:p.id,left:x.length?Math.min(...x):0,right:x.length?Math.max(...x):0}}).sort((a,b)=>a.left-b.left);return Math.min(intervals[1].left-intervals[0].right,intervals[2].left-intervals[1].right)});
 const sphinxSizes=fits.map(f=>{let pts=SPHINX_VIEW_HULL.map(x=>project(eye,f.yaw,f.pitch,f.fov,f.aspect,x)).filter(Boolean);return pts.length?Math.max(...pts.map(x=>x.x))-Math.min(...pts.map(x=>x.x)):0});
 return {eye:[...eye],heightAboveTerrain:h,visibility:vis,frames:fits,separation,sphinxSizes,pyramidIds,includeSphinx};
}
export function scoreView(v,kind='panorama'){
 const p=v.visibility.pyramids,s=v.visibility.sphinx,all=p.every(x=>x.apex),visible=p.reduce((n,x)=>n+x.visibleFraction,0)/3,minimum=Math.min(...p.map(x=>x.visibleFraction)),low=p.filter(x=>x.lowVisible).length;
 if(!all||minimum<.42||p.some(x=>!x.lowVisible))return -Infinity;
 const separation=Math.min(...v.separation),land=v.frames[0],mobile=v.frames[1],sphinx=s.head&&s.body?1:s.head?.5:0;
 if(kind==='panorama')return visible*6+minimum*8+low*.6+separation*4+land.height*4+mobile.height*2+sphinx*.65-Math.max(0,mobile.fov-78)*.03-v.heightAboveTerrain*.012;
 if(kind==='sphinx'){if(!s.head||!s.body||s.visibleFraction<.6)return-Infinity;return visible*3+minimum*3+separation*2+land.height*2+mobile.height+v.sphinxSizes[0]*11+v.sphinxSizes[1]*9+s.visibleFraction*5-v.heightAboveTerrain*.007;}
 return-Infinity;
}
// Fixed virtual shot positions selected by deterministic offline CPU search.
// Portrait and landscape use separate authored viewpoints because projecting
// four spatially separated monuments into a tall/narrow screen is impossible
// without making the foreground Sphinx tiny. No physical access implication.
export const CINEMA_SHOTS=Object.freeze([
 Object.freeze({id:'three-pyramids',label:'Les trois grandes pyramides',landscape:Object.freeze({x:638,z:97,height:40,pyramids:['khufu','khafre','menkaure'],sphinx:false}),portrait:Object.freeze({x:678,z:-13,height:48,pyramids:['khufu','khafre','menkaure'],sphinx:false})}),
 Object.freeze({id:'sphinx-and-pyramids',label:'Le Sphinx et les pyramides',landscape:Object.freeze({x:360,z:448,height:9,pyramids:['khufu','khafre','menkaure'],sphinx:true}),portrait:Object.freeze({x:383,z:518,height:44,pyramids:['khufu'],sphinx:true})})
]);
export function pyramidFrameEnvelope(p){
 const result=[];for(let f of [0,.25,.5,.75,1]){let h=p.current*f,rx=p.width*.5*(1-h/p.original)+1.55,rz=p.depth*.5*(1-h/p.original)+1.55;for(let x of[-rx,rx])for(let z of[-rz,rz])result.push([p.x+x,p.baseElevation+h,p.z+z])}return result;
}
export function shotSubjects(data,shot){
 let points=data.pyramids.filter(p=>shot.pyramids.includes(p.id)).flatMap(p=>pyramidFrameEnvelope(p));if(shot.sphinx)points.push(...SPHINX_VIEW_HULL);return points;
}
export function cinemaFrame(data,index=0,aspect=1.2){
 if(!Number.isFinite(aspect)||aspect<=0||!CINEMA_SHOTS[index])throw Error('Plan cinéma invalide');
 const shot=CINEMA_SHOTS[index],mode=aspect<(index===1?1.0:.78)?'portrait':'landscape',preset=shot[mode],eye=[preset.x,triangleGround(data.terrain,preset.x,preset.z)+preset.height,preset.z],points=shotSubjects(data,preset);
 if(!inBounds(data.terrain,preset.x,preset.z,4)||!Number.isFinite(eye[1]))throw Error('Plan hors terrain');
 // On very narrow screens permit a wider optical frame; never crop a target
 // silently. Normal 390x844 and 960x800 use <=94°.
 let frame=fitFraming(eye,points,aspect,{maxFov:aspect<.34?123:aspect<.43?112:100,minFov:26});if(!frame)throw Error('Écran trop étroit pour ce plan; tourner l’écran');
 return {...frame,id:shot.id,index,mode,label:shot.label,virtualHeight:preset.height,pyramids:[...preset.pyramids],sphinx:preset.sphinx,description:preset.sphinx&&preset.pyramids.length===1?'Sphinx + Khéops · plan aérien virtuel':preset.height<=10?'Plan surélevé virtuel · Sphinx et trois pyramides':'Plan aérien virtuel · trois pyramides'}
}
export function visibilityAt(data,eye){return metricVisibility(data,eye,true)}
export function cameraAngles(eye,target){let d=vsub(target,eye);return {yaw:Math.atan2(d[0],-d[2]),pitch:Math.atan2(d[1],Math.hypot(d[0],d[2]))}}
