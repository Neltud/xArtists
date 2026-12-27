// True planar reflection for the original La mémoire des eaux canal.
// WebGL 1 only: one bounded color/depth target, never the main framebuffer.
// The renderer callback submits the actual above-water canal mesh and clips
// below the measured plane; no recursive reflection or generated scene.
export const CANAL_REFLECTION=Object.freeze({
 y:.0475, bounds:Object.freeze([-274,-86.35,-174,-65.65]),maxSide:512,textureUnit:4
});
export function reflectedView(view,plane=CANAL_REFLECTION.y){
 if(!view||view.length!==16||!Array.from(view).every(Number.isFinite)||!Number.isFinite(plane))return null;
 // Column-major V * R_y: R_y(p)=[x,2h-y,z,1]. For any point on the
 // plane, P*V*R_y*p equals P*V*p, preserving exact screen registration.
 const result=new Float32Array(view);
 for(let i=0;i<4;i++){result[4+i]=-view[4+i];result[12+i]=view[12+i]+2*plane*view[4+i]}
 return result;
}
export function reflectedEye(eye,plane=CANAL_REFLECTION.y){
 return Array.isArray(eye)&&eye.length===3&&eye.every(Number.isFinite)&&Number.isFinite(plane)
  ?[eye[0],2*plane-eye[1],eye[2]]:null;
}
export function planarSize(width,height,limit=CANAL_REFLECTION.maxSide){
 if(![width,height,limit].every(Number.isFinite)||width<1||height<1||limit<64)return null;
 const scale=Math.min(1,Math.floor(limit)/Math.max(width,height)),w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
 if(w<32||h<32)return null;return {width:w,height:h,pixels:w*h};
}
export function canalReflectionEligible({near=false,original=false,inside=false,overview=false,inspection=false,cinematic=false,quality='auto',renderScale=0,eye=null}={}){
 return !!near&&!!original&&!inside&&!overview&&!inspection&&!cinematic&&quality!=='performance'&&renderScale>=.75&&
  Array.isArray(eye)&&eye.length===3&&eye.every(Number.isFinite)&&eye[1]>CANAL_REFLECTION.y+.15;
}
// Pure reference for the sampling mask. The source water is a 12-triangle
// box; its top surface y=.0475 is planar, lower/vertical faces are not.
export function isCanalReflectionSurface(x,y,z,normalY,kind){
 const [x0,z0,x1,z1]=CANAL_REFLECTION.bounds;
 return [x,y,z,normalY,kind].every(Number.isFinite)&&kind===8&&normalY>.85&&Math.abs(y-CANAL_REFLECTION.y)<.012&&
  x>=x0-.01&&x<=x1+.01&&z>=z0-.01&&z<=z1+.01;
}
export function createCanalReflection(gl){
 const unit=gl.TEXTURE0+CANAL_REFLECTION.textureUnit;
 let target=null,dummy=null,failed=false,ready=false;
 function destroyTarget(){
  if(!target)return;gl.deleteFramebuffer(target.fbo);gl.deleteRenderbuffer(target.depth);gl.deleteTexture(target.texture);target=null;ready=false;
 }
 function dummyTexture(){
  if(dummy)return dummy;
  dummy=gl.createTexture();if(!dummy)throw Error('Canal reflection dummy allocation');
  gl.bindTexture(gl.TEXTURE_2D,dummy);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return dummy;
 }
 function allocate(size){
  if(target&&target.width===size.width&&target.height===size.height)return;
  // Unbind old target before deletion; never sample an attached texture.
  gl.bindTexture(gl.TEXTURE_2D,dummyTexture());destroyTarget();
  const texture=gl.createTexture(),depth=gl.createRenderbuffer(),fbo=gl.createFramebuffer();
  target={texture,depth,fbo,...size};
  if(!texture||!depth||!fbo)throw Error('Canal reflection target allocation');
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size.width,size.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size.width,size.height);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Canal reflection framebuffer incomplete');
 }
 const restoreEnabled=(cap,enabled)=>enabled?gl.enable(cap):gl.disable(cap);
 return {
  // The actual caller owns shader uniforms and draw attributes, and restores
  // its main view/eye immediately after this callback. This object restores
  // all framebuffer, viewport, texture and raster state it changes.
  render({view,eye,width,height,sky,draw}){
   ready=false;
   if(failed||gl.isContextLost()||typeof draw!=='function'||!Array.isArray(sky)||sky.length!==3||!sky.every(Number.isFinite))return false;
   const mirrored=reflectedView(view),mirrorEye=reflectedEye(eye);
   if(!mirrored||!mirrorEye||eye[1]<=CANAL_REFLECTION.y+.15)return false;
   const limit=Math.min(CANAL_REFLECTION.maxSide,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),size=planarSize(width,height,limit);
   if(!size||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<=CANAL_REFLECTION.textureUnit)return false;
   const state={framebuffer:gl.getParameter(gl.FRAMEBUFFER_BINDING),renderbuffer:gl.getParameter(gl.RENDERBUFFER_BINDING),viewport:gl.getParameter(gl.VIEWPORT),
    active:gl.getParameter(gl.ACTIVE_TEXTURE),front:gl.getParameter(gl.FRONT_FACE),clearColor:gl.getParameter(gl.COLOR_CLEAR_VALUE),clearDepth:gl.getParameter(gl.DEPTH_CLEAR_VALUE),
    depthMask:gl.getParameter(gl.DEPTH_WRITEMASK),colorMask:gl.getParameter(gl.COLOR_WRITEMASK),depth:gl.isEnabled(gl.DEPTH_TEST),scissor:gl.isEnabled(gl.SCISSOR_TEST),blend:gl.isEnabled(gl.BLEND)};
   gl.activeTexture(unit);state.texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
   try{
    allocate(size);gl.bindFramebuffer(gl.FRAMEBUFFER,target.fbo);
    gl.bindTexture(gl.TEXTURE_2D,dummyTexture()); // no attached-texture feedback even if sampler is active
    gl.viewport(0,0,size.width,size.height);gl.frontFace(state.front===gl.CCW?gl.CW:gl.CCW);
    gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.colorMask(true,true,true,true);
    gl.clearColor(...sky,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    draw({view:mirrored,eye:mirrorEye,plane:CANAL_REFLECTION.y});ready=true;return true;
   }catch{
    failed=true;destroyTarget();return false;
   }finally{
    gl.bindFramebuffer(gl.FRAMEBUFFER,state.framebuffer);gl.bindRenderbuffer(gl.RENDERBUFFER,state.renderbuffer);
    gl.viewport(...state.viewport);gl.frontFace(state.front);gl.clearColor(...state.clearColor);gl.clearDepth(state.clearDepth);
    gl.depthMask(state.depthMask);gl.colorMask(...state.colorMask);
    restoreEnabled(gl.DEPTH_TEST,state.depth);restoreEnabled(gl.SCISSOR_TEST,state.scissor);restoreEnabled(gl.BLEND,state.blend);
    // A previous reflection texture may have been deleted during resize.
    gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,state.texture&&gl.isTexture(state.texture)?state.texture:null);gl.activeTexture(state.active);
   }
  },
  // Reserve texture unit 4; HDR uses 3, surface material pack uses 5.
  bind(sampler,valid,viewport,width,height,enabled=true){
   gl.uniform1i(sampler,CANAL_REFLECTION.textureUnit);
   gl.uniform1f(valid,enabled&&ready&&target?1:0);gl.uniform2f(viewport,Math.max(1,width),Math.max(1,height));
   const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(unit);
   try{gl.bindTexture(gl.TEXTURE_2D,enabled&&ready&&target?target.texture:dummyTexture())}
   catch{failed=true;ready=false;gl.uniform1f(valid,0)}
   finally{gl.activeTexture(active)}
  },
  disable(){ready=false;},
  status(){return {ready,failed,width:target?.width||0,height:target?.height||0,pixels:target?.pixels||0}},
  dispose(){ready=false;destroyTarget();if(dummy)gl.deleteTexture(dummy);dummy=null;failed=true;}
 };
}
