import {insideBlocked} from './city-life.mjs';
import {materialColor} from './city-luxury.mjs';
// Two original fictional guides. No external model, execution engine, wallet,
// trade, state mutation or simulated current market price is implied.
const profiles=Object.freeze({
 lia:Object.freeze({id:'guide-xorus',name:'xOrus',role:'xOrus · guide de recherche',place:'lia',palette:'graphite-or-ambre',home:'Tour xOrus',points:[[3.6,3.8],[-3.6,3.8],[2.5,4.6],[-2.5,4.6]],dialogue:"Je suis le guide local de la Tour xOrus. Le mode paper observe et simule, il ne passe aucun ordre. Quand les données ne suffisent pas, l’abstention est une décision valable. Consulte le terminal pour les sources et l’état réellement disponible ; je ne prétends pas connaître un cours ou un signal en direct."}),
 agents:Object.freeze({id:'guide-lia',name:'LIA',role:'LIA · guide des agents',place:'agents',palette:'ivoire-violet-cyan',home:'Agence des trois agents',points:[[-3.6,3.8],[3.6,3.8],[-2.5,4.6],[2.5,4.6]],dialogue:"Je suis LIA, personnage d’orientation de l’Agence Pulse · Yield · Sentinel. Un agent doit annoncer ses sources, ses permissions et ses limites. Sentinel peut retenir une décision risquée. Ici je ne signe rien, ne demande aucune clé et n’exécute pas de transaction. Pour consulter les services, utilise le terminal de l’agence."})
});
export function intelligenceResident(room,observer,seconds=0,reduced=false){
 const p=profiles[room?.id];if(!p||room.zone!=='hall')return null;
 const at=p.points.find(([x,z])=>!insideBlocked(room,x,z,.60)&&(!room.portals||room.portals.every(q=>Math.hypot(x-q.x,z-q.z)>1.65))&&Math.hypot(x-room.entry.x,z-room.entry.z)>1.7&&Math.hypot(x-room.terminal.x,z-room.terminal.z)>1.8);
 if(!at)return null;
 const [x,z]=at,close=!!observer&&Number.isFinite(observer.x)&&Number.isFinite(observer.z)&&Math.hypot(observer.x-x,observer.z-z)<=2.65;
 const facing=close&&!reduced?Math.atan2(observer.x-x,observer.z-z):Math.atan2(-x,room.entry.z-z);
 return {...p,x,z,close,facing,seconds:reduced?0:Number.isFinite(seconds)?seconds:0,reduced,activity:'Accueil et explications locales'};
}
export function intelligenceDialogue(resident){const p=profiles[resident?.place];return p&&resident.id===p.id?{role:p.role,text:p.dialogue,mode:'local-scripted',executable:false}:null;}
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
const colors={
 lia:{base:materialColor([.80,.84,.83],'marble'),joint:materialColor([.12,.14,.21],'metal'),trim:materialColor([.40,.25,.72],'metal'),light:materialColor([.39,.89,.97],'light'),dark:materialColor([.12,.18,.27],'metal'),brass:materialColor([.70,.57,.31],'metal')},
 xorus:{base:materialColor([.20,.26,.36],'metal'),joint:materialColor([.055,.065,.09],'metal'),trim:materialColor([.73,.54,.22],'metal'),light:materialColor([.96,.68,.26],'light'),dark:materialColor([.12,.18,.27],'metal'),brass:materialColor([.32,.42,.55],'metal')}
};
const cache=new Map();
function makeMesh(kind,detail){
 const C=colors[kind],triangles=[],N=detail?12:7,R=detail?6:3;
 function emit(a,b,c,na,nb,nc,color,joint){triangles.push({points:[a,b,c],normals:[na,nb,nc],color,joint})}
 function grid(fn,rows,cols,color,joint='body'){
  const positions=[],normals=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
   const t=j/rows,u=i/cols,p=fn(t,u),du=sub(fn(t,(u+.0002)%1),fn(t,(u-.0002+1)%1)),dt=sub(fn(Math.min(1,t+.0002),u),fn(Math.max(0,t-.0002),u));
   positions.push(p);normals.push(unit(cross(du,dt)));
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*cols+i,b=j*cols+(i+1)%cols,c=b+cols,d=a+cols;emit(positions[a],positions[b],positions[c],normals[a],normals[b],normals[c],color,joint);emit(positions[a],positions[c],positions[d],normals[a],normals[c],normals[d],color,joint);}
 }
 function ellipsoid(center,scale,color,joint='body',n=N,r=R){
  grid((t,u)=>{const a=-Math.PI/2+.002+t*(Math.PI-.004),b=u*TAU;return [center[0]+scale[0]*Math.cos(a)*Math.sin(b),center[1]+scale[1]*Math.sin(a),center[2]+scale[2]*Math.cos(a)*Math.cos(b)];},r,n,color,joint);
 }
 // Interpolated elliptical sections model the full continuous cuirass.
 function loft(rows,color,joint='body',n=N){
  grid((t,u)=>{const k=Math.min(rows.length-2,Math.floor(t*(rows.length-1))),f=t*(rows.length-1)-k,A=rows[k],B=rows[k+1],q=A.map((v,i)=>v+(B[i]-v)*f),a=u*TAU;return [q[0]+q[3]*Math.sin(a),q[1],q[2]+q[4]*Math.cos(a)]},rows.length-1,n,color,joint)
 }
 function tube(path,r,color,joint='body',sides=detail?6:4){
  const sections=path.map((p,i)=>{const t=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)])),axis=Math.abs(t[2])<.9?[0,0,1]:[0,1,0],n=unit(cross(t,axis)),b=unit(cross(t,n));return {p,n,b}});
  const ring=(j,i)=>{const s=sections[j],a=i*TAU/sides,n=s.n.map((v,k)=>v*Math.cos(a)+s.b[k]*Math.sin(a));return [s.p.map((v,k)=>v+r*n[k]),n]};
  for(let j=0;j<path.length-1;j++)for(let i=0;i<sides;i++){const [a,na]=ring(j,i),[b,nb]=ring(j,(i+1)%sides),[c,nc]=ring(j+1,(i+1)%sides),[d,nd]=ring(j+1,i);emit(a,b,c,na,nb,nc,color,joint);emit(a,c,d,na,nc,nd,color,joint);}
  if(Math.hypot(...sub(path[path.length-1],path[0]))>1e-5)for(const [j,sign] of [[0,-1],[path.length-1,1]]){const n=unit(sub(path[j],path[j-sign]));for(let i=0;i<sides;i++){const [a]=ring(j,i),[b]=ring(j,(i+1)%sides);emit(path[j],sign<0?b:a,sign<0?a:b,n,n,n,color,joint)}}
 }
 function ring(center,rx,ry,r,color,joint='body',axis='front'){
  const path=Array.from({length:detail?19:11},(_,i)=>{const a=i/(detail?18:10)*TAU;return axis==='front'?[center[0]+rx*Math.cos(a),center[1]+ry*Math.sin(a),center[2]]:[center[0]+rx*Math.cos(a),center[1],center[2]+ry*Math.sin(a)]});tube(path,r,color,joint);
 }
 const lia=kind==='lia',height=lia?1.80:1.88,shoulder=lia?.235:.282,hip=lia?.165:.19;
 // Lower-body volumes: soles, shaped calves, kneecaps, separate hip/ankle
 // articulations. Their feet remain on the floor throughout the idle.
 for(const s of [-1,1]){
  const x=s*hip*.60;
  ellipsoid([x,.061,.045],[.084,.055,.145],C.joint,'body',N,4);
  ellipsoid([x,.102,.056],[.078,.062,.133],C.base,'body',N,4);
  loft([[x,.14,0,.048,.057],[x,.25,-.012,.063,.071],[x,.42,-.01,.058,.068],[x,.51,0,.045,.055]],C.base);
  ellipsoid([x,.53,.013],[.057,.06,.062],C.joint,'body',N,4);
  ellipsoid([x,.54,.065],[.045,.047,.018],C.trim,'body',N,4);
  loft([[x,.58,0,.052,.059],[x,.68,0,.072,.077],[x,.80,-.006,.082,.084],[x,.89,-.01,.068,.071]],C.base);
  tube([[x,.18,.057],[x,.30,.066],[x,.43,.060]],.009,C.light);
 }
 // Full hips, torso, chest and back shell; individualized silhouette.
 loft([[0,.82,0,.135,.105],[0,.91,-.01,hip,.117],[0,1.00,-.01,lia?.147:.18,.125],[0,1.10,0,lia?.128:.17,.121],[0,1.24,0,shoulder*.86,.158],[0,1.34,-.012,shoulder,.138],[0,1.43,-.014,.135,.096]],C.base);
 ring([0,.98,0],hip+.003,.122,.012,C.trim,'body','horizontal');
 ellipsoid([0,1.435,-.005],[.085,.06,.074],C.joint);
 ring([0,1.444,-.005],.088,.079,.010,C.trim,'body','horizontal');
 if(lia){
  // LIA: enamel bodice with scalloped cobalt epaulettes and a narrow
  // central cyan status strip, not a reuse of the xOrus cuirass.
  for(const s of [-1,1]){
   tube([[s*.151,1.37,.091],[s*.105,1.27,.146],[s*.087,1.16,.128],[s*.061,1.07,.119]],.013,C.trim);
   tube([[s*.151,1.36,-.093],[s*.12,1.25,-.14],[s*.062,1.10,-.118]],.009,C.brass);
  }
  ellipsoid([0,1.235,.150],[.067,.095,.028],C.dark);
  tube([[0,1.284,.175],[0,1.233,.181],[0,1.181,.175]],.011,C.light);
 }else{
  // xOrus: broad observatory cuirass, orbital ring and raised brass
  // ribs across the back, distinct even from a rear silhouette.
  ellipsoid([0,1.253,.144],[.112,.105,.039],C.dark);
  ring([0,1.253,.183],.089,.083,.012,C.trim);
  ring([0,1.253,.187],.053,.047,.006,C.light);
  for(const s of [-1,1]){tube([[s*.19,1.35,.105],[s*.135,1.30,.16],[s*.104,1.17,.145]],.014,C.trim);tube([[s*.17,1.36,-.1],[s*.13,1.26,-.157],[s*.07,1.11,-.126]],.014,C.trim);}
  ring([0,1.24,-.151],.071,.068,.009,C.brass);
 }
 // Articulated arms have separate shoulder, elbow and wrist structures.
 for(const s of [-1,1]){
  const joint=s<0?'left':'right',x=s*shoulder;
  ellipsoid([x,1.335,0],[lia?.073:.091,.085,.081],C.joint,joint);
  ellipsoid([x+s*.015,1.34,.005],[lia?.075:.10,.079,.09],C.trim,joint);
  loft([[x+s*.009,1.12,-.005,.047,.048],[x+s*.035,1.22,-.005,.056,.058],[x+s*.019,1.31,-.004,.064,.062]],C.base,joint);
  ellipsoid([x+s*.018,1.105,0],[.049,.057,.052],C.joint,joint);
  loft([[x+s*.02,.925,.015,.04,.045],[x+s*.04,1.00,.008,.052,.058],[x+s*.02,1.077,0,.045,.051]],C.base,joint);
  ring([x+s*.02,.934,.014],.046,.048,.009,C.trim,joint,'horizontal');
  ellipsoid([x+s*.02,.865,.017],[.038,.067,.029],C.base,joint);
  for(let f=0;f<3;f++)tube([[x+s*.02+(f-1)*.019,.860,.036],[x+s*.02+(f-1)*.019,.815,.040]],.006,C.joint,joint,5);
 }
 const cy=height-.145;
 // Continuous neck column and collar seal join the moving head to the
 // torso; overlap both surfaces even at the largest idle yaw.
 loft([[0,1.435,-.005,.069,.061],[0,1.478,-.006,.058,.052],[0,cy-.117,-.007,.054,.049]],C.joint,'body');
 ring([0,1.48,-.005],.065,.058,.009,C.brass,'body','horizontal');
 ellipsoid([0,cy-.129,-.006],[.058,.039,.052],C.joint,'body',N,4);
 if(lia){
  // A sculpted porcelain face and shell with two independently housed eyes.
  ellipsoid([0,cy,-.010],[.124,.152,.108],C.base,'head',N,detail?8:4);
  ellipsoid([0,cy+.031,-.052],[.133,.142,.082],C.trim,'head');
  for(const s of [-1,1]){
   ellipsoid([s*.048,cy+.010,.083],[.041,.024,.024],C.dark,'head',N,5);
   ellipsoid([s*.048,cy+.010,.104],[.022,.010,.008],C.light,'head',detail?12:7,4);
   ellipsoid([s*.126,cy-.005,-.015],[.023,.047,.043],C.brass,'head',N,4);
   tube([[s*.098,cy+.105,.015],[s*.122,cy+.055,.014],[s*.125,cy-.020,.013]],.009,C.trim,'head');
  }
  ellipsoid([0,cy-.039,.092],[.021,.027,.02],C.base,'head',N,5);
  tube([[-.030,cy-.072,.082],[0,cy-.079,.094],[.030,cy-.072,.082]],.005,C.dark,'head');
  for(let k=0;k<3;k++)tube([[0,cy+.076-k*.020,-.130],[0,cy+.059-k*.020,-.134]],.007,C.light,'head');
 }else{
  // xOrus observer head, one orbital lens and a real open halo behind it.
  ellipsoid([0,cy,-.004],[.135,.145,.116],C.base,'head',N,detail?8:4);
  ellipsoid([0,cy+.017,.101],[.104,.059,.030],C.dark,'head',N,5);
  ring([0,cy+.017,.132],.068,.048,.013,C.trim,'head');
  ellipsoid([0,cy+.017,.139],[.034,.028,.013],C.light,'head',N,5);
  ellipsoid([0,cy+.017,.152],[.012,.014,.006],C.dark,'head',N,4);
  ring([0,cy+.037,-.104],.183,.173,.012,C.trim,'head');
  for(const s of [-1,1]){tube([[s*.115,cy+.05,-.068],[s*.156,cy+.04,-.104]],.015,C.brass,'head');tube([[s*.075,cy-.066,.071],[s*.052,cy-.087,.076],[0,cy-.091,.082]],.007,C.trim,'head');}
  ring([0,cy+.024,-.115],.052,.051,.009,C.brass,'head');
 }
 return triangles;
}
const pivots={left:[-.25,1.335,0],right:[.25,1.335,0],head:[0,1.455,0]};
function rotate(v,angle,axis){
 const c=Math.cos(angle),s=Math.sin(angle);return axis==='x'?[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]:[v[0]*c+v[2]*s,v[1],v[2]*c-v[0]*s];
}
export function appendIntelligenceAvatar(m,resident,detail=true){
 const p=profiles[resident?.place];if(!p||p.id!==resident.id)return 0;
 const kind=resident.place==='lia'?'xorus':'lia',key=kind+':'+!!detail;
 if(!cache.has(key))cache.set(key,makeMesh(kind,detail));
 const triangles=cache.get(key),phase=resident.reduced?0:resident.seconds||0,yaw=Number.isFinite(resident.facing)?resident.facing:0;
 const theta={body:0,left:Math.sin(phase*1.35)*.055,right:-Math.sin(phase*1.22+.5)*.045,head:Math.sin(phase*.82)*.065},start=m.p.length,normals=new Float32Array(triangles.length*9);let off=0;
 const pose=(v,joint,normal)=>{
  const pivot=normal?[0,0,0]:pivots[joint]||[0,0,0],rel=sub(v,pivot),q=rotate(rel,theta[joint],joint==='head'?'y':'x').map((x,i)=>x+pivot[i]);
  if(!normal&&joint!=='body')q[1]+=resident.reduced?0:Math.sin(phase*1.6)*.003;
  const w=rotate(q,yaw,'y');return normal?unit(w):[w[0]+resident.x,w[1],w[2]+resident.z];
 };
 for(const t of triangles){m.tri(...t.points.map(v=>pose(v,t.joint,false)),t.color);for(const n of t.normals){normals.set(pose(n,t.joint,true),off);off+=3}}
 (m.normalOverrides??=[]).push({start,normals});
 return triangles.length;
}
