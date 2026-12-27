// Original repeating micro-surface map. The numeric channels are tangent
// slopes X/Y, independent roughness, and a cavity-AO proxy; no baked sunlight,
// no geometry displacement and no web asset. A single mipmapped RGBA fetch.
export const SURFACE_PACK_SIZE=64;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const wrap=v=>((v%SURFACE_PACK_SIZE)+SURFACE_PACK_SIZE)%SURFACE_PACK_SIZE;
const TAU=Math.PI*2;
function hash(x,y){
 let a=Math.imul(x+73,374761393)+Math.imul(y+101,668265263);
 a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295;
}
// Integer periodic lattice plus organic, low-amplitude grains. The central
// derivative wraps around both borders, giving a seamless normal map.
export function surfaceHeight(ix,iy){
 const x=wrap(ix),y=wrap(iy),u=x/SURFACE_PACK_SIZE*TAU,v=y/SURFACE_PACK_SIZE*TAU;
 return .5+.14*Math.sin(u*5+Math.sin(v*3)*.65)*Math.sin(v*4+Math.sin(u*2)*.55)
  +.07*Math.sin(u*13-v*11)+.04*Math.sin(v*17+u*7)+.035*(hash(x,y)-.5);
}
export function generateSurfacePack(){
 const n=SURFACE_PACK_SIZE,out=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const h=surfaceHeight(x,y),dx=(surfaceHeight(x+1,y)-surfaceHeight(x-1,y))*1.8,dy=(surfaceHeight(x,y+1)-surfaceHeight(x,y-1))*1.8;
  const length=Math.hypot(dx,dy,1),grain=hash(x,y),rough=.56+.30*grain+.10*(1-h),ao=.68+.32*clamp(h*1.6);
  out.set([Math.round((-.5*dx/length+.5)*255),Math.round((-.5*dy/length+.5)*255),Math.round(clamp(rough)*255),Math.round(clamp(ao)*255)],(y*n+x)*4);
 }
 return out;
}
export function openSurfacePack(gl){
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<6)return null;
 const tex=gl.createTexture();if(!tex)return null;const unit=gl.TEXTURE0+5;let alive=true;
 const select=fn=>{const before=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,tex);try{fn()}finally{gl.activeTexture(before)}};
 try{select(()=>{
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SURFACE_PACK_SIZE,SURFACE_PACK_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,generateSurfacePack());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  gl.generateMipmap(gl.TEXTURE_2D);
 })}catch{gl.deleteTexture(tex);return null}
 return {bind(sampler,valid,enabled=true){if(!alive||gl.isContextLost())return;gl.uniform1i(sampler,5);if(enabled)select(()=>{});gl.uniform1f(valid,enabled?1:0)},dispose(){if(alive){alive=false;gl.deleteTexture(tex)}}};
}
