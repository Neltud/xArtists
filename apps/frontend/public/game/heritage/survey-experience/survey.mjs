import * as THREE from 'three';
import {surveyTile} from './city-heritage-terrain.mjs';
import {walkSurvey,makeSurveyWalker} from './survey-walker.mjs';
import {fetchSurvey} from './survey-source.mjs';
const $=id=>document.getElementById(id),canvas=$('terrain');
const sites={gavrinis:{url:'gavrinis-terrain.json',title:'Gavrinis'},locmariaquer:{url:'locmariaquer-terrain.json',title:'Locmariaquer'}};
const scene=new THREE.Scene();scene.background=new THREE.Color('#20373c');scene.fog=new THREE.Fog('#20373c',200,900);
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setClearColor(0x20373c)}catch(e){$('state').textContent='WebGL indisponible : la carte et les mesures restent disponibles.';throw e}
const camera=new THREE.PerspectiveCamera(51,1,.1,1000);
scene.add(new THREE.HemisphereLight(0xe6efe8,0x424e42,1.5));
const sun=new THREE.DirectionalLight(0xffe4bd,1.65);sun.position.set(-80,120,40);scene.add(sun);
let terrain,contours,walker,tile,source,activeSite,mode='overview',yaw=0,pitch=.65,last=0,token=0,drag=null;
const keys=new Set(),controls=new Map();
const marker=new THREE.Mesh(new THREE.CapsuleGeometry(.26,.9,4,10),new THREE.MeshStandardMaterial({color:0xe6b46a,roughness:.7}));scene.add(marker);marker.visible=false;
function disposeMesh(obj){if(!obj)return;scene.remove(obj);obj.geometry.dispose();obj.material.dispose()}
function renderTile(t){disposeMesh(terrain);disposeMesh(contours);const tri=t.triangles(),v=[],colors=[],indices=[],lines=[],unique=new Map();const lowColor=new THREE.Color('#39675c'),highColor=new THREE.Color('#d0b589');
 for(const ts of tri){for(const p of ts){const key=p.x+'|'+p.z;let k=unique.get(key);if(k===undefined){k=v.length/3;unique.set(key,k);v.push(p.x,p.y,p.z);const f=Math.max(0,Math.min(1,p.y/Math.max(.01,t.relief)));const c=lowColor.clone().lerp(highColor,f);colors.push(c.r,c.g,c.b)}indices.push(k)}
  const base=Math.floor(Math.min(...ts.map(p=>p.y))),top=Math.ceil(Math.max(...ts.map(p=>p.y)));
  for(let h=base;h<=top;h++){const xs=[];for(let i=0;i<3;i++){const a=ts[i],b=ts[(i+1)%3];if((a.y<h&&b.y>=h)||(b.y<h&&a.y>=h)){const r=(h-a.y)/(b.y-a.y);xs.push([a.x+(b.x-a.x)*r,h+.055,a.z+(b.z-a.z)*r])}}if(xs.length===2)lines.push(...xs[0],...xs[1])}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();terrain=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.92}));scene.add(terrain);
 const lineGeo=new THREE.BufferGeometry();lineGeo.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));contours=new THREE.LineSegments(lineGeo,new THREE.LineBasicMaterial({color:0x172b2b,transparent:true,opacity:.40,depthWrite:false}));scene.add(contours);canvas.dataset.triangles=String(tri.length);
}
function report(){if(!walker||!tile)return;const y=tile.groundAt(walker.x,walker.z);$('telemetry').textContent='Est '+walker.x.toFixed(1)+' m · Nord '+(-walker.z).toFixed(1)+' m · altitude '+(y+tile.datum).toFixed(2)+' m';canvas.dataset.position=JSON.stringify({x:walker.x,z:walker.z,y,ground:y,cameraMode:mode});canvas.dataset.site=activeSite}
async function load(id){if(!sites[id])return;const current=++token;$('state').textContent='Chargement…';const raw=await fetchSurvey(id);const t=surveyTile(raw);if(current!==token)return;tile=t;source=raw;activeSite=id;renderTile(t);walker=makeSurveyWalker(t);yaw=0;pitch=.65;mode='overview';$('mode').textContent='Passer à la marche';$('mode').setAttribute('aria-pressed','false');$('name').textContent=sites[id].title+' · relief actuel';$('metrics').textContent=t.extent+' × '+t.extent+' m · '+t.measured.toLocaleString('fr-FR')+' points relevés · altitude '+raw.min_m.toFixed(2)+'–'+raw.max_m.toFixed(2)+' m';$('scale').textContent='1 unité = 1 m · courbes 1 m · bleu-vert bas / sable haut';$('state').textContent='Relief chargé · simulation';marker.visible=false;report()}
function toggle(){if(!tile)return;mode=mode==='overview'?'walk':'overview';$('mode').textContent=mode==='walk'?'Vue générale':'Passer à la marche';$('mode').setAttribute('aria-pressed',String(mode==='walk'));marker.visible=mode==='walk';keys.clear();controls.clear();report();canvas.focus()}
$('mode').onclick=toggle;$('reset').onclick=()=>{if(tile){walker=makeSurveyWalker(tile);yaw=0;pitch=.65;report()}};$('site').onchange=e=>{const requested=e.target.value;void load(requested).catch(()=>{if($('site').value!==requested)return;if(activeSite)$('site').value=activeSite;$('state').textContent=activeSite?'Relevé refusé · terrain précédent conservé':'Terrain indisponible'})};
const keymap={arrowup:'forward',w:'forward',z:'forward',arrowdown:'back',s:'back',arrowleft:'left',a:'left',q:'left',arrowright:'right',d:'right'};
window.addEventListener('keydown',e=>{const k=keymap[e.key.toLowerCase()];if(k&&mode==='walk'&&!['SELECT','INPUT','BUTTON'].includes(e.target.tagName)){e.preventDefault();keys.add(k)}});window.addEventListener('keyup',e=>keys.delete(keymap[e.key.toLowerCase()]));window.addEventListener('blur',()=>{keys.clear();controls.clear()});
for(const b of document.querySelectorAll('[data-move]')){b.onpointerdown=e=>{if(mode!=='walk')toggle();b.setPointerCapture(e.pointerId);controls.set(e.pointerId,b.dataset.move)};b.onpointerup=b.onpointercancel=e=>controls.delete(e.pointerId)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}};canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.006;pitch=Math.max(.35,Math.min(1.05,pitch+(e.clientY-drag.y)*.005));drag.x=e.clientX;drag.y=e.clientY};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(renderer.domElement.width!==Math.round(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function animate(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000||0));last=now;resize();
 if(tile&&walker){if(mode==='walk'){const pressed=new Set([...keys,...controls.values()]);walker=walkSurvey(tile,walker,{forward:Number(pressed.has('forward'))-Number(pressed.has('back')),strafe:Number(pressed.has('right'))-Number(pressed.has('left')),yaw,dt});marker.position.set(walker.x,walker.y+.73,walker.z);const focus=new THREE.Vector3(walker.x,walker.y+1.25,walker.z);camera.position.set(focus.x+Math.sin(yaw)*8,focus.y+4,focus.z+Math.cos(yaw)*8);camera.lookAt(focus.x-Math.sin(yaw)*5,focus.y,focus.z-Math.cos(yaw)*5)}
 else{const r=tile.extent*(.65+pitch*.37);camera.position.set(Math.sin(yaw)*r,tile.relief+tile.extent*pitch,Math.cos(yaw)*r);camera.lookAt(0,tile.relief*.33,0)}report();renderer.render(scene,camera);canvas.dataset.glError=String(renderer.getContext().getError())}requestAnimationFrame(animate)}
const requested=new URLSearchParams(location.search).get('site');$('site').value=sites[requested]?requested:'gavrinis';void load($('site').value).catch(()=>{$('state').textContent='Terrain indisponible'});requestAnimationFrame(animate);
