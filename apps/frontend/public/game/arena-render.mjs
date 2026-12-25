import {planAudience,createAudienceState,observeAudience,appendSpectators} from './arena-audience.mjs';
import {SPORTS,TEAMS,controlledPlayer} from './arena-match.mjs';
import {arenaWorld,arenaDisplay,appendStadiumBowl} from './arena-stadium-geometry.mjs';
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
const turf=[.115,.35,.17],court=[.72,.44,.23];
export function buildArenaGeometry(sport){
 const s=arenaWorld(sport),X=s.halfX,Z=s.halfZ,m=mesh(),{box,beam,ring,disc,sphere}=m;
 const football=sport==='football',surface=football?turf:court;
 // A non-interactive paved ground surrounds the real-sized bowl; no new city
 // terrain or collision claim is made by this local sports scene.
 box(0,-.55,0,s.outerX*2+30,.07,s.outerZ*2+30,[.35,.37,.38]);
 const bowl=appendStadiumBowl(m,sport);
 box(0,-.44,0,X*2+1.6,.41,Z*2+1.6,stone);
 box(0,-.02,0,X*2+1.6,.02,Z*2+1.6,surface);
 for(let i=0;i<12;i++){
  const w=X*2/12;box(-X+(i+.5)*w,.001,0,w-.016,.009,Z*2,dim(surface,football?(i%2?.94:1.10):(.95+.07*(i%3))));
 }
 if(!football)for(let k=0;k<Math.floor(Z*4);k++){const z=-Z+k*.5;box(0,.012,z,X*2,.005,.018,dim(court,.74));}
 for(const side of [-1,1]){box(side*X,.017,0,.12,.005,Z*2,line);box(0,.017,side*Z,X*2,.005,.12,line)}
 box(0,.017,0,.10,.005,Z*2,line);ring(0,.024,0,football?9.15:1.8,.10,line);disc(0,.027,0,.13,.13,line);
 for(const side of [-1,1]){
  const x=side*X;
  if(football){
   for(const z of [-s.goal,s.goal]){box(x,.022,z,.13,s.goalY,.13,line);box(x+side*2.35,.025,z,.085,s.goalY*.58,.085,rail);beam([x,s.goalY,z],[x+side*2.35,s.goalY*.58,z],.05,line)}
   box(x,s.goalY,0,.14,.12,s.goal*2+.13,line);box(x+side*2.35,s.goalY*.58,0,.07,.07,s.goal*2,rail);
   // Actual roof/rear/side net strands tied to the regulation frame.
   const net=[.68,.78,.81],strand=(a,b)=>beam(a,b,.012,net,0,3);
   for(let i=0;i<=24;i++){const z=-s.goal+i*s.goal*2/24;strand([x,s.goalY,z],[x+side*2.35,s.goalY*.58,z]);strand([x+side*2.35,.04,z],[x+side*2.35,s.goalY*.58,z]);}
   for(let i=0;i<=7;i++){const h=i/7,xx=x+side*2.35*h,y=s.goalY*(1-.42*h);strand([xx,y,-s.goal],[xx,y,s.goal]);strand([x+side*2.35,.04+h*(s.goalY*.58-.04),-s.goal],[x+side*2.35,.04+h*(s.goalY*.58-.04),s.goal]);for(const zz of [-s.goal,s.goal])strand([xx,.04,zz],[xx,y,zz]);}
   for(let j=1;j<=6;j++)for(const zz of [-s.goal,s.goal]){const a=j/7;strand([x,.04+(s.goalY-.04)*a,zz],[x+side*2.35,.04+(s.goalY*.58-.04)*a,zz]);}
   for(const [depth,half] of [[16.5,20.16],[5.5,9.16]]){for(const z of [-half,half])box(x-side*depth/2,.019,z,depth,.008,.105,line);box(x-side*depth,.019,0,.105,.008,2*half,line);}
   disc(x-side*11,.028,0,.14,.14,line);
   // Penalty arc 9.15 m from the mark, outside the 16.5 m box.
   const edge=Math.acos(5.5/9.15);for(let i=0;i<15;i++){const a=-edge+i*edge*2/15,b=-edge+(i+1)*edge*2/15;beam([x-side*(11+9.15*Math.cos(a)),.03,9.15*Math.sin(a)],[x-side*(11+9.15*Math.cos(b)),.03,9.15*Math.sin(b)],.045,line,0,3);}
   for(const z of [-Z,Z]){const sz=Math.sign(z);box(x-side*.05,.01,z-sz*.05,.045,1.52,.045,[.91,.73,.28]);m.tri([x-side*.05,1.50,z-sz*.05],[x-side*.65,1.36,z-sz*.05],[x-side*.05,1.18,z-sz*.05],[.91,.42,.18]);for(let i=0;i<5;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10;beam([x-side*Math.cos(a),.03,z-sz*Math.sin(a)],[x-side*Math.cos(b),.03,z-sz*Math.sin(b)],.04,line,0,3);}}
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
 // The full curved bowl was appended first, below the pitch.
 return {vertices:new Float32Array(m.v),triangles:m.v.length/30,bowl};
}
const display=(match,x,z)=>match.spec.metric?{x,z}:arenaDisplay(match.sport,x,z);
function athlete(m,p,team,time,match){
 const sport=match.sport,metric=!!match.spec.metric;
 const skin=[[.66,.45,.32],[.36,.22,.16],[.73,.54,.39],[.57,.39,.27]][p.id%4],shirt=team.color,trim=team.trim,boot=[.07,.08,.11],short=dim(team.color,.62);
 const {x,z}=display(match,p.x,p.z),probe=display(match,p.x+Math.sin(p.facing)*.1,p.z+Math.cos(p.facing)*.1),facing=Math.atan2(probe.x-x,probe.z-z),motion=p.motion,rot=(a,b,c)=>[x+a*Math.cos(facing)+c*Math.sin(facing),b,z-a*Math.sin(facing)+c*Math.cos(facing)];
 const wave=Math.sin(time*8+p.id*.8)*motion*.28,bob=Math.abs(wave)*.10;
 m.disc(x,.045,z,.48,.36,[.065,.16,.12]);
 const B=(a,b,r,k)=>m.beam(rot(...a),rot(...b),r,k,0,metric?5:8);
 m.sphere(x,.98+bob,z,.23,.27,.17,shirt,0,metric?6:10);
 m.sphere(x,1.27+bob,z,.20,.18,.15,shirt,0,metric?6:10);
 m.sphere(x,1.57+bob,z,.125,.15,.12,skin,0,metric?6:10);
 m.sphere(x,1.68+bob,z,.129,.072,.126,p.id%3?[.08,.06,.05]:[.25,.15,.07],0,metric?6:10);
 for(const side of [-1,1]){
  const stride=wave*side;
  B([side*.13,.82+bob,0],[side*.14,.49, stride*.65],.11,short);
  B([side*.14,.49,stride*.65],[side*.14,.15+Math.max(0,stride)*.3,stride],.075,trim);
  const foot=rot(side*.14,.085+Math.max(0,stride)*.3,stride+.06);m.sphere(...foot,.095,.07,.16,boot,0,metric?5:8);
  B([side*.22,1.29+bob,0],[side*.29,1.08,-stride*.62],.078,shirt);
  B([side*.29,1.08,-stride*.62],[side*.30,.89,-stride],.052,skin);
 }
}
const numeral=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
function displayScore(m,match){
 const q=arenaWorld(match.sport),display=match.score.map(v=>String(v)),color=[.98,.91,.58],segs={a:[0,.59,.56,.11],b:[.32,.30,.11,.52],c:[.32,-.30,.11,.52],d:[0,-.59,.56,.11],e:[-.32,-.30,.11,.52],f:[-.32,.30,.11,.52],g:[0,0,.56,.11]};
 for(const sign of [-1,1]){
  const z=sign*(q.outerZ-.35-.24),base=q.height-2.52,P=(x,y)=>[-sign*x,y,z];
  const quad=(x,y,w,h)=>m.quad(P(x-w/2,y-h/2),P(x+w/2,y-h/2),P(x+w/2,y+h/2),P(x-w/2,y+h/2),color,.52);
  for(let side=0;side<2;side++)for(const [i,d] of [...display[side]].entries()){
   const x=(side?1:-1)*2.1+(i-(display[side].length-1)/2)*.92;
   for(const k of numeral[Number(d)]||[]){const [dx,dy,w,h]=segs[k];quad(x+dx,base+dy,w,h);}
  }
  quad(0,base+.24,.14,.14);quad(0,base-.24,.14,.14);
 }
}
export function buildActors(match,playing){
 const m=mesh(),t=match.tick/30;displayScore(m,match);
 for(const p of match.players)athlete(m,p,TEAMS[match.clubs[p.team]],t,match);
 const mapped=display(match,match.ball.x,match.ball.z),b={...match.ball,...mapped},s=match.spec;
 m.disc(b.x,.056,b.z,s.ball*1.3,s.ball*1.1,[.045,.09,.07]);
 m.sphere(b.x,b.y,b.z,s.ball,s.ball,s.ball,match.sport==='football'?[.95,.96,.91]:[.94,.37,.085],.15,14);
 if(match.sport==='basketball')m.ring(b.x,b.y+.005,b.z,s.ball*.97,.025,[.20,.10,.055],0,20);
 else for(const sgn of [-1,1])m.sphere(b.x+sgn*.16,b.y+.08,b.z,.080,.067,.080,[.10,.10,.13],0,6);
 if(playing){const p=controlledPlayer(match);if(p){const a=display(match,p.x,p.z);m.ring(a.x,.060,a.z,.49,.09,[.97,.91,.35],.65,22)}}
 return new Float32Array(m.v);
}
const vs='attribute vec3 p,n,c;attribute float e;uniform mat4 v,proj;varying vec3 color,normal,pos;varying float emission;void main(){color=c;normal=n;pos=p;emission=e;gl_Position=proj*v*vec4(p,1.);}';
const fs='precision mediump float;varying vec3 color,normal,pos;varying float emission;void main(){vec3 N=normalize(normal);if(!gl_FrontFacing)N=-N;float key=max(0.,dot(N,normalize(vec3(.35,.91,.28))));float fill=max(0.,dot(N,normalize(vec3(-.72,.45,-.4))));float grain=fract(sin(dot(mod(floor(pos*18.),127.),vec3(12.9898,31.416,7.23)))*4375.85);vec3 lit=color*(.52+.64*key+.20*fill)*(.96+.08*grain)+color*emission;gl_FragColor=vec4(clamp(lit/(.72+lit*.37),0.,1.),1.);}';
function view(eye,target){const z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function perspective(aspect){const f=1/Math.tan(Math.PI/6),n=.8,far=420;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0])}
export function createArenaRenderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl)throw Error('WebGL indisponible');
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.48,.65,.79,1);
 const world=gl.createBuffer(),actor=gl.createBuffer(),audience=gl.createBuffer(),audienceMotion=gl.createBuffer(),loc=Object.fromEntries(['p','n','c','e'].map(k=>[k,gl.getAttribLocation(program,k)])),uniform=Object.fromEntries(['v','proj'].map(k=>[k,gl.getUniformLocation(program,k)]));let sport=null,count=0,bowl=null,plan=null,fixture='',audienceCount=0,motionCount=0,seenMatch=null,motionTick=-1;const crowdState=createAudienceState();
 function draw(buffer,count){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [k,size,offset] of [['p',3,0],['n',3,12],['c',3,24],['e',1,36]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],size,gl.FLOAT,false,40,offset)}gl.drawArrays(gl.TRIANGLES,0,count)}
 return {frame(match,playing,wide,stand=-1){
  if(match.sport!==sport){sport=match.sport;const g=buildArenaGeometry(sport);bowl=g.bowl;plan=planAudience(bowl.audience);fixture='';gl.bindBuffer(gl.ARRAY_BUFFER,world);gl.bufferData(gl.ARRAY_BUFFER,g.vertices,gl.STATIC_DRAW);count=g.vertices.length/10;canvas.dataset.triangles=String(g.triangles);canvas.dataset.stadiumRows=String(g.bowl.rows);canvas.dataset.stadiumSeats=String(g.bowl.seats);canvas.dataset.stadiumPitch=g.bowl.pitch.join('×');canvas.dataset.stadiumBowl=g.bowl.outer.join('×')}
  const clubs=match.clubs.map(i=>TEAMS[i].color),key=match.sport+':'+match.clubs.join(',');
  if(fixture!==key){fixture=key;const m=mesh();appendSpectators(m,plan.still,clubs);const d=new Float32Array(m.v);gl.bindBuffer(gl.ARRAY_BUFFER,audience);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);audienceCount=d.length/10;motionTick=-1;canvas.dataset.spectators=String(bowl.crowd);canvas.dataset.spectatorsAnimated=String(plan.animated.length);canvas.dataset.spectatorTriangles=String(d.length/30);}
  const reaction=observeAudience(crowdState,match),changed=seenMatch!==match;
  if(changed||match.tick<motionTick||motionTick<0||match.tick-motionTick>=3){seenMatch=match;motionTick=match.tick;const m=mesh();appendSpectators(m,plan.animated,clubs,reaction);const d=new Float32Array(m.v);gl.bindBuffer(gl.ARRAY_BUFFER,audienceMotion);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);motionCount=d.length/10;}
  canvas.dataset.spectatorReaction=reaction.team!==null?'score-'+reaction.team:reaction.shot?'shot':'watch';
  const w=Math.min(1280,Math.max(1,Math.round(canvas.clientWidth*Math.min(1.35,devicePixelRatio||1)))),h=Math.max(1,Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth)));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const aspect=w/h,worldSpec=arenaWorld(match.sport),factor=worldSpec.outerX/63.6,wideFactor=wide?1.12:1,portrait=Math.max(1,1.50/aspect);
  const ball=display(match,match.ball.x,match.ball.z),close=playing&&!wide,target=close?[ball.x*.58,1,ball.z*.52]:[0,2,0];
  // Football overview shows the complete four-sided bowl; player camera
  // follows the actual ball and gives human-scale athletes readable space.
  let eye=close?[target[0]+3*factor,29*factor*portrait,target[2]+39*factor*portrait]:[8*factor,108*factor*wideFactor*portrait,63*factor*wideFactor*portrait],look=target;
  // Four actual spectator viewpoints, seated above the lower tier and below
  // the roof. Never move a simulated athlete or alter the match clock.
  const standVectors=[[0,-1],[1,0],[0,1],[-1,0]],from=standVectors[stand];
  if(!playing&&from){const [nx,nz]=from,Y=.42+8*.55+.87+1.60;eye=[nx*(worldSpec.innerX+(worldSpec.outerX-worldSpec.innerX-1)*.72),Y,nz*(worldSpec.innerZ+(worldSpec.outerZ-worldSpec.innerZ-1)*.72)];look=[0,1.3,0];}
  canvas.dataset.stadiumView=!playing&&from?['north','east','south','west'][stand]:close?'player':wide?'wide':'overview';
  gl.uniformMatrix4fv(uniform.v,false,view(eye,look));gl.uniformMatrix4fv(uniform.proj,false,perspective(aspect));draw(world,count);draw(audience,audienceCount);draw(audienceMotion,motionCount);
  const d=buildActors(match,playing);gl.bindBuffer(gl.ARRAY_BUFFER,actor);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);draw(actor,d.length/10);
  const controlled=playing?controlledPlayer(match):null;if(controlled){canvas.dataset.playerX=String(controlled.x);canvas.dataset.playerZ=String(controlled.z);canvas.dataset.playerId=String(controlled.id)}else{delete canvas.dataset.playerX;delete canvas.dataset.playerZ;delete canvas.dataset.playerId;}
  canvas.dataset.athletes=String(match.players.length);canvas.dataset.render='webgl';
 }};
}
