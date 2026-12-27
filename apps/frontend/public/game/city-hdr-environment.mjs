// Original procedural high-dynamic-range environment probe. RGBM8 stores radiance
// 0..8 in an ordinary WebGL1 RGBA texture. This is not photographic HDRI,
// measured illumination, a lightmap or ray tracing. The same probe informs the
// sky and material highlights; the existing analytic renderer remains fallback.
export const HDR_PROBE_WIDTH=128,HDR_PROBE_HEIGHT=64,HDR_PROBE_RANGE=8;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,Number.isFinite(v)?v:lo));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const vec=(v,base)=>Array.isArray(v)||ArrayBuffer.isView(v)?[0,1,2].map(i=>Number.isFinite(v[i])?v[i]:base[i]):base;
const unit=v=>{const len=Math.hypot(...v);return len>1e-6?v.map(x=>x/len):[0,1,0]};
export function hdrDirection(u,v){
 const phi=2*Math.PI*u,lat=Math.PI*(v-.5),c=Math.cos(lat);
 return [Math.cos(phi)*c,Math.sin(lat),Math.sin(phi)*c];
}
export function hdrRadiance(direction,{daylight=1,sunDir=[0,1,0],sunTint=[1,1,1],sky=[.34,.42,.55],cloud=0,haze=0,driftX=0,driftZ=0}={}){
 const ray=unit(vec(direction,[0,1,0])),sun=unit(vec(sunDir,[0,1,0])),tint=vec(sunTint,[1,1,1]).map(v=>clamp(v,0,2));
 const day=clamp(daylight),overcast=clamp(cloud),mist=clamp(haze);
 const elevation=clamp(ray[1],-1,1),above=smooth(-.11,.12,elevation),zen=smooth(0,.82,elevation);
 const horizon=vec(sky,[.34,.42,.55]).map(v=>clamp(v,0,1.5));
 const upper=[mix(.014,.22,day),mix(.022,.46,day),mix(.062,.86,day)];
 const ground=[.035+.13*day,.042+.135*day,.057+.14*day];
 let radiance=ground.map((v,i)=>mix(v,mix(horizon[i]*1.18,upper[i],zen),above));
 const dot=Math.max(0,ray[0]*sun[0]+ray[1]*sun[1]+ray[2]*sun[2]);
 const horizonGlow=Math.exp(-Math.abs(elevation)*8)*Math.pow(dot,5)*day*(.50+mist*.6);
 // Continuous directions rather than a texture-space seam; broad cloud lobes
 // and an energy-rich solar disk are separated from the diffuse sky.
 const x=ray[0]/(.36+Math.max(0,elevation))*2.2+clamp(driftX,-4,4),
       z=ray[2]/(.36+Math.max(0,elevation))*2.2+clamp(driftZ,-4,4);
 const waves=.5+.24*Math.sin(x*2.7+Math.sin(z*1.6))+.14*Math.sin(z*3.1+x*.81)+.09*Math.sin(x*6.4-z*4.8);
 const cover=smooth(mix(.78,.28,overcast)-.08,mix(.78,.28,overcast)+.10,waves)*smooth(.025,.20,elevation);
 const cloudColour=[.76,.81,.88].map((v,i)=>v*(.14+.88*day)+tint[i]*Math.pow(dot,10)*day*.16);
 for(let i=0;i<3;i++)radiance[i]=mix(radiance[i]+tint[i]*horizonGlow,cloudColour[i],cover*.77);
 const sunEnergy=(Math.pow(dot,56)*.32+Math.pow(dot,1100)*5.8)*day*above*(1-.83*cover)*(1-.32*mist)*smooth(-.06,.08,sun[1]);
 return radiance.map((v,i)=>clamp(v+tint[i]*sunEnergy,0,HDR_PROBE_RANGE));
}
export function encodeHdrRGBM(rgb){
 const color=vec(rgb,[0,0,0]).map(v=>clamp(v,0,HDR_PROBE_RANGE));
 const m=Math.max(1,Math.ceil(Math.max(...color)/HDR_PROBE_RANGE*255));
 return [...color.map(v=>Math.round(clamp(v/(m/255*HDR_PROBE_RANGE))*255)),m];
}
export function decodeHdrRGBM(bytes){return [0,1,2].map(i=>bytes[i]/255*(bytes[3]/255*HDR_PROBE_RANGE))}
function fillRows(data,options,start,end){
 for(let y=start;y<end;y++)for(let x=0;x<HDR_PROBE_WIDTH;x++){
  const ray=hdrDirection((x+.5)/HDR_PROBE_WIDTH,(y+.5)/HDR_PROBE_HEIGHT);
  data.set(encodeHdrRGBM(hdrRadiance(ray,options)),(y*HDR_PROBE_WIDTH+x)*4);
 }
}
export function buildHdrProbe(options={}){
 const data=new Uint8Array(HDR_PROBE_WIDTH*HDR_PROBE_HEIGHT*4);
 fillRows(data,options,0,HDR_PROBE_HEIGHT);return data;
}
// Reserve texture unit 3. Upload only on a changed, coarse key at most every
// 2 s during interactive rendering. Fixed film poses use their own key and
// never import previous scene weather. No new GPU allocations per frame.
export function openHdrEnvironment(gl,{now=()=>performance.now()}={}){
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<4)return null;
 const texture=gl.createTexture();if(!texture)return null;const texUnit=gl.TEXTURE0+3;
 let alive=true,ready=false,lastKey='',last=-Infinity,uploads=0,pending=null;
 const select=fn=>{const before=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(texUnit);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  try{fn()}finally{gl.activeTexture(before)}};
 try{select(()=>{
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,160,192,32]));
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  })}catch{gl.deleteTexture(texture);return null}
 const keyFor=(options,scope)=>[scope,clamp(options.daylight),...vec(options.sunDir,[0,1,0]),...vec(options.sunTint,[1,1,1]),...vec(options.sky,[.34,.42,.55]),clamp(options.cloud),clamp(options.haze),clamp(options.driftX,-4,4),clamp(options.driftZ,-4,4)].map(x=>typeof x==='number'?Math.round(x*50):x).join(':');
 return {
  bind(sampler,valid,options={},enabled=true,scope='street'){
   if(!alive||gl.isContextLost())return false;
   gl.uniform1i(sampler,3);
   if(!enabled){pending=null;gl.uniform1f(valid,0);return false}
   const at=now(),key=keyFor(options,scope),scopeChanged=lastKey.split(':',1)[0]!==scope;
   if(pending&&pending.scope!==scope)pending=null;
   if(!pending&&(!ready||scopeChanged||(key!==lastKey&&at-last>=2000))){
    const frozen={...options,sunDir:vec(options.sunDir,[0,1,0]),sunTint:vec(options.sunTint,[1,1,1]),sky:vec(options.sky,[.34,.42,.55])};
    pending={scope,key,options:frozen,data:new Uint8Array(HDR_PROBE_WIDTH*HDR_PROBE_HEIGHT*4),row:0};
   }
   if(pending){
    // Interactive budget is at most 2 rows (256 texels); the prior complete
    // texture remains usable. A deterministic film frame may need its own
    // complete probe on the first render, so build it once synchronously.
    try{
     const end=scope==='film'?HDR_PROBE_HEIGHT:Math.min(HDR_PROBE_HEIGHT,pending.row+2);
     fillRows(pending.data,pending.options,pending.row,end);pending.row=end;
     if(end===HDR_PROBE_HEIGHT){
      select(()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,HDR_PROBE_WIDTH,HDR_PROBE_HEIGHT,0,gl.RGBA,gl.UNSIGNED_BYTE,pending.data));
      ready=true;last=at;lastKey=pending.key;uploads++;pending=null;
     }
    }catch{pending=null;ready=false;lastKey=''}
   }
   const usable=ready&&lastKey.split(':',1)[0]===scope;
   if(usable)select(()=>{});
   gl.uniform1f(valid,usable?1:0);return usable;
  },
  status(){return {ready,uploads,pendingRows:pending?.row??0,width:HDR_PROBE_WIDTH,height:HDR_PROBE_HEIGHT,bytes:HDR_PROBE_WIDTH*HDR_PROBE_HEIGHT*4}},
  dispose(){if(alive){alive=false;ready=false;pending=null;gl.deleteTexture(texture)}}
 }
}
