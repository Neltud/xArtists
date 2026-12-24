// Museum albedo: original generated neutral honed limestone, two-by-two panels, no baked shadows or logos.
// The production WebP is a 512 px mip-safe copy, not a downloaded third-party asset.
// Fixed, same-origin texture unit; the shader keeps its procedural fallback if unavailable.
export const limestonePath=new URL('./assets/materials/museum-limestone.webp',import.meta.url);
export function openLimestoneTexture(gl,makeImage=()=>new Image()){
 const texture=gl.createTexture();if(!texture)return null;
 const unit=gl.TEXTURE1;
 let alive=true,ready=false;
 const selected=fn=>{const before=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,texture);
  try{fn()}finally{gl.activeTexture(before)}};
 selected(()=>{
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([184,184,184,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 });
 const image=makeImage();
 image.onload=()=>{
  const {naturalWidth:w,naturalHeight:h}=image;
  if(!alive||gl.isContextLost()||w!==512||h!==512)return;
  selected(()=>{
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  });
  ready=true;
 };
 image.src=limestonePath.href;
 return {
  bind(sampler,valid){gl.uniform1i(sampler,1);gl.uniform1f(valid,ready?1:0);},
  dispose(){alive=false;image.onload=null;gl.deleteTexture(texture);}
 };
}


// Original procedural numeric RGB atlas: R neutral albedo, G/B tangent-normal XY.
// A single fixed texture unit, mip-filtered at distance. No external fetch or profile.
export const streetAshlarPath=new URL('./assets/materials/street-ashlar.png',import.meta.url);
export function openStreetAshlarTexture(gl,makeImage=()=>new Image()){
 const texture=gl.createTexture();if(!texture)return null;
 const unit=gl.TEXTURE2;
 let alive=true,ready=false;
 const selected=fn=>{const before=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,texture);
  try{fn()}finally{gl.activeTexture(before)}};
 selected(()=>{
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([184,128,128]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
 });
 const image=makeImage();
 image.onload=()=>{
  const {naturalWidth:w,naturalHeight:h}=image;if(!alive||gl.isContextLost()||w!==512||h!==512)return;
  try{selected(()=>{
   // Normal channels are numeric data: neither browser colour conversion nor
   // a previous portrait renderer's vertical-flip state is permitted here.
   const colour=gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL),flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
   try{gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);ready=true;
   }finally{gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,colour);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);}
  });}catch{ready=false;}
 };
 image.onerror=()=>{ready=false};image.src=streetAshlarPath.href;
 return {
  bind(sampler,valid){gl.uniform1i(sampler,2);gl.uniform1f(valid,ready?1:0);},
  dispose(){alive=false;image.onload=null;image.onerror=null;gl.deleteTexture(texture);}
 };
}
