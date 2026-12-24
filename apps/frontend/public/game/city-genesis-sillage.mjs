// Sillage XA-0095, hand-sculpted interpretation of Nelson Tuduri's original.
// This replaces only the UV-projected front face; the original painted portrait,
// authored costume, headpiece, skeleton, animations and provenance stay untouched.
// All geometry is in the existing GLB bind coordinates and uses the head joint.
export const SILLAGE_HEAD_JOINT=5;
export const SILLAGE_REFERENCE_SHA='a4bfeea56c17917ad303bf5fff8bd4c13f59fd61b42351c082cb1499e22e3b5c';
// A new artwork or revised bind mesh is not silently overridden by this pilot.
export function isSillageSculptSource(meta){return meta?.id===95&&meta.original_sha256===SILLAGE_REFERENCE_SHA&&meta.lods?.near?.source_sha256==='80e87023562eac5d0d636399923a0d65b5cec10e5c3fe42445a91e321f5f6edb'&&meta.lods?.far?.source_sha256==='6ea164107a4c63fed4d737a70b73ddea2856f73742f374e3c7b357724e5bfa9e';}

const YC=1.662, RY=.137, XMAX=.095, BASE=.055, RX=.135;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const gauss=(v,m,r)=>Math.exp(-(((v-m)/r)**2));
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
function width(y){const t=clamp((y-YC)/RY,-1,1);return XMAX*Math.sqrt(Math.max(0,1-t*t))*(.91+.13*t+.07*gauss(t,.02,.56));}
function relief(x,y){
 // nasal bridge/tip, brows, cheeks, recessed orbits, and rounded chin.
 return .014*gauss(x,0,.016)*gauss(y,1.686,.031)+.023*gauss(x,0,.019)*gauss(y,1.636,.017)
 +.011*gauss(Math.abs(x),.054,.024)*gauss(y,1.645,.027)
 -.010*gauss(Math.abs(x),.038,.022)*gauss(y,1.667,.015)
 +.006*gauss(Math.abs(x),.037,.030)*gauss(y,1.691,.016)
 +.007*gauss(x,0,.040)*gauss(y,1.573,.018);
}
function front(x,y){const t=clamp((y-YC)/RY,-1,1),w=Math.max(.001,width(y));const side=Math.sqrt(Math.max(0,1-clamp(x/w,-1,1)**2));return BASE+RX*Math.sqrt(Math.max(0,1-t*t))*side+relief(x,y)*side;}
function skinNormal(x,y){const d=.0004;return unit([-(front(x+d,y)-front(x-d,y))/(2*d),-(front(x,y+d)-front(x,y-d))/(2*d),1]);}
function skinColor(x,y){
 const pale=[231,224,210],ochre=[207,184,158],blush=[195,145,143];
 const tone=.23*gauss(Math.abs(x),.078,.025)+.12*gauss(y,1.55,.03);
 return mix(mix(pale,ochre,tone),blush,.19*gauss(Math.abs(x),.052,.028)*gauss(y,1.64,.025));
}
const ink=[30,25,30],charcoal=[65,49,49],ivory=[238,233,218],magenta=[156,36,99],rose=[191,65,123],gold=[181,131,42],cyan=[33,136,157],lip=[105,47,60];
function mesh(detail){
 const points=[],indices=[];const vertex=(p,n,c,metal=0,rough=.52)=>{const index=points.length;points.push({p,n:unit(n),c,metal,rough});return index};
 const tri=(a,b,c)=>{if(a!==b&&b!==c&&c!==a)indices.push(a,b,c)};
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 // A closed front patch with progressively finer curvature around the eye sockets.
 const rows=detail?27:16,cols=detail?32:20,grid=[];
 for(let j=0;j<=rows;j++){
  const a=-Math.PI/2+.025+(Math.PI-.05)*j/rows,y=YC+RY*Math.sin(a),w=width(y),row=[];
  for(let i=0;i<=cols;i++){
   const b=-Math.PI/2+.004+(Math.PI-.008)*i/cols,x=w*Math.sin(b),z=front(x,y),n=skinNormal(x,y);
   row.push(vertex([x,y,z],n,skinColor(x,y),0,.55));
  }grid.push(row);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
 // Low profile round relief strokes follow the actual new anatomical surface.
 // Rounded cross sections add a highlight and a physical edge, not a 2D decal.
 function stroke(path,w,c,depth=.0012,metal=0,rough=.65){
  const corners=detail?5:3,start=points.length;
  for(let j=0;j<path.length;j++){
   const p=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],d=unit([b[0]-a[0],b[1]-a[1]]),n=[-d[1],d[0]],half=w*(.78+.22*Math.sin(Math.PI*j/(path.length-1)));
   for(let i=0;i<corners;i++){const t=-1+2*i/(corners-1),x=p[0]+n[0]*half*t,y=p[1]+n[1]*half*t,z=front(x,y)+.0007+depth*Math.sqrt(Math.max(0,1-t*t));vertex([x,y,z],skinNormal(x,y),c,metal,rough);}
  }
  for(let j=0;j<path.length-1;j++)for(let i=0;i<corners-1;i++){const a=start+j*corners+i,b=a+corners;quad(a,a+1,b+1,b)}
 }
 function arc(fn,count){return Array.from({length:count},(_,i)=>fn(i/(count-1)))}
 function blob(cx,cy,rx,ry,c,depth=.0016,rough=.55){
  const center=vertex([cx,cy,front(cx,cy)+depth],skinNormal(cx,cy),c,0,rough),n=detail?18:12;const rim=[];
  for(let i=0;i<n;i++){const a=2*Math.PI*i/n,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);rim.push(vertex([x,y,front(x,y)+.0005],skinNormal(x,y),c,0,rough));}
  for(let i=0;i<n;i++)tri(center,rim[i],rim[(i+1)%n]);
 }
 // Sillage's dark almond eyes and violet/magenta eyelids, sculpted individually.
 for(const side of [-1,1]){
  const cx=side*.040,cy=1.665,rx=.027;
  blob(cx,cy,rx,.0078,ink,.0026,.43);
  blob(cx,cy-.0028,.021,.0035,ivory,.0038,.31);
  blob(cx+side*.001,cy-.0028,.0068,.0042,[74,61,55],.0052,.3);
  blob(cx+side*.001,cy-.0025,.0031,.0032,ink,.006,.28);
  // Saturated eyelid is raised on the upper lid, echoing the original drawing.
  stroke(arc(t=>[cx+rx*(2*t-1),cy+.004+.007*Math.sin(Math.PI*t)],detail?9:6),.0037,magenta,.0029,0,.43);
  stroke(arc(t=>[cx+.023*(2*t-1),cy+.008+.004*Math.sin(Math.PI*t)],detail?7:5),.0014,rose,.0020,0,.5);
  stroke(arc(t=>[cx+rx*(2*t-1),cy-.003-.004*Math.sin(Math.PI*t)],detail?8:5),.0016,ink,.0016,0,.5);
  stroke([[cx-side*.024,1.687],[cx-side*.010,1.692],[cx+side*.006,1.695],[cx+side*.023,1.688]],.0026,ink,.0012);
 }
 // The source has a much darker, irregular area on its left cheek. A layered
 // raised polygon follows those hand-drawn boundaries rather than a texture mask.
 function paintedPatch(outline,c){
  const cx=outline.reduce((v,p)=>v+p[0],0)/outline.length,cy=outline.reduce((v,p)=>v+p[1],0)/outline.length,center=vertex([cx,cy,front(cx,cy)+.0023],skinNormal(cx,cy),c,0,.68),rings=[];
  for(const t of [.34,.68,1]){const ring=[];for(const p of outline){const x=cx+(p[0]-cx)*t,y=cy+(p[1]-cy)*t;ring.push(vertex([x,y,front(x,y)+.0012+.0011*(1-t)],skinNormal(x,y),c,0,.68));}rings.push(ring)}
  for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;tri(center,rings[0][i],rings[0][j]);for(let k=0;k<2;k++)quad(rings[k][i],rings[k+1][i],rings[k+1][j],rings[k][j]);}
 }
 paintedPatch([[-.068,1.653],[-.056,1.657],[-.045,1.649],[-.048,1.639],[-.038,1.631],[-.047,1.620],[-.064,1.622],[-.061,1.633],[-.073,1.640]],ink);
 paintedPatch([[-.048,1.616],[-.038,1.612],[-.029,1.607],[-.037,1.596],[-.049,1.600],[-.052,1.609]],charcoal);
 stroke([[-.059,1.650],[-.055,1.642],[-.061,1.635]],.0012,[173,159,141],.0025,0,.7);
 stroke([[.038,1.649],[.041,1.636],[.045,1.626]],.0015,[160,74,59],.0012);
 stroke([[.050,1.640],[.054,1.629],[.055,1.621]],.0011,[183,97,76],.0011);
 // Painted relief pattern follows the reference: black zigzag crown above eyes,
 // rib of black ink at the bridge, asymmetric left cheek and restrained gold/cyan.
 stroke([[-.046,1.745],[-.030,1.751],[-.017,1.737],[-.001,1.744],[.014,1.733],[.027,1.749],[.044,1.741]],.0028,ink,.0016);
 stroke([[-.036,1.768],[-.022,1.760],[-.008,1.770],[.008,1.758],[.025,1.764]],.0021,charcoal,.0011);
 stroke([[-.063,1.709],[-.058,1.688],[-.068,1.666],[-.050,1.649],[-.060,1.627],[-.043,1.607],[-.052,1.589]],.0033,ink,.0014);
 stroke([[-.049,1.640],[-.038,1.629],[-.049,1.613],[-.035,1.595]],.0026,ink,.0011);
 stroke([[.070,1.709],[.066,1.686],[.076,1.663],[.066,1.641],[.057,1.620]],.0021,gold,.0011,.36,.45);
 stroke([[.061,1.726],[.071,1.707],[.080,1.688]],.0018,cyan,.0010,.12,.43);
 // Nostrils and lip contours are discrete geometry sitting on raised features.
 blob(-.014,1.627,.005,.0028,charcoal,.0013,.7);blob(.014,1.627,.005,.0028,charcoal,.0013,.7);
 stroke([[-.028,1.603],[-.011,1.610],[0,1.606],[.012,1.610],[.029,1.601]],.0032,lip,.0023,0,.54);
 stroke([[-.029,1.600],[-.014,1.600],[0,1.598],[.015,1.600],[.028,1.599]],.0018,ink,.0020,0,.6);
 stroke([[-.019,1.593],[0,1.589],[.020,1.593]],.0021,[143,79,80],.0018,0,.54);
 stroke([[-.030,1.565],[-.013,1.556],[.012,1.557],[.031,1.568]],.0028,ink,.0012);
 // Chase the original asymmetric crown in true rounded metal. The existing
 // gold/cyan blades remain; their thin front edges gain volume and embossed ribs.
 function wire(path,r,c,metal=.65,rough=.33){
  const segments=detail?7:4,offset=points.length;
  for(let j=0;j<path.length;j++){
   const p=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],tangent=unit([b[0]-a[0],b[1]-a[1],0]),lateral=[-tangent[1],tangent[0],0],scale=j===0||j===path.length-1?.68:1;
   for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments,n=[lateral[0]*Math.cos(a),lateral[1]*Math.cos(a),Math.sin(a)];vertex(p.map((q,k)=>q+n[k]*r*scale),n,c,metal,rough);}
  }
  for(let j=0;j<path.length-1;j++)for(let i=0;i<segments;i++){const a=offset+j*segments+i,b=offset+j*segments+(i+1)%segments;quad(a,b,b+segments,a+segments);}
 }
 const bronze=[179,125,44],gilt=[223,181,83],teal=[24,111,134];
 wire([[.111,1.750,.026],[.144,1.810,.026],[.177,1.854,.027],[.218,1.907,.019],[.258,1.947,.005]],.0055,gilt);
 wire([[.143,1.798,.027],[.159,1.808,.034],[.172,1.834,.029]],.0033,bronze);
 wire([[.177,1.845,.027],[.193,1.862,.032],[.207,1.889,.025]],.0033,bronze);
 wire([[.214,1.889,.023],[.231,1.906,.028],[.240,1.931,.017]],.0031,bronze);
 wire([[-.110,1.722,.028],[-.148,1.752,.024],[-.188,1.781,.017],[-.231,1.812,.003],[-.246,1.826,-.020]],.0048,teal,.35,.37);
 wire([[-.144,1.758,.022],[-.174,1.762,.029],[-.190,1.783,.016]],.0029,cyan,.31,.4);
 wire([[-.181,1.787,.013],[-.215,1.794,.019],[-.230,1.813,.003]],.0028,cyan,.31,.4);
 return {points,indices};
}
function encode(vertices){
 const out=new Uint8Array(vertices.length*28),view=new DataView(out.buffer);
 for(let i=0;i<vertices.length;i++){const {p,n,c,metal,rough}=vertices[i],o=i*28;
  for(let k=0;k<3;k++){view.setInt16(o+k*2,Math.round(p[k]*8192),true);view.setInt8(o+6+k,Math.round(clamp(n[k],-1,1)*127));out[o+14+k]=Math.round(clamp(c[k],0,255));}
  out[o+17]=0;out[o+18]=SILLAGE_HEAD_JOINT;out[o+22]=255;out[o+26]=Math.round(metal*255);out[o+27]=Math.round(rough*255);
 }
 return out;
}
export function sculptSillageFace(lod,detail){
 // Existing front projection is unambiguous: every textured face primitive uses
 // alpha 255 (all portrait-textured triangles, exclusively on the face). Fail
 // closed on mixed or shifted data rather than altering an unknown future pack.
 const src=lod.vertex,index=lod.index,n=src.byteLength/28,keep=[],face=[];
 const read=new DataView(src.buffer,src.byteOffset,src.byteLength);
 for(let i=0;i<index.length;i+=3){const a=index[i],b=index[i+1],c=index[i+2],ids=[a,b,c],uses=ids.map(j=>src[j*28+17]===255);
  if(uses.some(Boolean)){if(!uses.every(Boolean))throw Error('Sillage mixed portrait triangle');for(const j of ids){const x=read.getInt16(j*28,true)/8192,y=read.getInt16(j*28+2,true)/8192,z=read.getInt16(j*28+4,true)/8192;if(Math.abs(x)>.105||y<1.50||y>1.82||z<.045||z>.21)throw Error('Sillage portrait bounds');}face.push(a,b,c);}
  else keep.push(a,b,c);
 }
 if(face.length<1000)throw Error('Sillage portrait missing');
 const next=mesh(detail),encoded=encode(next.points),vertices=new Uint8Array(src.length+encoded.length);vertices.set(src);vertices.set(encoded,src.length);
 const count=keep.length+next.indices.length;if(count>(detail?105000:36000)||vertices.byteLength>1200000||n+next.points.length>=65536)throw Error('Sillage sculpt LOD budget');
 const indices=new Uint16Array(count);indices.set(keep);for(let i=0;i<next.indices.length;i++)indices[keep.length+i]=n+next.indices[i];
 return {vertex:vertices,index:indices,count};
}
