const sceneVertex=`
attribute vec3 vPosition,vNormal,vColor;
attribute float vEmission;
uniform mat4 uView,uProjection;
varying vec3 p,n,c;
varying float e;
void main(){p=vPosition;n=vNormal;c=vColor;e=vEmission;gl_Position=uProjection*uView*vec4(p,1.);}
`;
const sceneFragment=`
precision mediump float;
varying vec3 p,n,c;
varying float e;
uniform vec3 uEye;
float grain(vec2 g){return fract(sin(dot(mod(g,127.),vec2(12.9898,31.416)))*4375.85);}
vec3 lamp(vec3 at,vec3 tone,vec3 N){
 vec3 v=at-p;float d=dot(v,v);float nd=max(0.,dot(N,normalize(v)));
 return tone*(.12+.88*nd)/(1.+d*.034);
}
void main(){
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 vec3 lights=vec3(.28,.28,.30)+max(0.,N.y)*vec3(.07,.06,.04);
 lights+=lamp(vec3(0.,5.2,-1.7),vec3(.96,.75,.49),N);
 lights+=lamp(vec3(-8.8,4.2,-8.),vec3(.90,.64,.40),N);
 lights+=lamp(vec3(8.8,4.2,-8.),vec3(.73,.80,.71),N);
 lights+=lamp(vec3(0.,5.2,-10.5),vec3(.96,.76,.53),N);
 lights+=lamp(vec3(-8.8,4.2,6.),vec3(.82,.57,.37),N);
 lights+=lamp(vec3(8.8,4.2,6.),vec3(.73,.78,.62),N);
 vec3 axis=abs(N);vec2 uv=axis.y>.7?p.xz:(axis.x>axis.z?p.zy:p.xy);
 float nearFade=1.-smoothstep(3.,10.,length(p-uEye));
 float micro=1.+(grain(floor(uv*40.))-.5)*.11*nearFade;
 float seams=1.;
 if(axis.y>.8&&p.y<.03&&c.g>c.r*.65){vec2 tile=fract((uv+vec2(1.))/2.);vec2 d=min(tile,1.-tile);
 seams=mix(.83,1.,smoothstep(.004,.012,min(d.x,d.y)));
 float vein=sin(uv.x*3.1+uv.y*1.6+sin(uv.y*.8)*1.8);micro*=mix(.91,1.04,smoothstep(-.85,-.65,vein)); }
 float contact=mix(.62,1.,smoothstep(.0,.70,p.y));
 // Bounded analytic contact shading on ground beneath the exact repeated
 // column and cabinet layouts (not a moving or claimed ray-traced shadow).
 if(axis.y>.8&&p.y<.03){
  float column=length(vec2(abs(p.x)-5.6,mod(p.z+17.,8.)-4.));
  float mainCab=length(vec2(mod(p.x+5.37,3.58)-1.79,p.z+7.65));
  float sideCab=length(vec2(abs(p.x)-9.6,mod(p.z+16.5,9.)-4.5));
  if(abs(p.x)<4.8)contact*=mix(.62,1.,smoothstep(.56,1.5,mainCab));
  if(abs(p.x)>4.4&&abs(p.x)<6.8)contact*=mix(.58,1.,smoothstep(.45,1.43,column));
  if(abs(p.x)>8.2&&abs(p.x)<11.)contact*=mix(.64,1.,smoothstep(.5,1.55,sideCab));
 }
 vec3 base=c*micro*seams;
 vec3 col=base*lights*contact+base*max(0.,e)*1.25;
 if(axis.y>.8&&p.y<.03&&c.g>c.r*.65)col+=vec3(.095,.064,.036)*pow(1.-abs(dot(N,normalize(uEye-p))),3.)*clamp(lights.r,0.,1.);
 if(c.r>.5&&c.g>c.b*1.28&&c.r>c.g*1.08){vec3 H=normalize(normalize(vec3(0.,5.2,-1.7)-p)+normalize(uEye-p));col+=vec3(.29,.19,.09)*pow(max(0.,dot(H,N)),20.);}
 vec3 tone=col/(.62+col*.64);
 gl_FragColor=vec4(clamp(tone,0.,1.),1.);
}
`;
const panelVertex='attribute vec3 vPosition;attribute vec2 vUV;varying mediump vec2 uv;uniform mat4 uView,uProjection;void main(){uv=vUV;gl_Position=uProjection*uView*vec4(vPosition,1.);}';
const panelFragment='precision mediump float;varying vec2 uv;uniform sampler2D uScreen;void main(){gl_FragColor=texture2D(uScreen,uv);}';
const norm=v=>{const s=Math.hypot(...v)||1;return v.map(n=>n/s);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function casinoCamera(eye,yaw,pitch,aspect){
 const cp=Math.cos(pitch),direction=[Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp];
 const z=direction.map(x=>-x),x=norm(cross([0,1,0],z)),y=cross(z,x);
 const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
 const f=1/Math.tan(Math.PI/5.6),near=.08,far=64;
 return {view,projection:new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])};
}
// Paint a real game texture, shared by every physical cabinet. No outcome logic
// or extra cues: the same supplied grid is rendered with clear static labels.
function paintSymbol(g,x,y,symbol,col){
 g.save();g.translate(x,y);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.6;g.beginPath();
 const path=pts=>{g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);};
 switch(symbol){
  case 'Croissant':g.arc(0,0,10,Math.PI*.16,Math.PI*1.84);g.arc(5,0,8,Math.PI*1.65,Math.PI*.35,true);g.closePath();g.stroke();break;
  case 'Éclipse':g.arc(0,0,10,0,Math.PI*2);g.stroke();g.beginPath();g.arc(3,-1,7,0,Math.PI*2);g.fill();break;
  case 'Aigle':path([[-11,-6],[-8,2],[-2,5],[0,9],[2,5],[8,2],[11,-6],[5,-2],[0,-4],[-5,-2],[-11,-6]]);g.stroke();break;
  case 'Tour':path([[-7,10],[-7,-8],[-3,-8],[-3,-4],[3,-4],[3,-8],[7,-8],[7,10],[-7,10]]);g.stroke();break;
  case 'Étoile':case 'Quartz':case 'Ambre':{const k=symbol==='Étoile'?10:6;for(let i=0;i<k;i++){const a=i*Math.PI*2/k-Math.PI/2,r=symbol==='Étoile'&&i%2?4:10;const px=Math.cos(a)*r,py=Math.sin(a)*r;i?g.lineTo(px,py):g.moveTo(px,py);}g.closePath();g.stroke();break;}
  case 'Fossile':{for(let i=0;i<24;i++){const a=i*Math.PI/6,r=10-i*.35;const px=Math.cos(a)*r,py=Math.sin(a)*r;i?g.lineTo(px,py):g.moveTo(px,py);}g.stroke();break;}
  case 'Météore':g.arc(3,3,6,0,Math.PI*2);g.stroke();g.beginPath();path([[-10,-10],[-2,-3]]);path([[-10,-4],[-4,1]]);g.stroke();break;
  case 'Volcan':path([[-11,8],[-4,-3],[0,1],[4,-3],[11,8],[-11,8]]);path([[-2,-5],[0,-10],[2,-5]]);g.stroke();break;
  case 'Prisme':path([[0,-10],[-10,9],[10,9],[0,-10]]);path([[0,-10],[0,9]]);g.stroke();break;
  case 'Palette':g.arc(0,0,9,0,Math.PI*2);g.stroke();for(const [a,b] of [[-4,-4],[4,-3],[4,4]]){g.beginPath();g.arc(a,b,1.3,0,Math.PI*2);g.fill();}break;
  case 'Brosse':path([[-6,8],[6,-8],[9,-5],[-3,11],[-6,8]]);g.stroke();break;
  case 'Pixel':g.rect(-8,-8,16,16);g.stroke();g.rect(-4,-4,8,8);g.fill();break;
  case 'Laser':path([[-9,-9],[9,9]]);path([[-9,9],[9,-9]]);g.stroke();break;
 }
 g.restore();
}
export function paintCasinoScreen(g,machine,col,{grid=null,lines=[],active=-1,revealed=3}={}){
 const fill=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h)};
 fill(0,0,480,252,'#131019');fill(7,7,466,238,'#211b25');fill(7,7,466,3,col);
 g.strokeStyle=col;g.lineWidth=1;g.strokeRect(12,12,456,228);
 g.fillStyle=col;g.font='600 25px system-ui';g.fillText(machine.name,23,42);
 const win=new Set(lines.flat()),cells=grid||Array.from({length:9},(_,j)=>machine.symbols[(j+j%3)%5]);
 for(let j=0;j<9;j++){
  const x=23+j%3*148,y=56+Math.floor(j/3)*53;
  fill(x,y,134,45,win.has(j)?'#5b5347':active===j%3?'#3b3041':'#302733');
  g.strokeStyle='#756454';g.strokeRect(x+.5,y+.5,133,44);
  if(win.has(j))fill(x,y+43,134,2,col);
  if(j%3>=revealed){fill(x+14,y+20,104,4,col+'55');continue;}
  paintSymbol(g,x+21,y+23,cells[j],col);
  g.fillStyle='#eee4dc';g.font='14px system-ui';g.fillText(cells[j],x+39,y+28,90);
 }
 g.fillStyle='#c2b5bf';g.font='600 13px system-ui';g.fillText('DÉMO GRATUITE · CRÉDITS FICTIFS',23,234);
}
// Five real ordered reel windows in the physical cabinet texture. Rounded
// cylinders are suggested with static curvature shading; the final grid
// and paylines always come from the deterministic demonstration engine.
export function paintCasinoDemoScreen(g,machine,col,{grid,winningLines=[],revealed=5,bonus=false,progress='Exemples fixes'}={}){
 const fill=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h)};
 fill(0,0,480,252,'#131019');fill(7,7,466,238,'#211b25');fill(7,7,466,3,col);
 g.strokeStyle=col;g.lineWidth=1;g.strokeRect(12,12,456,228);
 g.fillStyle=col;g.font='600 23px system-ui';g.fillText(machine.name,22,39);
 g.fillStyle='#eee4dc';g.font='600 12px system-ui';g.fillText(progress,282,37,177);
 const win=new Set(winningLines.flatMap(l=>l.cells)),left=21,top=47,pitchX=88,pitchY=47,w=83,h=43;
 for(let c=0;c<5;c++){
  const x=left+c*pitchX;fill(x,top-2,w,143,'#100e14');
  for(let r=0;r<3;r++){
   const j=r*5+c,y=top+r*pitchY;
   if(typeof g.createLinearGradient==='function'){
    const grad=g.createLinearGradient(x,y,x,y+h);grad.addColorStop(0,'#1c1720');grad.addColorStop(.38,win.has(j)?'#655c4d':'#4a424a');grad.addColorStop(1,'#211c25');fill(x+2,y,w-4,h,grad);
   }else fill(x+2,y,w-4,h,win.has(j)?'#5b5347':'#302733');
   g.strokeStyle=c<revealed?'#887762':'#544552';g.strokeRect(x+2.5,y+.5,w-5,h-1);
  }
  fill(x+w-2,top-2,2,143,'#b3a28c');
 }
 // Always draw the declared paylines; only the fully settled matched
 // lines get a stronger outline. They never alter or predict a result.
 for(const line of machine.lines){
  const matched=winningLines.some(l=>l.name===line.name);
  g.strokeStyle=matched?col:'#9f938f88';g.lineWidth=matched?2.3:1;
  g.beginPath();for(const [i,j] of line.cells.entries()){const x=left+(j%5)*pitchX+w/2,y=top+Math.floor(j/5)*pitchY+h/2;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
 }
 for(let j=0;j<15;j++){
  const x=left+j%5*pitchX,y=top+Math.floor(j/5)*pitchY,symbol=grid[j];
  if(win.has(j))fill(x+3,y+h-3,w-6,2,col);
  fill(x+12,y+4,w-24,30,'#201b24bb');paintSymbol(g,x+w/2,y+15,symbol,col);
  g.fillStyle='#f0e7dc';g.font='11px system-ui';g.textAlign='center';g.fillText(symbol,x+w/2,y+36,w-8);
 }
 g.textAlign='left';g.fillStyle=bonus?col:'#ded2c8';g.font='600 12px system-ui';
 g.fillText(bonus?'ILLUSTRATION BONUS · AUCUN GAIN':'LIGNES · '+machine.lines.map(l=>l.name).join(' / '),21,202,438);
 g.fillStyle='#c2b5bf';g.font='600 12px system-ui';g.fillText('EXEMPLES FIXES · POINTS FICTIFS SANS VALEUR',21,231,438);
}
function compile(gl,type,src){
 const shader=gl.createShader(type);if(!shader)throw Error('shader');
 gl.shaderSource(shader,src);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(message);}
 return shader;
}
function makeProgram(gl,vs,fs){
 const p=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,vs),f=compile(gl,gl.FRAGMENT_SHADER,fs);
 gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);
 gl.deleteShader(v);gl.deleteShader(f);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){gl.deleteProgram(p);throw Error('shader link');}
 return p;
}
function quad({x,y,z,w,h}){
 const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,zz=z+.003;
 return new Float32Array([l,b,zz,0,1,r,b,zz,1,1,r,t,zz,1,0,l,b,zz,0,1,r,t,zz,1,0,l,t,zz,0,0]);
}
export function createCasinoRenderer(canvas,room){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});
 if(!gl)throw Error('WebGL indisponible');
 const world=makeProgram(gl,sceneVertex,sceneFragment),screenProgram=makeProgram(gl,panelVertex,panelFragment);
 const staticMesh=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,staticMesh);gl.bufferData(gl.ARRAY_BUFFER,room.vertices,gl.STATIC_DRAW);
 const screens=new Map(room.cabinets.map(c=>{
  const buf=gl.createBuffer(),tex=gl.createTexture();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,quad(c.screen),gl.STATIC_DRAW);gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([22,19,25,255]));
  return [c.id,{buf,tex}];
 }));
 function binding(program,n,size,stride,offset){
  const k=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,size,gl.FLOAT,false,stride,offset);return k;
 }
 const worldView=gl.getUniformLocation(world,'uView'),worldProjection=gl.getUniformLocation(world,'uProjection'),eyeUniform=gl.getUniformLocation(world,'uEye');
 const screenView=gl.getUniformLocation(screenProgram,'uView'),screenProjection=gl.getUniformLocation(screenProgram,'uProjection'),screenTexture=gl.getUniformLocation(screenProgram,'uScreen');
 gl.enable(gl.DEPTH_TEST);
 function resize(){
  const density=Math.min(1.35,globalThis.devicePixelRatio||1);
  const w=Math.min(1280,Math.max(1,Math.round(canvas.clientWidth*density))),h=Math.max(1,Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth)));
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
 }
 return {
  paint(id,surface){
   const target=screens.get(id);if(!target)return;
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,target.tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
  },
  frame(eye,yaw,pitch){
   resize();gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.085,.069,.083,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const {view,projection}=casinoCamera(eye,yaw,pitch,canvas.width/canvas.height);
   gl.useProgram(world);gl.uniformMatrix4fv(worldView,false,view);gl.uniformMatrix4fv(worldProjection,false,projection);gl.uniform3fv(eyeUniform,eye);
   gl.bindBuffer(gl.ARRAY_BUFFER,staticMesh);
   const attrs=[binding(world,'vPosition',3,40,0),binding(world,'vNormal',3,40,12),binding(world,'vColor',3,40,24),binding(world,'vEmission',1,40,36)];
   gl.drawArrays(gl.TRIANGLES,0,room.vertices.length/10);
   for(const a of attrs)gl.disableVertexAttribArray(a);
   gl.useProgram(screenProgram);gl.uniformMatrix4fv(screenView,false,view);gl.uniformMatrix4fv(screenProjection,false,projection);gl.uniform1i(screenTexture,0);
   gl.activeTexture(gl.TEXTURE0);
   for(const {buf,tex} of screens.values()){
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);const pa=binding(screenProgram,'vPosition',3,20,0),ta=binding(screenProgram,'vUV',2,20,12);
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(pa);gl.disableVertexAttribArray(ta);
   }
  },
  dispose(){
   for(const {buf,tex} of screens.values()){gl.deleteBuffer(buf);gl.deleteTexture(tex);}
   gl.deleteBuffer(staticMesh);gl.deleteProgram(world);gl.deleteProgram(screenProgram);
  }
 };
}
