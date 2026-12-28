// Real HYG v4.1 star positions projected through a documented game sky frame.
// The catalog and derived atlas are separately CC BY-SA 4.0 (assets/stars).
// No random stars, no network ephemeris, no claim of today's civil-time sky.
export const STAR_SKY=Object.freeze({
 width:2048,height:1024,count:5070,unit:6,latitudeDeg:47.75,
 siderealAtGameMidnightHours:6,
 catalog:'HYG v4.1, J2000, visual magnitude <= 6.0; Sol excluded',
 sourceBlob:'ba2dec4eb0f6768914c7fc1051258100214ddf84',
 atlasSha256:'b2711bed80a285d6bde6be7526028518017dc8b1b66398443cf6c050b2260464'
});
export const starSkyPath=new URL('./assets/stars/hyg-v41-mag6.png',import.meta.url);
const TAU=Math.PI*2,rad=Math.PI/180;
const wrap=(v,p)=>((v%p)+p)%p;
export function starSkyBasis(gameHour=0){
 if(!Number.isFinite(gameHour))return null;
 const phi=STAR_SKY.latitudeDeg*rad,lst=wrap(STAR_SKY.siderealAtGameMidnightHours+gameHour,24)*TAU/24;
 const sp=Math.sin(phi),cp=Math.cos(phi),sl=Math.sin(lst),cl=Math.cos(lst);
 // World x=east, y=up, z=south (north is -z). Columns map the actual
 // horizontal ray to J2000 equatorial X(RA0),Y(RA6h),Z(north pole).
 return new Float32Array([-sl,cl,0, cp*cl,cp*sl,sp, sp*cl,sp*sl,-cp]);
}
export function equatorialDirection(raHours,decDegrees){
 if(!Number.isFinite(raHours)||!Number.isFinite(decDegrees)||raHours<0||raHours>=24||Math.abs(decDegrees)>90)return null;
 const a=raHours*TAU/24,d=decDegrees*rad,c=Math.cos(d);
 return [c*Math.cos(a),c*Math.sin(a),Math.sin(d)];
}
export function equatorialToWorld(raHours,decDegrees,gameHour=0){
 const e=equatorialDirection(raHours,decDegrees),b=starSkyBasis(gameHour);if(!e||!b)return null;
 // Orthonormal basis: inverse is transpose.
 return [0,1,2].map(j=>e[0]*b[3*j]+e[1]*b[3*j+1]+e[2]*b[3*j+2]);
}
export function worldToStarUV(ray,gameHour=0){
 if(!Array.isArray(ray)||ray.length!==3||!ray.every(Number.isFinite)||Math.hypot(...ray)<1e-8)return null;
 const b=starSkyBasis(gameHour);if(!b)return null;
 const e=[0,1,2].map(i=>b[i]*ray[0]+b[3+i]*ray[1]+b[6+i]*ray[2]),len=Math.hypot(...e);
 return [wrap(Math.atan2(e[1],e[0])/TAU,1),Math.acos(Math.max(-1,Math.min(1,e[2]/len)))/Math.PI];
}
export function openStarSkyTexture(gl,makeImage=()=>new Image()){
 if(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<=STAR_SKY.unit||gl.getParameter(gl.MAX_TEXTURE_SIZE)<STAR_SKY.width)return null;
 const texture=gl.createTexture();if(!texture)return null;const unit=gl.TEXTURE0+STAR_SKY.unit;
 let alive=true,ready=false,image=null;
 const selected=fn=>{
  const before=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(unit);
  try{gl.bindTexture(gl.TEXTURE_2D,texture);fn()}finally{gl.activeTexture(before)}
 };
 try{selected(()=>{
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 });image=makeImage();}catch{alive=false;gl.deleteTexture(texture);return null}
 image.onload=()=>{
  if(!alive||gl.isContextLost()||image.naturalWidth!==STAR_SKY.width||image.naturalHeight!==STAR_SKY.height)return;
  try{selected(()=>{
   const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL),colour=gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL);
   try{
    // PNG row 0 is declination +90; texture v=0 addresses that row.
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
   }finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,colour)}
  });ready=true;}catch{ready=false}
 };
 image.onerror=()=>{ready=false};image.src=starSkyPath.href;
 return {
  bind(sampler,valid,basis,gameHour,enabled=true){
   const b=starSkyBasis(gameHour);gl.uniform1i(sampler,STAR_SKY.unit);gl.uniform1f(valid,ready&&enabled&&b?1:0);
   if(b)gl.uniformMatrix3fv(basis,false,b);return !!(ready&&enabled&&b);
  },
  status(){return {ready,source:ready?'hyg-v41-mag6':'unavailable',stars:ready?STAR_SKY.count:0}},
  dispose(){alive=false;ready=false;image.onload=null;image.onerror=null;gl.deleteTexture(texture)}
 };
}
