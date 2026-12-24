import {trackAt,carPose,standings,CREWS} from './race-simulation.mjs';
const TAU=Math.PI*2,sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/(Math.hypot(...a)||1)),shade=(c,k)=>c.map(x=>Math.min(1,x*k));
function mesh(){
 const v=[];
 function tri(a,b,c,k,mat=0){const n=unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])v.push(...p,...n,...k,mat)}
 const quad=(a,b,c,d,k,mat=0)=>{tri(a,b,c,k,mat);tri(a,c,d,k,mat)};
 function cuboid(a,b,k,mat=0,transform=p=>p){const [x,y,z]=a,[X,Y,Z]=b;const ps=[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z],[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]].map(transform);for(const q of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]])quad(...q.map(i=>ps[i]),k,mat)}
 function box(x,y,z,w,h,d,k,mat=0){cuboid([x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],k,mat)}
 function cylinder(a,b,r,k,mat=0,n=12){const dir=unit(sub(b,a)),u=unit(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),w=cross(dir,u),p=(c,t)=>c.map((v,i)=>v+r*(Math.cos(t)*u[i]+Math.sin(t)*w[i]));for(let i=0;i<n;i++){const A=p(a,i*TAU/n),B=p(a,(i+1)*TAU/n),C=p(b,(i+1)*TAU/n),D=p(b,i*TAU/n);quad(A,B,C,D,k,mat);tri(a,B,A,k,mat);tri(b,D,C,k,mat)}}
 function cone(x,y,z,r,h,k,n=9){for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;tri([x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x,y+h,z],k)}}
 return {v,tri,quad,cuboid,box,cylinder,cone};
}
const asphalt=[.20,.225,.245],white=[.92,.94,.93],red=[.69,.13,.10],concrete=[.65,.67,.67],steel=[.48,.55,.61],dark=[.17,.20,.25];
const P=(track,s,d,h=0)=>{const p=trackAt(track,s,d);return [p.x,p.y+h,p.z]};
function band(m,t,a,b,s0,s1,c,h=.018,mat=0){m.quad(P(t,s0,a,h),P(t,s0,b,h),P(t,s1,b,h),P(t,s1,a,h),c,mat)}
function distanceToTrack(t,x,z){let d=Infinity;for(let i=0;i<t.points.length;i+=6){const p=t.points[i];d=Math.min(d,Math.hypot(p.x-x,p.z-z))}return d}
export function buildCircuitGeometry(track){
 const m=mesh(),g=track.spec.palette;
 // Grassy landscape with varied heights away from the closed track.
 const H=(x,z)=>{const dist=distanceToTrack(track,x,z);return -3.4+Math.max(0,Math.min(2.5,(dist-15)*.055))*Math.sin(x*.035+z*.04)};
 for(let x=-190;x<190;x+=12)for(let z=-145;z<145;z+=12){
  const k=.88+.16*(.5+.5*Math.sin(x*1.12+z*.32));m.quad([x,H(x,z),z],[x+12,H(x+12,z),z],[x+12,H(x+12,z+12),z+12],[x,H(x,z+12),z+12],shade(g,k));
 }
 const n=Math.ceil(track.length/1.6);
 for(let i=0;i<n;i++){
   const a=i*track.length/n,b=(i+1)*track.length/n;
   // Flat collision road, verge and smooth visual grade share trackAt.
   band(m,track,-6.2,6.2,a,b,shade(asphalt,.97+.035*Math.sin(i*.65)),.03,1);
   for(const sign of [-1,1]){
    let lo=sign*6.2,hi=sign*6.75;if(lo>hi)[lo,hi]=[hi,lo];
    band(m,track,lo,hi,a,b,i%2?red:white,.06);
    let r0=sign*6.85,r1=sign*9.7;if(r0>r1)[r0,r1]=[r1,r0];
    band(m,track,r0,r1,a,b,[.38,.38,.35],.015,1);
    let e0=sign*5.91,e1=sign*6.03;if(e0>e1)[e0,e1]=[e1,e0];
    band(m,track,e0,e1,a,b,white,.075);
    // Guardrail with support posts and actual height rail; no public traffic.
    if(i%3===0){const A=P(track,a,sign*10,.42),B=P(track,Math.min(track.length,b+3.2),sign*10,.42);m.cylinder(A,B,.105,steel,2,5);const post=P(track,a,sign*10);m.cylinder([post[0],post[1]-.1,post[2]],[post[0],post[1]+.76,post[2]],.10,steel,0,5)}
    // Side embankment closes the road shoulder to terrain.
    m.quad(P(track,a,sign*9.7,.01),P(track,b,sign*9.7,.01),[...P(track,b,sign*12.7).map((v,j)=>j===1?-3.35:v)],[...P(track,a,sign*12.7).map((v,j)=>j===1?-3.35:v)],shade(g,.94));
   }
 }
 // Starting grid line and cells are real geometry following the centreline.
 for(let i=0;i<2;i++)for(let j=0;j<20;j++)band(m,track,-6+j*.6,-6+(j+1)*.6,i*.62,(i+1)*.62,(i+j)%2?white:dark,.083);
 for(let i=0;i<4;i++)for(const d of [-2.45,2.45]){
  const s=-6-i*8.15;band(m,track,d-1.10,d+1.10,s-2.6,s-2.42,white,.08);
  for(const x of [d-1.15,d+1.0])band(m,track,x,x+.12,s-2.6,s+.6,white,.08);
 }
 // Gantry at the grid with five signal lamps.
 const center=trackAt(track,1),pL=P(track,1,-7.2),pR=P(track,1,7.2);
 for(const p of [pL,pR])m.box(p[0],p[1],p[2],.54,5.3,.54,steel,2);
 m.cylinder([pL[0],pL[1]+5.0,pL[2]],[pR[0],pR[1]+5.0,pR[2]],.30,dark,2,6);
 for(let i=-2;i<=2;i++){const q=P(track,1,i*.76,4.76);m.box(q[0],q[1]-.34,q[2],.30,.3,.30,[.87,.46,.17],3)}
 // Venue / pit pavilion and stepped tribunes outside both actual courses.
 const structures=[[-28,99],[28,104],[-120,-62],[118,64],[-15,-108]];
 for(const [x,z] of structures){if(distanceToTrack(track,x,z)<25)continue;
  m.box(x,-3.35,z,24,3.8,11,concrete);m.box(x,.45,z,25.5,.25,12,dark);
  for(let i=-2;i<=2;i++){m.box(x+i*4,-2.8,z+5.52,3.1,2.9,.13,[.13,.19,.24],2);m.box(x+i*4,1.10,z+4.8,3.36,.1,1.6,CREWS[(i+2)%4].color)}
  for(let i=0;i<5;i++){m.box(x,-3.3+i*.55,z-7-i*1.1,24,.55,1.2,shade(concrete,.82));for(let j=-10;j<=10;j++)m.box(x+j,-2.8+i*.55,z-7-i*1.1,.72,.24,.63,CREWS[(j+10+i)%4].color)}
 }
 // Tree line, distant hills and light towers; deterministic, no network assets.
 for(let i=0;i<160;i++){const x=Math.sin(i*31.7)*170,z=Math.sin(i*71.3+1.5)*118;if(distanceToTrack(track,x,z)<17)continue;const y=H(x,z),h=4.5+2*Math.sin(i*.77);m.cylinder([x,y,z],[x,y+h*.63,z],.20,[.31,.20,.12],0,6);m.cone(x,y+h*.24,z,1.6+h*.13,h,shade(g,1.1+.2*Math.sin(i)),10);m.cone(x+.22,y+h*.64,z+.13,1.1,h*.65,shade(g,1.25),9)}
 for(let i=0;i<8;i++){const p=P(track,(i+.5)*track.length/8,12.8);m.box(p[0],p[1]-2.2,p[2],.34,8.5,.34,steel);m.box(p[0],p[1]+5.9,p[2],1.7,.27,.68,[.92,.88,.78],3)}
 return {vertices:new Float32Array(m.v),triangles:m.v.length/30};
}
function carGeometry(m,track,p){
 const q=carPose(track,p),crew=CREWS[p.crew],k=crew.color,ink=[.06,.075,.09],glass=[.12,.22,.29],c=Math.cos(q.heading),s=Math.sin(q.heading);
 const T=([x,y,z])=>[q.x+x*c+z*s,q.y+.075+y,q.z-x*s+z*c];
 const Q=(a,b,d,e,color,mat=0)=>m.quad(T(a),T(b),T(d),T(e),color,mat);
 const B=(a,b,color,mat=0)=>m.cuboid(a,b,color,mat,T);
 // Shadow strip, sculpted nose and rear quarters, slope cabin, glazing.
 Q([-1.01,.015,-2.25],[1.01,.015,-2.25],[1.01,.015,2.25],[-1.01,.015,2.25],[.10,.11,.11]);
 B([-.94,.18,-2.04],[.94,.55,2.06],shade(k,.70),2);
 const sections=[[-2.08,.82,.55],[-1.55,.97,.74],[-.75,.96,.80],[.95,.96,.66],[1.75,.86,.54],[2.12,.75,.43]];
 for(let i=0;i<sections.length-1;i++){const [z,w,h]=sections[i],[Z,W,H]=sections[i+1];Q([-w,h,z],[w,h,z],[W,H,Z],[-W,H,Z],k,2);for(const sign of [-1,1])Q([sign*w,.40,z],[sign*W,.40,Z],[sign*W,H,Z],[sign*w,h,z],shade(k,.92),2)}
 Q([-.75,.80,-.87],[.75,.80,-.87],[.62,1.24,-.36],[-.62,1.24,-.36],glass,2);Q([-.62,1.24,-.36],[.62,1.24,-.36],[.65,1.20,.44],[-.65,1.20,.44],k,2);Q([-.65,1.20,.44],[.65,1.20,.44],[.75,.65,1.04],[-.75,.65,1.04],glass,2);
 for(const sign of [-1,1]){Q([sign*.75,.80,-.87],[sign*.62,1.24,-.36],[sign*.65,1.20,.44],[sign*.75,.65,1.04],glass,2);B([sign>0?.67:-.83,.82,.04],[sign>0?.83:-.67,.91,.26],crew.trim,2);
  B([sign>0?.39:-.78,.42,1.96],[sign>0?.78:-.39,.51,2.08],[.94,.94,.85],3);B([sign>0?.42:-.82,.48,-2.07],[sign>0?.82:-.42,.59,-1.98],[.79,.07,.07],3)}
 B([-.85,.71,-1.82],[.85,.79,-1.60],ink,2);B([-.75,.13,1.93],[.75,.18,2.12],ink,2);
 for(const x of [-.90,.90])for(const z of [-1.34,1.30]){const a=T([x-.20,.34,z]),b=T([x+.20,.34,z]);m.cylinder(a,b,.35,ink,0,12);const t=x>0?x+.215:x-.215;m.cylinder(T([t-.015,.34,z]),T([t+.015,.34,z]),.20,[.48,.50,.53],2,10)}
 for(const x of [-.22,.22])Q([x-.07,.82,-1.48],[x+.07,.82,-1.48],[x+.07,.78,-.84],[x-.07,.78,-.84],crew.trim,2);
}
export function buildCarsGeometry(m){const geo=mesh();for(const p of m.cars)carGeometry(geo,m.track,p);return new Float32Array(geo.v)}
const vs='attribute vec3 p,n,c;attribute float mat;uniform mat4 v,proj;varying vec3 color,normal,pos;varying float material;void main(){color=c;normal=n;pos=p;material=mat;gl_Position=proj*v*vec4(p,1.);}';
const fs='precision mediump float;varying vec3 color,normal,pos;varying float material;uniform vec3 eye;void main(){vec3 N=normalize(normal);if(!gl_FrontFacing)N=-N;vec3 L=normalize(vec3(.58,.82,.36));float key=max(0.,dot(N,L));float noise=fract(sin(dot(mod(floor(pos*45.),97.),vec3(12.9898,31.416,7.23)))*4375.85);float grit=material>.5&&material<1.5?.87+.19*noise:.98+.03*noise;vec3 lit=color*(.50+.67*key)*grit;vec3 V=normalize(eye-pos),H=normalize(V+L);if(material>1.5&&material<2.5){lit+=vec3(.36,.43,.48)*pow(max(0.,dot(N,H)),24.);lit+=vec3(.09,.12,.17)*pow(1.-max(0.,dot(N,V)),3.);}if(material>2.5)lit=color*1.23;float fog=smoothstep(105.,260.,distance(eye,pos));lit=mix(lit,vec3(.62,.72,.80),fog*.75);gl_FragColor=vec4(clamp(lit/(.80+lit*.23),0.,1.),1.);}';
function view(eye,target){const z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function perspective(aspect){const f=1/Math.tan(Math.PI/6),n=.1,far=600;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0])}
export function createRaceRenderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl)throw Error('WebGL indisponible');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.62,.72,.80,1);
 const world=gl.createBuffer(),actor=gl.createBuffer(),loc=Object.fromEntries(['p','n','c','mat'].map(k=>[k,gl.getAttribLocation(program,k)])),uniform=Object.fromEntries(['v','proj','eye'].map(k=>[k,gl.getUniformLocation(program,k)]));let track=null,count=0;
 function draw(buffer,count){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [k,size,offset] of [['p',3,0],['n',3,12],['c',3,24],['mat',1,36]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],size,gl.FLOAT,false,40,offset)}gl.drawArrays(gl.TRIANGLES,0,count)}
 return {frame(race,camera='chase',follow=null){
   if(track!==race.track){track=race.track;const g=buildCircuitGeometry(track);gl.bindBuffer(gl.ARRAY_BUFFER,world);gl.bufferData(gl.ARRAY_BUFFER,g.vertices,gl.STATIC_DRAW);count=g.vertices.length/10;canvas.dataset.triangles=String(g.triangles)}
   const w=Math.min(1280,Math.max(1,Math.round(canvas.clientWidth*Math.min(1.3,devicePixelRatio||1)))),h=Math.max(1,Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth)));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const p=race.cars.find(c=>c.id===follow&&c.finish===null)||standings(race).find(c=>c.finish===null)||standings(race)[0],q=carPose(track,p),portrait=w/h<1.1;
   let eye,target;
   if(camera==='wide'||race.finished){eye=[75,portrait?245:175,145];target=[0,0,0]}
   else if(camera==='track'){eye=[q.x+q.tz*16-q.tx*7,q.y+9,q.z-q.tx*16-q.tz*7];target=[q.x+q.tx*7,q.y+.7,q.z+q.tz*7]}
   else{const d=portrait?12.5:10.7;eye=[q.x-q.tx*d,q.y+5.25,q.z-q.tz*d];target=[q.x+q.tx*9,q.y+.85,q.z+q.tz*9]}
   gl.uniformMatrix4fv(uniform.v,false,view(eye,target));gl.uniformMatrix4fv(uniform.proj,false,perspective(w/h));gl.uniform3fv(uniform.eye,eye);draw(world,count);
   const d=buildCarsGeometry(race);gl.bindBuffer(gl.ARRAY_BUFFER,actor);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);draw(actor,d.length/10);
   canvas.dataset.render='webgl';canvas.dataset.cars=String(race.cars.length);
 }};
}
