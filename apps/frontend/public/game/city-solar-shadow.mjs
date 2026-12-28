// Cached directional depth from actual static world geometry, not an ellipse.
// Local quality-only outdoor pass: no dynamic actors, interiors or remote assets.
import {staticVisibleRanges} from './city-static-culling.mjs';
export const SOLAR_SHADOW=Object.freeze({size:1024,radius:55,near:1,far:240,height:125,cell:12,sunStep:.025,textureUnit:7});
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(x=>x/Math.hypot(...a));
const snap=(x,s)=>Math.round(x/s)*s;
export function solarShadowFrame(focus,sun){
 if(!focus||![focus.x,focus.z,...(sun||[])].every(Number.isFinite)||sun?.length!==3||sun[1]<.28)return null;
 const quantized=sun.map(x=>snap(x,SOLAR_SHADOW.sunStep));if(Math.hypot(quantized[0],quantized[2])<.001)quantized[2]=SOLAR_SHADOW.sunStep;
 const direction=unit(quantized);
 const z=direction,x=unit(cross([0,1,0],z)),y=cross(z,x);
 const target=[snap(focus.x,SOLAR_SHADOW.cell),5,snap(focus.z,SOLAR_SHADOW.cell)],eye=target.map((v,i)=>v+z[i]*SOLAR_SHADOW.height);
 const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
 const {radius:r,near:n,far:f}=SOLAR_SHADOW;
 const projection=new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
 const matrix=new Float32Array(16);for(let c=0;c<4;c++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)matrix[c*4+row]+=projection[k*4+row]*view[c*4+k];
 return {view,projection,matrix,key:[...target,...direction].join(',')};
}
export function solarShadowEligible({quality,renderScale,inside,overview,cinematic,reduced,daylight,sun,width,height}){
 return quality==='quality'&&renderScale>=.85&&!inside&&!overview&&!cinematic&&!reduced&&width>=800&&height>=480&&daylight>.40&&sun?.[1]>=.28;
}
export const shadowVertex='attribute vec3 p;uniform mat4 lightMatrix;varying highp float lightDepth;void main(){gl_Position=lightMatrix*vec4(p,1.);lightDepth=gl_Position.z*.5+.5;}';
// 16-bit two-channel normalized depth; 65535 is reserved as cleared far plane.
export const shadowFragment='precision highp float;varying highp float lightDepth;void main(){float d=floor(clamp(lightDepth,0.,1.)*65534.);gl_FragColor=vec4(floor(d/256.)/255.,mod(d,256.)/255.,0.,1.);}';
export function createSolarShadow(gl){
 const {size,textureUnit}=SOLAR_SHADOW;
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<size||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<=textureUnit||!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision)return null;
 let program,texture,depth,fbo,vs,fs,cached=null,failed=false,triangles=0;
 const cleanup=()=>{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);if(program)gl.deleteProgram(program);if(texture)gl.deleteTexture(texture);if(depth)gl.deleteRenderbuffer(depth);if(fbo)gl.deleteFramebuffer(fbo)};
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('solar depth shader')}return s};
 const active=gl.getParameter(gl.ACTIVE_TEXTURE),oldFbo=gl.getParameter(gl.FRAMEBUFFER_BINDING),oldDepth=gl.getParameter(gl.RENDERBUFFER_BINDING);
 gl.activeTexture(gl.TEXTURE0+textureUnit);const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
 try{
  vs=compile(gl.VERTEX_SHADER,shadowVertex);fs=compile(gl.FRAGMENT_SHADER,shadowFragment);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('solar depth program');
  texture=gl.createTexture();depth=gl.createRenderbuffer();fbo=gl.createFramebuffer();
  if(!texture||!depth||!fbo)throw Error('solar depth target');
  gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.NEAREST);
  for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('solar depth framebuffer');
 }catch{cleanup();return null}
 finally{gl.bindFramebuffer(gl.FRAMEBUFFER,oldFbo);gl.bindRenderbuffer(gl.RENDERBUFFER,oldDepth);gl.bindTexture(gl.TEXTURE_2D,oldTexture);gl.activeTexture(active)}
 const pos=gl.getAttribLocation(program,'p'),matrix=gl.getUniformLocation(program,'lightMatrix');
 return {
  update(frame,world){
   if(failed||!frame||!world?.p||!world.cullPlan)return false;
   if(cached?.key===frame.key)return true;
   const state={fbo:gl.getParameter(gl.FRAMEBUFFER_BINDING),viewport:gl.getParameter(gl.VIEWPORT),clear:gl.getParameter(gl.COLOR_CLEAR_VALUE),program:gl.getParameter(gl.CURRENT_PROGRAM),buffer:gl.getParameter(gl.ARRAY_BUFFER_BINDING),dither:gl.isEnabled(gl.DITHER)};
   try{
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,size,size);gl.disable(gl.DITHER);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);gl.uniformMatrix4fv(matrix,false,frame.matrix);gl.bindBuffer(gl.ARRAY_BUFFER,world.p);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);
    const ranges=staticVisibleRanges(world.cullPlan,frame.view,frame.projection,world.count);triangles=ranges.reduce((n,r)=>n+r.count/3,0);
    for(const r of ranges)gl.drawArrays(gl.TRIANGLES,r.first,r.count);
    cached=frame;return true;
   }catch{failed=true;cached=null;return false}
   finally{gl.disableVertexAttribArray(pos);gl.bindBuffer(gl.ARRAY_BUFFER,state.buffer);gl.useProgram(state.program);gl.bindFramebuffer(gl.FRAMEBUFFER,state.fbo);gl.viewport(...state.viewport);gl.clearColor(...state.clear);if(state.dither)gl.enable(gl.DITHER)}
  },
  bind(u,ready){gl.uniform1i(u.solarShadowMap,textureUnit);gl.uniform1f(u.solarShadowReady,ready&&cached?1:0);if(ready&&cached){const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+textureUnit);gl.bindTexture(gl.TEXTURE_2D,texture);gl.activeTexture(active);gl.uniformMatrix4fv(u.solarShadowMatrix,false,cached.matrix)}},
  status(){return {triangles,cache:cached?.key||'',failed}}
 };
}
