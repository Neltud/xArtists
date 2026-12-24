// Local public-art walls in Culture City. No upload, token, ownership or payment semantics.
import {stadiumArtPanel} from './city-stadium-place.mjs';
const alphabet={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
 ' ':[0,0,0,0,0,0,0],'-':[0,0,0,31,0,0,0]
};
export const artColors=Object.freeze({violet:Object.freeze([.78,.45,1]),cyan:Object.freeze([.25,.95,1]),gold:Object.freeze([1,.78,.28]),rose:Object.freeze([1,.34,.65]),white:Object.freeze([.94,.96,1])});
export function cleanTag(value){return typeof value==='string'?value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9 -]/g,'').replace(/ +/g,' ').trim().slice(0,12):''}
export function readWallArt(raw,ids){
 const out=Object.create(null);try{const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))return out;for(const id of ids){const v=data[id],text=cleanTag(v?.text);if(text&&Object.hasOwn(artColors,v?.color))out[id]={text,color:v.color}}}catch{}return out
}
export function wallPanel(b){if(b.id==='venues')return stadiumArtPanel(b);if(b.id==='dao')return {x:b.x+b.w*.24,y:1.04,z:b.z+b.depth/2-.055,w:2.9,h:1.2};return {x:b.x+b.w*.28,y:1.04,z:b.z+b.depth/2-.055,w:b.w*.39,h:1.65}}
export function canPaint(b,p){return !!b&&!!p&&Math.hypot(p.x-b.door.x,p.z-b.door.z)<=4}
export function setWallArt(art,buildings,id,p,text,color){
 const b=buildings.find(b=>b.id===id),tag=cleanTag(text);if(!canPaint(b,p)||!tag||!Object.hasOwn(artColors,color))return false;
 art[id]={text:tag,color};return true
}
export function eraseWallArt(art,buildings,id,p){const b=buildings.find(b=>b.id===id);if(!canPaint(b,p))return false;delete art[id];return true}
export function tagPixels(tag){
 const text=cleanTag(tag),pixels=[];
 for(let i=0;i<text.length;i++)for(let row=0;row<7;row++)for(let col=0;col<5;col++)if(alphabet[text[i]][row]&(1<<(4-col)))pixels.push({x:i*6+col,y:6-row});
 return {width:Math.max(1,text.length*6-1),height:7,pixels}
}
export function paintMesh(mesh,b,tag){
 const p=wallPanel(b),glyph=tagPixels(tag.text),color=artColors[tag.color];if(!color||!glyph.pixels.length)return;
 const cell=Math.min(p.w*.83/glyph.width,p.h*.64/glyph.height),left=p.x-glyph.width*cell/2,bottom=p.y+(p.h-glyph.height*cell)/2;
 for(const {x,y} of glyph.pixels){
  const u=left+x*cell,v=bottom+y*cell,z=p.z+.071;
  mesh.quad([u,v,z],[u+cell*.94,v,z],[u+cell*.94,v+cell*.94,z],[u,v+cell*.94,z],color);
 }
}
