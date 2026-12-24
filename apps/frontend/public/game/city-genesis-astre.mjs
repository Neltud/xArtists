// Astre XA-0032: independent sculpt profile of the author's sun-and-cyan-hair
// portrait. It retains the narrower oval, dark lashes/lips, asymmetric coiffure,
// pale ground, terra-cotta dabs and sun disk. Original rig/portrait are untouched.
const SOURCE='3751378b7610e0447517c1fa193a07d42f4fa1f7d5d6a51fe68369361f0b0b07';
export const isAstreSculptSource=m=>m?.id===32&&m.original_sha256===SOURCE&&m.lods?.near?.source_sha256==='16184d9a7883dcf824abc253507a9bc78af5805ab77142c703242f9d39ddd192'&&m.lods?.far?.source_sha256==='171c4dc8234e03ca0cdd6be83fa235e114766019e236cf558912967348c92d2f';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),g=(v,m,r)=>Math.exp(-(((v-m)/r)**2)),unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const YC=1.664,RY=.135,HEAD=5;
const center=y=>.006-.012*clamp((y-YC)/RY,-1,1);
function width(y){const t=clamp((y-YC)/RY,-1,1);return .086*Math.sqrt(Math.max(0,1-t*t))*(.96+.12*t-.06*g(t,-.6,.24));}
function surface(x,y){const t=clamp((y-YC)/RY,-1,1),u=x-center(y),side=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.001,width(y)),-1,1)**2));
 const nose=.018*g(u,-.004,.012)*g(y,1.675,.03)+.022*g(u,-.004,.018)*g(y,1.638,.015),cheek=.009*g(Math.abs(u),.043,.021)*g(y,1.639,.026),orbit=-.011*g(Math.abs(u),.034,.021)*g(y,1.669,.012),chin=.005*g(u,0,.033)*g(y,1.573,.017);
 return .055+.127*Math.sqrt(Math.max(0,1-t*t))*side+(nose+cheek+orbit+chin)*side;
}
function normal(x,y){const d=.0004;return unit([-(surface(x+d,y)-surface(x-d,y))/(2*d),-(surface(x,y+d)-surface(x,y-d))/(2*d),1]);}
function pigment(x,y){const u=x-center(y),cream=[239,228,214],shadow=[200,177,154],blush=[190,114,104];return mix(mix(cream,shadow,.19*g(Math.abs(u),.072,.022)+.18*g(y,1.55,.026)),blush,.13*g(y,1.645,.04)*g(Math.abs(u),.044,.022));}
const ink=[30,25,30],warmInk=[63,44,41],ivory=[235,225,209],lip=[51,28,34],red=[163,76,58],gold=[201,154,58],goldLight=[230,191,91],cyan=[39,133,156];
function mesh(detail){const points=[],indices=[];const vertex=(p,n,c,metal=0,rough=.58)=>{const i=points.length;points.push({p,n:unit(n),c,metal,rough});return i;},tri=(a,b,c)=>{if(a!==b&&b!==c&&c!==a)indices.push(a,b,c)},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const rows=detail?25:15,cols=detail?32:20,grid=[];
 for(let j=0;j<=rows;j++){const a=-Math.PI/2+.03+(Math.PI-.06)*j/rows,y=YC+RY*Math.sin(a),w=width(y),row=[];for(let i=0;i<=cols;i++){const b=-Math.PI/2+.005+(Math.PI-.01)*i/cols,x=center(y)+w*Math.sin(b);row.push(vertex([x,y,surface(x,y)],normal(x,y),pigment(x,y)));}grid.push(row);}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
 function stroke(path,w,c,depth=.0016,rough=.62,offset=.0025){const sides=detail?5:3,start=points.length;for(let j=0;j<path.length;j++){const p=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],d=unit([b[0]-a[0],b[1]-a[1]]),n=[-d[1],d[0]],half=w*(.7+.3*Math.sin(Math.PI*j/(path.length-1)));for(let i=0;i<sides;i++){const t=2*i/(sides-1)-1,x=p[0]+n[0]*half*t,y=p[1]+n[1]*half*t;vertex([x,y,surface(x,y)+offset+depth*Math.sqrt(Math.max(0,1-t*t))],normal(x,y),c,0,rough);}}for(let j=0;j<path.length-1;j++)for(let i=0;i<sides-1;i++){const a=start+j*sides+i,b=a+sides;quad(a,a+1,b+1,b);}}
 function blob(cx,cy,rx,ry,c,depth=.003,rough=.45,rimLift=.0025){const n=detail?18:12,k=vertex([cx,cy,surface(cx,cy)+Math.max(depth,rimLift+.0005)],normal(cx,cy),c,0,rough),rim=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);rim.push(vertex([x,y,surface(x,y)+rimLift],normal(x,y),c,0,rough));}for(let i=0;i<n;i++)tri(k,rim[i],rim[(i+1)%n]);}
 const curve=(f,n)=>Array.from({length:n},(_,i)=>f(i/(n-1)));
 // The reference is not Sillage: narrower eyes, heavy angled black lashes,
 // left eye is slightly higher, no magenta eyelids, and a distinct dark mouth.
 for(const side of [-1,1]){const cx=side===-1?-.033:.038,cy=side===-1?1.670:1.662,r=.023;
  blob(cx,cy,r,.009,ink,.0038,.45,.0025);blob(cx,cy-.002,.016,.0035,ivory,.0051,.31,.0041);blob(cx-.001,cy-.002,.006,.0033,warmInk,.0062,.29,.0053);blob(cx-.001,cy-.002,.0028,.0028,ink,.0073,.28,.0065);
  stroke(curve(t=>[cx+r*(2*t-1),cy+.004+.007*Math.sin(Math.PI*t)+side*.002*(2*t-1)],detail?9:6),.0042,ink,.0022,.45,.0055);
  stroke([[cx-side*.021,cy+.026],[cx-side*.007,cy+.031],[cx+side*.009,cy+.025],[cx+side*.024,cy+.017]],.0033,ink,.0017);
  stroke([[cx+side*.021,cy+.003],[cx+side*.028,cy+.008],[cx+side*.027,cy-.004]],.0024,ink,.0015);
 }
 // Curved flat-black artistic marks at the temples and sculpted nose; hair cap stays original.
 stroke([[-.060,1.749],[-.046,1.770],[-.012,1.785],[.023,1.774],[.041,1.761]],.0037,ink,.0015);
 stroke([[-.067,1.721],[-.074,1.696],[-.074,1.671],[-.060,1.656]],.003,ink,.0014);
 stroke([[.059,1.738],[.068,1.716],[.068,1.691],[.064,1.673]],.0026,ink,.0013);
 blob(-.017,1.632,.005,.0028,warmInk,.0014,.7);blob(.009,1.632,.005,.0028,warmInk,.0014,.7);
 stroke([[-.031,1.606],[-.014,1.613],[-.003,1.609],[.008,1.615],[.025,1.606]],.005,lip,.0023,.53);
 stroke([[-.024,1.601],[-.008,1.595],[.003,1.597],[.018,1.603]],.0042,ink,.0017,.56);
 stroke([[-.012,1.597],[-.002,1.594],[.008,1.598]],.0012,[110,65,58],.0023,.49);
 // The painter's red-orange trace is individually placed, not a random texture.
 for(const [x,y,rx,ry] of [[-.037,1.739,.004,.008],[-.018,1.755,.003,.006],[.006,1.748,.003,.007],[.020,1.726,.0025,.005],[-.055,1.636,.003,.007],[.046,1.624,.003,.006]])blob(x,y,rx,ry,red,.0011,.64);
 // The existing artist's sun disk becomes a chased circular 3D medallion. Its
 // center and scale are measured from the authored gold head-piece vertices.
 const cx=.087,cy=1.741,cz=.125,r=.027,N=detail?28:16,bands=[{rr:.004,z:cz+.010,c:goldLight},{rr:r*.36,z:cz+.009,c:gold},{rr:r*.72,z:cz+.006,c:goldLight},{rr:r*.92,z:cz+.002,c:gold},{rr:r,z:cz-.003,c:goldLight}],rings=[];
 for(const b of bands){const ring=[];for(let i=0;i<N;i++){const a=2*Math.PI*i/N;ring.push(vertex([cx+b.rr*Math.cos(a),cy+b.rr*Math.sin(a),b.z],unit([.42*Math.cos(a),.42*Math.sin(a),1]),b.c,.72,.34));}rings.push(ring)}
 const pole=vertex([cx,cy,cz+.0105],[0,0,1],goldLight,.7,.32);for(let i=0;i<N;i++){const j=(i+1)%N;tri(pole,rings[0][i],rings[0][j]);for(let k=0;k<rings.length-1;k++)quad(rings[k][i],rings[k+1][i],rings[k+1][j],rings[k][j]);}
 return {points,indices};
}
function encode(vertices){const out=new Uint8Array(vertices.length*28),v=new DataView(out.buffer);for(let i=0;i<vertices.length;i++){const {p,n,c,metal,rough}=vertices[i],o=i*28;for(let k=0;k<3;k++){v.setInt16(o+k*2,Math.round(p[k]*8192),true);v.setInt8(o+6+k,Math.round(clamp(n[k],-1,1)*127));out[o+14+k]=Math.round(clamp(c[k],0,255));}out[o+18]=HEAD;out[o+22]=255;out[o+26]=Math.round(metal*255);out[o+27]=Math.round(rough*255);}return out;}
export function sculptAstreFace(lod,detail){const src=lod.vertex,index=lod.index,n=src.byteLength/28,keep=[],face=[],view=new DataView(src.buffer,src.byteOffset,src.byteLength);
 const oldEye=j=>{const o=j*28,x=view.getInt16(o,true)/8192,y=view.getInt16(o+2,true)/8192,z=view.getInt16(o+4,true)/8192,c=(src[o+14]<<16)|(src[o+15]<<8)|src[o+16];return src[o+18]===5&&Math.abs(x)<.052&&y>1.648&&y<1.690&&z>.115&&z<.155&&[0xe6e3db,0x5b4433,0x261d1f].includes(c);};
 for(let i=0;i<index.length;i+=3){const ids=[index[i],index[i+1],index[i+2]],uses=ids.map(j=>src[j*28+17]===255);if(uses.some(Boolean)){if(!uses.every(Boolean))throw Error('Astre mixed portrait triangle');for(const j of ids){const x=view.getInt16(j*28,true)/8192,y=view.getInt16(j*28+2,true)/8192,z=view.getInt16(j*28+4,true)/8192;if(Math.abs(x)>.096||y<1.50||y>1.82||z<.045||z>.21)throw Error('Astre portrait bounds');}face.push(...ids);}else if(!ids.every(oldEye))keep.push(...ids);}
 if(face.length<1000)throw Error('Astre portrait missing');const next=mesh(detail),encoded=encode(next.points),vertex=new Uint8Array(src.length+encoded.length);vertex.set(src);vertex.set(encoded,src.length);const count=keep.length+next.indices.length;if(count>(detail?105000:36000)||vertex.byteLength>1200000||n+next.points.length>=65536)throw Error('Astre sculpt LOD budget');const indices=new Uint16Array(count);indices.set(keep);for(let i=0;i<next.indices.length;i++)indices[keep.length+i]=n+next.indices[i];return {vertex,index:indices,count};
}
