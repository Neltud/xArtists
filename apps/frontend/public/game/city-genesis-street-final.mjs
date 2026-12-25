// Three individually interpreted original portraits: Fréquence, Tresse, Onde.
// Rear hair, full costume, skinning and clips retained from the exact authored packs.
const source=Object.freeze({
 6:['856c5b40f1176b2fe6fd903e11fe063b128dae7b10565b05644b2cb9ef2aa7ba','b46916fc63fafc42c8965663d2e6ed116dc8581d489f4106fcbcd3196706ef96','fc55bf24c8b2e6d8176328bef8646967d46f9edc114320c0f9ff0721b67919b3'],
 7:['0a69c83bcd1ff2712e2de78231e32f90c49a24aed792c36f31f44c9dbb2dc582','37b964b3642404e92edebd349c42626366dca64366db7c5f480825231b8e0356','5f5f9e0d1452e9e5945b6299f5f03cd6ea1d4d8b70ffe4442509645a7be20b6a'],
 9:['5ac907423f57a6218a34ff0b0cba30e0d3d7f7fab8daf5ee77cac370129316ea','23212dff1d156eab3a4519deb4772d20917182e020876681801a2612d1818976','2ad128ecb297b85c00fb93388ae1876e7150624144522466f0c3241e2ee6ee80']
});
export const isStreetFinalSource=m=>!!source[m?.id]&&m.original_sha256===source[m.id][0]&&m.lods?.near?.source_sha256===source[m.id][1]&&m.lods?.far?.source_sha256===source[m.id][2];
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
function frequence(detail){
 // Broad, bulbous cheeks, rounded nose and dotted lower mask, matching the
 // artist's original circular ear ornaments and spotted ivory headdress.
 const yc=1.661,ry=.133,rx=.092,center=y=>-.002-.002*g(y,1.56,.04);
 const width=y=>{const t=clamp((y-yc)/ry,-1,1);return rx*Math.sqrt(Math.max(0,1-t*t))*(1+.09*g(t,-.28,.45)-.12*g(t,-.80,.25))};
 function surface(x,y){const t=clamp((y-yc)/ry,-1,1),u=x-center(y),s=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.0005,width(y)),-1,1)**2));return .055+s*(.109*Math.sqrt(Math.max(0,1-t*t))+.012*g(u,-.003,.020)*g(y,1.65,.034)+.023*g(u,-.003,.027)*g(y,1.625,.018)+.019*g(Math.abs(u),.051,.032)*g(y,1.631,.044)-.011*g(Math.abs(u),.04,.025)*g(y,1.669,.016)+.038*g(u,-.004,.037)*g(y,1.560,.024)+.020*g(u,0,.034)*g(y,1.598,.010)+.024*g(u,0,.029)*g(y,1.582,.009)-.003*g(u,0,.023)*g(y,1.609,.008));}
 function color(x,y){const u=x-center(y),t=(y-yc)/ry,e=Math.abs(u)/Math.max(.0005,width(y));let c=mix(white,[254,250,242],.64);c=mix(c,peach,.53*g(u,-.041,.033)*g(y,1.586,.039)+.18*g(u,.054,.03)*g(y,1.631,.045));c=mix(c,rust,.28*g(u,-.074,.020)*g(y,1.605,.039)+.14*g(u,.079,.023)*g(y,1.691,.04));return mix(c,ink,clamp((e-.76)*4,0,1)*(.78+.18*g(t,-.6,.24)));}
 const m=tools(detail,{center,width,surface,color,low:yc-ry,high:yc+ry}),{stroke,oval}=m;
 // Two dark arched brows; right lifted arc, left short angular thick brow.
 for(const [x,y,w,tilt] of [[-.037,1.669,.024,-.12],[.037,1.673,.025,.13]]){
  oval(x,y,w,.012,ink,.006,.003,.55,tilt);oval(x+.001,y+.001,w*.53,.0048,white,.009,.006,.58,tilt);oval(x+.001,y-.003,.009,.011,ink,.012,.008,.38);
  stroke(curve(t=>[x-w*1.12+2*w*1.12*t,y+.014+.010*Math.sin(Math.PI*t)+tilt*.020*(t-.5)],detail?7:4),x<0?.0066:.006,ink,.0026,.004);
 }
 stroke([[-.025,1.630],[-.016,1.623],[-.002,1.620],[.018,1.622],[.027,1.629]],.0062,ink,.003,.005);
 oval(-.015,1.622,.011,.0054,ink,.007,.004,.58,-.2);oval(.015,1.623,.010,.005,ink,.007,.004,.58,.2);
 stroke([[-.033,1.596],[-.012,1.600],[-.002,1.597],[.013,1.600],[.033,1.596]],.0061,ink,.0028,.004);
 oval(-.004,1.582,.022,.0069,ink,.007,.004,.56);
 // Expressive dots, not a copied raster; three larger ink marks on each
 // lower cheek and chin punctuate the source's copper/peach brushwork.
 for(const [x,y,w,c] of [[-.062,1.598,.0052,ink],[-.050,1.579,.0046,ink],[-.034,1.563,.0048,ink],[.065,1.627,.0049,ink],[.052,1.602,.0051,ink],[.034,1.570,.0048,ink],[.008,1.561,.005,ink],[-.059,1.609,.004,rust]])oval(x,y,w,w*.75,c,.0045,.0029,.74,.3);
 stroke([[-.074,1.712],[-.050,1.741],[-.022,1.762],[.004,1.767],[.033,1.757],[.059,1.736],[.074,1.711]],.008,ink,.003,.004);
 if(detail)for(const [x,y] of [[-.055,1.612],[-.039,1.590],[-.020,1.572],[.055,1.642],[.046,1.588]])oval(x,y,.0028,.004,peach,.004,.002,.82,.4);
 return m;
}
function tresse(detail){
 // Long asymmetric face, sloping hairline and broad white forehead. Golden
 // braid already curves down left shoulder; do not mirror the artwork.
 const yc=1.670,ry=.142,rx=.091,center=y=>.003+.007*g(y,1.595,.049)-.005*g(y,1.785,.028);
 const width=y=>{const t=clamp((y-yc)/ry,-1,1);return rx*Math.sqrt(Math.max(0,1-t*t))*(1-.07*g(t,.40,.38)+.06*g(t,-.38,.35)-.24*g(t,-.77,.25))};
 function surface(x,y){const t=clamp((y-yc)/ry,-1,1),u=x-center(y),s=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.0005,width(y)),-1,1)**2));return .055+s*(.118*Math.sqrt(Math.max(0,1-t*t))+.023*g(u,.007,.014)*g(y,1.653,.039)+.020*g(u,.008,.021)*g(y,1.628,.017)+.009*g(u,-.048,.025)*g(y,1.63,.036)+.016*g(u,.051,.030)*g(y,1.633,.04)-.013*g(Math.abs(u),.04,.022)*g(y,1.682,.015)+.041*g(u,.005,.033)*g(y,1.561,.024)+.022*g(u,.005,.034)*g(y,1.599,.010)+.026*g(u,.005,.029)*g(y,1.581,.009)-.004*g(u,.007,.024)*g(y,1.610,.009));}
 function color(x,y){const u=x-center(y),t=(y-yc)/ry,e=Math.abs(u)/Math.max(.0005,width(y));let c=mix(white,[255,251,245],.72);c=mix(c,peach,.34*g(u,.046,.032)*g(y,1.660,.07)+.45*g(u,.022,.046)*g(y,1.578,.039));c=mix(c,rust,.46*g(u,.069,.027)*g(y,1.676,.038));return mix(c,ink,clamp((e-.72)*4,0,1)*(.76+.22*g(t,-.57,.26)));}
 const m=tools(detail,{center,width,surface,color,low:yc-ry,high:yc+ry}),{stroke,oval}=m;
 oval(-.034,1.679,.022,.011,ink,.007,.003,.57,-.15);oval(-.035,1.680,.012,.005,white,.009,.006,.58);oval(-.035,1.678,.008,.011,ink,.012,.008,.40);
 stroke([[-.058,1.690],[-.047,1.707],[-.032,1.707],[-.011,1.700]],.0078,ink,.003,.004);
 // Right eye partly framed by the dark vertical ink and copper eyebrow.
 oval(.043,1.678,.022,.009,ink,.006,.003,.55,.13);oval(.045,1.678,.012,.0046,white,.009,.006,.58);oval(.045,1.676,.0076,.0095,ink,.011,.008,.40);
 stroke([[.021,1.684],[.033,1.702],[.049,1.704],[.067,1.692],[.075,1.682]],.0078,rust,.003,.006);
 stroke([[.030,1.685],[.024,1.666],[.021,1.649],[.018,1.631],[.005,1.625]],.0057,ink,.0023,.0045);
 oval(.009,1.625,.012,.0048,ink,.007,.004,.56);oval(-.010,1.625,.0035,.0034,ink,.005,.003,.60);
 stroke([[-.024,1.596],[-.005,1.599],[.010,1.596],[.031,1.597]],.0065,ink,.003,.004);
 oval(.008,1.581,.022,.0062,ink,.007,.004,.55,-.03);
 stroke([[-.071,1.728],[-.050,1.760],[-.025,1.785],[.000,1.798],[.027,1.789],[.054,1.766],[.077,1.729]],.008,ink,.004,.004);
 for(const [x,y] of [[-.066,1.723],[-.052,1.748],[-.032,1.773]])stroke([[x-.012,y+.008],[x-.003,y],[x+.010,y-.005]],.0052,gold,.003,.006);
 if(detail)for(const [x,y] of [[.021,1.75],[.043,1.735],[.052,1.713],[.031,1.641],[.043,1.609],[.030,1.578]])stroke([[x-.002,y-.007],[x+.002,y+.005]],.0018,peach,.0015,.0035,.82);
 return m;
}
function onde(detail){
 // A broad flat forehead above a tapering jaw, left black and right copper
 // eyelids, a pronounced right nose L and rose color concentrated below it.
 const yc=1.667,ry=.139,rx=.099,center=y=>-.003+.005*g(y,1.575,.045);
 const width=y=>{const t=clamp((y-yc)/ry,-1,1);return rx*Math.sqrt(Math.max(0,1-t*t))*(1+.13*g(t,.45,.39)-.11*g(t,-.37,.35)-.18*g(t,-.79,.23))};
 function surface(x,y){const t=clamp((y-yc)/ry,-1,1),u=x-center(y),s=Math.sqrt(Math.max(0,1-clamp(u/Math.max(.0005,width(y)),-1,1)**2));return .055+s*(.116*Math.sqrt(Math.max(0,1-t*t))+.020*g(u,.012,.016)*g(y,1.651,.04)+.022*g(u,.008,.024)*g(y,1.626,.018)+.010*g(u,-.052,.030)*g(y,1.641,.043)+.016*g(u,.052,.030)*g(y,1.629,.043)-.010*g(Math.abs(u),.043,.022)*g(y,1.679,.015)+.040*g(u,.003,.036)*g(y,1.562,.024)+.022*g(u,.005,.033)*g(y,1.599,.010)+.025*g(u,.005,.031)*g(y,1.581,.009)-.004*g(u,.007,.024)*g(y,1.610,.009));}
 function color(x,y){const u=x-center(y),t=(y-yc)/ry,e=Math.abs(u)/Math.max(.0005,width(y));let c=mix(white,[255,251,243],.7);c=mix(c,peach,.75*g(u,.050,.036)*g(y,1.583,.048)+.31*g(u,.043,.039)*g(y,1.675,.066)+.24*g(u,.030,.046)*g(y,1.556,.025));c=mix(c,rust,.55*g(u,.071,.025)*g(y,1.683,.026));return mix(c,ink,clamp((e-.75)*4,0,1)*(.78+.18*g(t,-.61,.26)));}
 const m=tools(detail,{center,width,surface,color,low:yc-ry,high:yc+ry}),{stroke,oval}=m;
 oval(-.040,1.679,.023,.011,ink,.007,.003,.55,-.14);oval(-.040,1.680,.012,.0047,white,.009,.006,.58);oval(-.041,1.677,.008,.011,ink,.012,.008,.4);
 stroke([[-.066,1.687],[-.051,1.701],[-.035,1.702],[-.015,1.694]],.008,ink,.003,.005);
 oval(.042,1.678,.022,.009,ink,.006,.003,.55,.12);oval(.043,1.679,.012,.0043,white,.009,.006,.58);oval(.044,1.677,.008,.010,ink,.011,.008,.4);
 stroke([[.021,1.687],[.038,1.702],[.054,1.704],[.072,1.692]],.0087,rust,.003,.006);
 // Strong, angular dark L is the source's distinctive graphic nose mark.
 stroke([[.022,1.685],[.022,1.662],[.021,1.642],[.019,1.627],[.006,1.623],[-.010,1.624]],.0063,ink,.003,.005);
 oval(.009,1.625,.011,.0046,ink,.007,.004,.55);
 stroke([[-.028,1.595],[-.010,1.599],[.004,1.596],[.017,1.601],[.035,1.595]],.0069,ink,.003,.004);
 oval(.006,1.582,.024,.0066,ink,.007,.004,.55,-.07);
 stroke([[-.077,1.724],[-.052,1.755],[-.024,1.779],[.005,1.790],[.032,1.781],[.059,1.758],[.080,1.726]],.0068,rust,.003,.004);
 // Short upright pale fringe strips distinguish this from Tresse's gold braid.
 for(const [x,y] of [[-.037,1.782],[-.018,1.793],[.002,1.796],[.023,1.790]])stroke([[x-.002,y+.005],[x+.003,y-.014]],.0038,white,.0025,.005);
 if(detail)for(const [x,y] of [[.050,1.712],[.037,1.643],[.056,1.614],[.046,1.586],[.026,1.566],[-.028,1.58]])oval(x,y,.0032,.0045,peach,.004,.002,.80,.3);
 return m;
}
const oldEyes={6:new Set([0xebe6d8,0x1b2129,0x613e26]),7:new Set([0xe6e3db,0x261d1f,0x86451d,0x3c241d]),9:new Set([0xebe6d8,0x1b2129,0x483327,0x1d222b])};
export function sculptStreetFinal(id,lod,detail){
 const {vertex:src,index}=lod,n=src.length/28,old=new DataView(src.buffer,src.byteOffset,src.byteLength),kept=[];
 if(!source[id])throw Error('Unknown final street sculpt');
 const eye=i=>{const o=28*i,c=(src[o+14]<<16)|(src[o+15]<<8)|src[o+16];return src[o+18]===5&&oldEyes[id].has(c)&&old.getInt16(o+2,true)/8192>1.63&&old.getInt16(o+4,true)/8192>.10};
 for(let k=0;k<index.length;k+=3){const t=[index[k],index[k+1],index[k+2]];if(t.some(i=>src[i*28+17]>0)||t.every(eye))continue;kept.push(...t)}
 const {points,indices}=id===6?frequence(detail):id===7?tresse(detail):onde(detail),bytes=new Uint8Array(src.length+points.length*28),out=new DataView(bytes.buffer);bytes.set(src);
 for(const [i,p] of points.entries()){const o=src.length+i*28;for(let k=0;k<3;k++){out.setInt16(o+2*k,Math.round(p.p[k]*8192),true);out.setInt8(o+6+k,Math.round(clamp(p.n[k],-1,1)*127));bytes[o+14+k]=clamp(Math.round(p.c[k]),0,255)}bytes[o+18]=5;bytes[o+22]=255;bytes[o+26]=Math.round(p.metal*255);bytes[o+27]=Math.round(p.rough*255)}
 const count=kept.length+indices.length;if(count>(detail?105000:36000)||count>lod.count||bytes.length>1200000||bytes.length/28>=65536)throw Error('Final street sculpt LOD budget '+[id,count/3,bytes.length].join('/'));
 const outIndex=new Uint16Array(count);outIndex.set(kept);outIndex.set(indices.map(i=>n+i),kept.length);return {vertex:bytes,index:outIndex,count};
}
