// XA-0136 · Sylve, artist-authorized source. Full-volume couture pilot.
// The unseen back, clothing details and leaf construction are original
// interpretations, not a reconstruction of a real person or of a missing image.
// All geometry is in the existing 20-joint character bind space. No new texture,
// projected face, external assets or changes to collisions/animation clips.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k);
const ink=[30,25,31],hair=[51,37,42],teal=[30,145,145],emerald=[29,175,124],jade=[16,104,89],pink=[192,106,146],rose=[127,65,101],silver=[160,184,179],skin=[219,189,170];
export function sculptSylve360(lod,detail){
 const src=lod.vertex,n=src.length/28,view=new DataView(src.buffer,src.byteOffset,src.byteLength),points=[],indices=[],keep=[];
 const pos=i=>[0,1,2].map(k=>view.getInt16(i*28+k*2,true)/8192);
 const rgb=i=>Array.from(src.slice(i*28+14,i*28+17));
 const rigid=j=>[[j,255]];
 const oldHair=i=>{const o=i*28,c=rgb(i);return src[o+18]===5&&c[0]===66&&c[1]===46&&c[2]===39};
 const oldLeaf=i=>{const o=i*28,c=rgb(i),p=pos(i);return src[o+18]===5&&p[1]>1.735&&p[2]<.042&&((c[0]===29&&c[1]===175&&c[2]===124)||(c[0]===39&&c[1]===142&&c[2]===168))};
 // Keep skull, facial relief, original hands and body verbatim; replace only
 // the older brown curl decoration and simple leaf. No new UV projection.
 for(let i=0;i<lod.index.length;i+=3){const t=[lod.index[i],lod.index[i+1],lod.index[i+2]];if(!t.every(oldHair)&&!t.every(oldLeaf))keep.push(...t)}
 const vert=(p,n,c,w,metal=0,rough=.65)=>{const j=points.length;points.push({p,n:unit(n),c,w,metal,rough});return j};
 const tri=(a,b,c)=>{if(a!==b&&b!==c&&a!==c)indices.push(a,b,c)};
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 function tube(path,r,c,w,metal=0,rough=.62,sides=detail?6:4){
  const first=points.length;
  for(let i=0;i<path.length;i++){
   const q=path[i],d=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)])),ref=Math.abs(d[1])>.88?[1,0,0]:[0,1,0],u=unit(cross(d,ref)),v=cross(d,u);
   for(let j=0;j<sides;j++){const a=j*Math.PI*2/sides,N=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));vert(add(q,mul(N,r)),N,c,typeof w==='function'?w(i):w,metal,rough)}
  }
  for(let i=0;i<path.length-1;i++)for(let j=0;j<sides;j++){const a=first+i*sides+j,b=first+i*sides+(j+1)%sides;quad(a,b,b+sides,a+sides)}
 }
 // Curled chignon sculpted around the crown, sides and nape. Each coil
 // grows against the head cap; dark enamel highlights follow several curls.
 // Full rear coif under the curls: a closed-looking fitted scalp shell, with
 // a low curved nape line and lightly raised combed strands. Avoid a bare
 // beige back while leaving the source-specific face entirely unobscured.
 const capRows=detail?13:8,capCols=detail?24:14,cap=[];
 for(let j=0;j<=capRows;j++){
  const row=[];
  for(let i=0;i<=capCols;i++){
   const a=.91+(Math.PI*2-1.82)*i/capCols,low=.20-.93*Math.sin(Math.PI*i/capCols)**.85;
   const lat=low+(Math.PI/2-.025-low)*j/capRows,r=1+.014*Math.sin(a*21+lat*3);
   const p=[.109*r*Math.cos(lat)*Math.sin(a),1.665+.145*r*Math.sin(lat),.050+.106*r*Math.cos(lat)*Math.cos(a)];
   const n=unit([Math.cos(lat)*Math.sin(a),Math.sin(lat),Math.cos(lat)*Math.cos(a)]);
   row.push(vert(p,n,i%5===0?hair:ink,rigid(5),.03,.72));
  }
  cap.push(row);
 }
 for(let j=0;j<capRows;j++)for(let i=0;i<capCols;i++)quad(cap[j][i],cap[j][i+1],cap[j+1][i+1],cap[j+1][i]);
 const curls=detail?24:12;
 for(let i=0;i<curls;i++){
  const tier=i%3,angle=Math.floor(i/3)*Math.PI*2/Math.ceil(curls/3)+tier*.33;
  const lat=[.17,.43,.70][tier],R=.104*Math.cos(lat),cy=1.665+.145*Math.sin(lat);
  // Preserve open ivory facial area; all new coils are side/back or high crown.
  if(Math.cos(angle)>.64&&tier!==2)continue;
  const count=detail?13:8,path=[];
  for(let j=0;j<count;j++){
   const t=j/(count-1),a=t*Math.PI*2*1.35,rad=(.025-.016*t),theta=angle+rad*Math.cos(a)/Math.max(R,.055);
   const y=cy+rad*Math.sin(a),z=.050+(R+.010+.003*Math.sin(a))*Math.cos(theta),x=(R+.012)*Math.sin(theta);
   path.push([x,y,z]);
  }
  tube(path,detail?.0068:.006, i%4===0?hair:ink,rigid(5),.05,.72);
  if(detail&&i%3===0)tube(path.slice(2,8).map(([x,y,z])=>[x*1.025,y+.0018,.045+(z-.045)*1.025]),.0015,teal,rigid(5),.15,.42,4);
 }
 // Leaf headdress: closed front/back curved shell, internal ridge and embossed
 // branching veins. Original green silhouette retained, now viewed edge-on too.
 const rows=detail?14:8,cols=detail?10:6,leaf=[];
 const point=(t,u,s)=>{
  const width=.058*Math.sin(Math.PI*t)**.72,bulge=.016*Math.sin(Math.PI*t),x=.012+.067*t+u*width;
  return [x,1.756+.155*t-.023*u*Math.sin(Math.PI*t),-.011-.023*t+bulge*(1-u*u)+s*(.006+.010*(1-u*u))*Math.sin(Math.PI*t)];
 };
 for(const side of [-1,1]){
  const base=points.length;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const t=j/rows,u=-1+2*i/cols,p=point(t,u,side),tt=clamp(t,.002,.998),N=unit(cross(sub(point(tt+.001,u,side),point(tt-.001,u,side)),sub(point(tt,clamp(u+.001,-1,1),side),point(tt,clamp(u-.001,-1,1),side))));
   const c=side===1?(Math.abs(u)>.77?teal:emerald):jade;
   vert(p,mul(N,-side),c,rigid(5),.15,.46);
  }
  leaf.push(base);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=base+j*(cols+1)+i,b=a+cols+1;side>0?quad(a,a+1,b+1,b):quad(a,b,b+1,a+1)}
 }
 for(let j=0;j<rows;j++)for(const i of [0,cols]){const a=leaf[0]+j*(cols+1)+i,b=leaf[1]+j*(cols+1)+i;quad(a,b,b+cols+1,a+cols+1)}
 for(const side of [-1,1]){
  const offset=p=>[p[0],p[1],p[2]+side*.004];
  tube(Array.from({length:rows+1},(_,i)=>offset(point(i/rows,0,side))),.0027,teal,rigid(5),.19,.4,4);
  for(let j=1;j<=(detail?5:3);j++)for(const s of [-1,1]){
   const t=.14+j*(detail?.116:.18),path=Array.from({length:5},(_,i)=>offset(point(t+.095*i/4,s*.83*i/4,side)));
   tube(path,.0017,silver,rigid(5),.12,.5,4);
  }
 }
 // Conformal tailored garment and hand details. Sample the actual triangles,
 // interpolate original joint weights, and attach narrow raised ribbons to
 // skin/cloth; no disconnected decoration or independent skeleton.
 const triGroups={coat:[],hands:[]};
 for(let k=0;k<keep.length;k+=3){const ids=keep.slice(k,k+3),colors=ids.map(rgb),group=colors.every(c=>c[0]===175&&c[1]===93&&c[2]===134)?'coat':colors.every(c=>c[0]===209&&c[1]===175&&c[2]===153)&&ids.every(i=>[9,13].includes(src[i*28+18]))?'hands':null;if(!group)continue;
  const p=ids.map(pos),x0=Math.min(...p.map(a=>a[0])),x1=Math.max(...p.map(a=>a[0])),y0=Math.min(...p.map(a=>a[1])),y1=Math.max(...p.map(a=>a[1]));triGroups[group].push({ids,p,x0,x1,y0,y1});
 }
 function sample(x,y,side,group){
  let best=null;
  for(const t of triGroups[group]){
   if(x<t.x0-1e-6||x>t.x1+1e-6||y<t.y0-1e-6||y>t.y1+1e-6)continue;
   const [a,b,c]=t.p,D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(D)<1e-10)continue;
   const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/D,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/D,w=1-u-v;
   if(Math.min(u,v,w)<-.00001)continue;const z=u*a[2]+v*b[2]+w*c[2];if(best&&z*side<=best.p[2]*side)continue;
   const weights=new Map(),normal=[0,0,0];
   for(const [j,f] of [u,v,w].entries()){const o=t.ids[j]*28;for(let i=0;i<3;i++)normal[i]+=view.getInt8(o+6+i)*f;for(let i=0;i<4;i++){const bone=src[o+18+i],weight=src[o+22+i]*f;if(weight>0)weights.set(bone,(weights.get(bone)||0)+weight)}}
   const ws=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),total=ws.reduce((a,b)=>a+b[1],0),out=ws.map(([j,v])=>[j,Math.floor(v*255/total)]);out[0][1]+=255-out.reduce((a,b)=>a+b[1],0);
   best={p:[x,y,z],normal:unit(normal),w:out};
  }
  return best;
 }
 function seam(path,side,c,width,group='coat',rise=.003,metal=0){
  const all=path.map(([x,y])=>sample(x,y,side,group));let prev=null;
  for(let i=0;i<all.length;i++){const q=all[i];if(!q){prev=null;continue}const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],d=unit([b[0]-a[0],b[1]-a[1]]),offset=[-d[1]*width,d[0]*width];const l=sample(path[i][0]+offset[0],path[i][1]+offset[1],side,group),r=sample(path[i][0]-offset[0],path[i][1]-offset[1],side,group);if(!l||!r){prev=null;continue}
   const row=[l,q,r].map((p,j)=>vert(add(p.p,mul(p.normal,rise*(j===1?1.5:.7))),p.normal,c,p.w,metal,.7));if(prev)for(let j=0;j<2;j++)quad(prev[j],prev[j+1],row[j+1],row[j]);prev=row;
  }
 }
 const curve=(f,N=detail?12:7)=>Array.from({length:N},(_,i)=>f(i/(N-1)));
 // Back yoke, centre seam, curved darts and split-couture waist.
 seam(curve(t=>[-.168+.336*t,1.414-.072*Math.sin(Math.PI*t)]),-1,teal,.004,'coat',.005);
 seam(curve(t=>[0,1.03+.30*t]),-1,rose,.004,'coat',.004);
 for(const s of [-1,1]){
  seam(curve(t=>[s*(.15-.05*Math.sin(Math.PI*t)),1.035+.31*t]),-1,rose,.006,'coat',.005);
  seam(curve(t=>[s*(.03+.13*t),1.08+.035*Math.sin(Math.PI*t)]),-1,pink,.006,'coat',.005);
  seam(curve(t=>[s*(.105+.065*t),1.13+.16*t]),1,rose,.004,'coat',.004);
  seam(curve(t=>[s*(.224+.045*t),1.21-.15*t]),-1,rose,.005,'coat',.004);
  // Fine hand relief: conformal short knuckle creases on both existing modeled
  // hands. No detached generic fingers or changed finger/body proportions.
  if(detail)for(let j=0;j<3;j++)seam(curve(t=>[s*(.281+.022*t),.944-j*.014+.004*Math.sin(Math.PI*t)],6),1,skin,.0014,'hands',.0017);
 }
 // Back leaf embroidery (the unseen portion is our original extension).
 for(const s of [-1,1]){
  seam(curve(t=>[s*.058*Math.sin(Math.PI*t),1.19+.13*t]),-1,silver,.004,'coat',.004,.35);
  for(let j=1;j<=(detail?3:2);j++)seam(curve(t=>[s*.045*t,1.195+.028*j+.024*t]),-1,teal,.0025,'coat',.004);
 }
 seam(curve(t=>[0,1.19+.13*t]),-1,teal,.0025,'coat',.004);
 const bytes=new Uint8Array(src.length+points.length*28),out=new DataView(bytes.buffer);bytes.set(src);
 for(const [j,p] of points.entries()){const o=src.length+j*28;for(let k=0;k<3;k++){out.setInt16(o+k*2,Math.round(p.p[k]*8192),true);out.setInt8(o+6+k,Math.round(clamp(p.n[k],-1,1)*127));bytes[o+14+k]=p.c[k];}
  for(const [i,[bone,weight]] of p.w.entries()){bytes[o+18+i]=bone;bytes[o+22+i]=weight}bytes[o+26]=Math.round(p.metal*255);bytes[o+27]=Math.round(p.rough*255);
 }
 const count=keep.length+indices.length;
 if(count>(detail?105000:36000)||bytes.length>1200000||bytes.length/28>=65536)throw Error('Sylve full-volume LOD budget');
 const index=new Uint16Array(count);index.set(keep);for(let i=0;i<indices.length;i++)index[keep.length+i]=n+indices[i];
 return {vertex:bytes,index,count};
}
