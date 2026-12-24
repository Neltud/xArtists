import test from 'node:test';
import assert from 'node:assert/strict';
import {cinematicOrbCue,orbSphereGeometry,cinematicCodeEdges,createCinematicOrbRenderer,ORB_TRIANGLE_BUDGET,CODE_EDGE_BUDGET,CINEMATIC_ORB_SHADERS} from '../public/game/city-cinematic-orb.mjs';
const shot={start:[5,19,-2],target:[6,1.1,3]};
test('absolute continuous fall, smooth transformation, final actor only, reversible and reduced motion',()=>{
 assert.equal(cinematicOrbCue(.3,{}),null);
 assert.deepEqual(cinematicOrbCue(0,shot).center,shot.start);assert.deepEqual(cinematicOrbCue(1,shot).center,shot.target);
 let lastY=Infinity,previous=null;
 for(let i=0;i<=1000;i++){
  const t=i/1000,q=cinematicOrbCue(t,shot);assert(q.center[1]<=lastY+1e-8);lastY=q.center[1];
  for(const k of ['opacity','halo','code','actorReveal','dissolve'])assert(q[k]>=0&&q[k]<=1);
  if(previous){assert(Math.hypot(...q.center.map((v,j)=>v-previous.center[j]))<.08);assert(Math.abs(q.opacity-previous.opacity)<.02)}
  previous=q;
 }
 assert.equal(cinematicOrbCue(.4,shot).actorVisible,false);
 assert.equal(cinematicOrbCue(1,shot).actorVisible,true);
 assert.equal(cinematicOrbCue(1,shot).opacity,0);assert.equal(cinematicOrbCue(1,shot).code,0);
 assert(cinematicOrbCue(.73,shot).code>.8);
 assert.deepEqual(cinematicOrbCue(.39,shot),cinematicOrbCue(.39,shot));assert.deepEqual(cinematicOrbCue(.62,shot),cinematicOrbCue(.62,shot));
 const reduced=cinematicOrbCue(.4,{...shot,reducedMotion:true});assert.deepEqual(reduced.center,shot.target);assert.equal(reduced.code,0);assert.equal(reduced.dissolve,0);assert(reduced.halo<.25);
});
test('real sphere tessellation, all vertices on unit sphere, no degenerate triangles and bounded LOD',()=>{
 const g=orbSphereGeometry();assert(g.length/9<=ORB_TRIANGLE_BUDGET);assert(g.length/9>400);
 for(let i=0;i<g.length;i+=9){const a=Array.from(g.slice(i,i+3)),b=Array.from(g.slice(i+3,i+6)),c=Array.from(g.slice(i+6,i+9));
  for(const p of [a,b,c])assert(Math.abs(Math.hypot(...p)-1)<1e-6);
  const x=b.map((v,j)=>v-a[j]),y=c.map((v,j)=>v-a[j]);assert(Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])>1e-5);
 }
 assert.throws(()=>orbSphereGeometry(30,40));assert.throws(()=>orbSphereGeometry(1,1));
});
test('code lattice uses actual unique in-range triangle edges, no fabricated points, static and budgeted',()=>{
 const p=new Float32Array([0,0,0,1,0,0,1,1,0,0,0,0,1,1,0,0,1,0,90,90,90,91,90,90,91,91,90,0,0,0,0,0,0,0,0,0]);
 const lines=cinematicCodeEdges(p,[0,0,0],{radius:4});assert.equal(lines.length/6,5);assert.deepEqual(lines,cinematicCodeEdges(p,[0,0,0],{radius:4}));
 const known=new Set(['0,0,0','1,0,0','1,1,0','0,1,0']);for(let i=0;i<lines.length;i+=3)assert(known.has(Array.from(lines.slice(i,i+3)).join(',')));
 assert.equal(cinematicCodeEdges(p,[0,0,0],{maxEdges:2}).length,12);assert.equal(cinematicCodeEdges(p,[0,0,0],{maxEdges:CODE_EDGE_BUDGET+1}).length,0);
 assert.equal(cinematicCodeEdges([1,2],shot.start).length,0);
 assert(CINEMATIC_ORB_SHADERS.vertex.includes('gl_Position.z-=.00015'));assert(CINEMATIC_ORB_SHADERS.fragment.includes('exp(-4.3*r)'));
});
function fakeGL(){
 let n=1;const g={},en=new Set(),props=new Map(),calls=[],buffers=new Set(),programs=new Set();for(const k of ['VERTEX_SHADER','FRAGMENT_SHADER','COMPILE_STATUS','LINK_STATUS','ARRAY_BUFFER','ARRAY_BUFFER_BINDING','STATIC_DRAW','CURRENT_PROGRAM','DEPTH_TEST','BLEND','CULL_FACE','DEPTH_WRITEMASK','BLEND_SRC_RGB','BLEND_DST_RGB','BLEND_SRC_ALPHA','BLEND_DST_ALPHA','BLEND_EQUATION_RGB','BLEND_EQUATION_ALPHA','VERTEX_ATTRIB_ARRAY_ENABLED','VERTEX_ATTRIB_ARRAY_BUFFER_BINDING','VERTEX_ATTRIB_ARRAY_SIZE','VERTEX_ATTRIB_ARRAY_TYPE','VERTEX_ATTRIB_ARRAY_NORMALIZED','VERTEX_ATTRIB_ARRAY_STRIDE','VERTEX_ATTRIB_ARRAY_POINTER','FLOAT','LINES','TRIANGLES','FUNC_ADD','SRC_ALPHA','ONE','ZERO'])g[k]=n++;
 const oldProgram={old:true},oldBuffer={old:true},oldAttrib={attrib:true};props.set(g.CURRENT_PROGRAM,oldProgram);props.set(g.ARRAY_BUFFER_BINDING,oldBuffer);props.set(g.DEPTH_WRITEMASK,true);en.add(g.DEPTH_TEST);en.add(g.CULL_FACE);
 const at=new Map([[g.VERTEX_ATTRIB_ARRAY_ENABLED,true],[g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING,oldAttrib],[g.VERTEX_ATTRIB_ARRAY_SIZE,3],[g.VERTEX_ATTRIB_ARRAY_TYPE,g.FLOAT],[g.VERTEX_ATTRIB_ARRAY_NORMALIZED,false],[g.VERTEX_ATTRIB_ARRAY_STRIDE,12]]);
 Object.assign(g,{createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram(){const p={};programs.add(p);return p},attachShader(){},linkProgram(){},getProgramParameter:()=>true,deleteProgram(p){programs.delete(p)},getAttribLocation:()=>0,getUniformLocation:(_,k)=>k,
 getParameter:k=>props.get(k),createBuffer(){const b={};buffers.add(b);return b},bindBuffer(_,b){props.set(g.ARRAY_BUFFER_BINDING,b)},bufferData(){},deleteBuffer(b){buffers.delete(b)},isEnabled:k=>en.has(k),enable:k=>en.add(k),disable:k=>en.delete(k),depthMask:v=>props.set(g.DEPTH_WRITEMASK,v),useProgram:p=>props.set(g.CURRENT_PROGRAM,p),blendEquation(){},blendFuncSeparate(){},blendEquationSeparate(){},getVertexAttrib:(_,k)=>at.get(k),getVertexAttribOffset:()=>0,vertexAttribPointer(_,size,type,norm,stride){at.set(g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING,props.get(g.ARRAY_BUFFER_BINDING));at.set(g.VERTEX_ATTRIB_ARRAY_SIZE,size);at.set(g.VERTEX_ATTRIB_ARRAY_TYPE,type);at.set(g.VERTEX_ATTRIB_ARRAY_NORMALIZED,norm);at.set(g.VERTEX_ATTRIB_ARRAY_STRIDE,stride)},enableVertexAttribArray(){at.set(g.VERTEX_ATTRIB_ARRAY_ENABLED,true)},disableVertexAttribArray(){at.set(g.VERTEX_ATTRIB_ARRAY_ENABLED,false)},
 uniformMatrix4fv(){},uniform3fv(){},uniform1f(){},uniform1i(){},drawArrays(mode,first,count){calls.push([mode,first,count])}});
 return {g,calls,buffers,programs,oldProgram,oldBuffer,oldAttrib};
}
test('renderer allocates only 3 buffers, limits 3 draws, restores reusable GL state, idempotent dispose',()=>{
 const f=fakeGL(),gl=f.g,renderer=createCinematicOrbRenderer(gl),matrix=new Float32Array(16);assert.equal(f.buffers.size,3);assert.equal(f.programs.size,1);
 assert(renderer.setEdges(new Float32Array([0,0,0,1,1,1])));assert(!renderer.setEdges(new Float32Array([NaN,0,0,1,1,1])));
 assert.equal(renderer.draw(cinematicOrbCue(.73,shot),{v:matrix,proj:matrix}),3);
 assert.deepEqual(f.calls.map(x=>x[0]),[gl.LINES,gl.TRIANGLES,gl.TRIANGLES]);assert.equal(f.calls[2][2]/3,528);
 assert.equal(gl.getParameter(gl.CURRENT_PROGRAM),f.oldProgram);assert.equal(gl.getParameter(gl.ARRAY_BUFFER_BINDING),f.oldBuffer);assert.equal(gl.getVertexAttrib(0,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),f.oldAttrib);
 assert(gl.isEnabled(gl.DEPTH_TEST)&&gl.isEnabled(gl.CULL_FACE)&&!gl.isEnabled(gl.BLEND)&&gl.getParameter(gl.DEPTH_WRITEMASK));
 assert.equal(renderer.draw(cinematicOrbCue(1,shot),{v:matrix,proj:matrix}),0);
 renderer.dispose();renderer.dispose();assert.equal(f.buffers.size,0);assert.equal(f.programs.size,0);
});
