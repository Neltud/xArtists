/**
 * Generic adapter to xArtists' procedural Mesh contract:
 * mesh.box(cx,bottomY,cz,width,height,depth,material), mesh.quad(a,b,c,d,material).
 * No asset data or story text lives in this module.
 */
const PI=Math.PI;
function meshContract(mesh){if(!mesh||typeof mesh.box!=='function'||typeof mesh.quad!=='function')throw new TypeError('Expected xArtists mesh builder');}
const BOX=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
const FACES=[[1,0,3,2],[4,5,6,7],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]];
const yawRotate=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];
const transform=(p,center,size,yaw)=>yawRotate(p.map((v,i)=>v*size[i]),yaw).map((v,i)=>v+center[i]);
function emitShape(mesh,shape,point,mat,detail){
 let faces=0;
 const q=(a,b,c,d)=>{mesh.quad(point(a),point(b),point(c),point(d),mat);faces++;};
 const tri=(a,b,c)=>q(a,b,c,c);
 if(shape==='box'){for(const f of FACES)q(...f.map(i=>BOX[i]));}
 else if(shape==='pyramid'){
  const a=BOX[0],b=BOX[1],c=BOX[5],d=BOX[4],top=[0,.5,0];q(a,b,c,d);for(const [v,w] of [[b,a],[c,b],[d,c],[a,d]])tri(v,w,top);
 }else if(shape==='sphere'||shape==='boulder'){
  const rings=detail?8:5,sectors=detail?16:10;
  const p=(i,j)=>{let a=i*PI/rings,b=j*2*PI/sectors,f=shape==='sphere'?1:1+.11*Math.sin(3*a+5*b)*Math.sin(a)+.09*Math.cos(7*a-3*b)*Math.sin(a);return [.5*f*Math.sin(a)*Math.cos(b),.5*f*Math.cos(a),.5*f*Math.sin(a)*Math.sin(b)]};
  for(let i=0;i<rings;i++)for(let j=0;j<sectors;j++){if(i===0)tri(p(i,j),p(i+1,j+1),p(i+1,j));else if(i===rings-1)tri(p(i,j),p(i,j+1),p(i+1,j));else q(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j));}
 }else if(shape==='torus'){
  const rings=detail?16:10,sides=detail?8:6;
  const p=(i,j)=>{let a=i*2*PI/rings,b=j*2*PI/sides;return [(.35+.12*Math.cos(b))*Math.cos(a),(.35+.12*Math.cos(b))*Math.sin(a),.12*Math.sin(b)]};
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++)q(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1));
 }else if(['cylinder','cone','stalactite'].includes(shape)){
  const sectors=detail?16:10,p=(i,y)=>{let a=i*2*PI/sectors,r=(shape==='cone'&&y>0||shape==='stalactite'&&y<0)?.12:.5;return [r*Math.cos(a),y,r*Math.sin(a)]};
  for(let i=0;i<sectors;i++){q(p(i,-.5),p(i,.5),p(i+1,.5),p(i+1,-.5));tri([0,.5,0],p(i+1,.5),p(i,.5));tri([0,-.5,0],p(i,-.5),p(i+1,-.5));}
 }else throw Error('Unsupported shape');
 return faces;
}
export function addCampaignSet(mesh,scene,materials,{detail=true}={}){
 meshContract(mesh);let objects=0,faces=0;
 for(const o of scene.objects){
  const m=materials[o.material];if(!m||!Array.isArray(m.color))throw Error('Missing material');const color=m.color,a=o.rotation||0;
  if(o.shape==='box'&&Math.abs(a)<1e-8){const [x,y,z]=o.center,[w,h,d]=o.size;mesh.box(x,y-h/2,z,w,h,d,color);faces+=6;}
  else faces+=emitShape(mesh,o.shape,p=>transform(p,o.center,o.size,a),color,detail);
  objects++;
 }
 return {objects,quads:faces,triangles:faces*2};
}
function characterTransform(local,root,heading){return yawRotate(local,-heading).map((v,i)=>v+root[i]);}
function part(mesh,shape,center,size,mat,root,heading,detail,pitch=0,pivot=null){
 return emitShape(mesh,shape,p=>{
  let q=p.map((v,i)=>v*size[i]+center[i]);
  if(pitch!==0&&pivot){const y=q[1]-pivot[1],z=q[2]-pivot[2];q=[q[0],pivot[1]+y*Math.cos(pitch)-z*Math.sin(pitch),pivot[2]+y*Math.sin(pitch)+z*Math.cos(pitch)];}
  return characterTransform(q,root,heading);
 },mat,detail);
}
export function addCampaignCharacter(mesh,profile,pose,{detail=true}={}){
 meshContract(mesh);
 const bounded=(x,a,b,d=0)=>Number.isFinite(x)?Math.max(a,Math.min(b,x)):d;
 const acting=typeof pose.expression==='string';
 const h=profile.height,scale=h/1.76,heading=pose.heading||0,phase=pose.phase||0,walking=pose.walking===true,step=walking?Math.sin(phase)*.48:0,bob=(walking?.025*Math.abs(Math.sin(phase)):0)+bounded(pose.breath,-.02,.02),root=[pose.x,bob,pose.z];
 const scl=a=>a.map(v=>v*scale);
 let faces=0;
 const cub=(center,size,color,pitch=0,pivot=null)=>{faces+=part(mesh,'box',scl(center),scl(size),color,root,heading,detail,pitch,pivot?scl(pivot):null)};
 const sph=(center,size,color)=>{faces+=part(mesh,'sphere',scl(center),scl(size),color,root,heading,detail)};
 // Torso, pelvis and head; deliberately stylised and visually distinct.
 sph([0,1.115,0],[.43,.53,.27],profile.shirt);
 cub([0,1.02,0],[.35,.27,.235],profile.shirt);
 cub([0,.91,0],[.35,.052,.247],profile.accent);
 cub([0,.83,0],[.35,.20,.235],profile.pants);
 const headPitch=acting?bounded(pose.headPitch,-.22,.22):0,headPivot=scl([0,1.32,0]);
 const headPart=(shape,center,size,color)=>{faces+=part(mesh,shape,scl(center),scl(size),color,root,heading,detail,headPitch,headPivot)};
 const hc=(p,s,c)=>headPart('box',p,s,c),hs=(p,s,c)=>headPart('sphere',p,s,c);
 hs([0,1.49,0],[.29,.34,.29],profile.skin);
 cub([0,1.31,0],[.14,.11,.14],profile.skin);
 if(profile.style==='cap'){hc([0,1.64,0],[.31,.10,.29],profile.hair);hc([0,1.595,-.17],[.24,.045,.18],profile.accent);}
 else if(profile.style==='long'){hs([0,1.54,.06],[.32,.37,.31],profile.hair);hc([0,1.40,.11],[.28,.27,.11],profile.hair);hs([0,1.50,acting?-.045:-.08],[.25,.25,acting?.22:.24],profile.skin);}
 else{hs([0,1.61,.045],[.30,.16,.28],profile.hair);}
 if(!acting){
  // Backward-compatible stylised face for existing procedural scenes.
  for(const x of [-.055,.055])hc([x,1.51,-.137],[.025,.022,.018],[.07,.075,.08]);
  hc([0,1.47,-.15],[.035,.04,.034],profile.skin);
  hc([0,1.43,-.14],[.054,.012,.018],[.25,.13,.10]);
 }else{
  // Layered eyes, lids, brow and mouth shapes; pose changes geometry, not only colour.
  const exp=pose.expression,blink=bounded(pose.blink,0,1),talk=bounded(pose.mouth,0,1),faceZ=profile.style==='long'?-.158:-.136;
  const eyeOpen=(exp==='wonder'||exp==='question'?1.22:exp==='grief'?.74:1)*(1-blink),browLift=exp==='wonder'?.018:exp==='question'?.012:exp==='grief'?.010:exp==='resolve'?-.010:0;
  const lipCurve=['hope','relief'].includes(exp)?.016:exp==='grief'||exp==='concern'?-.012:0;
  const brow=profile.hair.map(v=>v*.72),lip=[.31,.16,.14],dark=[.058,.048,.052];
  for(const sign of [-1,1]){
   const x=sign*.052;
   hc([x,1.514,faceZ-.008],[.043,Math.max(.004,.028*eyeOpen),.014],[.88,.85,.77]);
   hc([x+sign*.003,1.514,faceZ-.017],[.017,Math.max(.003,.022*eyeOpen),.009],[.11,.16,.17]);
   hc([x+sign*.003,1.514,faceZ-.023],[.008,Math.max(.002,.013*eyeOpen),.006],dark);
   hc([x,1.546+browLift+(exp==='question'&&sign>0?.010:0),faceZ-.002],[.042,.009,.012],brow);
   hc([x-sign*.018,1.546+browLift+(exp==='concern'||exp==='grief'?.009:exp==='resolve'?-.007:0),faceZ-.004],[.025,.009,.01],brow);
   hs([sign*.138,1.476,-.005],[.041,.075,.048],profile.skin);
   hc([sign*.034,1.43+lipCurve,faceZ-.009],[.020,.010,.012],lip);
  }
  hs([0,1.472,faceZ-.017],[.035,.048,.043],profile.skin);
  hs([0,1.43,faceZ-.010],[.073,.012+.038*talk,.012],lip);
  hs([0,1.43,faceZ-.017],[.053,.004+.027*talk,.009],dark);
  if(talk>.42)hc([0,1.438,faceZ-.023],[.035,.006,.007],[.86,.80,.71]);
 }
 // Accent collar/bag/badge is profile-specific colour only.
 cub([0,1.22,-.139],[.12,.075,.022],profile.accent);
 cub([0,1.32,-.113],[.17,.045,.10],profile.shirt);
 cub([.105,1.08,-.13],[.10,.10,.025],profile.shirt.map(v=>v*.82));
 for(const sign of [-1,1]){
  const legPitch=sign*step,hip=[sign*.105,.76,0],shoulder=[sign*.26,1.33,0];
  cub([sign*.105,.48,0],[.16,.52,.17],profile.pants,legPitch,hip);
  cub([sign*.105,.16,-.04],[.19,.17,.27],[.055,.065,.075],legPitch,hip);
  const gesture=typeof pose.gesture==='number'?bounded(pose.gesture,0,1):(pose.gesture?.30:0);
  const armPitch=-legPitch*.8+(walking?0:.035*Math.sin(phase))+(sign===1?-gesture:acting?-gesture*.28:0);
  faces+=part(mesh,'sphere',scl([sign*.24,1.27,0]),scl([.19,.21,.23]),profile.shirt,root,heading,detail,armPitch,scl(shoulder));
  faces+=part(mesh,'sphere',scl([sign*.27,1.10,0]),scl([.15,.38,.16]),profile.shirt,root,heading,detail,armPitch,scl(shoulder));
  faces+=part(mesh,'sphere',scl([sign*.27,.88,0]),scl([.13,.16,.13]),profile.skin,root,heading,detail,armPitch,scl(shoulder));
 }
 return {quads:faces,triangles:faces*2};
}
export function createMeshCollector(){ // Renderer-independent test and preview collector.
 const vertices=[];
 function normal(a,b,c){const x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]);const v=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...v);return l<1e-9?null:v.map(t=>t/l);}
 function tri(a,b,c,mat){const n=normal(a,b,c);if(!n)return;for(const p of [a,b,c])vertices.push(...p,...n,...mat,0);}
 const collector={
  quad(a,b,c,d,mat){tri(a,b,c,mat);tri(a,c,d,mat);},
  box(cx,bottom,cz,w,h,d,mat){const p=BOX.map(v=>[cx+v[0]*w,bottom+h/2+v[1]*h,cz+v[2]*d]);for(const f of FACES)collector.quad(...f.map(i=>p[i]),mat);},
  data(){return Float32Array.from(vertices);},
  get triangleCount(){return vertices.length/30;}
 };
 return collector;
}
