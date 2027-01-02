import * as T from 'three';
import {canvasView} from './canvas-view.mjs';
import {terrainLayout} from './layout.mjs';
import {landscape} from './scenery.mjs';
import {route,move,guide} from './trail.mjs';

const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const andes=query.get('site')==='sacsayhuaman';
const labels={
 fr:['Décor artistique','Rejoins les balises','Parcours terminé','Glisse pour regarder · joystick ou ZQSD pour avancer','WebGL 2 indisponible','Carte'],
 en:['Artistic setting','Reach the beacons','Trail complete','Drag to look · joystick or WASD to move','WebGL 2 unavailable','Map'],
 de:['Künstlerische Kulisse','Erreiche die Leuchtfeuer','Ziel erreicht','Ziehen zum Umsehen · Joystick oder WASD','WebGL 2 nicht verfügbar','Karte'],
 es:['Recreación artística','Alcanza las balizas','Recorrido completo','Arrastra para mirar · joystick o WASD','WebGL 2 no disponible','Mapa'],
 ru:['Художественная сцена','Найди маяки','Маршрут пройден','Обзор — свайп · движение — джойстик или WASD','WebGL 2 недоступен','Карта'],
 uk:['Художня сцена','Знайди маяки','Маршрут пройден','Огляд — свайп · рух — джойстик або WASD','WebGL 2 недоступний','Карта'],
 zh:['艺术场景','依次抵达信标','探索完成','拖动观察 · 摇杆或 WASD 移动','WebGL 2 不可用','地图'],
 ar:['مشهد فني','اتبع المنارات','اكتمل المسار','اسحب للنظر · تحرك بعصا التحكم أو WASD','WebGL 2 غير متاح','الخريطة']
};
const lang=Object.hasOwn(labels,query.get('lang'))?query.get('lang'):'fr';
const [fiction,task,done,help,error,back]=labels[lang];
document.documentElement.lang=lang;
document.documentElement.dir=lang==='ar'?'rtl':'ltr';
$('back').href='../world-atlas/?experience=exploration&lang='+lang;
$('back').textContent='← '+back;
$('site').textContent=document.title=andes?'Sacsayhuamán':'Teotihuacán';
$('fiction').textContent=fiction;
$('help').textContent=help;
$('again').textContent='↻ '+task;
let canvas=$('world');
canvas.setAttribute('aria-label',help);
function fallback(){
 $('task').textContent=error;
 for(const id of ['stick','guide','quality','help','again'])$(id).hidden=true;
}
start();

function gpuView(layout){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.05,400);
 landscape(scene,andes,layout);
 const beacon=new T.Group();
 const light=new T.MeshBasicMaterial({color:0xffdb62,toneMapped:false});
 const halo=new T.Mesh(new T.TorusGeometry(.74,.04,10,64),light);
 const gem=new T.Mesh(new T.OctahedronGeometry(.4),new T.MeshStandardMaterial({color:0xffbc36,emissive:0xc27207}));
 const column=new T.Mesh(new T.CylinderGeometry(.065,.24,3,16),new T.MeshBasicMaterial({color:0xffcc66,transparent:true,opacity:.35,depthWrite:false}));
 column.position.y=-.25;
 beacon.add(gem,halo,column);scene.add(beacon);
 return {
  resize(ratio){
   camera.aspect=canvas.clientWidth/canvas.clientHeight;
   camera.updateProjectionMatrix();
   renderer.setPixelRatio(ratio);
   renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  },
  draw(pos,yaw,pitch,target,now){
   camera.position.set(pos.x,1.68,pos.z);
   camera.rotation.set(pitch,yaw,0,'YXZ');
   beacon.visible=!!target;
   if(target){
    beacon.position.set(target[0],1.8+.14*Math.sin(now*.003),target[1]);
    halo.quaternion.copy(camera.quaternion);gem.rotation.y=now*.002;
   }
   renderer.render(scene,camera);
  }
 };
}

