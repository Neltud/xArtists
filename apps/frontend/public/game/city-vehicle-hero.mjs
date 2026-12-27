// Original near-camera fleet bodywork. Render-only, no traffic or collision mutation.
import {materialColor} from './city-luxury.mjs';
export const HERO_LIMIT=1,HERO_RANGE=9,HERO_TRIANGLE_LIMIT=2100;
const M=materialColor,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const black=M([.028,.034,.039],'stone'),tire=M([.048,.052,.054],'stone'),rubber=M([.078,.081,.083],'stone'),rim=M([.55,.59,.63],'metal'),hub=M([.19,.21,.23],'metal');
const titanium=M([.67,.66,.61],'metal'),groove=M([.026,.028,.031],'stone');
const glass=M([.045,.086,.12],'glass'),rearGlass=M([.039,.068,.091],'glass'),head=M([.85,.94,1],'light'),tail=M([.78,.036,.055],'light'),brake=M([1,.10,.12],'light'),turn=M([1,.51,.04],'light');
// 16 shaped stations: z, half-width, bonnet/belt height, front and rear undercut.
const B=[[-1.85,.57,.60],[-1.74,.81,.65],[-1.56,.94,.73],[-1.36,1.005,.806],[-1.13,1.025,.85],[-.91,1.015,.82],[-.68,.99,.775],[-.32,.985,.79],[.23,.99,.80],[.68,1.008,.815],[.91,1.025,.825],[1.13,1.028,.835],[1.37,1.014,.82],[1.58,.95,.777],[1.75,.79,.71],[1.845,.63,.63]];
// A Catmull-Rom interpolation bounded by neighboring control values; monotonic z.
function smoothStations(rows,sub=2){const out=[];for(let i=0;i<rows.length-1;i++){const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];for(let j=0;j<sub;j++){const t=j/sub,t2=t*t,t3=t2*t;out.push([b[0]+(c[0]-b[0])*t,...[1,2].map(k=>clamp(.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3),Math.min(b[k],c[k]),Math.max(b[k],c[k])))])}}out.push(rows.at(-1));return out;}
const STYLES={
 // Original, unbranded sports EV, not a reconstruction of any production
 // vehicle. Keep the four contact patches and established planar envelope.
 roadster:{body:B.map(([z,w,y])=>[z,w*(z<-.90?1-.028*Math.max(0,(-z-.90)/.95):1),y-(z<-.92?.055*Math.max(0,(-z-.92)/.93):z>.92?.035*Math.max(0,(z-.92)/.925):.035)]),
  cabin:[[-.90,.74,.72],[-.65,.70,.90],[-.37,.64,1.055],[-.12,.60,1.15],[.19,.605,1.16],[.52,.62,1.105],[.81,.68,.94],[1.14,.76,.76]],tail:1.845},
 touring:{body:B,cabin:[[-.80,.74,.78],[-.62,.72,.95],[-.38,.67,1.17],[-.12,.625,1.28],[.18,.625,1.32],[.53,.63,1.30],[.81,.68,1.16],[1.12,.76,.83]],tail:1.845},
 hatch:{body:B.map(([z,w,y])=>[z>.80?.8+(z-.8)*.90:z,w*(z<-.85?.94:1),y+(z>.8?.055:z<-.85?-.018:0)]),cabin:[[-.79,.74,.78],[-.53,.71,1.04],[-.28,.665,1.32],[.03,.64,1.44],[.39,.64,1.45],[.69,.67,1.42],[.94,.72,1.30],[1.12,.75,.88]],tail:1.74},
 utility:{body:B.map(([z,w,y])=>[z,Math.min(1.035,w+.09*Math.max(0,(Math.abs(z)-1.35)/.50)),y+.075]),cabin:[[-.84,.77,.85],[-.61,.76,1.13],[-.38,.735,1.44],[-.14,.72,1.56],[.28,.72,1.59],[.64,.72,1.58],[.95,.75,1.47],[1.18,.79,.94]],tail:1.845}
};
function styleOf(v,utility){return utility?'utility':v.id==null?'roadster':Number.isInteger(v.id)&&v.id%3===2?'hatch':'touring'}
/** At most one extra mesh; distance and quality gated independently of gameplay. */
export function heroVehicleTargets(car,traffic,player,enabled){if(!enabled||![player?.x,player?.z].every(Number.isFinite))return new Set();return new Set([car,...(Array.isArray(traffic)?traffic:[])].filter(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.z)).map(v=>({v,d:Math.hypot(v.x-player.x,v.z-player.z)})).filter(x=>x.d<=HERO_RANGE).sort((a,b)=>a.d-b.d).slice(0,HERO_LIMIT).map(x=>x.v));}
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=n=>{const d=Math.hypot(...n)||1;return n.map(v=>v/d)};
function compile(style){
 const definition=STYLES[style],stations=smoothStations(definition.body),triangles=[];
 const T=(a,b,c,material,normals)=>{const face=cross(sub(b,a),sub(c,a));if(Math.hypot(...face)<1e-8)return;triangles.push({v:[a,b,c],material,normals:normals||Array(3).fill(unit(face))});};
 const Q=(a,b,c,d,material,flip=false,normals=null)=>{if(flip)Q(d,c,b,a,material,false,normals?.slice().reverse());else{T(a,b,c,material,normals&&[normals[0],normals[1],normals[2]]);T(a,c,d,material,normals&&[normals[0],normals[2],normals[3]])}};
 const axles=[-1.10,1.08];
 function section([z,w,y]){
  const delta=Math.min(...axles.map(a=>Math.abs(z-a))),arch=delta<.39?.35+Math.sqrt(.39**2-delta**2)+.018:.22;
  // Hood crown, curved shoulders, vertical belt, rocker. Distinct from a flat box.
  const upper=[[0,y,z],[w*.40,y-.016,z],[w*.72,y-.046,z],[w*.90,y-.095,z],[w*.99,y-.16,z]];
  const sideY=Math.min(y-.17,Math.max(y-.34,arch+.022));const lower=Math.min(y-.175,arch);
  return [...upper,[w,sideY,z],[w*.93,lower,z]];
 }
 function bodyAt(z){let i=1;while(i<stations.length-1&&stations[i][0]<z)i++;const a=stations[i-1],b=stations[i],t=clamp((z-a[0])/(b[0]-a[0]),0,1);return [z,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
 const sections=stations.map(section),side=(p,s)=>[p[0]*s,p[1],p[2]];
 function normal(i,j,s){const a=side(sections[Math.max(0,i-1)][j],s),b=side(sections[Math.min(sections.length-1,i+1)][j],s),c=side(sections[i][Math.max(0,j-1)],s),d=side(sections[i][Math.min(6,j+1)],s);const z=sub(b,a),x=j===0?[s,0,0]:sub(d,c);return unit(cross(z,x).map(v=>v*s));}
 for(let i=1;i<sections.length;i++)for(const s of [-1,1])for(let j=0;j<6;j++)Q(side(sections[i-1][j],s),side(sections[i][j],s),side(sections[i][j+1],s),side(sections[i-1][j+1],s),'paint',s<0,[normal(i-1,j,s),normal(i,j,s),normal(i,j+1,s),normal(i-1,j+1,s)]);
 // End caps and inset light bars follow the curved nose. No detached lamps.
 for(const nose of [true,false]){const sect=sections[nose?0:sections.length-1],s=nose?-1:1,z=sect[0][2],f=sect[0][1];for(let i=0;i<sect.length-1;i++)Q(side(sect[i],-1),side(sect[i],1),side(sect[i+1],1),side(sect[i+1],-1),'paint',!nose);
  const panel=(pts,mat,k=.006)=>Q(...pts.map(([x,y])=>[x,y,z+s*k]),mat,nose);
  panel([[-.48,.27],[.48,.27],[.42,nose?.33:.42],[-.42,nose?.33:.42]],'black');
  for(const x of [-1,1]){const p=(a,y)=>[x*a,y];const yh=f-.13;panel([p(.19,yh-.046),p(.48,yh-.062),p(.53,yh+.023),p(.21,yh+.032)],'black',.009);panel([p(.214,yh-.019),p(.466,yh-.037),p(.498,yh+.004),p(.23,yh+.011)],nose?'head':'rear',.014);panel([p(.45,yh-.022),p(.5,yh-.028),p(.508,yh+.005),p(.46,yh+.012)],`signal${x}`, .017);}
  panel([[-.16,.27],[.16,.27],[.16,.355],[-.16,.355]],'rim',.016);
  // Lamps stay flush with the actual curved shoulder; all four vertices lie on its interpolation.
  for(const sign of [-1,1]){const surface=(zz,fraction)=>{const a=section(bodyAt(zz)),target=a[4][0]*fraction;let j=1;while(j<4&&a[j][0]<target)j++;const t=clamp((target-a[j-1][0])/(a[j][0]-a[j-1][0]),0,1),p=mix(a[j-1],a[j],t);return [sign*p[0],p[1]+.008,zz]};const near=z-s*.075,far=z-s*.30;Q(surface(near,.68),surface(far,.71),surface(far,.93),surface(near,.95),nose?'head':'rear',sign<0);}
 }
 // Curved roof and broad windscreen, side panes framed by actual A/B/C pillars.
 const c=definition.cabin.map((row,i)=>{if(i!==0&&i!==definition.cabin.length-1)return row;const [z,w,y]=bodyAt(row[0]);return [z,w*.76,y-.045];});
 const N=4,topPoint=(row,k)=>{const [z,w,h]=c[row],u=(k/N*2-1);return [w*u,h+.050*(1-u*u),z]};
 const topNormal=(row,k)=>unit(cross(sub(topPoint(Math.min(c.length-1,row+1),k),topPoint(Math.max(0,row-1),k)),sub(topPoint(row,Math.min(N,k+1)),topPoint(row,Math.max(0,k-1)))));
 for(let i=1;i<c.length;i++){
  const [z,w,h]=c[i-1],[Z,W,H]=c[i],top=i>=4&&i<=5,mat=top?'glass':i<=3?'glass':'rearGlass';
  for(let k=0;k<N;k++)Q(topPoint(i-1,k),topPoint(i,k),topPoint(i,k+1),topPoint(i-1,k+1),mat,false,[topNormal(i-1,k),topNormal(i,k),topNormal(i,k+1),topNormal(i-1,k+1)]);
  for(const s of [-1,1]){
   const [,wa,ya]=bodyAt(z),[,wb,yb]=bodyAt(Z);
   const A=[s*w,h,z],B=[s*W,H,Z],C=[s*wb*.90,yb-.093,Z],D=[s*wa*.90,ya-.093,z];
   // One coherent pane per door; only actual A/B/C pillars split the glass.
   const at=(u,v)=>mix(mix(A,B,u),mix(D,C,u),v),u0=i===1?.33:i===5?.075:0,u1=i===4?.91:i===7?.58:1,v0=.075,v1=.90;
   Q(A,B,at(1,v0),at(0,v0),'paint',s<0);Q(at(0,v1),at(1,v1),C,D,'paint',s<0);Q(at(0,v0),at(u0,v0),at(u0,v1),at(0,v1),'paint',s<0);Q(at(u1,v0),at(1,v0),at(1,v1),at(u1,v1),'paint',s<0);Q(at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1),i===7?'rearGlass':'glass',s<0);
  }
 }
 // Door seam, chrome handle, side skirt, mirror housing. Still entirely within collision envelope.
 for(const s of [-1,1]){
  const sidePt=(z,y)=>{const a=section(bodyAt(z));let i=1;while(i<a.length-1&&a[i][1]>y)i++;const b=a[i-1],c=a[i],t=clamp((y-b[1])/(c[1]-b[1]||1),0,1),p=mix(b,c,t);return [s*(p[0]+.006),p[1],z]};
  const sport=style==='roadster',seams=sport?[-.55,.55]:[-.64,.18,.72],seamTop=sport?.64:.71,handle=sport?.59:.64;
  for(const z of seams)Q(sidePt(z,.32),sidePt(z+.013,.32),sidePt(z+.013,seamTop),sidePt(z,seamTop),'black',s<0);
  Q(sidePt(.29,handle),sidePt(.44,handle),sidePt(.44,handle+.025),sidePt(.29,handle+.025),sport?'titanium':'rim',s<0);
  Q(sidePt(-.67,.25),sidePt(.65,.25),sidePt(.65,.282),sidePt(-.67,.282),'black',s<0);
  if(sport)Q(sidePt(-.63,.285),sidePt(.62,.285),sidePt(.56,.300),sidePt(-.59,.300),'titanium',s<0);
  const lower=sport?.055:0,m0=[s*.84,.84-lower,-.58],m1=[s*1.07,.88-lower,-.53],m2=[s*1.07,.87-lower,-.37],m3=[s*.84,.82-lower,-.38];Q(m0,m1,m2,m3,'black',s<0);Q(m1,[s*1.05,.95-lower,-.51],[s*1.05,.94-lower,-.39],m2,sport?'titanium':'paint',s<0);
 }
 // Sculpted rear aero lip with metallic edge, physically attached to the
 // authored deck. A visual styling cue only, not functional aero or lift.
 if(style==='roadster'){
  const deck=(z,u,lift=0)=>{
   const a=section(bodyAt(z)),target=Math.abs(u)*a[4][0];let j=1;while(j<4&&a[j][0]<target)j++;
   const t=clamp((target-a[j-1][0])/(a[j][0]-a[j-1][0]||1),0,1),p=mix(a[j-1],a[j],t);
   return [Math.sign(u)*p[0],p[1]+lift,z];
  };
  const A=deck(1.33,-.80,.007),B=deck(1.33,.80,.007),C=deck(1.53,.76,.057),D=deck(1.53,-.76,.057);
  Q(A,B,C,D,'paint',true);
  Q(D,C,deck(1.57,.73,.021),deck(1.57,-.73,.021),'titanium',true);
  Q(A,D,deck(1.57,-.73,.021),deck(1.33,-.80,.002),'black');
  Q(B,C,deck(1.57,.73,.021),deck(1.33,.80,.002),'black',true);
 }
 // Real round tire shoulder + concentric recessed rim and spoke faces. No floor overlap.
 for(const s of [-1,1])for(const z of axles){const n=20,ring=(r,x,i)=>{const a=2*Math.PI*i/n;return [s*x,.35+Math.cos(a)*r,z+Math.sin(a)*r]};const rings=[[.285,.73],[.345,.79],[.35,.90],[.333,.985],[.292,1.02],[.215,1.018]];const colors=['rubber','tire','tire','rubber','rim'];
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++)Q(ring(...rings[j-1],i),ring(...rings[j-1],i+1),ring(...rings[j],i+1),ring(...rings[j],i),colors[j-1],s<0);
  for(let i=0;i<n;i++)T([s*1.014,.35,z],ring(.215,1.018,i+(s<0?1:0)),ring(.215,1.018,i+(s<0?0:1)),'hub');
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5,p=(r,o)=>[s*1.022,.35+Math.cos(a+o)*r,z+Math.sin(a+o)*r];Q(p(.055,-.33),p(.195,-.105),p(.195,.105),p(.055,.33),'rim',s<0);}
  // Original shallow diagonal tread strips on the hero sports EV only.
  // Interpolate the actual tire belt; keep the radius capped at .35 m so
  // all four contacts and existing collision envelope are unchanged.
  if(style==='roadster')for(let i=0;i<n;i+=2){
   const tread=(x,k)=>{const a=2*Math.PI*k/n,r=x<=.90?.345+(x-.79)/.11*.005:.35-(x-.90)/.085*.017;return [s*x,.35+Math.cos(a)*Math.min(.35,r+.0008),z+Math.sin(a)*Math.min(.35,r+.0008)];};
   Q(tread(.81,i+.15),tread(.81,i+.30),tread(.965,i+.64),tread(.965,i+.49),'groove',s<0);
  }
 }
 return triangles;
}
const models=new Map();
const staticMaterials={black,tire,rubber,rim,hub,glass,rearGlass,head,titanium,groove};
export function vehicleHeroMesh(mesh,vehicle,body,{utility=false,braking=false,signal=0,blink=false}={}){
 const style=styleOf(vehicle,utility);if(!models.has(style))models.set(style,compile(style));const model=models.get(style),paint=M(body,'carPaint');
 const start=mesh.p.length,co=Math.cos(vehicle.heading),si=Math.sin(vehicle.heading),normal=new Float32Array(model.length*9);
 const material=t=>t==='paint'?paint:t==='rear'?(braking?brake:tail):t.startsWith('signal')?(blink&&Number(t.slice(6))===signal?turn:black):staticMaterials[t];
 const native=Array.isArray(mesh.c)&&Array.isArray(mesh.mat)&&mesh.c.length===start;
 if(native)while(mesh.mat.length<start)mesh.mat.push(0);
 const transform=([x,y,z])=>[vehicle.x+x*co-z*si,y,vehicle.z+x*si+z*co];
 let ni=0;
 for(const t of model){
  const col=material(t.material);
  if(native){for(const [x,y,z] of t.v){mesh.p.push(vehicle.x+x*co-z*si,y,vehicle.z+x*si+z*co);mesh.c.push(col[0],col[1],col[2]);mesh.mat.push(col.material[0],col.material[1],col.material[2]);}}
  else mesh.tri(transform(t.v[0]),transform(t.v[1]),transform(t.v[2]),col);
  for(const [x,y,z] of t.normals){normal[ni++]=x*co-z*si;normal[ni++]=y;normal[ni++]=x*si+z*co;}
 }
 (mesh.normalOverrides??=[]).push({start,normals:normal});
 return model.length;
}
