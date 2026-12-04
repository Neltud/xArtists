'use strict';
const paintedWalls=new Map();
const graffitiPrefix='xartists.art-hunter.wall.v1.';
const inks=['#dffa6b','#ff68c3','#57ecff','#ffffff'];
let aimedWall=null,editingWall=null,strokes=[],pointer=null;
const sketch=byId('sketch'), editor=byId('tagEditor');
function validTag(tag){
  return tag && typeof tag.text==='string' && tag.text.length<=14 && inks.includes(tag.ink)
    && Array.isArray(tag.lines) && tag.lines.length<=40 && tag.lines.every(line=>
      Array.isArray(line)&&line.length>0&&line.length<=180&&line.every(p=>
        Array.isArray(p)&&p.length===2&&p.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=[384,144][i])));
}
function drawMark(ctx,tag){
  ctx.strokeStyle=tag.ink;ctx.fillStyle=tag.ink;ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';
  for(const line of tag.lines){
    const [x,y]=line[0];ctx.beginPath();ctx.moveTo(x,y);
    for(const point of line)ctx.lineTo(...point);
    ctx.lineTo(line.at(-1)[0]+.1,line.at(-1)[1]);ctx.stroke();
  }
  ctx.font='italic 900 46px sans-serif';ctx.textAlign='center';ctx.fillText(tag.text,192,132,360);
}
function wallTexture(key,tag){
  const [x,y]=key.split(',').map(Number);
  const texture=document.createElement('canvas');texture.width=192;texture.height=384;
  const ctx=texture.getContext('2d');ctx.drawImage(facade(cell(x,y)),0,0);
  ctx.translate(4,242);ctx.scale(.48,.48);drawMark(ctx,tag);paintedWalls.set(key,texture);
}
function loadWalls(){
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);if(!key?.startsWith(graffitiPrefix))continue;
      const wall=key.slice(graffitiPrefix.length);if(!/^\d{1,2},\d{1,2},[NSEW]$/.test(wall))continue;
      try{const tag=JSON.parse(localStorage.getItem(key));if(validTag(tag))wallTexture(wall,tag);}catch{}
    }
  }catch{}
}
function draft(){return {text:byId('tagText').value.trim(),ink:byId('ink').value,lines:strokes};}
function previewTag(){const c=sketch.getContext('2d');c.clearRect(0,0,384,144);drawMark(c,draft());}
byId('spray').onclick=()=>{
  motion.clear();
  if(!aimedWall){card('ATELIER DE RUE','Trouver un mur','À pied, rapprochez-vous d’un immeuble et tournez-vous vers sa façade.',[['Continuer',()=>panel.close()]]);return;}
  editingWall=aimedWall;strokes=[];pointer=null;byId('tagText').value='';byId('tagStatus').textContent='';
  try{const saved=JSON.parse(localStorage.getItem(graffitiPrefix+editingWall));if(validTag(saved)){strokes=saved.lines;byId('tagText').value=saved.text;byId('ink').value=saved.ink;}}catch{}
  editor.showModal();previewTag();
};
function markPoint(e){
  const box=sketch.getBoundingClientRect();
  return [Math.round(Math.max(0,Math.min(1,(e.clientX-box.left)/box.width))*384),Math.round(Math.max(0,Math.min(1,(e.clientY-box.top)/box.height))*144)];
}
sketch.onpointerdown=e=>{
  if(pointer!==null||strokes.length>=40)return;
  pointer=e.pointerId;sketch.setPointerCapture(pointer);strokes.push([markPoint(e)]);previewTag();
};
sketch.onpointermove=e=>{if(pointer===e.pointerId&&strokes.at(-1).length<180){strokes.at(-1).push(markPoint(e));previewTag();}};
sketch.onlostpointercapture=()=>{pointer=null;};
byId('undo').onclick=()=>{strokes.pop();pointer=null;previewTag();};
byId('ink').onchange=previewTag;byId('tagText').oninput=previewTag;
byId('applyTag').onclick=()=>{
  const tag=draft();if(!validTag(tag)||(!tag.text&&!tag.lines.length)){byId('tagStatus').textContent='Ajoutez une signature ou un trait.';return;}
  wallTexture(editingWall,tag);
  try{localStorage.setItem(graffitiPrefix+editingWall,JSON.stringify(tag));editor.close();}
  catch{byId('tagStatus').textContent='Tag visible pour cette session. Le stockage local est indisponible.';}
};
