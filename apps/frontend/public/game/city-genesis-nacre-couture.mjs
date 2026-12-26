// XA-0176 Nacre. The artist's authorized source depicts the slender tilted
// face, black/pink/gold crown, long dark side locks, pale wavy collar and gold
// pendant. The unseen anatomy and clothes are original adaptations, not a
// claimed reconstruction of a person or new NFT. Preserve the 20-joint skin.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),g=(v,m,r)=>Math.exp(-(((v-m)/r)**2)),unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const ink=[30,25,30],charcoal=[48,38,47],rose=[170,81,104],ivory=[231,221,202],warmSilk=[201,186,167],gold=[201,155,57],goldLight=[242,204,92];
const SOURCE='ea7fb38c373d8ac0426d88db31e3f93d46687dea36f7fb02f3b6625284ffc963';
export const isNacreCoutureSource=m=>m?.id===176&&m.original_sha256===SOURCE&&m.lods?.near?.source_sha256==='29a0a8a5e848336467c1fa35e0973f38d132a116054aa1bd11faca7e8673c8cc'&&m.lods?.far?.source_sha256==='16800b787a388dca71980d379c7582ee82d3294ac10cb31d1ca70ba5bbe66ca8';
export function sculptNacreCouture(lod,detail){
 if(!detail)return lod;
 const src=lod.vertex,n=src.length/28,view=new DataView(src.buffer,src.byteOffset,src.byteLength),points=[],indices=[],keep=[],replaced=new Map(),sampleTriangles=[];
 const pos=i=>i<n?[0,1,2].map(k=>view.getInt16(i*28+k*2,true)/8192):points[i-n].p;
 const norm=i=>i<n?unit([0,1,2].map(k=>view.getInt8(i*28+6+k))):points[i-n].normal;
 const weights=i=>i<n?Array.from({length:4},(_,j)=>[src[i*28+18+j],src[i*28+22+j]]).filter(q=>q[1]>0):points[i-n].w;
 const rgb=i=>i<n?(src[i*28+14]<<16)|(src[i*28+15]<<8)|src[i*28+16]:null;
 const vert=(p,normal,c,w,metal=0,rough=.65)=>{const j=points.length;points.push({p,normal:unit(normal),c,w,metal,rough});return n+j};
 const tri=(a,b,c)=>{if(a!==b&&b!==c&&a!==c)indices.push(a,b,c)},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const body=i=>i<n&&[0x384255,0x2c2e38].includes(rgb(i))&&src[i*28+18]>=1&&src[i*28+18]<=4&&pos(i)[1]>.95&&pos(i)[1]<1.54;
 const neck=i=>i<n&&rgb(i)===0xd1af99&&src[i*28+18]===4&&pos(i)[1]>1.43&&pos(i)[1]<1.55;
 const oldLock=i=>i<n&&rgb(i)===0x422e27&&src[i*28+18]===5&&Math.abs(pos(i)[0])>.065&&pos(i)[1]>1.43;
 function tailored(i){
  if(replaced.has(i))return replaced.get(i);
  const [x,y,z]=pos(i),edge=clamp(1-(Math.abs(x)-.145)/.085,0,1),waist=g(y,1.035,.10),chest=g(y,1.275,.11),back=g(y,1.22,.13),fade=clamp((y-.95)/.08,0,1)*clamp((1.54-y)/.08,0,1);
  // A subtle chest/back fullness and shaped waist, faded at shoulder/hips and
  // arm boundaries; the joints, limb lengths and collision capsule stay intact.
  const X=x*(1-.035*waist*edge*fade),Z=z+Math.sign(z)*edge*fade*(z>0?.010*chest:.006*back)-Math.sign(z)*.006*waist*edge*fade;
  const tone=1+.09*Math.sin(x*63+y*38)*Math.sin(y*71),color=charcoal.map(k=>Math.round(k*tone));
  const j=vert([X,y,Z],norm(i),color,weights(i),.04,.78);replaced.set(i,j);return j;
 }
 for(let k=0;k<lod.index.length;k+=3){
  const t=[lod.index[k],lod.index[k+1],lod.index[k+2]];
  if(t.every(oldLock))continue;
  // Never alter any source vertex bytes: duplicate only used garment vertices,
  // keep their original joint weights, and select the refined triangles.
  let ids=t;
  if(t.every(body)){ids=t.map(tailored);sampleTriangles.push(ids)}
  else if(t.every(neck))sampleTriangles.push(t);
  else if(t.every(i=>(body(i)||neck(i))))sampleTriangles.push(t);
  keep.push(...ids);
 }
 const samples=sampleTriangles.map(ids=>({ids,p:ids.map(pos),n:ids.map(norm),w:ids.map(weights)})).filter(t=>t.p.every(p=>p.every(Number.isFinite))).map(t=>({...t,y0:Math.min(...t.p.map(p=>p[1])),y1:Math.max(...t.p.map(p=>p[1]))}));
 function sample(angle,y){
  const radial=[Math.sin(angle),0,Math.cos(angle)],tangent=[Math.cos(angle),0,-Math.sin(angle)];let best=null;
  for(const t of samples){
   if(y<t.y0-1e-6||y>t.y1+1e-6)continue;
   const projected=t.p.map(p=>[dot(p,tangent),p[1]]),[a,b,c]=projected,D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(D)<1e-9)continue;
   const u=((b[1]-c[1])*(-c[0])+(c[0]-b[0])*(y-c[1]))/D,v=((c[1]-a[1])*(-c[0])+(a[0]-c[0])*(y-c[1]))/D,w=1-u-v;
   if(Math.min(u,v,w)<-1e-5)continue;
   const p=[0,0,0],normal=[0,0,0],map=new Map();
   for(const [j,f] of [u,v,w].entries()){
    for(let d=0;d<3;d++){p[d]+=t.p[j][d]*f;normal[d]+=t.n[j][d]*f}
    for(const [id,value] of t.w[j])map.set(id,(map.get(id)||0)+value*f);
   }
   const radius=dot(p,radial);if(radius<.025||best&&radius<=best.radius)continue;
   const ws=[...map].filter(q=>q[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4),total=ws.reduce((a,b)=>a+b[1],0);if(total<=0)continue;
   const out=ws.map(([j,v])=>[j,Math.floor(v*255/total)]);out[0][1]+=255-out.reduce((a,b)=>a+b[1],0);
   const N=unit(normal),normalOut=dot(N,radial)>0?N:unit(add(radial,mul(N,.2)));
   best={p,normal:normalOut,w:out,radius};
  }
  return best;
 }
 // Real sculpted textile relief: ivory layered collar, rounded black
 // wave-piping and a narrow gold neckline. All rings follow the actual
 // weighted body surface from front through shoulders to back.
 const cols=detail?32:20;
 const wave=a=>.012*Math.sin(3*a+.4)+.007*Math.sin(a),lower=a=>1.185+.023*Math.cos(a)+wave(a),upper=a=>1.407-.014*Math.cos(a)+.004*Math.sin(2*a);
 function band(bottom,top,rows,palette,offset,bulge,metal=0,rough=.65){
  const grid=[];
  for(let j=0;j<=rows;j++){
   const t=j/rows,row=[];
   for(let i=0;i<=cols;i++){
    const a=2*Math.PI*i/cols,y=bottom(a)+(top(a)-bottom(a))*t,q=sample(a,y);
    if(!q){row.push(null);continue}
    const c=palette[Math.min(palette.length-1,Math.floor(t*palette.length))],depth=offset+bulge*Math.sin(Math.PI*t);
    const radial=[Math.sin(a),0,Math.cos(a)],surface=unit(add(mul(q.normal,.20),radial));
    row.push(vert(add(q.p,mul(surface,depth+.012)),surface,c,q.w,metal,rough));
   }
   grid.push(row);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];if([a,b,c,d].every(Number.isInteger))quad(a,b,c,d);
  }
 }
 band(lower,upper,detail?7:4,[warmSilk,ivory,ivory,ivory,warmSilk],.004,.008,.02,.72);
 // Three unequal, wavy bands echo the black curves of the original drawing.
 for(const t of [.20,.48,.78]){
  const mid=a=>lower(a)+(upper(a)-lower(a))*t+.010*Math.sin(3*a+t*5);
  band(a=>mid(a)-.008,a=>mid(a)+.008,2,[ink,charcoal,ink],.014,.004,.03,.62);
 }
 band(a=>upper(a)-.008,a=>upper(a)+.004,2,[gold,goldLight],.012,.003,.74,.36);
 band(a=>lower(a)-.009,a=>lower(a)+.006,2,[ink,charcoal],.009,.003,.1,.61);
 // An enamel pendant, on a measured part of the existing necklace. The
 // original lower chain remains and its gold medallion gets a real bezel.
 const med=sample(0,1.066);
 if(med){const rows=[],c=[med.p[0],1.066,Math.max(med.p[2]+.025,.190)],sides=detail?18:12;
  for(const [r,depth,color] of [[.023,.001,ink],[.021,.004,gold],[.015,.009,goldLight],[.008,.013,gold]]){
   const ring=[];for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides;ring.push(vert([c[0]+r*.78*Math.cos(a),c[1]+r*Math.sin(a),c[2]+depth],unit([.35*Math.cos(a),.35*Math.sin(a),1]),color,med.w,.72,.35))}rows.push(ring);
  }
  const center=vert([c[0],c[1],c[2]+.017],[0,0,1],goldLight,med.w,.76,.29);
  for(let i=0;i<sides;i++){const j=(i+1)%sides;for(let k=0;k<rows.length-1;k++)quad(rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]);tri(rows.at(-1)[i],rows.at(-1)[j],center)}
 }
 const rigid=[[5,255]];
 function tube(path,r,color,metal=0,rough=.63,sides=detail?5:4){
  const base=n+points.length;
  for(let i=0;i<path.length;i++){
   const q=path[i],d=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)])),ref=Math.abs(d[1])>.86?[1,0,0]:[0,1,0],u=unit(cross(d,ref)),v=cross(d,u);
   for(let j=0;j<sides;j++){const a=j*Math.PI*2/sides,N=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));vert(add(q,mul(N,r)),N,color,rigid,metal,rough)}
  }
  for(let i=0;i<path.length-1;i++)for(let j=0;j<sides;j++){const a=base+i*sides+j,b=base+i*sides+(j+1)%sides;quad(a,b,b+sides,a+sides)}
 }
 // The drawing has dark long side locks. Intertwined strands replace the
 // old flat brown locks, extending from anatomically plausible temples to
 // the neckline. The unseen back is a dark, sculpted combed arrangement.
 const length=detail?21:13;
 for(const side of [-1,1]){
  for(let k=0;k<3;k++){
   const path=[];for(let i=0;i<length;i++){
    const t=i/(length-1),a=t*Math.PI*2*3.4+k*2*Math.PI/3,r=.006*(1-.45*t),x=side*(.104+.010*Math.sin(Math.PI*t)-.003*t),y=1.773-.323*t,z=.064+.020*t+.006*Math.sin(Math.PI*t);
    path.push([x+r*Math.cos(a),y,z+r*Math.sin(a)]);
   }tube(path,detail?.0044:.004,k===1?charcoal:ink,.02,.64);
  }
  // Existing golden outlines become jewelry with two small open rings.
  for(const [y,z] of [[1.661,.098],[1.505,.094]]){
   const cx=side*.120,N=detail?10:7,path=Array.from({length:N+1},(_,i)=>{const a=i*2*Math.PI/N;return [cx+.013*Math.cos(a),y+.016*Math.sin(a),z+.003*Math.cos(a)]});
   tube(path,.0029,goldLight,.78,.34,4);
   if(detail)tube([[cx-.006,y+.006,z+.008],[cx,y,z+.012],[cx+.006,y-.006,z+.008]],.0025,rose,.39,.45,4);
  }
 }
 for(let k=0;k<(detail?9:5);k++){
  const a=Math.PI*.64+Math.PI*.72*k/Math.max(1,(detail?9:5)-1),N=detail?10:7,path=[];
  for(let i=0;i<N;i++){const t=i/(N-1),lat=.96-1.42*t,w=.100*Math.cos(lat),ang=a+.13*Math.sin(Math.PI*t);
   path.push([w*Math.sin(ang),1.665+.139*Math.sin(lat),.012+.104*Math.cos(lat)*Math.cos(ang)]);
  }tube(path,detail?.0043:.0038,k%3===0?charcoal:ink,.02,.69,4);
 }
 const bytes=new Uint8Array(src.length+points.length*28),out=new DataView(bytes.buffer);bytes.set(src);
 for(const [i,p] of points.entries()){const o=src.length+i*28;
  for(let k=0;k<3;k++){out.setInt16(o+k*2,Math.round(p.p[k]*8192),true);out.setInt8(o+6+k,Math.round(clamp(p.normal[k],-1,1)*127));bytes[o+14+k]=clamp(Math.round(p.c[k]),0,255);}
  for(const [j,[bone,weight]] of p.w.entries()){bytes[o+18+j]=bone;bytes[o+22+j]=weight}bytes[o+26]=Math.round(p.metal*255);bytes[o+27]=Math.round(p.rough*255);
 }
 const count=keep.length+indices.length;if(count>(detail?105000:36000)||bytes.length>1200000||bytes.length/28>=65536)throw Error('Nacre couture LOD budget '+[count/3,bytes.length].join('/'));
 const index=new Uint16Array(count);index.set(keep);index.set(indices,keep.length);return {vertex:bytes,index,count};
}
