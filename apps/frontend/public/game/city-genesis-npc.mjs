import {braiseGaitPose,BRAISE_GAIT} from './city-braise-gait.mjs';
// Nineteen original artist-authorized Genesis characters. Same collision anchors and
// gameplay residents as before; only the visual renderer and art dialogue change.
// Static, bounded GPU asset format from rigged GLBs and source-specific generated sculptures.
import {streetGatherings} from "./city-street-gatherings.mjs";
import {NEIGHBORHOOD_COUNT} from "./city-neighborhood-sites.mjs";
import {sculptSillageFace,isSillageSculptSource} from "./city-genesis-sillage.mjs";
import {sculptAstreFace,isAstreSculptSource} from "./city-genesis-astre.mjs";
import {sculptSylve360} from './city-genesis-sylve360.mjs';
import {sculptNacreCouture,isNacreCoutureSource} from './city-genesis-nacre-couture.mjs';
import {sculptIvoire,isIvoireSculptSource} from './city-genesis-ivoire.mjs';
import {sculptStreetHead,isStreetSculptSource} from './city-genesis-street-sculpt.mjs';
import {sculptStreetFinal,isStreetFinalSource} from './city-genesis-street-final.mjs';
import {sculptGenesisLot1Face,isGenesisLot1Source} from "./city-genesis-lot1.mjs";
const DEFINITIONS=Object.freeze({
 'social-0':{index:2,id:'XA-0002',name:'Ivoire',story:"Dans Culture City, je dessine des tenues et compose des lignes de cuivre et d’ivoire.",motifs:'Coiffure balayée cuivre, ivoire et noir ; chevrons.',destination:'studio'},
 'social-1':{index:3,id:'XA-0003',name:'Solstice',story:"Dans Culture City, j’observe les cycles de lumière et leurs reflets dans les galeries.",motifs:'Rayons solaires, ivoire, noir et rouge ; anneau du cou.',destination:'museum'},
 'social-2':{index:4,id:'XA-0004',name:'Sillon',story:"Dans Culture City, je parcours les rues en notant les lignes et les rythmes des façades.",motifs:'Cheveux noirs et cuivrés, lignes verticales et manteau long.',destination:'gallery-builder'},
 'social-3':{index:5,id:'XA-0005',name:'Éclat',story:"Dans Culture City, je consacre mes carnets aux matières et aux nuances de cuivre.",motifs:'Rayons cuivre, arche ivoire, marques noires.',destination:'studio'},
 'social-4':{index:6,id:'XA-0006',name:'Fréquence',story:"Dans Culture City, j’écoute les sons du quartier et j’imagine la musique qui accompagne les œuvres.",motifs:'Ornements circulaires, taches de cuivre et lignes graphiques rouges et noires.',destination:'venues'},
 'social-5':{index:7,id:'XA-0007',name:'Tresse',story:"Dans Culture City, j’aime les rencontres entre art et mode. Je dessine les compositions asymétriques dans mon carnet.",motifs:'Tresse dorée sculptée, coiffe noire, motifs ivoire et graphiques.',destination:'studio'},
 'social-6':{index:8,id:'XA-0008',name:'Liseré',story:"Dans Culture City, je dessine des silhouettes à partir d’ombres, de lignes et d’ornements.",motifs:'Halo ivoire discontinu, marques d’encre et rosette rouge.',destination:'gallery-builder'},
 'social-7':{index:9,id:'XA-0009',name:'Onde',story:"Dans Culture City, j’explore les relations entre les couleurs et les rythmes de la ville.",motifs:'Boucles cuivrées et turquoise, marques noires, franges claires.',destination:'venues'},
 'social-8':{index:10,id:'XA-0010',name:'Alizé',story:"Dans Culture City, j’étudie la lumière des matières et les contrastes de l’encre.",motifs:'Coiffure noire et ivoire, fleur cyan, parure et manteau contrastés.',destination:'studio'},
 'social-9':{index:11,id:'XA-0011',name:'Orée',story:"Dans Culture City, j’explore les motifs naturels et la rencontre de la couleur et de l’encre.",motifs:'Coiffe ivoire et turquoise, regard asymétrique, vêtement vert.',destination:'studio'},
 'social-10':{index:12,id:'XA-0012',name:'Écume',story:"Dans Culture City, j’observe les spirales et les formes de l’eau dans les arts.",motifs:'Spirales noires et turquoise, regard sombre, ivoire et reflets bleus.',destination:'museum'},
 'social-11':{index:13,id:'XA-0013',name:'Nébuleuse',story:"Dans Culture City, je m’intéresse aux géométries expressives et aux signes dessinés.",motifs:'Longues mèches noires, ornement cyan, signes du front.',destination:'museum'},
 'social-12':{index:14,id:'XA-0014',name:'Boréal',story:"Dans Culture City, je dessine les ombres, les reflets et les lignes de l’architecture.",motifs:'Bandes ivoire et bleues, visière sombre, barbe sculptée.',destination:'gallery-builder'},
 'museum-guest-a':{index:32,id:'XA-0032',name:'Astre',story:"Dans Culture City, je suis une guide des lumières. Mon disque solaire et mes mèches bleues viennent du dessin d’origine.",motifs:'Halo bleu, disque solaire, traits d’encre.'},
 'museum-guest-b':{index:37,id:'XA-0037',name:'Braise',story:"Dans Culture City, j’assemble les signes et les couleurs du ciel dans mes carnets. Ma couronne de rameaux s’inspire du dessin d’origine.",motifs:'Rameaux noirs, accents or et rouge, silhouette porcelaine.'},
 'museum-guest-c':{index:136,id:'XA-0136',name:'Sylve',story:"Dans Culture City, je recueille les histoires du jardin. Ma coiffe verte et mes boucles sont inspirées du dessin d’origine.",motifs:'Boucles noires, coiffe verte, rose et turquoise.'},
 'museum-guest-d':{index:54,id:'XA-0054',name:'Filigrane',story:"Dans Culture City, je dessine des objets pour les ateliers et collectionne les motifs de la ville. Mes ornements prolongent ceux du dessin d’origine.",motifs:'Anses noires et ivoire, mèches d’or, filigranes et émail rose.'},
 'museum-guest-e':{index:176,id:'XA-0176',name:'Nacre',story:"Dans Culture City, je veille sur les œuvres et les souvenirs. Ma parure dorée reprend les motifs du dessin d’origine.",motifs:'Couronne angulaire, parure dorée, signes graphiques.'},
 'museum-guest-f':{index:95,id:'XA-0095',name:'Sillage',story:"Dans Culture City, je cherche l’harmonie des couleurs dans les architectures. Ma coiffe asymétrique et mes paupières colorées viennent du dessin d’origine.",motifs:'Or, cyan, paupières magenta et zigzag du front.'}
});
export const genesisCharacter=id=>DEFINITIONS[id]??null;
export const genesisIds=Object.freeze(Object.keys(DEFINITIONS));
const imports={2:()=>import('./art/genesis-npc/xa-0002.mjs'),3:()=>import('./art/genesis-npc/xa-0003.mjs'),4:()=>import('./art/genesis-npc/xa-0004.mjs'),5:()=>import('./art/genesis-npc/xa-0005.mjs'),6:()=>import('./art/genesis-npc/xa-0006.mjs'),7:()=>import('./art/genesis-npc/xa-0007.mjs'),8:()=>import('./art/genesis-npc/xa-0008.mjs'),9:()=>import('./art/genesis-npc/xa-0009.mjs'),10:()=>import('./art/genesis-npc/xa-0010.mjs'),11:()=>import('./art/genesis-npc/xa-0011.mjs'),12:()=>import('./art/genesis-npc/xa-0012.mjs'),13:()=>import('./art/genesis-npc/xa-0013.mjs'),14:()=>import('./art/genesis-npc/xa-0014.mjs'),32:()=>import('./art/genesis-npc/xa-0032.mjs'),37:()=>import('./art/genesis-npc/xa-0037.mjs'),54:()=>import('./art/genesis-npc/xa-0054.mjs'),95:()=>import('./art/genesis-npc/xa-0095.mjs'),136:()=>import('./art/genesis-npc/xa-0136.mjs'),176:()=>import('./art/genesis-npc/xa-0176.mjs')};
// Assign artwork to every ordinary street resident, without pretending that
// the remaining nonindividualized residents have finished anatomical meshes. Visitors rotate daily.
const fixedRoster=Object.freeze({
 'mystery-archivist':1,
 ...Object.fromEntries(Array.from({length:14},(_,i)=>['social-'+i,i+2])),
 ...Object.fromEntries(streetGatherings.flatMap((site,i)=>site.names.map((_,j)=>['gather-'+site.id+'-'+j,16+i*3+j]))),
 ...Object.fromEntries(Object.entries(DEFINITIONS).map(([id,a])=>[id,a.index]))
});
const remaining=Array.from({length:291},(_,i)=>i+1).filter(i=>!Object.values(fixedRoster).includes(i));
// Stable local residents use 240 of the unassigned portraits. The remaining
// eighteen rotate among the original fifteen itinerant citizens: every
// calendar day 288 permanent residents have distinct artwork identities.
const neighborhoodPortraits=remaining.slice(0,NEIGHBORHOOD_COUNT);
const rotating=remaining.slice(NEIGHBORHOOD_COUNT);
const sessionDay=Math.floor(Date.now()/86400000);
export function genesisRoster(id,day=sessionDay){
 if(DEFINITIONS[id])return {...DEFINITIONS[id],sculpted:true};
 let index=fixedRoster[id];const local=/^local-(\d+)$/.exec(id??'');if(!index&&local)index=neighborhoodPortraits[Number(local[1])];const match=/^citizen-(\d+)$/.exec(id??'');
 if(!index&&match&&Number(match[1])<15){const d=Number.isFinite(day)?Math.trunc(day):0;index=rotating[((d*15+Number(match[1]))%rotating.length+rotating.length)%rotating.length]}
 if(!index)return null;
 // A native procedural sculpture is not a packed/rigged Genesis asset.
 if(id==='local-234'&&index===268)return {index,id:'XA-0268',sculpted:false,proceduralSculpted:true,motifs:'Cube blanc creux, traits d’encre et de rouge, œil flottant, courbes blanches et ruban d’or ; interprétation fantastique 3D du dessin.'};
 if(id==='local-230'&&index===264)return {index,id:'XA-0264',sculpted:false,proceduralSculpted:true,motifs:'Oiseau ocre tacheté, ailes jaunes bordées de vert, masque et cimier indigo, bec doré ; interprétation fantastique 3D du dessin.'};
 if(id==='local-233'&&index===267)return {index,id:'XA-0267',sculpted:false,proceduralSculpted:true,motifs:'Corps jaune et olive, lignes d’encre, nageoires, museau vermillon et pipe indigo ; interprétation fantastique 3D du dessin.'};
 return {index,id:'XA-'+String(index).padStart(4,'0'),sculpted:false,motifs:'Dessin original associé à ce résident. Sa sculpture 3D individuelle reste à réaliser.'};
}
const atlases=[
 ()=>import('./art/genesis-npc/roster-1.mjs'),()=>import('./art/genesis-npc/roster-2.mjs'),()=>import('./art/genesis-npc/roster-3.mjs'),
 ()=>import('./art/genesis-npc/roster-4.mjs'),()=>import('./art/genesis-npc/roster-5.mjs'),()=>import('./art/genesis-npc/roster-6.mjs')
],atlasCache=new Map();
export async function genesisArtwork(index){
 const ready=genesisOriginal(index);if(ready)return {bitmap:ready,crop:null};
 if(!Number.isInteger(index)||index<1||index>291||typeof createImageBitmap!=='function')return null;
 const n=index-1,page=Math.floor(n/49),tile=n%49;
 if(!atlasCache.has(page))atlasCache.set(page,atlases[page]().then(m=>{
  if(typeof m.default!=='string'||m.default.length>650000)throw Error('Genesis atlas size');
  return createImageBitmap(new Blob([Uint8Array.from(atob(m.default),c=>c.charCodeAt(0))],{type:'image/webp'}));
 }).then(bitmap=>{if(bitmap.width!==1008||bitmap.height!==1008){bitmap.close();throw Error('Genesis atlas dimensions')}return bitmap}).catch(()=>{atlasCache.delete(page);return null}));
 const bitmap=await atlasCache.get(page);return bitmap?{bitmap,crop:[tile%7*144,Math.floor(tile/7)*144,144,144]}:null;
}
const MAX_UNPACKED=1800000,MAX_ENCODED=1100000;
export function decodeGenesisPack(buffer,id){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<16||buffer.byteLength>MAX_UNPACKED)throw Error('Genesis pack size');
 const view=new DataView(buffer);
 if(view.getUint32(0,false)!==0x58414e50)throw Error('Genesis pack signature');
 const h=view.getUint32(4,true),base=8+h;
 if(h<2||h>8192||base>buffer.byteLength||base%4)throw Error('Genesis pack header');
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,h)));
 if(meta.version!==1||meta.id!==id||meta.stride!==28||meta.joints!==20)throw Error('Genesis pack version');
 const slice=(entry,limit)=>{
  if(!entry||!Number.isInteger(entry.offset)||!Number.isInteger(entry.bytes)||entry.offset<0||entry.bytes<1||entry.bytes>limit||entry.offset%4||base+entry.offset+entry.bytes>buffer.byteLength)throw Error('Genesis pack bounds');
  return new Uint8Array(buffer,base+entry.offset,entry.bytes);
 };
 const lods={};
 for(const key of ['near','far']){
  const lod=meta.lods?.[key],vertex=slice(lod?.vertex,1200000),index=slice(lod?.index,210000);
  if(!Number.isInteger(lod.vertices)||lod.vertices<1||lod.vertices>65535||!Number.isInteger(lod.indices)||lod.indices%3||lod.indices<3||lod.indices>(key==='near'?105000:36000)||vertex.byteLength!==lod.vertices*28||index.byteLength!==lod.indices*2)throw Error('Genesis LOD bounds');
  const indices=new Uint16Array(index.buffer,index.byteOffset,lod.indices);
  for(const a of indices)if(a>=lod.vertices)throw Error('Genesis index');
  for(let i=0;i<vertex.length;i+=28){let sum=0;for(let j=0;j<4;j++){if(vertex[i+18+j]>=20)throw Error('Genesis joint');sum+=vertex[i+22+j]}if(sum!==255)throw Error('Genesis weight')}
  lods[key]={vertex,index:indices,count:lod.indices};
 }
 const clips={};
 for(const key of ['Walk_Loop','Idle_Loop']){
  const clip=meta.clips?.[key],data=slice(clip?.data,78000);
  if(!Number.isFinite(clip.duration)||clip.duration<.5||clip.duration>3||!Number.isInteger(clip.count)||clip.count<2||clip.count>60||data.byteLength!==clip.count*20*16*4)throw Error('Genesis clip');
  const frames=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4);
  for(const x of frames)if(!Number.isFinite(x)||Math.abs(x)>8)throw Error('Genesis transform');
  clips[key]={frames,count:clip.count,duration:clip.duration};
 }
 if(isStreetFinalSource(meta))for(const key of ['near','far'])lods[key]=sculptStreetFinal(id,lods[key],key==='near');
 if(isStreetSculptSource(meta))for(const key of ['near','far'])lods[key]=sculptStreetHead(id,lods[key],key==='near');
 if(isIvoireSculptSource(meta))for(const key of ['near','far'])lods[key]=sculptIvoire(lods[key],key==='near');
 if(isSillageSculptSource(meta))for(const key of ['near','far'])lods[key]=sculptSillageFace(lods[key],key==='near');
 if(isAstreSculptSource(meta))for(const key of ['near','far'])lods[key]=sculptAstreFace(lods[key],key==='near');
 if(isGenesisLot1Source(meta))for(const key of ['near','far']){lods[key]=sculptGenesisLot1Face(id,lods[key],key==='near');if(id===136)lods[key]=sculptSylve360(lods[key],key==='near');if(key==='near'&&isNacreCoutureSource(meta))lods[key]=sculptNacreCouture(lods[key],true);}
 return {lods,clips,texture:slice(meta.texture,200000),original:slice(meta.original,75000),sourceHash:meta.original_sha256};
}
async function unpack(encoded,id){
 if(typeof encoded!=='string'||encoded.length>MAX_ENCODED||typeof DecompressionStream!=='function')throw Error('Genesis compression unavailable');
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_UNPACKED)throw Error('Genesis unpacked limit');chunks.push(value)}}
 finally{await reader.cancel().catch(()=>{})}
 const all=new Uint8Array(total);let off=0;for(const c of chunks){all.set(c,off);off+=c.byteLength}
 return decodeGenesisPack(all.buffer,id);
}
export function genesisPose(clip,time,out=new Float32Array(320)){
 const duration=clip.duration,t=((time%duration)+duration)%duration,f=t/duration*(clip.count-1),a=Math.floor(f),b=Math.min(clip.count-1,a+1),k=f-a;
 for(let i=0;i<320;i++)out[i]=clip.frames[a*320+i]*(1-k)+clip.frames[b*320+i]*k;
 return out;
}
export function genesisLod(distance,detail){return distance<9&&detail?'near':'far'}
// Bound detailed full-body geometry and GPU memory as new source-specific
// characters join the archive. Sort nearest first, with stable tie-breaking.
export const GENESIS_NEAR_MAX=3,GENESIS_CACHE_MAX=12;
export function genesisActiveSet(people,player){
 return new Set(people.filter(p=>genesisCharacter(p.id)).map(p=>({id:p.id,d:Math.hypot(p.x-player.x,p.z-player.z)}))
  .filter(p=>p.d<35).sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id)).slice(0,GENESIS_CACHE_MAX).map(p=>p.id));
}
export function genesisNearSet(people,player,detail){
 if(!detail)return new Set();
 return new Set(people.filter(p=>genesisCharacter(p.id)).map(p=>({id:p.id,d:Math.hypot(p.x-player.x,p.z-player.z)}))
  .filter(p=>p.d<9).sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id)).slice(0,GENESIS_NEAR_MAX).map(p=>p.id));
}
const VS=`attribute vec3 aPos;attribute vec3 aNormal;attribute vec2 aUV;attribute vec4 aColor;attribute vec4 aJoint;attribute vec4 aWeight;attribute vec2 aSurface;
uniform mat4 v;uniform mat4 proj;uniform mat4 bones[20];uniform vec4 model;
varying vec3 worldPos;varying vec3 normal;varying vec2 uv;varying vec4 color;varying vec2 surface;varying float fog;
void main(){
 mat4 skin=bones[int(aJoint.x)]*aWeight.x+bones[int(aJoint.y)]*aWeight.y+bones[int(aJoint.z)]*aWeight.z+bones[int(aJoint.w)]*aWeight.w;
 vec3 p=(skin*vec4(aPos/8192.,1.)).xyz;vec3 n=mat3(skin)*aNormal;
 float si=sin(model.w),co=cos(model.w);worldPos=vec3(model.x+p.x*co+p.z*si,model.y+p.y,model.z-p.x*si+p.z*co);
 normal=normalize(vec3(n.x*co+n.z*si,n.y,n.z*co-n.x*si));vec4 q=v*vec4(worldPos,1.);
 gl_Position=proj*q;uv=aUV;color=aColor;surface=aSurface;fog=clamp((-q.z-42.)/205.,0.,.78);
}`;
const FS=`precision mediump float;varying vec3 worldPos;varying vec3 normal;varying vec2 uv;varying vec4 color;varying vec2 surface;varying float fog;
uniform sampler2D skinMap;uniform vec3 sunDir;uniform vec3 sunTint;uniform vec3 eyePos;uniform vec3 sky;uniform float daylight;uniform float appearance;
void main(){
 if(appearance<.999){float h=fract(sin(dot(mod(floor(worldPos*48.),vec3(53.)),vec3(12.9898,31.416,7.23)))*4375.85);if(h>appearance)discard;}
 vec3 n=normalize(normal);vec3 base=mix(color.rgb,texture2D(skinMap,uv).rgb,color.a);
 vec3 light=normalize(sunDir);float lambert=max(0.,dot(n,light));vec3 viewDir=normalize(eyePos-worldPos);vec3 h=normalize(light+viewDir+vec3(.00001));
 float spec=pow(max(0.,dot(n,h)),mix(78.,8.,surface.y))*(1.-surface.y)*(.08+.45*surface.x)*lambert;
 vec3 outColor=base*(.53+.25*daylight+.34*lambert*daylight)+base*sunTint*.12*lambert+sunTint*spec*daylight;
 gl_FragColor=vec4(mix(clamp(outColor,0.,1.),sky,fog),1.);
}`;
function compile(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(message)}return s}
async function image(bytes,type){
 if(typeof createImageBitmap!=='function')throw Error('Genesis image decoding unavailable');
 return createImageBitmap(new Blob([bytes],{type}));
}
const originals=new Map();
export function genesisOriginal(id){return originals.get(id)??null}
export function createGenesisRenderer(gl){
 if(gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)<100)return null;
 const program=gl.createProgram(),vert=compile(gl,gl.VERTEX_SHADER,VS),frag=compile(gl,gl.FRAGMENT_SHADER,FS);
 gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw Error('Genesis shader link')}
 const attributes=Object.fromEntries(['aPos','aNormal','aUV','aColor','aJoint','aWeight','aSurface'].map(k=>[k,gl.getAttribLocation(program,k)]));
 const uniforms=Object.fromEntries(['v','proj','bones[0]','model','skinMap','sunDir','sunTint','eyePos','sky','daylight','appearance'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const cache=new Map(),pending=new Map(),failed=new Set(),poses=new Float32Array(320),idlePose=new Float32Array(320),walkPose=new Float32Array(320);
 const upload=pack=>{
  const lods={};for(const [key,a] of Object.entries(pack.lods)){const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,a.vertex,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a.index,gl.STATIC_DRAW);lods[key]={vb,ib,count:a.count}}
  return lods;
 };
 const prepare=id=>{
  if(cache.has(id)){const a=cache.get(id);cache.delete(id);cache.set(id,a);return;}
  if(pending.has(id)||failed.has(id)||!imports[id]||pending.size>=4)return;
  const promise=imports[id]().then(m=>unpack(m.default,id)).then(async pack=>{
   const [img,original]=await Promise.all([image(pack.texture,'image/png'),image(pack.original,'image/webp')]);
   if(img.width>2048||img.height>2048)throw Error('Genesis texture dimensions');
   const prev=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const bound=gl.getParameter(gl.TEXTURE_BINDING_2D),flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
   const texture=gl.createTexture();try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.bindTexture(gl.TEXTURE_2D,bound);gl.activeTexture(prev)}
   const lods=upload(pack);cache.set(id,{lods,clips:pack.clips,texture});
   img.close();originals.get(id)?.close();originals.delete(id);originals.set(id,original);
   while(cache.size>GENESIS_CACHE_MAX){const key=cache.keys().next().value,a=cache.get(key);if(!a)break;for(const l of Object.values(a.lods)){gl.deleteBuffer(l.vb);gl.deleteBuffer(l.ib)}gl.deleteTexture(a.texture);cache.delete(key);}
   while(originals.size>GENESIS_CACHE_MAX){const key=originals.keys().next().value;originals.get(key)?.close();originals.delete(key);}
  }).catch(error=>{failed.add(id);console.warn('Genesis character unavailable:',id,error?.message??'asset decode failed')}).finally(()=>pending.delete(id));
  pending.set(id,promise);
 };
 const attrib=(name,size,type,norm,offset)=>{const loc=attributes[name];if(loc<0)return;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,norm,28,offset)};
 return {
  ready(id){return cache.has(id)},prepare,status(){return {ready:cache.size,pending:pending.size,failed:failed.size}},
  draw(people,env){
   if(!people.length)return 0;const previous=gl.getParameter(gl.CURRENT_PROGRAM),unit=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const bound=gl.getParameter(gl.TEXTURE_BINDING_2D);let count=0;
   try{gl.useProgram(program);gl.uniformMatrix4fv(uniforms.v,false,env.v);gl.uniformMatrix4fv(uniforms.proj,false,env.p);gl.uniform3fv(uniforms.sunDir,env.sun.direction);gl.uniform3fv(uniforms.sunTint,env.sun.tint);gl.uniform3fv(uniforms.eyePos,env.eye);gl.uniform3fv(uniforms.sky,env.sky);gl.uniform1f(uniforms.daylight,env.daylight);gl.uniform1i(uniforms.skinMap,0);
    for(const p of people){
     const a=cache.get(p.index);if(!a)continue;const lod=a.lods[p.lod];gl.bindBuffer(gl.ARRAY_BUFFER,lod.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,lod.ib);gl.bindTexture(gl.TEXTURE_2D,a.texture);
     attrib('aPos',3,gl.SHORT,false,0);attrib('aNormal',3,gl.BYTE,true,6);attrib('aUV',2,gl.UNSIGNED_SHORT,true,10);attrib('aColor',4,gl.UNSIGNED_BYTE,true,14);attrib('aJoint',4,gl.UNSIGNED_BYTE,false,18);attrib('aWeight',4,gl.UNSIGNED_BYTE,true,22);attrib('aSurface',2,gl.UNSIGNED_BYTE,true,26);
     gl.uniform1f(uniforms.appearance,Number.isFinite(p.reveal)?Math.max(0,Math.min(1,p.reveal)):1);
     if(p.index===37&&p.moving&&Number.isFinite(p.walkDistance)&&Number.isFinite(p.walkTotal)){
      genesisPose(a.clips.Idle_Loop,p.seconds*.65,idlePose);
      genesisPose(a.clips.Walk_Loop,(p.walkDistance/BRAISE_GAIT.cycleMetres+.25)*a.clips.Walk_Loop.duration,walkPose);
      braiseGaitPose({distance:p.walkDistance,speed:p.speed,total:p.walkTotal},idlePose,walkPose,poses);
     }else{
      const clip=a.clips[p.moving?'Walk_Loop':'Idle_Loop'];genesisPose(clip,p.seconds*(p.moving?Math.max(.35,Math.min(1.25,p.speed||.6)):.65)+p.phase,poses);
     }
     gl.uniformMatrix4fv(uniforms['bones[0]'],false,poses);gl.uniform4f(uniforms.model,p.x,p.ground,p.z,p.facing);gl.drawElements(gl.TRIANGLES,lod.count,gl.UNSIGNED_SHORT,0);count++;
    }
   }finally{for(const loc of Object.values(attributes))if(loc>=0)gl.disableVertexAttribArray(loc);gl.bindTexture(gl.TEXTURE_2D,bound);gl.activeTexture(unit);gl.useProgram(previous)}
   return count;
  }
 };
}
