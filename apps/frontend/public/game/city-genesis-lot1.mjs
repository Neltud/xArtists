// Three independent Genesis facial sculpts: source PNG fingerprints were checked
// against the artist's authorized Drive originals (37: 1723×2016; 136: 1214×1974;
// 176: 1204×1687). Geometry is an artistic interpretation of the drawn landmarks,
// not a scan of a physical person. Preserve original body, outfit and 20-joint rig.
const profiles={
 37:{name:'Braise',source:'0c0d0fd8facd4b6a9e36e00fa8f4d5e26976ce797ab084996fc5b1bde81c078f',near:'91d61068cd5f6eff9270bb92fbe02ea0554120b3be9f513701c458a26f0fa466',far:'bc3aa79ce51e193fa7d61bcc68ddfe73cd5430c32867138fad4dffffd31a5e5f',yc:1.671,ry:.148,rx:.085,depth:.136,tilt:.002,nose:.031,chin:.009,cheek:.008},
 136:{name:'Sylve',source:'6d4f2b46cb652fb33936a3f264f6a1ca33c5cf0a3f171851a6b4835b996b81f1',near:'e181ab002d351d4ad5f50a6ab319e07e51e049c8c586c8b6aaa9100687658b49',far:'6fe9220a5d0f9b7fb03d7c6ac69cfa7295b7df48f6b3a584f0028525a5e3be1b',yc:1.661,ry:.141,rx:.105,depth:.129,tilt:-.007,nose:.020,chin:.004,cheek:.014},
 176:{name:'Nacre',source:'ea7fb38c373d8ac0426d88db31e3f93d46687dea36f7fb02f3b6625284ffc963',near:'29a0a8a5e848336467c1fa35e0973f38d132a116054aa1bd11faca7e8673c8cc',far:'16800b787a388dca71980d379c7582ee82d3294ac10cb31d1ca70ba5bbe66ca8',yc:1.662,ry:.14,rx:.092,depth:.129,tilt:.009,nose:.029,chin:.008,cheek:.013}
};
export const isGenesisLot1Source=m=>{const p=profiles[m?.id];return !!p&&m.original_sha256===p.source&&m.lods?.near?.source_sha256===p.near&&m.lods?.far?.source_sha256===p.far};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),g=(v,m,r)=>Math.exp(-(((v-m)/r)**2)),unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const ivory=[239,229,215],ink=[27,22,25],softInk=[58,41,39],red=[175,78,67],gold=[198,148,42],goldBright=[238,201,87],cyan=[31,145,157],pink=[204,125,153];
function sculpture(id,detail){
 const p=id===176&&!detail?{...profiles[id],rx:.084,depth:.130,nose:.026,chin:.006,cheek:.009}:profiles[id],center=y=>p.tilt*clamp((y-p.yc)/p.ry,-1,1);
 function width(y){const t=clamp((y-p.yc)/p.ry,-1,1),rad=Math.sqrt(Math.max(0,1-t*t));return p.rx*rad*(id===37?.97+.08*t+.10*g(t,-.50,.25):id===136?.96-.065*t+.05*g(t,-.38,.35):.94+.18*t-.10*g(t,-.67,.24));}
 function surface(x,y){const t=clamp((y-p.yc)/p.ry,-1,1),u=x-center(y),side=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.001,width(y)),-1,1)**2));const nose=p.nose*(.48*g(u,.001,.012)*g(y,p.yc+.006,.036)+.7*g(u,.001,.018)*g(y,p.yc-.025,.016)),cheek=p.cheek*g(Math.abs(u),p.rx*.50,.027)*g(y,p.yc-.021,.029),orbit=-.006*g(Math.abs(u),p.rx*.44,.023)*g(y,p.yc+.015,.015),chin=p.chin*g(u,0,.033)*g(y,p.yc-.099,.019);const nacre=id===176&&detail?(.006*g(u,0,.033)*g(y,1.724,.031)-.008*g(Math.abs(u),.037,.018)*g(y,1.676,.014)+.005*g(Math.abs(u),.048,.024)*g(y,1.641,.025)+.004*g(u,0,.027)*g(y,1.593,.013)):0;return .055+p.depth*Math.sqrt(Math.max(0,1-t*t))*side+(nose+cheek+orbit+chin+nacre)*side;}
 function normal(x,y){const d=.0004;return unit([-(surface(x+d,y)-surface(x-d,y))/(2*d),-(surface(x,y+d)-surface(x,y-d))/(2*d),1]);}
 function pigment(x,y){const u=x-center(y),t=(y-p.yc)/p.ry,e=Math.abs(u)/Math.max(.001,width(y));let c=mix(ivory,[193,170,151],.18*g(y,p.yc-.10,.036)+.11*g(e,.86,.22));
  if(id===37){c=mix(c,[253,246,228],.37);c=mix(c,ink,clamp((e-.67)*2.8,0,.99)*(.6+.4*g(t,-.3,.7)));c=mix(c,[145,67,48],.42*g(u,.054,.023)*g(t,.60,.21)+.38*g(u,-.055,.019)*g(t,-.58,.22));c=mix(c,ink,clamp((t-.72-.05*Math.sin(u*63))*9,0,1));c=mix(c,ink,clamp((Math.abs(u)-.048)*21,0,.92)*(.55+.35*g(t,-.5,.45)));c=mix(c,ink,.74*g(u,-.023,.024)*g(t,-.87,.14));}
  if(id===136){c=mix(c,pink,.34*g(u,-.062,.026)*g(t,-.07,.42)+.20*g(u,.060,.027)*g(t,-.28,.38));c=mix(c,ink,clamp((t-.49+.29*u/p.rx+.24*g(e,.9,.30))*8,0,1));c=mix(c,cyan,.45*g(t,.73,.19)*g(u,.044,.023));c=mix(c,[186,103,158],.28*g(u,.055,.020)*g(t,.46,.24)+.20*g(u,-.048,.025)*g(t,.54,.24));}
  if(id===176){c=mix(c,pink,.67*g(u,-.052,.021)*g(t,.06,.65));c=mix(c,ink,clamp((e-.55)*3.1,0,1)*(.58+.42*g(t,-.47,.38)));c=mix(c,ink,clamp(((-u)-.044)*23,0,1)*g(t,-.46,.63));c=mix(c,ink,clamp((u-.041)*27,0,1)*g(t,-.60,.31));c=mix(c,[108,44,55],.65*g(u,-.042,.016)*g(t,.73,.23));c=mix(c,[107,76,58],.15*g(u,.05,.024)*g(t,.5,.5));}
  return c;
 }
 const points=[],indices=[],vert=(pos,n,c,metal=0,rough=.60)=>{const i=points.length;points.push({pos,n:unit(n),c,metal,rough});return i;},tri=(a,b,c)=>{if(a!==b&&b!==c&&c!==a)indices.push(a,b,c)},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const rows=detail?27:13,cols=detail?33:16,grid=[];
 for(let j=0;j<=rows;j++){const a=-Math.PI/2+.03+(Math.PI-.06)*j/rows,y=p.yc+p.ry*Math.sin(a),w=width(y),row=[];for(let i=0;i<=cols;i++){const b=-Math.PI/2+.006+(Math.PI-.012)*i/cols,x=center(y)+w*Math.sin(b);row.push(vert([x,y,surface(x,y)],normal(x,y),pigment(x,y)));}grid.push(row);}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
 const curve=(f,n)=>Array.from({length:n},(_,i)=>f(i/(n-1)));
 // Relief strokes follow sculpted surface rather than a planar texture.
 function stroke(path,w,c,depth=.0015,offset=.003,rough=.55,metal=0){const sides=detail?5:3,start=points.length;for(let j=0;j<path.length;j++){const [px,py]=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],d=unit([b[0]-a[0],b[1]-a[1]]),n=[-d[1],d[0]],half=w*(.65+.35*Math.sin(Math.PI*j/(path.length-1)));for(let i=0;i<sides;i++){const t=2*i/(sides-1)-1,x=px+n[0]*half*t,y=py+n[1]*half*t;vert([x,y,surface(x,y)+offset+depth*Math.sqrt(Math.max(0,1-t*t))],normal(x,y),c,metal,rough);}}for(let j=0;j<path.length-1;j++)for(let i=0;i<sides-1;i++){const a=start+j*sides+i,b=a+sides;quad(a,a+1,b+1,b);}}
 function blob(cx,cy,rx,ry,c,depth=.004,rimLift=.003,rough=.5){const n=detail?20:12,k=vert([cx,cy,surface(cx,cy)+Math.max(depth,rimLift+.0005)],normal(cx,cy),c,0,rough),rim=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);rim.push(vert([x,y,surface(x,y)+rimLift],normal(x,y),c,0,rough));}for(let i=0;i<n;i++)tri(k,rim[i],rim[(i+1)%n]);}
 // 3D rounded cord/loop, used for curls and metallic crown texture. Independent
 // depth prevents the accessory from collapsing back into a painted silhouette.
 function cord(path,r,c,metal=0,rough=.48){const sides=detail?7:5,base=points.length;for(let j=0;j<path.length;j++){const q=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],d=unit(b.map((v,i)=>v-a[i])),u=unit([-d[1],d[0],0]),v=unit([d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]);for(let i=0;i<sides;i++){const angle=i*2*Math.PI/sides,n=u.map((x,k)=>x*Math.cos(angle)+v[k]*Math.sin(angle));vert(q.map((x,k)=>x+n[k]*r),n,c,metal,rough);}}for(let j=0;j<path.length-1;j++)for(let i=0;i<sides;i++){const a=base+j*sides+i,b=base+j*sides+(i+1)%sides;quad(a,b,b+sides,a+sides);}}
 const faceCurve=(f,n,offset)=>curve(f,n).map(([x,y])=>[x,y,surface(x,y)+offset]);
 if(id===37){
  // Porcelain face with broad, almost closed black sockets and angular jaw.
  for(const s of [-1,1]){const x=s*.040,y=1.681;
   blob(x,y,.023,.0095,ink,.006,.003,.48);stroke([[x-.023,y+.019],[x-.006,y+.022],[x+.017,y+.016]],.004,ink);
   stroke(curve(t=>[x-.021+.042*t,y-.004-.006*Math.sin(Math.PI*t)],detail?7:4),.0025,softInk,.0014,.0055);
  }
  stroke([[-.020,1.644],[-.008,1.634],[.001,1.642],[.012,1.634],[.022,1.642]],.005,ink,.0025,.003);
  stroke([[-.032,1.601],[-.012,1.598],[.011,1.598],[.032,1.602]],.0048,ink,.0025,.0033);
  blob(0,1.574,.018,.0065,ink,.004,.003,.54);stroke([[-.010,1.557],[0,1.548],[.007,1.551]],.0045,ink);
  for(const [x,y] of [[.043,1.763],[.053,1.751],[.039,1.742],[-.050,1.601],[-.044,1.590]])stroke([[x-.003,y+.006],[x+.004,y],[x,y-.006]],.0018,red);
  // Art-specific black border and terracotta/gold flecks, irregular along
  // the jaw and temples (not a uniform mask or procedural noise).
  stroke([[-.059,1.733],[-.063,1.696],[-.057,1.660],[-.052,1.618],[-.032,1.582],[-.016,1.555]],.005,ink,.0016,.0032);
  stroke([[.061,1.724],[.064,1.696],[.058,1.658],[.056,1.634],[.039,1.603]],.005,ink,.0016,.0032);
  for(const [x,y,c] of [[-.060,1.706,gold],[-.050,1.630,gold],[-.044,1.611,red],[-.034,1.585,red],[.053,1.693,gold],[.048,1.671,gold]])stroke([[x-.002,y+.003],[x+.003,y-.004]],.0017,c,.001,.005);
  // Double gold crest across the hairline, following original chevrons.
  for(let k=0;k<2;k++)cord(faceCurve(t=>[-.068+.136*t,1.789-k*.015+.012*Math.sin(2*Math.PI*t+.5)],detail?13:7,.007),.0044,goldBright,.72,.37);
 } else if(id===136){
  // Closed eyes and rounded cheeks; curled coif and green plume remain prominent.
  for(const s of [-1,1]){const x=s*.043,y=s<0?1.676:1.682;
   stroke(curve(t=>[x-.027+.054*t,y-.010*Math.sin(Math.PI*t)],detail?10:6),.0045,ink,.0028,.006);
   stroke([[x-.018,y+.022],[x-.003,y+.029],[x+.018,y+.021]],.0042,ink);
   stroke([[x+s*.021,y-.004],[x+s*.031,y+.003]],.0025,ink,.002,.006);
  }
  stroke([[-.017,1.637],[-.008,1.629],[.009,1.628],[.018,1.636]],.0033,ink,.002,.003);
  stroke([[-.035,1.601],[-.016,1.593],[.003,1.595],[.022,1.591]],.0042,ink,.0024,.0033);
  stroke([[-.018,1.585],[-.005,1.581],[.016,1.580]],.0028,softInk,.002,.0033);
  blob(.015,1.572,.013,.005,pink,.003,.0025,.65);
  // Separate black spirals, blue and green highlights, in the shape of the
  // drawing's hair rather than a stripe projected onto the forehead.
  const curls=[[-.064,1.753,.020],[-.036,1.784,.023],[.000,1.791,.025],[.037,1.781,.023],[.066,1.751,.023],[.083,1.713,.017],[-.083,1.715,.017]];
  for(let i=0;i<curls.length;i++){const [x,y,r]=curls[i];const path=curve(t=>{const a=2*Math.PI*1.25*t+(i%2),rr=r*(1-.63*t),px=x+rr*Math.cos(a),py=y+rr*Math.sin(a);return [px,py,surface(px,py)+.007+.005*Math.sin(Math.PI*t)]},detail?15:10);cord(path,detail?.0046:.004,ink,0,.60);if(detail)cord(path.slice(1,8).map(([px,py,z])=>[px,py,z+.0032]),.0015,i%2?cyan:[43,167,111],.15,.42);}
  // Keep the existing measured leaf and its ridge. Painted cyan and pink
  // streaks under the curls are small relief marks following the forehead.
  for(const [x,y,c] of [[-.042,1.737,pink],[-.031,1.747,pink],[-.021,1.754,gold],[.009,1.746,cyan],[.018,1.736,cyan],[.028,1.728,cyan],[.045,1.741,pink]])stroke([[x-.002,y+.005],[x+.003,y],[x+.006,y-.003]],.0015,c,.0008,.0032);

 }else{
  // Preserve the established far face exactly; close detail is fitted only
  // when the renderer selects the near LOD.
  if(!detail){
   for(const s of [-1,1]){const x=s*.035,y=s<0?1.677:1.685;
    blob(x,y,.022,.008,ink,.0045,.003);blob(x,y-.001,.014,.0038,ivory,.0060,.005);blob(x-.002,y-.001,.0058,.0038,softInk,.0074,.0063);blob(x-.002,y-.001,.0028,.0028,ink,.0083,.0075);
    stroke(curve(t=>[x-.022+.044*t,y+.003+.006*Math.sin(Math.PI*t)],4),.0032,ink,.0016,.0065);stroke([[x-.020,y+.024],[x-.003,y+.030],[x+.018,y+.022]],.0038,ink);
   }
   stroke([[-.005,1.661],[-.009,1.646],[-.010,1.632],[-.001,1.627],[.006,1.629]],.003,ink,.0018,.0034);
   stroke([[-.030,1.601],[-.014,1.595],[.003,1.591],[.024,1.596]],.004,ink,.0017,.0034);
   blob(.001,1.578,.013,.0058,pink,.0043,.0034,.51);stroke([[-.012,1.579],[.004,1.573],[.012,1.577]],.0027,ink);
  }else{
  // Nacre's asymmetry is retained, but the mask has real socket, eyelid,
  // cheek, nasal and lip relief. The almond surface has a curved section,
  // not a flat iris/decal or a smile drawn across the skin.
  function almond(cx,cy,rx,ry,c,offset,depth,tilt=0,rough=.44){
   const rows=detail?5:3,cols=detail?13:7,grid=[];
   for(let j=0;j<=rows;j++){const v=2*j/rows-1,row=[];for(let i=0;i<=cols;i++){
    const u=-.999+1.998*i/cols,h=Math.sqrt(Math.max(0,1-u*u)),x=cx+rx*u,y=cy+tilt*u+v*ry*h,z=surface(x,y)+offset+depth*h*Math.sqrt(Math.max(0,1-v*v));
    const n0=normal(x,y),n=unit([n0[0]+u*depth/Math.max(.001,rx),n0[1]+v*depth/Math.max(.001,ry),n0[2]]);
    row.push(vert([x,y,z],n,c,0,rough));
   }grid.push(row);}
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
  }
  for(const s of [-1,1]){
   const x=s*.036,y=s<0?1.677:1.685,w=s<0?.024:.021,h=s<0?.0069:.0060,tilt=s*.0024;
   // Upper liner is deliberately heavier on the left as in the original.
   almond(x,y,w,h+.003,ink,.003,.0015,tilt,.59);
   almond(x,y,w-.003,h,[224,220,204],.005,.0032,tilt,.32);
   blob(x-.002,y-.0007,.0053,.0051,[84,55,43],.0093,.0074,.34);
   blob(x-.002,y-.0007,.0025,.0030,ink,.011,.0097,.28);
   if(detail)blob(x-.0033,y+.0015,.0011,.0011,[245,236,215],.0116,.011,.25);
   stroke(curve(t=>[x+w*(2*t-1),y+tilt*(2*t-1)+(h+.002)*Math.sin(Math.PI*t)],detail?11:6),s<0?.0037:.0026,ink,.0021,.008);
   stroke(curve(t=>[x+w*.91*(2*t-1),y+tilt*(2*t-1)-h*.87*Math.sin(Math.PI*t)],detail?9:5),.0015,[119,82,71],.0011,.0062);
   stroke(curve(t=>[x+w*(2*t-1),y+.022+.006*Math.sin(Math.PI*t)+s*.002*(2*t-1)],detail?9:5),.0034,ink,.0012,.0034);
   if(detail)for(let k=0;k<3;k++){const a=s*(w-.004-k*.003);stroke([[x+a,y+.004],[x+a+s*.002,y+.009]],.0012,ink,.001,.008);}
  }
  // Anatomical nostrils and a small source-derived dark trace on the bridge.
  blob(-.009,1.629,.0042,.0027,[73,40,39],.0042,.003,.58);
  blob(.010,1.629,.0038,.0023,[91,54,46],.0042,.003,.62);
  stroke([[-.007,1.659],[-.009,1.648],[-.006,1.641]],.0018,softInk,.0012,.0034);
  // Raised upper and lower lip volumes, dark centre line and rose highlight.
  almond(-.004,1.596,.026,.0046,[111,54,64],.0032,.0044,-.002,.53);
  almond(-.002,1.586,.020,.0069,[171,89,113],.0035,.0058,-.0017,.45);
  stroke(curve(t=>[-.029+.052*t,1.594-.003*Math.sin(Math.PI*t)-.003*t],detail?11:6),.0019,ink,.0013,.008);
  stroke([[-.011,1.583],[-.003,1.582],[.005,1.583]],.0016,pink,.0013,.009);
  // Small asymmetric painted chin mark from the source, not a second mouth.
  stroke([[-.005,1.570],[.002,1.568],[.008,1.569]],.0016,softInk,.001,.0035);
  }
  stroke([[-.057,1.745],[-.067,1.716],[-.069,1.682],[-.059,1.651],[-.05,1.626]],.004,red,.0015,.0033);
  stroke([[-.013,1.744],[-.025,1.733],[-.032,1.728]],.0037,ink);
  stroke([[.031,1.744],[.047,1.735],[.052,1.722]],.004,ink);
  // Uneven black outer contours and a rose-red streak/small geometric brow
  // motif follow the original drawing, complementing the existing long braids.
  if(detail){stroke([[-.071,1.724],[-.077,1.697],[-.073,1.677],[-.065,1.651],[-.058,1.630],[-.043,1.601],[-.030,1.580]],.0048,ink,.0012,.0034);
  stroke([[.068,1.699],[.069,1.676],[.060,1.649],[.048,1.627],[.030,1.596],[.018,1.575]],.0040,ink,.0012,.0034);
  }else{stroke([[-.060,1.715],[-.065,1.682],[-.059,1.652],[-.051,1.624],[-.030,1.579]],.0055,ink,.0017,.0034);stroke([[.059,1.694],[.060,1.659],[.049,1.628],[.033,1.601],[.018,1.571]],.0048,ink,.0015,.0034);}
  for(const [x,y,c] of [[-.038,1.754,red],[-.047,1.739,gold],[-.050,1.724,red],[.056,1.738,ink],[.051,1.724,ink]])stroke([[x-.003,y+.005],[x+.003,y-.004]],.0024,c,.001,.004);
  // The original crown wings are flat gold polygons. Use their measured
  // vertices, add dark enamel border, layered bevel and rose/gold facets.
  // Thickness is 4–9 mm in world coordinates, not another picture.
  for(const sign of [-1,1]){
   const wing=[[0,1.765,.142],[sign*.060,1.812,.120],[sign*.100,1.820,.076],[sign*.089,1.746,.094]];
   const ctr=[sign*.060,1.783,.109],rings=[];
   for(const [scale,offset,c,metal] of [[1,.003,ink,.12],[.90,.006,gold,.75],[.79,.009,ink,.2]]){
    rings.push(wing.map(q=>{const a=q.map((v,k)=>ctr[k]+(v-ctr[k])*scale);a[2]+=offset;return vert(a,unit([sign*.38,.10,1]),c,metal,.38)}));
   }
   for(let j=0;j<rings.length-1;j++)for(let i=0;i<4;i++){const k=(i+1)%4;quad(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]);}
   const inner=wing.map(q=>{const a=q.map((v,k)=>ctr[k]+(v-ctr[k])*.75);a[2]+=.012;return a;});
   for(let i=0;i<4;i++){const j=(i+1)%4,c=(i===1||i===2&&sign<0)?goldBright:[177,87,108],n=unit([sign*.35,(i-1.5)*.11,1]),a=vert(inner[i],n,c,.54,.35),b=vert(inner[j],n,c,.54,.35),k=vert([ctr[0],ctr[1],ctr[2]+.019],n,c,.54,.32);tri(a,b,k);}
  }
  // Gold forehead diamond: raised four-faceted setting with dark rim.
  const cx=.016,cy=1.765,dx=.023,dy=.028;
  const outline=[[cx,cy+dy],[cx+dx,cy],[cx,cy-dy],[cx-dx,cy]];
  const outer=outline.map(([x,y])=>vert([x,y,surface(x,y)+.006],normal(x,y),ink,.1,.49));
  const inner=outline.map(([x,y])=>{x=cx+(x-cx)*.74;y=cy+(y-cy)*.73;return vert([x,y,surface(x,y)+.010],normal(x,y),gold,.74,.36)});
  const apex=vert([cx,cy,surface(cx,cy)+.025],[0,0,1],goldBright,.81,.29);
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(outer[i],outer[j],inner[j],inner[i]);tri(inner[i],inner[j],apex)}
 }
 return {points,indices};
}
function encode(points){const out=new Uint8Array(points.length*28),v=new DataView(out.buffer);for(let i=0;i<points.length;i++){const {pos,n,c,metal,rough}=points[i],o=i*28;for(let k=0;k<3;k++){v.setInt16(o+k*2,Math.round(pos[k]*8192),true);v.setInt8(o+6+k,Math.round(clamp(n[k],-1,1)*127));out[o+14+k]=Math.round(clamp(c[k],0,255));}out[o+18]=5;out[o+22]=255;out[o+26]=Math.round(metal*255);out[o+27]=Math.round(rough*255);}return out}
export function sculptGenesisLot1Face(id,lod,detail){
 const p=profiles[id];if(!p)throw Error('Genesis lot1 profile');const src=lod.vertex,index=lod.index,n=src.byteLength/28,keep=[],face=[],v=new DataView(src.buffer,src.byteOffset,src.byteLength);
 const oldEye=j=>{const o=j*28,x=v.getInt16(o,true)/8192,y=v.getInt16(o+2,true)/8192,z=v.getInt16(o+4,true)/8192,c=(src[o+14]<<16)|(src[o+15]<<8)|src[o+16];return src[o+18]===5&&Math.abs(x)<.065&&y>1.63&&y<1.712&&z>.108&&z<.183&&(id===37?[0x261d1f,0x1d1618].includes(c):id===136?[0x261d1f].includes(c):[0xe6e3db,0x5b4433,0x261d1f].includes(c))};
 for(let i=0;i<index.length;i+=3){const ids=[index[i],index[i+1],index[i+2]],uses=ids.map(j=>src[j*28+17]===255);if(uses.some(Boolean)){if(!uses.every(Boolean))throw Error(p.name+' mixed portrait triangle');for(const j of ids){const x=v.getInt16(j*28,true)/8192,y=v.getInt16(j*28+2,true)/8192,z=v.getInt16(j*28+4,true)/8192;if(Math.abs(x)>.113||y<1.50||y>1.83||z<.045||z>.21)throw Error(p.name+' portrait bounds');}face.push(...ids)}else if(!ids.every(oldEye))keep.push(...ids)}
 if(face.length<1000)throw Error(p.name+' portrait missing');
 const next=sculpture(id,detail),encoded=encode(next.points),vertex=new Uint8Array(src.length+encoded.length);vertex.set(src);vertex.set(encoded,src.length);
 const count=keep.length+next.indices.length;if(count>(detail?105000:36000)||vertex.byteLength>1200000||n+next.points.length>=65536)throw Error(p.name+' sculpt LOD budget');
 const indices=new Uint16Array(count);indices.set(keep);for(let i=0;i<next.indices.length;i++)indices[keep.length+i]=n+next.indices[i];return {vertex,index:indices,count};
}
