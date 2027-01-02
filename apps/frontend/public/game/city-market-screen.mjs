import {antibesArtworkImageReady} from './city-antibes-artwork.mjs';
import {drawExteriorSignage} from './city-exterior-signage.mjs';
import {drawMarketPanel,marketSymbol,marketStatus} from './city-market.mjs';
import {drawArtPanel,activeArtRow} from './city-art-wall.mjs';
import {drawNeltudPanel} from './city-neltud-exhibits.mjs';
import {drawStreetInformationPanel,streetInformationText} from './city-street-information.mjs';

// Each screen occupies a world-space rectangle with its front facing +Z.
// Rendered with depth testing, not as a floating HUD overlay.
export function facadeScreen(b){
 if(!marketSymbol(b))return null;
 // Dedicated central blind bay on Hatom: above the segmental door pediment,
 // below the upper windows. Keep the existing data source and the wall plane.
 if(b.id==='hatom')return {x:b.x,y:4.13,z:b.z+b.depth*.5+.035,w:2.60,h:1.30};
 return {x:b.x,y:Math.max(3.35,b.height*.35),z:b.z+b.depth*.5+.035,w:Math.min(7,b.w*.68),h:Math.min(3.5,b.height*.28)};
}
export function interiorScreen(b,room){
 if(!marketSymbol(b))return null;
 // Place above the wall reliefs, clear of the service terminal and floor.
 const h=Math.min(1.7,room.height-3.1);
 return {x:0,y:room.height-h-.2,z:-room.depth/2+.24+.1,w:h*2,h};
}
export function screenVertices(r){
 const direction=r.facing===-1?-1:1;
 const x=r.x-direction*r.w/2,X=r.x+direction*r.w/2,y=r.y,Y=r.y+r.h,z=r.z;
 return new Float32Array([x,y,z,0,1,X,y,z,1,1,x,Y,z,0,0,x,Y,z,0,0,X,y,z,1,1,X,Y,z,1,0]);
}
export function createMarketScreens(gl){
 const vertex='attribute vec3 p;attribute vec2 uv;uniform mat4 v;uniform mat4 proj;varying mediump vec2 t;void main(){t=uv;gl_Position=proj*v*vec4(p,1.);}';
 const fragment='precision mediump float;uniform sampler2D screen;varying mediump vec2 t;void main(){gl_FragColor=texture2D(screen,t);}';
 function compile(type,src){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);throw Error('market screen shader');}
  return shader;
 }
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw Error('market screen program');}
 const position=gl.getAttribLocation(program,'p'),uv=gl.getAttribLocation(program,'uv');
 const view=gl.getUniformLocation(program,'v'),projection=gl.getUniformLocation(program,'proj'),sampler=gl.getUniformLocation(program,'screen');
 const buffer=gl.createBuffer(),textures=new Map(),signTextures=new Map();
 const surface=document.createElement('canvas');surface.width=512;surface.height=256;
 const ctx=surface.getContext('2d');if(!ctx)throw Error('market screen canvas');
 function textureFor(symbol,row,now,panel){
  if(panel.originalArtwork){
   const image=panel.image,key='local-original-preview',current=textures.get(symbol);
   if(current?.key===key)return current.texture;
   if(!antibesArtworkImageReady(image)||current?.failed)return null;
   const texture=gl.createTexture();if(!texture)return null;gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value);
   try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)}catch{gl.deleteTexture(texture);textures.set(symbol,{failed:true});return null;}
   textures.set(symbol,{texture,key});return texture;
  }
  if(panel.signage){
   const key=JSON.stringify(panel.signage),current=signTextures.get(symbol);
   if(current?.key===key){signTextures.delete(symbol);signTextures.set(symbol,current);return current.texture;}
   const texture=current?.texture||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value);
   if(surface.height!==256)surface.height=256;drawExteriorSignage(ctx,panel.signage);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
   signTextures.delete(symbol);signTextures.set(symbol,{texture,key});
   if(signTextures.size>12){const [id,old]=signTextures.entries().next().value;gl.deleteTexture(old.texture);signTextures.delete(id);}
   return texture;
  }
  if(panel.street&&panel.content){
   const key=streetInformationText(panel.content),current=textures.get(symbol);
   if(current?.key===key)return current.texture;
   const texture=current?.texture||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value);
   if(surface.height!==256)surface.height=256;drawStreetInformationPanel(ctx,panel.content);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
   textures.set(symbol,{texture,key});return texture;
  }
  if(panel.catalog){
   const ready=!!(panel.image?.complete&&panel.image.naturalWidth>0),key=['neltud',panel.state,panel.row?.identifier,ready].join(':');
   const current=textures.get(symbol);if(current?.key===key)return current.texture;
   const texture=current?.texture||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value);
   surface.height=512;drawNeltudPanel(ctx,panel.row,panel.image,panel.state);
   try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface)}catch{surface.height=512;drawNeltudPanel(ctx,panel.row,null,panel.state);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface)}
   textures.set(symbol,{texture,key});return texture;
  }
  if(panel.art){
   const active=activeArtRow(panel.row,now),ready=!!(panel.image?.complete&&panel.image.naturalWidth>0),key=[panel.state,panel.row?.listingId,panel.row?.checkedAt,active,ready].join(':');
   let current=textures.get(symbol);if(current?.key===key)return current.texture;
   const texture=current?.texture||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value);
   surface.height=512;drawArtPanel(ctx,panel.row,panel.image,panel.state,now);
   try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface)}catch{surface.height=512;drawArtPanel(ctx,panel.row,null,panel.state,now);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface)}
   textures.set(symbol,{texture,key});return texture;
  }
  if(surface.height!==256)surface.height=256;
  const key=(row?.observedAt||0)+':'+marketStatus(row,now)+':'+(row?.history?.at(-1)?.timestamp||0)+':'+(row?.history?.length||0)+':'+(row?.history?.at(-1)&&now-row.history.at(-1).timestamp*1000<=7200000);
  let current=textures.get(symbol);
  if(current?.key===key)return current.texture;
  const texture=current?.texture||gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  drawMarketPanel(ctx,row,symbol,0,0,512,256,now);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
  textures.set(symbol,{texture,key});return texture;
 }
 return {draw({panels,rows,v,p,eye,now=Date.now(),onDraw=null}){
  const visible=panels.filter(({rect})=>(eye[2]-rect.z)*(rect.facing===-1?-1:1)>0&&Math.hypot(eye[0]-rect.x,eye[2]-rect.z)<75);
  if(!visible.length)return 0;
  gl.useProgram(program);gl.uniformMatrix4fv(view,false,v);gl.uniformMatrix4fv(projection,false,p);gl.uniform1i(sampler,0);gl.activeTexture(gl.TEXTURE0);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(position);gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(position,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
  for(const panel of visible){const {rect,symbol}=panel;
   gl.bufferData(gl.ARRAY_BUFFER,screenVertices(rect),gl.DYNAMIC_DRAW);
   const texture=textureFor(symbol,rows[symbol],now,panel);if(!texture)continue;gl.bindTexture(gl.TEXTURE_2D,texture);gl.drawArrays(gl.TRIANGLES,0,6);onDraw?.(panel);
  }
  gl.disableVertexAttribArray(position);gl.disableVertexAttribArray(uv);
  return visible.filter(panel=>panel.street).length;
 }};
}
