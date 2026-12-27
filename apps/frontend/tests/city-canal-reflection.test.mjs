import test from 'node:test';
import assert from 'node:assert/strict';
import {CANAL_REFLECTION,reflectedView,reflectedEye,planarSize,canalReflectionEligible,isCanalReflectionSurface,createCanalReflection} from '../public/game/city-canal-reflection.mjs';
import {waterMeshGroups} from '../public/game/city-water-memory-pack.mjs';

const mul=(m,p)=>[0,1,2,3].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]*p[3]);
test('actual authored canal water plane and triangle budget are measured, not guessed',()=>{
 const water=waterMeshGroups.filter(g=>g.tag==='water');assert.equal(water.length,1);assert.equal(water[0].triangles,12);
 const g=water[0],p=new Int16Array(Uint8Array.from(atob(g.positions),c=>c.charCodeAt(0)).buffer),xs=[],ys=[],zs=[];
 for(let i=0;i<p.length;i+=3){xs.push(-200-p[i+1]/200);ys.push(p[i+2]/200*.85+.005+.085);zs.push(-76-p[i]/200*1.15)}
 assert(Math.abs(Math.max(...ys)-CANAL_REFLECTION.y)<1e-10);
 assert.deepEqual([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],CANAL_REFLECTION.bounds);
 assert(waterMeshGroups.reduce((n,g)=>n+g.triangles,0)<=60000);
 assert(isCanalReflectionSurface(-200,CANAL_REFLECTION.y,-76,1,8));
 assert(!isCanalReflectionSurface(-200,Math.min(...ys),-76,1,8));
 assert(!isCanalReflectionSurface(-200,CANAL_REFLECTION.y,-76,0,8));
 assert(!isCanalReflectionSurface(-200,CANAL_REFLECTION.y,-76,1,3));
 assert(!isCanalReflectionSurface(109,CANAL_REFLECTION.y,127,1,8));
});
test('reflected V*R registers every actual water-plane point and mirrors real geometry',()=>{
 const yaw=.71,c=Math.cos(yaw),s=Math.sin(yaw),h=CANAL_REFLECTION.y;
 const view=new Float32Array([c,0,s,0,0,1,0,0,-s,0,c,0,11,-4,29,1]),r=reflectedView(view);
 const eye=reflectedEye([-180,2.4,-81]);assert(Math.abs(eye[1]-(2*h-2.4))<1e-9);
 const eq=(a,b)=>a.forEach((v,i)=>assert(Math.abs(v-b[i])<2e-6));
 for(const x of [-274,-200,-174])for(const z of [-86.35,-76,-65.65])eq(mul(r,[x,h,z,1]),mul(view,[x,h,z,1]));
 eq(mul(r,[-200,7,-76,1]),mul(view,[-200,2*h-7,-76,1]));
 assert.equal(reflectedView([1,2]),null);assert.equal(reflectedEye([1,NaN,3]),null);
});
test('bounded framebuffer budget and quality policy fail closed',()=>{
 assert.deepEqual(planarSize(1280,720),{width:512,height:288,pixels:147456});
 assert.deepEqual(planarSize(390,844),{width:237,height:512,pixels:121344});
 assert.equal(planarSize(10000,1),null);assert.equal(planarSize(1,1,32),null);
 assert(planarSize(1920,1920).pixels*6<=1572864);
 const p={near:true,original:true,quality:'quality',renderScale:.8,eye:[-180,2,-81]};
 assert(canalReflectionEligible(p));
 for(const o of [{near:false},{original:false},{inside:true},{overview:true},{inspection:true},{cinematic:true},{quality:'performance'},{renderScale:.65},{eye:[-180,.05,-81]}])assert(!canalReflectionEligible({...p,...o}));
});
function mock({complete=true,units=8}={}){
 const gl={},handles=new Set(),bindings=new Map(),enabled=new Set(),uniforms=new Map(),calls=[];
 const names=['TEXTURE0','TEXTURE_2D','RGBA','UNSIGNED_BYTE','TEXTURE_MIN_FILTER','TEXTURE_MAG_FILTER','TEXTURE_WRAP_S','TEXTURE_WRAP_T','NEAREST','LINEAR','CLAMP_TO_EDGE','FRAMEBUFFER','RENDERBUFFER','DEPTH_COMPONENT16','COLOR_ATTACHMENT0','DEPTH_ATTACHMENT','FRAMEBUFFER_COMPLETE','MAX_TEXTURE_SIZE','MAX_RENDERBUFFER_SIZE','MAX_TEXTURE_IMAGE_UNITS','FRAMEBUFFER_BINDING','RENDERBUFFER_BINDING','TEXTURE_BINDING_2D','VIEWPORT','ACTIVE_TEXTURE','FRONT_FACE','CCW','CW','COLOR_CLEAR_VALUE','DEPTH_CLEAR_VALUE','DEPTH_WRITEMASK','COLOR_WRITEMASK','DEPTH_TEST','SCISSOR_TEST','BLEND','COLOR_BUFFER_BIT','DEPTH_BUFFER_BIT'];
 names.forEach((n,i)=>gl[n]=100+i*10);
 const unit=gl.TEXTURE0+4,main={},priorTex={},priorDepth={};handles.add(priorTex);
 const state=new Map([[gl.MAX_TEXTURE_SIZE,2048],[gl.MAX_RENDERBUFFER_SIZE,2048],[gl.MAX_TEXTURE_IMAGE_UNITS,units],[gl.FRAMEBUFFER_BINDING,main],[gl.RENDERBUFFER_BINDING,priorDepth],[gl.VIEWPORT,[10,20,900,520]],[gl.ACTIVE_TEXTURE,gl.TEXTURE0+2],[gl.FRONT_FACE,gl.CCW],[gl.COLOR_CLEAR_VALUE,[.1,.2,.3,1]],[gl.DEPTH_CLEAR_VALUE,.8],[gl.DEPTH_WRITEMASK,false],[gl.COLOR_WRITEMASK,[true,false,true,false]]]);
 bindings.set(unit,priorTex);enabled.add(gl.SCISSOR_TEST);enabled.add(gl.BLEND);
 const make=kind=>{const h={kind};handles.add(h);return h};
 gl.createTexture=()=>make('texture');gl.createFramebuffer=()=>make('fbo');gl.createRenderbuffer=()=>make('depth');
 gl.deleteTexture=gl.deleteFramebuffer=gl.deleteRenderbuffer=h=>handles.delete(h);
 gl.isTexture=h=>handles.has(h);gl.isContextLost=()=>false;
 gl.getParameter=k=>k===gl.TEXTURE_BINDING_2D?bindings.get(state.get(gl.ACTIVE_TEXTURE))??null:state.get(k);
 gl.activeTexture=u=>state.set(gl.ACTIVE_TEXTURE,u);gl.bindTexture=(_,h)=>bindings.set(state.get(gl.ACTIVE_TEXTURE),h);
 gl.bindFramebuffer=(_,h)=>state.set(gl.FRAMEBUFFER_BINDING,h);gl.bindRenderbuffer=(_,h)=>state.set(gl.RENDERBUFFER_BINDING,h);
 gl.texImage2D=(...a)=>calls.push(['texImage',a[3],a[4]]);gl.texParameteri=()=>{};
 gl.renderbufferStorage=(...a)=>calls.push(['depth',a[2],a[3]]);
 gl.framebufferTexture2D=(_,__,___,h)=>state.get(gl.FRAMEBUFFER_BINDING).texture=h;gl.framebufferRenderbuffer=()=>{};
 gl.checkFramebufferStatus=()=>complete?gl.FRAMEBUFFER_COMPLETE:0;
 gl.viewport=(...a)=>state.set(gl.VIEWPORT,a);gl.frontFace=v=>state.set(gl.FRONT_FACE,v);gl.clearColor=(...a)=>state.set(gl.COLOR_CLEAR_VALUE,a);
 gl.clearDepth=v=>state.set(gl.DEPTH_CLEAR_VALUE,v);gl.depthMask=v=>state.set(gl.DEPTH_WRITEMASK,v);gl.colorMask=(...a)=>state.set(gl.COLOR_WRITEMASK,a);
 gl.isEnabled=cap=>enabled.has(cap);gl.enable=cap=>enabled.add(cap);gl.disable=cap=>enabled.delete(cap);gl.clear=()=>calls.push(['clear']);
 gl.uniform1i=gl.uniform1f=(u,v)=>uniforms.set(u,v);gl.uniform2f=(u,x,y)=>uniforms.set(u,[x,y]);
 return {gl,state,bindings,enabled,uniforms,calls,unit,main,priorTex,priorDepth,handles};
}
const view=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
test('FBO draws true mirrored scene without texture feedback; restores all raster state and reuses bounded target',()=>{
 const b=mock(),{gl,state,bindings,enabled,unit,main,priorTex,priorDepth}=b,r=createCanalReflection(gl);
 let draws=0;
 const draw=({view:rv,eye,plane})=>{draws++;assert.equal(rv[5],-1);assert(eye[1]<plane);assert.equal(gl.getParameter(gl.FRONT_FACE),gl.CW);
  const target=gl.getParameter(gl.FRAMEBUFFER_BINDING);assert.notEqual(target,main);assert.notEqual(bindings.get(unit),target.texture);
  assert.deepEqual(gl.getParameter(gl.VIEWPORT),[0,0,512,288]);assert(gl.isEnabled(gl.DEPTH_TEST));assert(!gl.isEnabled(gl.BLEND));};
 const args={view,eye:[-180,2,-81],width:1280,height:720,sky:[.1,.2,.3],draw};
 assert(r.render(args));assert(r.render(args));assert.equal(draws,2);assert.equal(b.calls.filter(a=>a[0]==='depth').length,1);
 assert.equal(state.get(gl.FRAMEBUFFER_BINDING),main);assert.equal(state.get(gl.RENDERBUFFER_BINDING),priorDepth);assert.equal(bindings.get(unit),priorTex);
 assert.deepEqual(state.get(gl.VIEWPORT),[10,20,900,520]);assert.equal(state.get(gl.FRONT_FACE),gl.CCW);assert.equal(state.get(gl.ACTIVE_TEXTURE),gl.TEXTURE0+2);
 assert.deepEqual(state.get(gl.COLOR_CLEAR_VALUE),[.1,.2,.3,1]);assert.equal(state.get(gl.DEPTH_CLEAR_VALUE),.8);
 assert.equal(state.get(gl.DEPTH_WRITEMASK),false);assert.deepEqual(state.get(gl.COLOR_WRITEMASK),[true,false,true,false]);assert(enabled.has(gl.SCISSOR_TEST)&&enabled.has(gl.BLEND)&&!enabled.has(gl.DEPTH_TEST));
 r.bind('sampler','valid','viewport',1280,720);assert.equal(b.uniforms.get('valid'),1);assert.equal(b.uniforms.get('sampler'),4);assert.deepEqual(b.uniforms.get('viewport'),[1280,720]);
 r.disable();r.bind('sampler','valid','viewport',1280,720);assert.equal(b.uniforms.get('valid'),0);r.dispose();assert(!r.status().ready);
});
test('incomplete FBO or draw failure restores main target and disables reflection without stale samples',()=>{
 for(const complete of [false,true]){
  const b=mock({complete}),r=createCanalReflection(b.gl),{gl}=b;
  assert.equal(r.render({view,eye:[-180,2,-81],width:1280,height:720,sky:[.1,.2,.3],draw(){throw Error('draw failed')}}),false);
  assert.equal(gl.getParameter(gl.FRAMEBUFFER_BINDING),b.main);assert.equal(r.status().ready,false);assert.equal(r.status().failed,true);
  r.bind('sampler','valid','viewport',1280,720);assert.equal(b.uniforms.get('valid'),0);
 }
});
