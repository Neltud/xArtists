// Source-bound head sculptures for the artist's authorized Solstice and Sillon.
// The rear hair/costume and 20-joint animation are carried unchanged from their packs.
const source=Object.freeze({
 3:['8a8e0dfc63973885849636c60ebe47b28d86c7812746b60319591715501741a0','ca111f51cdf00b1d4be9a0eff5b8acf469b21805bbe5573b34e55e9ecee0427c','0dcaa296fbb5bcfccba1b9c7975edbea729ddc218b4a18604cfcef7b775901a4'],
 4:['c6d24c006fd0fac8faeed86d2de939b9c9326b7e4ce75bef88ed11aa43c27eb5','4bb8739978b5fc7d1aca27579844db8716624a009101bf04f9369b34b627c4fe','2effb982d111b3106c808589b029f0d95fb364b38b8d52df10fbff750f5aa313']
});
export const isStreetSculptSource=m=>!!source[m?.id]&&m.original_sha256===source[m.id][0]&&m.lods?.near?.source_sha256===source[m.id][1]&&m.lods?.far?.source_sha256===source[m.id][2];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),g=(v,m,r)=>Math.exp(-(((v-m)/r)**2)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t,0,1)),unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},curve=(f,n)=>Array.from({length:n},(_,i)=>f(i/(n-1)));
const ink=[27,24,24],white=[244,236,215],rust=[193,64,28],gold=[241,202,97],peach=[222,151,134];
function tools(detail,form){
 const points=[],indices=[],vert=(p,n,c,metal=0,rough=.60)=>{const i=points.length;points.push({p,n:unit(n),c,metal,rough});return i},tri=(a,b,c)=>{if(a!==b&&b!==c&&a!==c)indices.push(a,b,c)},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const {center,width,surface,color,low,high}=form;
 const normal=(x,y)=>{const d=.0004;return unit([-(surface(x+d,y)-surface(x-d,y))/(2*d),-(surface(x,y+d)-surface(x,y-d))/(2*d),1])};
 const rows=detail?22:11,cols=detail?28:12,grid=[];
 for(let j=0;j<=rows;j++){const a=-Math.PI/2+.033+(Math.PI-.066)*j/rows,y=(low+high)/2+(high-low)/2*Math.sin(a),w=width(y),r=[];for(let i=0;i<=cols;i++){const b=-Math.PI/2+.003+(Math.PI-.006)*i/cols,x=center(y)+w*Math.sin(b);r.push(vert([x,y,surface(x,y)],normal(x,y),color(x,y)))}grid.push(r)}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
 function stroke(path,w,c,depth=.0015,offset=.003,rough=.60){const sides=detail?4:3,start=points.length;for(let j=0;j<path.length;j++){const [px,py]=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],d=unit([b[0]-a[0],b[1]-a[1]]),n=[-d[1],d[0]],half=w*(.65+.35*Math.sin(Math.PI*j/(path.length-1)));for(let i=0;i<sides;i++){const t=2*i/(sides-1)-1,x=px+n[0]*half*t,y=py+n[1]*half*t;vert([x,y,surface(x,y)+offset+depth*Math.sqrt(Math.max(0,1-t*t))],normal(x,y),c,0,rough)}}for(let j=0;j<path.length-1;j++)for(let i=0;i<sides-1;i++){const a=start+j*sides+i,b=a+sides;quad(a,a+1,b+1,b)}}
 function oval(cx,cy,rx,ry,c,depth=.004,base=.003,rough=.55,tilt=0){const n=detail?18:9,k=vert([cx,cy,surface(cx,cy)+depth],normal(cx,cy),c,0,rough),rim=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n,X=rx*Math.cos(a),Y=ry*Math.sin(a),x=cx+X*Math.cos(tilt)-Y*Math.sin(tilt),y=cy+X*Math.sin(tilt)+Y*Math.cos(tilt);rim.push(vert([x,y,surface(x,y)+base],normal(x,y),c,0,rough))}for(let i=0;i<n;i++)tri(k,rim[i],rim[(i+1)%n]);}
 return {points,indices,stroke,oval};
}
function solstice(detail){
 // A broad, nearly circular white mask, accented asymmetrically by ink and
 // fiery pigment. The radial headpiece retains its existing 360-degree mass.
 const yc=1.664,ry=.136,rx=.097,center=y=>-.002+g(y,1.58,.04)*.004;
 const width=y=>{const t=clamp((y-yc)/ry,-1,1);return rx*Math.sqrt(Math.max(0,1-t*t))*(1+.06*g(t,-.28,.4)-.13*g(t,-.77,.24))};
 function surface(x,y){const t=clamp((y-yc)/ry,-1,1),u=x-center(y),s=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.0005,width(y)),-1,1)**2));return .055+s*(.117*Math.sqrt(Math.max(0,1-t*t))+.021*g(u,.001,.019)*g(y,1.645,.03)+.021*g(u,0,.026)*g(y,1.627,.018)+.013*g(Math.abs(u),.05,.03)*g(y,1.638,.033)-.012*g(Math.abs(u),.042,.022)*g(y,1.676,.017)+.019*g(u,0,.035)*g(y,1.55,.02)+.010*g(u,0,.03)*g(y,1.596,.014));}
 function color(x,y){const u=x-center(y),t=(y-yc)/ry,e=Math.abs(u)/Math.max(.0005,width(y));let c=mix(white,[255,249,230],.62);c=mix(c,peach,.32*g(u,-.033,.026)*g(y,1.68,.083));c=mix(c,rust,.55*g(u,-.077,.026)*g(y,1.68,.05)+.26*g(u,.078,.02)*g(y,1.70,.03));c=mix(c,ink,clamp((e-.74)*4,0,1)*(.8+.18*g(t,-.45,.3)));return c}
 const m=tools(detail,{center,width,surface,color,low:yc-ry,high:yc+ry}),{stroke,oval}=m;
 // Asymmetric heavy left brow and right arc, dark pupil and light aperture.
 for(const [x,y,w,sign] of [[-.040,1.680,.021,-1],[.041,1.681,.023,1]]){
  oval(x,y,w,.012,ink,.006,.003,.6,sign*.08);oval(x+.001,y+.001,w*.53,.0044,white,.009,.006,.58);oval(x+.002,y,.0084,.0087,ink,.012,.008,.42);oval(x-.001,y+.004,.0015,.0021,gold,.013,.011,.42);
  stroke(curve(t=>[x-w*1.12+2*w*1.12*t,y+.013+.015*Math.sin(Math.PI*t)+sign*.003*t],detail?8:4),sign<0?.008:.006,ink,.003,.005);
 }
 stroke([[-.070,1.691],[-.059,1.673],[-.060,1.650],[-.075,1.631],[-.083,1.623]],.0095,ink,.0025,.004);
 stroke([[-.068,1.720],[-.075,1.699],[-.073,1.674]],.006,rust,.002,.004);
 oval(-.015,1.624,.010,.004,ink,.007,.004,.55,-.15);oval(.015,1.625,.008,.004,ink,.007,.004,.55,.09);
 stroke([[-.028,1.624],[-.013,1.617],[.001,1.618],[.019,1.624]],.005,ink,.002,.006);
 stroke([[-.034,1.599],[-.015,1.602],[-.005,1.597],[.011,1.601],[.034,1.598]],.0055,ink,.003,.004);
 oval(.003,1.586,.022,.006,ink,.007,.0045,.58);
 // Left ceramic rim and right warm rim trace the original white/orange coif.
 stroke([[-.080,1.723],[-.061,1.755],[-.033,1.777],[-.008,1.788],[.026,1.781],[.054,1.762],[.077,1.730]],.007,ink,.003,.004);
 if(detail){for(const [x,y] of [[-.031,1.754],[-.018,1.77],[-.046,1.715],[-.030,1.65],[-.027,1.614],[-.049,1.580],[.048,1.561]])oval(x,y,.0024,.004,peach,.004,.002,.8,.25)}
 return m;
}
function sillon(detail){
 // A long, more angular jaw and visibly unequal cheeks; black/copper
 // vertically swept coiffure and the source's narrow horizontal mouth.
 const yc=1.666,ry=.138,rx=.104,center=y=>.004+.005*g(y,1.60,.045)-.006*g(y,1.775,.04);
 const width=y=>{const t=clamp((y-yc)/ry,-1,1);return rx*Math.sqrt(Math.max(0,1-t*t))*(1+.10*g(t,-.42,.34)-.18*g(t,-.76,.18)-.04*g(t,.55,.42))};
 function surface(x,y){const t=clamp((y-yc)/ry,-1,1),u=x-center(y),s=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.0005,width(y)),-1,1)**2));return .055+s*(.114*Math.sqrt(Math.max(0,1-t*t))+.033*g(u,.004,.016)*g(y,1.648,.035)+.022*g(u,.007,.02)*g(y,1.625,.02)+.019*g(u,-.047,.031)*g(y,1.63,.045)+.008*g(u,.055,.033)*g(y,1.64,.038)-.012*g(Math.abs(u),.044,.02)*g(y,1.678,.014)+.026*g(u,.004,.041)*g(y,1.555,.019)+.009*g(u,0,.036)*g(y,1.594,.012)-.007*g(u,0,.02)*g(y,1.609,.009));}
 function color(x,y){const u=x-center(y),t=(y-yc)/ry,e=Math.abs(u)/Math.max(.0005,width(y));let c=mix([247,236,225],[255,251,241],.40);c=mix(c,[198,173,153],.72*g(u,-.047,.033)*g(y,1.645,.06)+.48*g(u,-.022,.052)*g(y,1.754,.029));c=mix(c,peach,.55*g(u,-.022,.032)*g(y,1.60,.04)+.35*g(u,.043,.039)*g(y,1.625,.04));c=mix(c,ink,clamp((e-.73)*4,0,1)*(.8+.18*g(t,-.45,.3)));return c;}
 const m=tools(detail,{center,width,surface,color,low:yc-ry,high:yc+ry}),{stroke,oval}=m;
 for(const [x,y,w,tilt] of [[-.036,1.679,.016,-.16],[.047,1.677,.022,.14]]){
  oval(x,y,w,.010,ink,.006,.003,.6,tilt);oval(x+.001,y+.001,w*.52,.004,white,.009,.006,.58);oval(x+.001,y,.0072,.008,ink,.012,.008,.43);
  stroke(curve(t=>[x-w*1.15+2*w*1.15*t,y+.016+.010*Math.sin(Math.PI*t)+tilt*.018*(t-.5)],detail?7:4),x<0?.0069:.005,ink,.002,.004);
 }
 stroke([[.029,1.692],[.045,1.701],[.063,1.697],[.072,1.686]],.006,rust,.002,.005);
 stroke([[-.054,1.687],[-.047,1.669],[-.055,1.651]],.008,ink,.003,.004);
 oval(-.010,1.626,.009,.004,ink,.007,.004,.55,-.18);oval(.019,1.626,.010,.0044,ink,.007,.004,.55,.15);
 stroke([[-.026,1.630],[-.020,1.620],[.007,1.617],[.028,1.624]],.005,ink,.002,.004);
 stroke([[-.037,1.596],[-.018,1.598],[.003,1.596],[.024,1.600],[.035,1.596]],.0048,ink,.0028,.004);
 oval(.001,1.583,.023,.0058,ink,.007,.0045,.58,-.06);
 stroke([[-.087,1.696],[-.074,1.728],[-.049,1.758],[-.024,1.778],[.001,1.787],[.029,1.775],[.057,1.754],[.081,1.723],[.093,1.690]],.009,ink,.004,.005);
 // Unlike Solstice's circular rim, a diagonal striated hairline turns down
 // toward the two temples, retaining the existing swept rear hair volume.
 for(const [x,y] of [[-.067,1.743],[-.049,1.760],[-.028,1.778],[.044,1.764],[.066,1.745],[.082,1.721]])stroke([[x-.012,y+.013],[x,y],[x+(x<0?-.008:.008),y-.017]],detail?.0044:.0033,rust,.003,.008);
 if(detail){for(const [x,y] of [[-.043,1.755],[-.029,1.741],[-.016,1.761],[-.053,1.649],[-.041,1.607],[.038,1.646],[.054,1.611]])oval(x,y,.003,.0041,[211,167,151],.004,.002,.78,-.3)}
 return m;
}
const oldEyes={3:new Set([0xe8e2d4,0x1b2129,0x57371d]),4:new Set([0xe6e3db,0x261d1f,0x6a3b2a])};
export function sculptStreetHead(id,lod,detail){
 const {vertex:src,index}=lod,n=src.length/28,old=new DataView(src.buffer,src.byteOffset,src.byteLength),kept=[];
 if(!source[id])throw Error('Unknown street sculpt');
 const eye=i=>{const o=28*i,c=(src[o+14]<<16)|(src[o+15]<<8)|src[o+16];return src[o+18]===5&&oldEyes[id].has(c)&&old.getInt16(o+2,true)/8192>1.63&&old.getInt16(o+4,true)/8192>.10};
 for(let k=0;k<index.length;k+=3){const t=[index[k],index[k+1],index[k+2]];if(t.some(i=>src[i*28+17]>0)||t.every(eye))continue;kept.push(...t)}
 const {points,indices}=id===3?solstice(detail):sillon(detail),bytes=new Uint8Array(src.length+points.length*28),out=new DataView(bytes.buffer);bytes.set(src);
 for(const [i,p] of points.entries()){const o=src.length+i*28;for(let k=0;k<3;k++){out.setInt16(o+2*k,Math.round(p.p[k]*8192),true);out.setInt8(o+6+k,Math.round(clamp(p.n[k],-1,1)*127));bytes[o+14+k]=clamp(Math.round(p.c[k]),0,255)}bytes[o+18]=5;bytes[o+22]=255;bytes[o+26]=Math.round(p.metal*255);bytes[o+27]=Math.round(p.rough*255)}
 const count=kept.length+indices.length;if(count>(detail?105000:36000)||count>lod.count||bytes.length>1200000||bytes.length/28>=65536)throw Error('Street sculpt LOD budget '+[id,count/3,bytes.length].join('/'));
 const outIndex=new Uint16Array(count);outIndex.set(kept);outIndex.set(indices.map(i=>n+i),kept.length);return {vertex:bytes,index:outIndex,count};
}
