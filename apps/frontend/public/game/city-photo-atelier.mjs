// Device-only previews. Never persist the photograph or its filename.
import {merchCollection} from './city-merch-catalog.mjs';
const formats={'XART-CANVAS':[4,3,14],'XART-POSTER':[2,3,1],'XART-PRINT':[1,1,6]};
export const supports=merchCollection.filter(p=>Object.hasOwn(formats,p.sku)&&p.checkoutEnabled===false);
export function cropPhoto(w,h,ratio,zoom,x,y){
 if(![w,h,ratio,zoom,x,y].every(Number.isFinite)||Math.min(w,h,ratio)<=0||zoom<1||zoom>3||Math.max(Math.abs(x),Math.abs(y))>1)throw RangeError('crop');
 const width=Math.min(w,h*ratio)/zoom,height=Math.min(h,w/ratio)/zoom;
 return [(w-width)*(1+x)/2,(h-height)*(1+y)/2,width,height];
}
export function fitPhoto(w,h,width,height){
 if(![w,h,width,height].every(Number.isFinite)||Math.min(w,h,width,height)<=0)throw RangeError('size');
 const scale=Math.min(width/w,height/h);
 return [(width-w*scale)/2,(height-h*scale)/2,w*scale,h*scale];
}
// Translate screen-space motion into the available crop span on each axis.
export function panAxis(value,delta,pixels,source,crop){
 if(!(pixels>0&&source>crop+1e-6))return 0;
 return Math.max(-100,Math.min(100,Math.round(value-200*delta*crop/(pixels*(source-crop)))));
}
export function validPhoto(file){
 return !!file&&['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size>0&&file.size<=8*1024*1024;
}
export function mountPhotoAtelier(host){
 const root=document.createElement('details');
 root.style.cssText='max-width:100%;margin:12px 0;color:#f8f3ff;background:#191626;padding:12px;border-radius:14px;box-sizing:border-box';
 root.innerHTML=`<summary style="cursor:pointer;padding:9px 0;font-weight:650">Personnaliser avec ma photo</summary>
 <p style="font-size:13px">Aperçu privé sur cet appareil · JPEG, PNG ou WebP · 8 Mo maximum. Aucun envoi ni commande.</p>
 <input aria-label="Choisir ma photo" type="file" accept="image/jpeg,image/png,image/webp">
 <p role="status"></p>
 <div hidden>
 <select aria-label="Support"></select>
 <div style="perspective:650px;display:grid;place-items:center;height:225px;overflow:hidden;background:radial-gradient(ellipse,#564862,#221e32);border-radius:8px">
 <div style="position:relative;transform-style:preserve-3d;box-shadow:0 12px 24px #08041299">
 <canvas aria-label="Aperçu de la photo cadrée" style="display:block;width:100%;height:100%"></canvas>
 <i style="position:absolute;top:0;left:100%;height:100%;transform-origin:left;transform:rotateY(90deg);background:#c9b9a2"></i>
 <i style="position:absolute;top:0;right:100%;height:100%;transform-origin:right;transform:rotateY(-90deg);background:#94826d"></i>
 </div></div>
 <button type="button" data-fit aria-pressed="false">Photo entière</button>
 <button type="button" data-reset>Recentrer</button>
 <label>Rotation<input type="range" min="-60" max="60" value="-25"></label>
 <label>Zoom<input type="range" min="1" max="3" step=".05" value="1"></label>
 <label>Horizontal<input type="range" min="-100" max="100" value="0"></label>
 <label>Vertical<input type="range" min="-100" max="100" value="0"></label>
 <button type="button" data-clear>Effacer ma photo</button></div>`;
 const input=root.querySelector('input'),status=root.querySelector('[role=status]'),controls=status.nextElementSibling;
 const select=root.querySelector('select'),canvas=root.querySelector('canvas'),frame=canvas.parentElement;
 const [angle,zoom,x,y]=root.querySelectorAll('input[type=range]');
 for(const p of supports)select.add(new Option(p.name,p.sku,false,p.sku==='XART-CANVAS'));
 for(const el of root.querySelectorAll('input,select,button'))el.style.cssText='display:block;box-sizing:border-box;width:100%;max-width:100%;min-width:0;min-height:44px;background:#302942;color:#fff;accent-color:#cdaeef;border-radius:6px';
 const fit=root.querySelector('[data-fit]'),reset=root.querySelector('[data-reset]');
 let bitmap=null,revision=0,drag=null,whole=false;
 function setWhole(next){
  whole=next;drag=null;
  fit.setAttribute('aria-pressed',String(whole));
  fit.textContent=whole?'Remplir le support':'Photo entière';
  for(const slider of [zoom,x,y])slider.disabled=whole;
  canvas.style.touchAction=whole?'auto':'none';
  canvas.style.cursor=whole?'default':'grab';
 }
 function clear(){
  setWhole(false);revision++;bitmap?.close();bitmap=null;input.value='';canvas.width=1;canvas.height=1;
  controls.hidden=true;controls.style.display='none';status.textContent='';
  for(const slider of [angle,zoom,x,y])slider.value=slider.defaultValue;
 }
 function rotate(){frame.style.transform='rotateY('+angle.value+'deg)'}
 function draw(){
  if(!bitmap)return;
  const [w,h,depth]=formats[select.value],ratio=w/h;
  const rect=cropPhoto(bitmap.width,bitmap.height,ratio,+zoom.value,x.value/100,y.value/100);
  canvas.width=w*180;canvas.height=h*180;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(whole)ctx.drawImage(bitmap,...fitPhoto(bitmap.width,bitmap.height,canvas.width,canvas.height));
  else ctx.drawImage(bitmap,...rect,0,0,canvas.width,canvas.height);
  frame.style.width='min(82%, '+Math.round(187*Math.min(1,ratio))+'px)';
  frame.style.aspectRatio=w+' / '+h;
  for(const edge of frame.querySelectorAll('i'))edge.style.width=depth+'px';
  rotate();
 }
 input.onchange=async()=>{
  const file=input.files?.[0];clear();
  if(!validPhoto(file)){status.textContent='Choisis une image compatible de 8 Mo maximum.';return}
  const ticket=revision;status.textContent='Préparation…';
  try{
   const image=await createImageBitmap(file);
   if(ticket!==revision){image.close();return}
   if(image.width*image.height>24000000){image.close();status.textContent='Image trop grande · 24 mégapixels maximum.';return}
   bitmap=image;controls.hidden=false;controls.style.display='block';draw();status.textContent='Glisse la photo pour la cadrer. Zoome pour la déplacer sur les deux axes.';
  }catch{if(ticket===revision){clear();status.textContent='Image illisible. Essaie une autre photo.'}}
 };
 fit.onclick=()=>{setWhole(!whole);draw()};
 reset.onclick=()=>{
  setWhole(false);
  for(const slider of [angle,zoom,x,y])slider.value=slider.defaultValue;
  draw();
 };
 canvas.onpointerdown=e=>{
  if(!bitmap||whole||!e.isPrimary||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  const [w,h]=formats[select.value];
  const [,,cw,ch]=cropPhoto(bitmap.width,bitmap.height,w/h,+zoom.value,0,0);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:+x.value,v:+y.value,box:canvas.getBoundingClientRect(),cw,ch};
 };
 canvas.onpointermove=e=>{
  if(!bitmap||!drag||drag.id!==e.pointerId)return;
  x.value=String(panAxis(drag.u,e.clientX-drag.x,drag.box.width,bitmap.width,drag.cw));
  y.value=String(panAxis(drag.v,e.clientY-drag.y,drag.box.height,bitmap.height,drag.ch));
  draw();
 };
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null};
 angle.oninput=rotate;
 for(const el of [zoom,x,y,select])el.oninput=draw;
 root.querySelector('[data-clear]').onclick=()=>{clear();input.focus()};
 clear();host.append(root);
 return ()=>{clear();root.remove()};
}
