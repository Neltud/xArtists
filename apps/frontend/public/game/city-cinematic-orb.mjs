// Optional, silent cinematic VFX. Nothing runs unless called by an approved
// cinematic controller. All timing is absolute and scrub/reverse safe. No text,
// audio, external assets, state mutation, actual player movement or transactions.
export const ORB_TRIANGLE_BUDGET=640, CODE_EDGE_BUDGET=384;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const valid3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// Timeline is normalized to this shot alone. Start/meet positions come from
// the authored drone path, not gameplay position or remote data.
export function cinematicOrbCue(t,{start,target,reducedMotion=false}={}){
 if(!valid3(start)||!valid3(target))return null;
 t=clamp(Number.isFinite(t)?t:0);
 const arrive=smooth(.04,.62,t),reveal=smooth(.64,.86,t);
 const center=reducedMotion||arrive===1?target.slice():arrive===0?start.slice():mix(start,target,arrive);
 const code=reducedMotion?0:smooth(.57,.69,t)*(1-smooth(.80,.96,t));
 const opacity=smooth(0,.12,t)*(1-reveal),radius=.42+.31*smooth(.42,.64,t)-.10*reveal;
 // Actor stays hidden during descent. Controller can use reveal as a real
 // material blend if supported; otherwise switch once under the soft core.
 return Object.freeze({center:Object.freeze(center),radius,opacity,halo:opacity*(reducedMotion?.22:.60),
  dissolve:reducedMotion?0:reveal,code,actorReveal:reveal,actorVisible:reveal>=.50});
}
// Real 3D sphere vertices with stable UV-free normals and no random animation.
export function orbSphereGeometry(rows=12,cols=24){
 if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<4||cols<6||2*cols*(rows-1)>ORB_TRIANGLE_BUDGET)throw Error('orb geometry budget');
 const p=[],point=(j,i)=>{const lat=-Math.PI/2+Math.PI*j/rows,a=2*Math.PI*i/cols;return [Math.cos(lat)*Math.cos(a),Math.sin(lat),Math.cos(lat)*Math.sin(a)]};
 const tri=(a,b,c)=>p.push(...a,...b,...c);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=point(j,i),b=point(j,i+1),c=point(j+1,i+1),d=point(j+1,i);
  if(j>0)tri(a,b,c);if(j<rows-1)tri(a,c,d);
 }
 return new Float32Array(p);
}
// Select meaningful actual mesh edges near the shot; deduplicate quantized
// undirected edges. Bounded deterministic stratified scan avoids rebuilding
// full city meshes or a second renderer. Coordinates remain the scene's own.
export function cinematicCodeEdges(positions,center,{radius=32,maxEdges=CODE_EDGE_BUDGET}={}){
 if(!valid3(center)||!positions||!Number.isInteger(positions.length)||positions.length%9||!Number.isFinite(radius)||radius<=0||!Number.isInteger(maxEdges)||maxEdges<1||maxEdges>CODE_EDGE_BUDGET)return new Float32Array();
 const n=positions.length/9,step=Math.max(1,Math.floor(n/8192)),out=[],seen=new Set(),r2=radius*radius;
 const key=p=>p.map(x=>Math.round(x*100)).join(',');
 // Rotate the sampling phase deterministically from the focus point so the
 // same shot gets identical geometry even when scrubbing backwards.
 const offset=Math.min(step-1,Math.abs(Math.floor(center[0]*37+center[2]*19))%step);
 for(let j=offset;j<n&&out.length/6<maxEdges;j+=step){
  const a=Array.from(positions.slice(j*9,j*9+3)),b=Array.from(positions.slice(j*9+3,j*9+6)),c=Array.from(positions.slice(j*9+6,j*9+9));
  if(![a,b,c].every(valid3))continue;
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
   const d2=u.reduce((s,x,i)=>s+(x-v[i])**2,0),mid=u.map((x,i)=>(x+v[i])/2);
   if(d2<.0225||d2>144||mid.reduce((s,x,i)=>s+(x-center[i])**2,0)>r2)continue;
   const ku=key(u),kv=key(v),id=ku<kv?ku+'|'+kv:kv+'|'+ku;if(seen.has(id))continue;
   seen.add(id);out.push(...u,...v);if(out.length/6===maxEdges)break;
  }
 }
 return new Float32Array(out);
}
// Front of sphere: softly shaded emissive body and a stable breakup pattern.
// Halo: camera-facing continuous Gaussian falloff with no transparent square.
// Lattice: existing world-space triangle edges, depth-tested, no text overlay.
const VERTEX=`precision mediump int;attribute vec3 a;uniform mat4 v,proj;uniform vec3 center;uniform float radius;uniform int layer;varying vec3 local;varying vec3 normalView;
void main(){
 local=a;
 if(layer==2){normalView=vec3(0.,0.,1.);gl_Position=proj*v*vec4(a,1.);gl_Position.z-=.00015*gl_Position.w;}
 else if(layer==1){normalView=vec3(0.,0.,1.);vec4 q=v*vec4(center,1.);q.xy+=a.xy*radius*2.7;gl_Position=proj*q;}
 else{normalView=normalize(mat3(v)*a);gl_Position=proj*v*vec4(center+a*radius,1.);}
}`;
const FRAGMENT=`precision mediump float;precision mediump int;uniform int layer;uniform float opacity,halo,dissolve,code;varying vec3 local;varying vec3 normalView;
float hash(vec3 p){return fract(sin(dot(mod(p,vec3(53.)),vec3(12.9898,31.416,7.23)))*4375.85);}
void main(){
 if(layer==2){gl_FragColor=vec4(.22,.86,.92,code*.48);return;}
 if(layer==1){float r=dot(local.xy,local.xy);float f=exp(-4.3*r)*(1.-smoothstep(.48,1.,r));gl_FragColor=vec4(.99,.69,.32,halo*f*.76);return;}
 float facing=clamp(normalView.z,0.,1.);if(facing<=.0)discard;
 float breakup=smoothstep(dissolve-.10,dissolve+.10,hash(floor(local*11.)));
 float falloff=smoothstep(0.,.26,facing);
 vec3 tint=mix(vec3(.99,.56,.20),vec3(1.,.98,.83),pow(facing,.45));
 gl_FragColor=vec4(tint,opacity*falloff*mix(1.,breakup,smoothstep(.02,.35,dissolve)));
}`;
export const CINEMATIC_ORB_SHADERS=Object.freeze({vertex:VERTEX,fragment:FRAGMENT});
const QUAD=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]);
function compile(gl,type,src){const s=gl.createShader(type);if(!s)throw Error('cinematic shader unavailable');gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e)}return s}
// Renderer owns exactly three GPU buffers and one program. Call only after
// opaque world+actor pass; the caller must explicitly prepare and dispose it.
// Existing renderer rebinds its vertex attributes each draw; restore the single
// attribute pointer as well as blend, depth, bound program and buffer.
export function createCinematicOrbRenderer(gl){
 const program=gl.createProgram();if(!program)throw Error('cinematic program unavailable');let vs,fs;const buffers=[];
 try{
  vs=compile(gl,gl.VERTEX_SHADER,VERTEX);fs=compile(gl,gl.FRAGMENT_SHADER,FRAGMENT);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const attr=gl.getAttribLocation(program,'a'),U=Object.fromEntries(['v','proj','center','radius','layer','opacity','halo','dissolve','code'].map(k=>[k,gl.getUniformLocation(program,k)])),sphere=orbSphereGeometry();
  const old=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  try{for(const data of [sphere,QUAD,new Float32Array()]){const b=gl.createBuffer();if(!b)throw Error('cinematic buffer unavailable');buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)}}finally{gl.bindBuffer(gl.ARRAY_BUFFER,old)}
  let edgeCount=0,dead=false;
  return {setEdges(edges){
   if(dead)return false;
   if(!(edges instanceof Float32Array)||edges.length%6||edges.length/6>CODE_EDGE_BUDGET||!edges.every(Number.isFinite))return false;
   const prev=gl.getParameter(gl.ARRAY_BUFFER_BINDING);try{gl.bindBuffer(gl.ARRAY_BUFFER,buffers[2]);gl.bufferData(gl.ARRAY_BUFFER,edges,gl.STATIC_DRAW);edgeCount=edges.length/3;return true}finally{gl.bindBuffer(gl.ARRAY_BUFFER,prev)}
  },draw(cue,{v,proj}={}){
   if(dead||!cue||!valid3(cue.center)||!v||!proj||!Number.isFinite(cue.radius)||cue.radius<=0||![cue.opacity,cue.halo,cue.code,cue.dissolve].every(Number.isFinite))return 0;
   if(cue.opacity<=0&&cue.halo<=0&&cue.code<=0)return 0;
   const state={program:gl.getParameter(gl.CURRENT_PROGRAM),buffer:gl.getParameter(gl.ARRAY_BUFFER_BINDING),depth:gl.isEnabled(gl.DEPTH_TEST),blend:gl.isEnabled(gl.BLEND),cull:gl.isEnabled(gl.CULL_FACE),mask:gl.getParameter(gl.DEPTH_WRITEMASK),
    srcRGB:gl.getParameter(gl.BLEND_SRC_RGB),dstRGB:gl.getParameter(gl.BLEND_DST_RGB),srcAlpha:gl.getParameter(gl.BLEND_SRC_ALPHA),dstAlpha:gl.getParameter(gl.BLEND_DST_ALPHA),eqRGB:gl.getParameter(gl.BLEND_EQUATION_RGB),eqAlpha:gl.getParameter(gl.BLEND_EQUATION_ALPHA),
    enabled:gl.getVertexAttrib(attr,gl.VERTEX_ATTRIB_ARRAY_ENABLED),attribBuffer:gl.getVertexAttrib(attr,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),size:gl.getVertexAttrib(attr,gl.VERTEX_ATTRIB_ARRAY_SIZE),type:gl.getVertexAttrib(attr,gl.VERTEX_ATTRIB_ARRAY_TYPE),normalized:gl.getVertexAttrib(attr,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED),stride:gl.getVertexAttrib(attr,gl.VERTEX_ATTRIB_ARRAY_STRIDE),offset:gl.getVertexAttribOffset(attr,gl.VERTEX_ATTRIB_ARRAY_POINTER)};
   let draws=0;
   const draw=(layer,buffer,mode,count)=>{gl.uniform1i(U.layer,layer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,0,0);gl.drawArrays(mode,0,count);draws++};
   try{
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.depthMask(false);gl.blendEquation(gl.FUNC_ADD);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ZERO,gl.ONE);
    gl.uniformMatrix4fv(U.v,false,v);gl.uniformMatrix4fv(U.proj,false,proj);gl.uniform3fv(U.center,cue.center);gl.uniform1f(U.radius,cue.radius);
    for(const k of ['opacity','halo','code','dissolve'])gl.uniform1f(U[k],clamp(cue[k]));
    gl.enableVertexAttribArray(attr);
    if(cue.code>0&&edgeCount)draw(2,buffers[2],gl.LINES,edgeCount);
    if(cue.halo>0)draw(1,buffers[1],gl.TRIANGLES,6);
    if(cue.opacity>0)draw(0,buffers[0],gl.TRIANGLES,sphere.length/3);
   }finally{
    if(state.attribBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,state.attribBuffer);gl.vertexAttribPointer(attr,state.size,state.type,state.normalized,state.stride,state.offset)}
    if(!state.enabled)gl.disableVertexAttribArray(attr);
    gl.bindBuffer(gl.ARRAY_BUFFER,state.buffer);gl.useProgram(state.program);gl.depthMask(state.mask);
    gl.blendEquationSeparate(state.eqRGB,state.eqAlpha);gl.blendFuncSeparate(state.srcRGB,state.dstRGB,state.srcAlpha,state.dstAlpha);
    for(const [cap,on] of [[gl.DEPTH_TEST,state.depth],[gl.BLEND,state.blend],[gl.CULL_FACE,state.cull]])on?gl.enable(cap):gl.disable(cap);
   }return draws;
  },dispose(){if(dead)return;dead=true;for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program)}};
 }catch(e){for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program);throw e}finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs)}
}
