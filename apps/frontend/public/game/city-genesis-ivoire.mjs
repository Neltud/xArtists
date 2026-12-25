// XA-0002 Ivoire: original authorized xArtists0002.png, 1255x1490.
// A source-bound sculpt of the ivory face, asymmetric ink/copper marks,
// dark almond eyes and swept white/copper hair. The hidden rear coiffure is
// an artistic 3D continuation, not a reconstruction of a real person.
// Preserve all source vertex bytes, the full existing rig/body and clips.
const SOURCE='01f931f7ca96b3486deda7a2653c56c6547b0c0098aae3278fd13572bcdefbee';
export const isIvoireSculptSource=m=>m?.id===2&&m.original_sha256===SOURCE&&m.lods?.near?.source_sha256==='a48900f2eceda8de147d92509d4fdd0dff2de95012cd033ccdba49c8ce015a88'&&m.lods?.far?.source_sha256==='d58962a651c2abe91e74c7f703960d654410e2647938b002066a60813e8db988';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),g=(v,m,r)=>Math.exp(-(((v-m)/r)**2)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t,0,1)),unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},curve=(f,n)=>Array.from({length:n},(_,i)=>f(i/(n-1)));
const ivory=[242,234,217],ink=[27,22,22],warm=[184,74,44],copper=[223,93,44],rose=[208,116,107],darkRose=[89,44,41],cream=[230,223,206];
function mesh(detail){
 const yc=1.659,ry=.134,rx=.100,zc=.055,points=[],indices=[],vert=(p,n,c,metal=0,rough=.60)=>{const i=points.length;points.push({p,n:unit(n),c,metal,rough});return i},tri=(a,b,c)=>{if(a!==b&&b!==c&&a!==c)indices.push(a,b,c)},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const center=y=>.002+.004*clamp((y-yc)/ry,-1,1);
 function width(y){const t=clamp((y-yc)/ry,-1,1),base=Math.sqrt(Math.max(0,1-t*t));return rx*base*(.95+.08*g(t,-.31,.27)+.05*g(t,.55,.31)-.16*g(t,-.72,.23))}
 function surface(x,y){const t=clamp((y-yc)/ry,-1,1),u=x-center(y),side=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.0005,width(y)),-1,1)**2));
  const nose=.019*g(u,.003,.014)*g(y,1.666,.037)+.024*g(u,.002,.021)*g(y,1.632,.017),cheeks=.012*g(Math.abs(u),.049,.030)*g(y,1.638,.030),orbit=-.008*g(Math.abs(u),.042,.022)*g(y,1.676,.014),chin=.021*g(u,.001,.034)*g(y,1.553,.017),forehead=.006*g(u,0,.048)*g(y,1.735,.035),mouth=.016*g(u,0,.032)*g(y,1.591,.013)-.008*g(u,0,.026)*g(y,1.609,.009);
  return zc+.118*Math.sqrt(Math.max(0,1-t*t))*side+(nose+cheeks+orbit+chin+forehead+mouth-.009*g(t,-.58,.22))*side;
 }
 function normal(x,y){const d=.00045;return unit([-(surface(x+d,y)-surface(x-d,y))/(2*d),-(surface(x,y+d)-surface(x,y-d))/(2*d),1])}
 // Pigment is baked from deliberate asymmetric source landmarks into actual
 // geometry. It is not a UV read or a copy of the raster's pixel noise.
 function color(x,y){const u=x-center(y),t=(y-yc)/ry,e=Math.abs(u)/Math.max(.0005,width(y));let c=mix(ivory,[255,249,230],.37);
  c=mix(c,rose,.62*g(u,-.055,.028)*g(y,1.629,.061)+.34*g(u,-.020,.030)*g(y,1.735,.026));
  c=mix(c,warm,.30*g(u,-.076,.023)*g(y,1.659,.065)+.22*g(u,.075,.026)*g(y,1.711,.04));
  const border=clamp((e-.67)*3.15,0,1),left=u<0?(.78+.18*g(t,-.3,.5)):(.54+.35*g(t,-.47,.38));c=mix(c,ink,border*left);
  c=mix(c,ink,clamp((t-.63+.13*u/rx+.08*Math.sin(u*48))*8,0,1));c=mix(c,ink,.60*g(u,-.050,.022)*g(y,1.680,.024));
  return c;
 }
 // Curved front cranial shell, matching the old pack's back/side seam around
 // z=.055. Distinct near/far topology, no face plane or texture projection.
 const rows=detail?22:11,cols=detail?30:14,grid=[];
 for(let j=0;j<=rows;j++){const a=-Math.PI/2+.026+(Math.PI-.052)*j/rows,y=yc+ry*Math.sin(a),w=width(y),r=[];for(let i=0;i<=cols;i++){const b=-Math.PI/2+.003+(Math.PI-.006)*i/cols,x=center(y)+w*Math.sin(b);r.push(vert([x,y,surface(x,y)],normal(x,y),color(x,y)))}grid.push(r)}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
 function stroke(path,w,c,depth=.0015,offset=.003,rough=.60){const sides=detail?4:3,start=points.length;for(let j=0;j<path.length;j++){const [px,py]=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],d=unit([b[0]-a[0],b[1]-a[1]]),n=[-d[1],d[0]],half=w*(.65+.35*Math.sin(Math.PI*j/(path.length-1)));for(let i=0;i<sides;i++){const t=2*i/(sides-1)-1,x=px+n[0]*half*t,y=py+n[1]*half*t;vert([x,y,surface(x,y)+offset+depth*Math.sqrt(Math.max(0,1-t*t))],normal(x,y),c,0,rough)}}for(let j=0;j<path.length-1;j++)for(let i=0;i<sides-1;i++){const a=start+j*sides+i,b=a+sides;quad(a,a+1,b+1,b)}}
 // Actual oval patches of relief rather than an alpha-mapped eye. Preserve
 // dark pupil-heavy asymmetric character instead of imposing generic eyes.
 function oval(cx,cy,rx,ry,c,depth=.004,base=.003,rough=.55,tilt=0){const n=detail?20:10,k=vert([cx,cy,surface(cx,cy)+depth],normal(cx,cy),c,0,rough),rim=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,X=rx*Math.cos(a),Y=ry*Math.sin(a),x=cx+X*Math.cos(tilt)-Y*Math.sin(tilt),y=cy+X*Math.sin(tilt)+Y*Math.cos(tilt);rim.push(vert([x,y,surface(x,y)+base],normal(x,y),c,0,rough))}for(let i=0;i<n;i++)tri(k,rim[i],rim[(i+1)%n]);}
 for(const [x,y,tilt,wide] of [[-.043,1.676,-.10,.020],[.039,1.675,.10,.023]]){
  oval(x,y,wide,.014,ink,.0048,.0028,.53,tilt);
  oval(x+.001,y+.0005,wide*.66,.0064,[88,55,43],.0070,.0048,.50,tilt);
  oval(x+.002,y,x<0?.012:.014,.0105,[38,27,25],.0096,.0065,.40);
  oval(x+.001,y,.0090,.0090,ink,.0110,.0083,.38);
  if(detail)oval(x-.004,y+.003,.0016,.0023,[168,133,103],.012,.0108,.38);
  stroke(curve(t=>[x-wide+2*wide*t,y+.002+.010*Math.sin(Math.PI*t)+.002*tilt],detail?8:4),.004,ink,.0017,.008);
  stroke([[x-wide*.92,y+.023],[x-.006,y+.031],[x+.009,y+.030],[x+wide*.92,y+.021]],x<0?.0069:.0055,ink,.002,.0032);
 }
 // The drawing's pronounced left eye/nose ink L and angular mouth. The
 // physical nose bridge/tip, cheek and lower lip are sculpted underneath.
 stroke([[-.029,1.673],[-.021,1.653],[-.018,1.637],[-.014,1.623],[.004,1.620],[.020,1.624]],.0052,ink,.0016,.0032);
 oval(-.014,1.624,.0075,.0031,ink,.006,.0033,.55);oval(.015,1.624,.0065,.0031,ink,.006,.0033,.55);
 oval(-.001,1.592,.024,.011,ink,.008,.003,.55,-.04);
 stroke([[-.031,1.595],[-.015,1.602],[-.004,1.599],[.008,1.604],[.027,1.599]],.0052,ink,.0034,.004);
 stroke([[-.028,1.593],[-.014,1.583],[.001,1.582],[.019,1.591],[.027,1.599]],.0054,ink,.0033,.004);
 stroke([[-.013,1.586],[.001,1.584],[.014,1.589]],.0018,darkRose,.0014,.009);
 // The dense black/copper mass on the left and narrow right temple outline
 // follow the artist's asymmetry. Do not mirror the two halves.
 stroke([[-.067,1.739],[-.075,1.704],[-.078,1.673],[-.070,1.646],[-.065,1.618],[-.050,1.590],[-.026,1.560]],.0062,ink,.0018,.003);
 stroke([[.070,1.726],[.080,1.695],[.079,1.660],[.072,1.635],[.061,1.607],[.039,1.572]],.0048,ink,.0017,.003);
 if(detail){for(const [x,y,c] of [[-.061,1.710,warm],[-.058,1.655,rose],[-.048,1.608,rose],[-.040,1.575,copper],[.072,1.707,copper],[.065,1.666,warm]])stroke([[x-.003,y+.006],[x+.003,y+.003],[x+.002,y-.005]],.0018,c,.001,.005)}
 // The original has a sweeping black fringe with white and copper strands
 // crossing the upper forehead. Sculpt these as attached relief following
 // the reconstructed cranial surface, rather than a floating ring. The
 // original volumetric back and body remain untouched.
 stroke([[-.072,1.731],[-.050,1.742],[-.030,1.749],[-.012,1.753],[.011,1.761],[.029,1.772],[.048,1.760],[.071,1.738]],.0095,ink,.004,.004,.62);
 const locks=[[-.067,1.755,-.053,1.735],[-.046,1.772,-.028,1.746],[-.025,1.784,-.012,1.753],[-.004,1.786,.006,1.752],[.018,1.784,.027,1.755],[.037,1.775,.050,1.748],[.058,1.758,.066,1.734]];
 for(const [i,[x0,y0,x1,y1]] of locks.entries()){
  const path=curve(t=>[x0+(x1-x0)*t+.004*Math.sin(Math.PI*t),y0+(y1-y0)*t],detail?7:4);
  stroke(path,detail?.0044:.0038,i%3===0?cream:i%3===1?ink:copper,.003,.006,.56);
 }
 return {points,indices};
}
export function sculptIvoire(lod,detail){
 const {vertex:src,index}=lod,n=src.length/28,old=new DataView(src.buffer,src.byteOffset,src.byteLength),kept=[];
 // The source face alpha field is texture weight, not opacity. Also remove
 // the old generic eye pieces, now replaced by source-specific eye relief.
 const eye=i=>{const o=28*i,c=(src[o+14]<<16)|(src[o+15]<<8)|src[o+16];return src[o+18]===5&&[0xe6e3db,0x2b1d18,0x261d1f].includes(c)&&old.getInt16(o+2,true)/8192>1.63};
 for(let k=0;k<index.length;k+=3){const t=[index[k],index[k+1],index[k+2]];if(t.some(i=>src[i*28+17]>0)||t.every(eye))continue;kept.push(...t)}
 const {points,indices}=mesh(detail),bytes=new Uint8Array(src.length+points.length*28),out=new DataView(bytes.buffer);bytes.set(src);
 for(const [i,p] of points.entries()){const o=src.length+i*28;for(let k=0;k<3;k++){out.setInt16(o+2*k,Math.round(p.p[k]*8192),true);out.setInt8(o+6+k,Math.round(clamp(p.n[k],-1,1)*127));bytes[o+14+k]=clamp(Math.round(p.c[k]),0,255)}bytes[o+18]=5;bytes[o+22]=255;bytes[o+26]=Math.round(p.metal*255);bytes[o+27]=Math.round(p.rough*255)}
 const count=kept.length+indices.length;if(count>(detail?105000:36000)||bytes.length>1200000||bytes.length/28>=65536)throw Error('Ivoire sculpt LOD budget '+[count/3,bytes.length].join('/'));
 const outIndex=new Uint16Array(count);outIndex.set(kept);outIndex.set(indices.map(i=>n+i),kept.length);return {vertex:bytes,index:outIndex,count};
}
