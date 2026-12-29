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
 }else if(shape==='arch'){
  // Extruded original semicircular architectural opening, generated as a hollow ring.
  const segments=detail?20:12;
  const p=(i,r,z)=>{const a=i*PI/segments;return [Math.cos(a)*.5*r,Math.sin(a)*.92*r-.46,z]};
  for(let i=0;i<segments;i++){
   const j=i+1;for(const z of [-.5,.5])q(p(i,1,z),p(j,1,z),p(j,.72,z),p(i,.72,z));
   for(const r of [.72,1])q(p(i,r,-.5),p(j,r,-.5),p(j,r,.5),p(i,r,.5));
  }
  for(const i of [0,segments])q(p(i,1,-.5),p(i,1,.5),p(i,.72,.5),p(i,.72,-.5));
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
 const acting=typeof pose.expression==='string',a=profile.appearance,wardrobe=a?.outfit,trim=profile.shirt.map(v=>v*.60),lining=profile.shirt.map(v=>Math.min(1,v*1.3+.045));
 const h=profile.height,scale=h/1.76,heading=pose.heading||0,phase=pose.phase||0,walking=pose.walking===true,step=walking?Math.sin(phase)*.48:0,bob=(walking?.025*Math.abs(Math.sin(phase)):0)+bounded(pose.breath,-.02,.02),root=[pose.x,bob,pose.z];
 const scl=a=>a.map(v=>v*scale);
 let faces=0;
 const cub=(center,size,color,pitch=0,pivot=null)=>{faces+=part(mesh,'box',scl(center),scl(size),color,root,heading,detail,pitch,pivot?scl(pivot):null)};
 const sph=(center,size,color)=>{faces+=part(mesh,'sphere',scl(center),scl(size),color,root,heading,detail)};
 // Torso, pelvis and head; deliberately stylised and visually distinct.
 sph([0,1.115,0],[wardrobe==='tailored'?.39:.43,.53,.27],profile.shirt);
 cub([0,1.02,0],[.35,.27,.235],profile.shirt);
 cub([0,.91,0],[.35,.052,.247],profile.accent);
 cub([0,.83,0],[.35,.20,.235],profile.pants);
 if(a){
  // Separate clothes meshes, shaped hems, lapels and fabric seams.
  if(wardrobe==='artisan'){
   cub([0,1.04,-.149],[.30,.42,.045],trim);cub([0,.85,-.16],[.27,.17,.047],profile.accent);cub([.11,1.14,-.178],[.11,.12,.028],lining);
   for(const sign of [-1,1])cub([sign*.11,1.30,-.143],[.046,.23,.04],profile.accent);
  }else if(wardrobe==='flight'){
   cub([0,.98,0],[.43,.11,.29],trim);cub([0,1.15,-.161],[.031,.33,.028],profile.accent);for(const sign of [-1,1]){cub([sign*.14,1.05,-.156],[.13,.14,.032],trim);cub([sign*.14,1.12,-.18],[.15,.034,.022],lining)}
  }else if(wardrobe==='tailored'){
   cub([0,1.05,-.147],[.32,.37,.036],trim);for(const sign of [-1,1]){cub([sign*.14,1.20,-.163],[.095,.26,.045],lining);cub([sign*.13,.96,-.164],[.15,.065,.028],profile.accent)}
   cub([0,.84,0],[.34,.12,.27],profile.shirt);for(let i=0;i<3;i++)cub([0,1.16-i*.085,-.187],[.032,.032,.018],profile.accent);
  }else if(wardrobe==='longcoat'){
   for(const sign of [-1,1]){cub([sign*.14,.70,.012],[.18,.53,.32],profile.shirt);cub([sign*.205,.72,-.09],[.033,.48,.12],trim);cub([sign*.116,1.21,-.162],[.075,.23,.041],lining)}
   cub([0,.97,-.168],[.35,.065,.037],profile.accent);cub([0,1.16,-.163],[.029,.30,.021],trim);
  }else if(wardrobe==='technical'){
   cub([0,1.08,-.153],[.35,.39,.076],trim);for(const x of [-.11,.11]){cub([x,1.11,-.205],[.13,.12,.035],lining);cub([x,.98,-.202],[.13,.10,.03],profile.accent)}
   cub([0,1.24,-.202],[.26,.045,.02],profile.accent);cub([0,.93,0],[.4,.07,.29],trim);
  }
 }
 const headPitch=acting?bounded(pose.headPitch,-.22,.22):0,headPivot=scl([0,1.32,0]);
 const headPart=(shape,center,size,color)=>{faces+=part(mesh,shape,scl(center),scl(size),color,root,heading,detail,headPitch,headPivot)};
 const hc=(p,s,c)=>headPart('box',p,s,c),hs=(p,s,c)=>headPart('sphere',p,s,c);
 hs([0,1.49,0],[.29,.34,.29],profile.skin);
 cub([0,1.31,0],[.14,.11,.14],profile.skin);
 if(a){
  const hair=a.hair;
  if(hair==='wavy'){for(let i=0;i<7;i++){const angle=i*Math.PI*2/7;hs([.093*Math.cos(angle),1.625+.016*(i%2),.075*Math.sin(angle)+.025],[.17,.145,.16],profile.hair)}hs([0,1.632,.035],[.22,.16,.24],profile.hair)}
  else if(hair==='crop'){hs([0,1.615,.035],[.30,.125,.27],profile.hair);hc([0,1.59,.094],[.26,.13,.10],profile.hair)}
  else if(hair==='bob'){hs([0,1.575,.046],[.335,.29,.31],profile.hair);for(const sign of [-1,1])hc([sign*.135,1.45,.027],[.12,.28,.21],profile.hair);hs([0,1.53,-.043],[.25,.25,.22],profile.skin);hc([0,1.613,-.092],[.245,.071,.11],profile.hair)}
  else if(hair==='bun'){hs([0,1.601,.04],[.31,.19,.28],profile.hair);hs([0,1.66,.13],[.19,.18,.18],profile.hair);hc([0,1.48,.121],[.19,.19,.09],profile.hair)}
  else{hs([0,1.612,.035],[.30,.145,.28],profile.hair);hc([-.072,1.631,-.033],[.13,.055,.17],profile.hair);hc([.066,1.613,-.058],[.12,.047,.16],profile.hair)}
 }else if(profile.style==='cap'){hc([0,1.64,0],[.31,.10,.29],profile.hair);hc([0,1.595,-.17],[.24,.045,.18],profile.accent);}
 else if(profile.style==='long'){hs([0,1.54,.06],[.32,.37,.31],profile.hair);hc([0,1.40,.11],[.28,.27,.11],profile.hair);hs([0,1.50,acting?-.045:-.08],[.25,.25,acting?.22:.24],profile.skin);}
 else{hs([0,1.61,.045],[.30,.16,.28],profile.hair);}
 if(!acting){
  // Backward-compatible stylised face for existing procedural scenes.
  for(const x of [-.055,.055])hc([x,1.51,-.137],[.025,.022,.018],[.07,.075,.08]);
  hc([0,1.47,-.15],[.035,.04,.034],profile.skin);
  hc([0,1.43,-.14],[.054,.012,.018],[.25,.13,.10]);
 }else{
  // Layered eyes, lids, brow and mouth shapes; pose changes geometry, not only colour.
  const exp=pose.expression,blink=bounded(pose.blink,0,1),talk=bounded(pose.mouth,0,1),faceZ=(a?.hair==='bob'||!a&&profile.style==='long')?-.158:-.136;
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
 if(a){
  const z=(a.hair==='bob'?-.158:-.136);
  if(a.facial==='stubble'||a.facial==='beard'){
   const beard=profile.hair.map((v,i)=>v*.72+profile.skin[i]*.28),h=a.facial==='beard'?.073:.042;
   hs([0,1.366,z+.040],[.18,h,.105],beard);for(const sign of [-1,1])hs([sign*.105,1.402,z+.05],[.052,.07,.049],beard);
  }
  if(a.accessory==='glasses'){
   const c=[.095,.12,.14];for(const sign of [-1,1]){const x=sign*.052;hc([x,1.539,z-.030],[.066,.008,.012],c);hc([x,1.490,z-.030],[.066,.008,.012],c);for(const factor of [-1,1])hc([x+factor*.033,1.514,z-.030],[.008,.055,.012],c);hc([sign*.12,1.522,z+.040],[.014,.016,.155],c)}
   hc([0,1.52,z-.031],[.043,.010,.012],c);
  }else if(a.accessory==='earrings'){for(const sign of [-1,1])hs([sign*.153,1.439,-.012],[.027,.049,.027],[.84,.67,.28])}
  else if(a.accessory==='scarf'){sph([0,1.29,0],[.33,.16,.30],profile.accent);cub([-.046,1.14,-.175],[.10,.28,.039],profile.accent)}
  else if(a.accessory==='satchel'||a.accessory==='bookbag'){
   const bag=a.accessory==='satchel'?[.34,.24,.14]:profile.accent;
   cub([.215,.86,-.085],[.25,.245,.21],bag);cub([.215,.93,-.20],[.27,.10,.035],trim);cub([.215,.90,-.23],[.065,.044,.022],[.81,.61,.27]);
   for(let j=0;j<7;j++)cub([-.15+j*.054,1.30-j*.067,-.183],[.063,.078,.028],bag);
  }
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
  if(a)faces+=part(mesh,'box',scl([sign*.27,.957,0]),scl([.153,.064,.163]),profile.accent,root,heading,detail,armPitch,scl(shoulder));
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