function start(){
 const layout=terrainLayout(andes);
 let ultra=innerWidth>=800,view=null;
 try{
  if(canvas.getContext('webgl2',{antialias:true}))view=gpuView(layout);
 }catch(e){console.warn('WebGL',e)}
 function lightweight(){
  // A canvas that already had a GL context cannot also provide a 2D context.
  const next=canvas.cloneNode(false);
  canvas.replaceWith(next);canvas=next;
  const ctx=canvas.getContext('2d');
  if(!ctx){fallback();return null}
  canvas.dataset.renderer='canvas';
  ultra=false;
  const paint=canvasView(ctx,layout,andes);
  let previous='';
  return {
   resize(ratio){
    canvas.width=Math.round(canvas.clientWidth*ratio);
    canvas.height=Math.round(canvas.clientHeight*ratio);
    previous='';
   },
   draw(pos,yaw,pitch,target){
    const key=[pos.x,pos.z,yaw,pitch,target].join('/');
    if(previous===key)return;
    paint(pos,yaw,pitch,target);previous=key;
   }
  };
 }
 if(view)canvas.dataset.renderer='webgl2';
 else view=lightweight();
 if(!view)return;
 function resize(){
  if(!view)return;
  view.resize(Math.min(ultra?2:1,devicePixelRatio||1));
  $('quality').textContent=ultra?'Ultra':'HD';
 }
 addEventListener('resize',resize);
 $('quality').onclick=()=>{ultra=!ultra;resize()};
 resize();
 let pos,yaw,pitch,index;
 function reset(){
  pos={x:0,z:15};yaw=0;pitch=0;index=0;
  $('again').hidden=true;$('guide').hidden=false;
  $('task').textContent=task+' · 0/3';
 }
 reset();$('again').onclick=reset;
 const keys=new Set(),stick=$('stick'),thumb=stick.firstElementChild;
 let drag=null,pointer=null,sx=0,sy=0;
 function bindLook(){
 canvas.onpointerdown=e=>{
  canvas.focus();canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  yaw-=(e.clientX-drag.x)*.006;
  pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.006,-1.2,1.2);
  drag.x=e.clientX;drag.y=e.clientY;
 };
 canvas.onlostpointercapture=()=>{drag=null};
 }
 bindLook();
 function joystick(e){
  if(e.pointerId!==pointer)return;
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const scale=Math.max(28,Math.hypot(x,y));
  sx=x/scale;sy=-y/scale;
  thumb.style.transform='translate('+sx*26+'px,'+(-sy*26)+'px)';
 }
 stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);joystick(e)};
 stick.onpointermove=joystick;
 function release(){pointer=null;sx=sy=0;thumb.style.transform=''}
 stick.onlostpointercapture=release;
 addEventListener('blur',()=>{keys.clear();release();drag=null});
 addEventListener('keydown',e=>{
  if(e.key.startsWith('Arrow'))e.preventDefault();
  keys.add(e.key.toLowerCase());
 });
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 const held=(...names)=>Number(names.some(k=>keys.has(k)));
 let last=performance.now();
 canvas.addEventListener('webglcontextlost',()=>{
  drag=null;release();keys.clear();
  view=lightweight();
  if(view){bindLook();resize()}
 },{once:true});
 function frame(now){
  if(!view)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  yaw+=dt*1.9*(held('arrowleft')-held('arrowright'));
  pos=move(pos,sy+held('w','z','arrowup')-held('s','arrowdown'),sx+held('d')-held('q','a'),yaw,dt);
  let g=guide(pos,index,yaw);
  if(g&&g.distance<1.6){
   index++;g=guide(pos,index,yaw);
   $('task').textContent=(g?task:done)+' · '+index+'/3';
   if(!g){$('again').hidden=false;$('guide').hidden=true}
  }
  if(g){
   $('arrow').style.transform='rotate('+g.angle+'rad)';
   const distance=Math.ceil(g.distance)+' m';
   if($('range').textContent!==distance)$('range').textContent=distance;
  }
  view.draw(pos,yaw,pitch,route[index],now);
  if(!canvas.dataset.ready)canvas.dataset.ready='true';
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
