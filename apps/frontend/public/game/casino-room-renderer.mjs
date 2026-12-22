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
 return tone*(.34+.66*nd)/(1.+d*.17);
}
void main(){
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 vec3 lights=vec3(.29,.30,.34);
 lights+=lamp(vec3(0.,3.25,.25),vec3(.91,.70,.46),N);
 lights+=lamp(vec3(-3.65,2.95,-5.7),vec3(.81,.48,.26),N);
 lights+=lamp(vec3(3.65,2.95,-5.7),vec3(.42,.64,.65),N);
 lights+=lamp(vec3(0.,2.85,-6.2),vec3(.49,.58,.85),N);
 lights+=lamp(vec3(-3.1,2.5,3.8),vec3(.56,.36,.25),N);
 lights+=lamp(vec3(3.4,2.45,3.5),vec3(.48,.57,.45),N);
 vec3 axis=abs(N);vec2 uv=axis.y>.7?p.xz:(axis.x>axis.z?p.zy:p.xy);
 float nearFade=1.-smoothstep(3.,10.,length(p-uEye));
 float micro=1.+(grain(floor(uv*40.))-.5)*.11*nearFade;
 float seams=1.;
 if(axis.y>.8&&p.y<.03){vec2 tile=fract(uv*vec2(1.4,1.6));vec2 d=min(tile,1.-tile);
 seams=mix(.81,1.,smoothstep(.012,.036,min(d.x,d.y))); }
 float contact=mix(.64,1.,smoothstep(.0,.48,p.y));
 vec3 base=c*micro*seams;
 vec3 col=base*lights*contact+base*max(0.,e)*1.25;
 if(axis.y>.8&&p.y<.03)col+=vec3(.067,.041,.028)*pow(1.-abs(dot(N,normalize(uEye-p))),4.)*clamp(lights.r,0.,1.);
 vec3 tone=col/(.55+col*.57);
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
 const f=1/Math.tan(Math.PI/5.6),near=.08,far=42;
 return {view,projection:new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])};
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
  const w=Math.min(1360,Math.max(1,Math.round(canvas.clientWidth*density))),h=Math.max(1,Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth)));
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
