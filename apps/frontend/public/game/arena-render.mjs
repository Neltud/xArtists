import {SPORTS,TEAMS,controlledPlayer} from './arena-match.mjs';
const rgb=(r,g,b)=>[r,g,b],dim=(c,k)=>c.map(v=>v*k),TAU=Math.PI*2;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
function mesh(){
 const v=[];
 function tri(a,b,c,k,e=0){const n=unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])v.push(...p,...n,...k,e)}
 const quad=(a,b,c,d,k,e=0)=>{tri(a,b,c,k,e);tri(a,c,d,k,e)};
 function box(x,y,z,w,h,d,k,e=0){
  const A=[x-w/2,y,z-d/2],B=[x+w/2,y,z-d/2],C=[x+w/2,y,z+d/2],D=[x-w/2,y,z+d/2],a=[A[0],y+h,A[2]],b=[B[0],y+h,B[2]],c=[C[0],y+h,C[2]],d1=[D[0],y+h,D[2]];
  for(const q of [[A,B,b,a],[B,C,c,b],[C,D,d1,c],[D,A,a,d1],[a,b,c,d1],[D,C,B,A]])quad(...q,k,e);
 }
 function beam(a,b,r,k,e=0,steps=6){
  const n=unit(sub(b,a)),u=unit(cross(n,Math.abs(n.y)>.9?[1,0,0]:[0,1,0])),w=cross(n,u);
  const p=(c,t)=>c.map((v,i)=>v+r*(Math.cos(t)*u[i]+Math.sin(t)*w[i]));
  for(let i=0;i<steps;i++){const t=TAU*i/steps,T=TAU*(i+1)/steps;quad(p(a,t),p(a,T),p(b,T),p(b,t),k,e)}
 }
 function sphere(x,y,z,rx,ry,rz,k,e=0,n=12){
  const p=(j,i)=>{const a=Math.PI*j/6,t=TAU*i/n;return [x+rx*Math.sin(a)*Math.cos(t),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(t)]};
  for(let j=0;j<6;j++)for(let i=0;i<n;i++){const a=p(j,i),b=p(j+1,i),c=p(j+1,i+1),d=p(j,i+1);if(j===0)tri(a,b,c,k,e);else if(j===5)tri(a,b,d,k,e);else quad(a,b,c,d,k,e)}
 }
 function ring(x,y,z,r,width,k,e=0,n=40){
  const p=(i,s)=>[x+Math.cos(i*TAU/n)*s,y,z+Math.sin(i*TAU/n)*s];
  for(let i=0;i<n;i++)quad(p(i,r-width/2),p(i+1,r-width/2),p(i+1,r+width/2),p(i,r+width/2),k,e)
 }
 function disc(x,y,z,rx,rz,k,n=18){const p=i=>[x+rx*Math.cos(i*TAU/n),y,z+rz*Math.sin(i*TAU/n)];for(let i=0;i<n;i++)tri([x,y,z],p(i),p(i+1),k)}
 return {v,tri,quad,box,beam,sphere,ring,disc};
}
const stone=[.26,.28,.36],rail=[.59,.66,.72],ink=[.08,.105,.17],gold=[.78,.65,.36],lamp=[.88,.94,1],line=[.90,.92,.88];
const turf=[.12,.42,.27],court=[.72,.44,.23];
export function buildArenaGeometry(sport){
 const s=SPORTS[sport],X=s.halfX,Z=s.halfZ,m=mesh(),{box,beam,ring,disc,sphere}=m;
 const football=sport==='football',surface=football?turf:court;
 box(0,-.45,0,X*2+19,.43,Z*2+17,stone);
 box(0,-.02,0,X*2+1.6,.02,Z*2+1.6,surface);
 for(let i=0;i<12;i++){
  const w=X*2/12;box(-X+(i+.5)*w,.001,0,w-.016,.009,Z*2,dim(surface,football?(i%2?.94:1.10):(.95+.07*(i%3))));
 }
 if(!football)for(let k=0;k<Math.floor(Z*4);k++){const z=-Z+k*.5;box(0,.012,z,X*2,.005,.018,dim(court,.74));}
 for(const side of [-1,1]){box(side*X,.017,0,.12,.005,Z*2,line);box(0,.017,side*Z,X*2,.005,.12,line)}
 box(0,.017,0,.10,.005,Z*2,line);ring(0,.024,0,football?3.3:1.8,.10,line);disc(0,.027,0,.13,.13,line);
 for(const side of [-1,1]){
  const x=side*X;
  if(football){
   for(const z of [-s.goal,s.goal]){box(x,.022,z,.13,s.goalY,.13,line);box(x+side*2.35,.025,z,.085,s.goalY*.58,.085,rail);beam([x,s.goalY,z],[x+side*2.35,s.goalY*.58,z],.05,line)}
   box(x,s.goalY,0,.14,.12,s.goal*2+.13,line);box(x+side*2.35,s.goalY*.58,0,.07,.07,s.goal*2,rail);
   const net=[.57,.71,.76];for(let i=0;i<=12;i++){const z=-s.goal+i*s.goal*2/12;beam([x,s.goalY,z],[x+side*2.35,s.goalY*.58,z],.016,net);beam([x+side*2.35,.04,z],[x+side*2.35,s.goalY*.58,z],.016,net)}
   for(let i=0;i<6;i++)beam([x+side*2.35,.12+i*.24,-s.goal],[x+side*2.35,.12+i*.24,s.goal],.016,net);
   for(const z of [-6.6,6.6])box(x-side*3.25,.019,z,6.5,.008,.105,line);box(x-side*6.5,.019,0,.105,.008,13.2,line);
   disc(x-side*4.6,.028,0,.12,.12,line);
  }else{
   const hoop=x-side*.68;
   box(x+side*1.35,.03,0,.36,3.8,.35,ink);beam([x+side*1.35,3.72,0],[x,3.72,0],.10,rail);
   box(x,2.7,0,.10,1.22,2.05,[.66,.82,.87]);box(x-side*.075,3.04,0,.04,.48,.80,line);
   ring(hoop,s.goalY,0,s.goal,.075,[.93,.32,.11],.13,32);
   for(let i=0;i<12;i++){const t=i*TAU/12,T=(i+1)*TAU/12;beam([hoop+Math.cos(t)*s.goal,s.goalY,Math.sin(t)*s.goal],[hoop+Math.cos(T)*.31,2.54,Math.sin(T)*.31],.013,line)}
   for(const z of [-2.7,2.7])box(x-side*2.1,.020,z,4.2,.006,.10,line);box(x-side*4.2,.020,0,.10,.006,5.4,line);
   for(let i=0;i<26;i++){const a=-Math.PI/2+i*Math.PI/26,b=-Math.PI/2+(i+1)*Math.PI/26;beam([x-side*(.25+Math.cos(a)*6.7),.025,Math.sin(a)*6.7],[x-side*(.25+Math.cos(b)*6.7),.025,Math.sin(b)*6.7],.04,line)}
  }
 }
 // Four-sided terraced bowl. Near stand is deliberately one tier lower for the
 // broadcast camera; all seating is real geometry, outside the playing field.
 const seats=[[.32,.27,.54],[.47,.40,.73],[.72,.68,.76],[.24,.29,.45],[.58,.40,.28]];
 for(const axis of ['z','x'])for(const sign of [-1,1]){
  const length=axis==='z'?X*2+3:Z*2+2,edge=axis==='z'?Z:X;
  const rows=axis==='z'&&sign>0?2:5;
  for(let j=0;j<rows;j++){
   const off=edge+2.7+j*1.20,y=.42+j*.64;
   const B=(u,Y,v,W,H,D,k,e=0)=>axis==='z'?box(u,Y,sign*v,W,H,D,k,e):box(sign*v,Y,u,D,H,W,k,e);
   B(0,y-.42,off,length,.43,1.22,dim(stone,.84+j*.035));
   for(let i=0;i<Math.floor(length/.89);i++){
    const u=-length/2+(i+.5)*.89;
    if(Math.abs(u)<1.2||i%19===0)continue;
    const k=seats[(i*13+j*7+Math.abs(sign*3))%5];
    B(u,y,off,.66,.14,.56,k);B(u,y+.07,off+.30,.66,.37,.11,k);
    if((i*11+j*7)%4!==0){
     // A seated audience silhouette, deliberately static and low polygon.
     const P=(u,y,v,r,Y,k)=>axis==='z'?sphere(u,y,sign*v,r,Y,r,k,0,5):sphere(sign*v,y,u,r,Y,r,k,0,5);
     B(u,y+.15,off-.05,.34,.31,.25,seats[(i+j+2)%5]);
     P(u,y+.53,off-.06,.13,.14,[.47+.06*(i%4),.30+.055*(i%4),.22+.04*(i%4)]);
    }
   }
   B(0,y+.42,off+.58,length,.04,.05,rail);
  }
  if(rows===5){
   const B=(u,Y,v,W,H,D,k,e=0)=>axis==='z'?box(u,Y,sign*v,W,H,D,k,e):box(sign*v,Y,u,D,H,W,k,e);
   B(0,3.3,edge+8.8,length,.84,.30,ink);
   for(let i=-Math.floor(length/6);i<=Math.floor(length/6);i+=2){const u=i*3;
    B(u,3.65,edge+8.4,.15,3.1,.15,rail);B(u,6.5,edge+7.0,.22,.11,4.5,rail);
    B(u,6.49,edge+5.0,2.5,.15,.65,lamp,.82);
   }
   B(0,6.68,edge+7.0,length,.18,4.6,dim(stone,.73));
  }
 }
 // Signature triple moons suspended over the far scoreboard fascia.
 for(let i=-1;i<=1;i++){sphere(i*.92,4.65,-Z-9.05,.34,.34,.24,gold,.42,18)}
 box(0,3.6,-Z-9.0,10.6,.47,.3,ink);
 return {vertices:new Float32Array(m.v),triangles:m.v.length/30};
}
function athlete(m,p,team,time){
 const skin=[[.66,.45,.32],[.36,.22,.16],[.73,.54,.39],[.57,.39,.27]][p.id%4],shirt=team.color,trim=team.trim,boot=[.07,.08,.11],short=dim(team.color,.62);
 const {x,z,facing,motion}=p,rot=(a,b,c)=>[x+a*Math.cos(facing)+c*Math.sin(facing),b,z-a*Math.sin(facing)+c*Math.cos(facing)];
 const wave=Math.sin(time*8+p.id*.8)*motion*.28,bob=Math.abs(wave)*.10;
 m.disc(x,.045,z,.48,.36,[.065,.16,.12]);
 const B=(a,b,r,k)=>m.beam(rot(...a),rot(...b),r,k,0,8);
 m.sphere(x,.98+bob,z,.23,.27,.17,shirt,0,10);
 m.sphere(x,1.27+bob,z,.20,.18,.15,shirt,0,10);
 m.sphere(x,1.57+bob,z,.125,.15,.12,skin,0,10);
 m.sphere(x,1.68+bob,z,.129,.072,.126,p.id%3?[.08,.06,.05]:[.25,.15,.07],0,10);
 for(const side of [-1,1]){
  const stride=wave*side;
  B([side*.13,.82+bob,0],[side*.14,.49, stride*.65],.11,short);
  B([side*.14,.49,stride*.65],[side*.14,.15+Math.max(0,stride)*.3,stride],.075,trim);
  const foot=rot(side*.14,.085+Math.max(0,stride)*.3,stride+.06);m.sphere(...foot,.095,.07,.16,boot,0,8);
  B([side*.22,1.29+bob,0],[side*.29,1.08,-stride*.62],.078,shirt);
  B([side*.29,1.08,-stride*.62],[side*.30,.89,-stride],.052,skin);
 }
}
export function buildActors(match,playing){
 const m=mesh(),t=match.tick/30;
 for(const p of match.players)athlete(m,p,TEAMS[match.clubs[p.team]],t);
 const b=match.ball,s=match.spec;
 m.disc(b.x,.056,b.z,s.ball*1.3,s.ball*1.1,[.045,.09,.07]);
 m.sphere(b.x,b.y,b.z,s.ball,s.ball,s.ball,match.sport==='football'?[.95,.96,.91]:[.94,.37,.085],.15,14);
 if(match.sport==='basketball')m.ring(b.x,b.y+.005,b.z,s.ball*.97,.025,[.20,.10,.055],0,20);
 else for(const sgn of [-1,1])m.sphere(b.x+sgn*.16,b.y+.08,b.z,.080,.067,.080,[.10,.10,.13],0,6);
 if(playing){const p=controlledPlayer(match);if(p)m.ring(p.x,.060,p.z,.49,.09,[.97,.91,.35],.65,22)}
 return new Float32Array(m.v);
}
const vs='attribute vec3 p,n,c;attribute float e;uniform mat4 v,proj;varying vec3 color,normal,pos;varying float emission;void main(){color=c;normal=n;pos=p;emission=e;gl_Position=proj*v*vec4(p,1.);}';
const fs='precision mediump float;varying vec3 color,normal,pos;varying float emission;void main(){vec3 N=normalize(normal);if(!gl_FrontFacing)N=-N;float key=max(0.,dot(N,normalize(vec3(.35,.91,.28))));float fill=max(0.,dot(N,normalize(vec3(-.72,.45,-.4))));float grain=fract(sin(dot(mod(floor(pos*18.),127.),vec3(12.9898,31.416,7.23)))*4375.85);vec3 lit=color*(.52+.64*key+.20*fill)*(.96+.08*grain)+color*emission;gl_FragColor=vec4(clamp(lit/(.72+lit*.37),0.,1.),1.);}';
function view(eye,target){const z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function perspective(aspect){const f=1/Math.tan(Math.PI/6),n=.1,far=220;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0])}
export function createArenaRenderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl)throw Error('WebGL indisponible');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.055,.078,.115,1);
 const world=gl.createBuffer(),actor=gl.createBuffer(),loc=Object.fromEntries(['p','n','c','e'].map(k=>[k,gl.getAttribLocation(program,k)])),uniform=Object.fromEntries(['v','proj'].map(k=>[k,gl.getUniformLocation(program,k)]));let sport=null,count=0;
 function draw(buffer,count){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [k,size,offset] of [['p',3,0],['n',3,12],['c',3,24],['e',1,36]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],size,gl.FLOAT,false,40,offset)}gl.drawArrays(gl.TRIANGLES,0,count)}
 return {frame(match,playing,wide){
  if(match.sport!==sport){sport=match.sport;const g=buildArenaGeometry(sport);gl.bindBuffer(gl.ARRAY_BUFFER,world);gl.bufferData(gl.ARRAY_BUFFER,g.vertices,gl.STATIC_DRAW);count=g.vertices.length/10;canvas.dataset.triangles=String(g.triangles)}
  const w=Math.min(1280,Math.max(1,Math.round(canvas.clientWidth*Math.min(1.35,devicePixelRatio||1)))),h=Math.max(1,Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth)));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const aspect=w/h,scale=match.sport==='football'?1:.76,wideFactor=wide?1.19:1,portrait=aspect<1.10?1.16:1;
  const close=playing&&!wide,target=wide?[0,1,0]:[match.ball.x*(close?.34:.15),1,match.ball.z*(close?.20:0)];
  const eye=[target[0]+3*scale,(close?19:27)*scale*wideFactor*portrait,target[2]+(close?26:35)*scale*wideFactor*portrait];
  gl.uniformMatrix4fv(uniform.v,false,view(eye,target));gl.uniformMatrix4fv(uniform.proj,false,perspective(aspect));draw(world,count);
  const d=buildActors(match,playing);gl.bindBuffer(gl.ARRAY_BUFFER,actor);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);draw(actor,d.length/10);
  canvas.dataset.athletes=String(match.players.length);canvas.dataset.render='webgl';
 }};
}
