/** Local map + first-person preview. All imported strings are rendered as text. */
import {parseLocationManifest,MAX_MANIFEST_BYTES,locationGroups,projectLocation,buildLocationCampaign} from './mission-campaign-location-atlas.mjs';
import {createCampaign,skipCinematic,stepCampaign,interactCampaign,isInRange} from './mission-campaign-core.mjs';
import {addCampaignSet,createMeshCollector} from './mission-campaign-mesh.mjs';

const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const create=(tag,attrs={},text)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e};
const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
let manifest=null,pack=null,selected=null,state=null,groupFilter=null,visited=new Set(),revision=0;
let mapZoom=1,mapCenter=[540,270],mapDrag=null;
const held=new Set(),canvas=$('world'),buttons=[...document.querySelectorAll('[data-key]')];
const msg=(id,value,error=false)=>{$(id).textContent=value;$(id).classList.toggle('error',error)};
function syncEnabled(){
 for(const b of [...buttons,$('observe'),$('reset-camera'),$('focus-map')])b.disabled=!state||!renderer.ready;
 $('filter').disabled=$('all').disabled=!manifest;$('clear').disabled=!manifest;
 $('map-locate').disabled=!manifest?.locations.find(l=>l.id===selected)?.anchor;
}
for(let x=0;x<=1080;x+=90)$('grid').append(create('line',{x1:x,y1:0,x2:x,y2:540,class:'grid'}));
for(let y=0;y<=540;y+=90)$('grid').append(create('line',{x1:0,y1:y,x2:1080,y2:y,class:'grid'}));
fetch('./heritage/world-atlas/land.json',{credentials:'omit'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(land=>{
 $('land').setAttribute('d',land.map(r=>r.map(([x,y],i)=>{const [a,b]=projectLocation(x,y);return (i?'L':'M')+a.toFixed(2)+','+b.toFixed(2)}).join('')+'Z').join(''));
}).catch(()=>{}); // The coordinate grid and list remain usable.
function applyMapView(){
 const w=1080/mapZoom,h=540/mapZoom;
 mapCenter=[Math.max(w/2,Math.min(1080-w/2,mapCenter[0])),Math.max(h/2,Math.min(540-h/2,mapCenter[1]))];
 $('map').setAttribute('viewBox',[(mapCenter[0]-w/2),(mapCenter[1]-h/2),w,h].join(' '));
 const scale=w/Math.max(1,$('map').clientWidth);
 for(const marker of $('markers').children){
  marker.querySelector('.hit').setAttribute('r',Math.max(12,22*scale));
  marker.querySelector('.dot').setAttribute('r',Math.max(3,10*scale));
  marker.querySelector('text').setAttribute('font-size',Math.max(3,11*scale));
 }
 $('zoom-plus').disabled=mapZoom>=8;$('zoom-minus').disabled=mapZoom<=1;
}
const locate=()=>{const anchor=manifest?.locations.find(l=>l.id===selected)?.anchor;if(!anchor)return;mapCenter=projectLocation(anchor.lon,anchor.lat);mapZoom=Math.max(mapZoom,4);applyMapView()};
$('zoom-plus').addEventListener('click',()=>{mapZoom=Math.min(8,mapZoom*2);applyMapView()});
$('zoom-minus').addEventListener('click',()=>{mapZoom=Math.max(1,mapZoom/2);applyMapView()});
$('zoom-world').addEventListener('click',()=>{mapZoom=1;mapCenter=[540,270];applyMapView()});
$('map-locate').addEventListener('click',locate);
$('map').addEventListener('pointerdown',e=>{if(mapZoom<=1||e.target.closest?.('.pin'))return;mapDrag={id:e.pointerId,x:e.clientX,y:e.clientY};$('map').setPointerCapture(e.pointerId)});
$('map').addEventListener('pointermove',e=>{if(!mapDrag||mapDrag.id!==e.pointerId)return;const scale=1080/mapZoom/Math.max(1,$('map').clientWidth);mapCenter[0]-=(e.clientX-mapDrag.x)*scale;mapCenter[1]-=(e.clientY-mapDrag.y)*scale;mapDrag.x=e.clientX;mapDrag.y=e.clientY;applyMapView()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('map').addEventListener(event,()=>{mapDrag=null});
window.addEventListener('resize',applyMapView);
function refresh(){
 const focusedLocation=document.activeElement?.dataset?.location,focusedGroup=document.activeElement?.dataset?.group;
 const list=$('list'),markers=$('markers');list.replaceChildren();markers.replaceChildren();
 if(!manifest){$('atlas-title').textContent='Carte des lieux';$('counts').textContent='0 lieu';list.textContent='Importez un manifeste pour commencer.';return;}
 const {groups,unplaced}=locationGroups(manifest);$('atlas-title').textContent=manifest.title;
 $('counts').textContent=manifest.locations.length+' lieux · '+groups.length+' repères · '+unplaced.length+' non situés · '+visited.size+' explorés';
 for(const group of groups){
  const [x,y]=projectLocation(group.lon,group.lat),active=group.locations.some(l=>l.id===selected);
  const marker=create('g',{class:'pin'+(active?' active':''),role:'button',tabindex:'0','data-group':group.id,'aria-label':group.locations.map(l=>l.title).join(', ')});
  marker.append(create('circle',{cx:x,cy:y,r:22,class:'hit'}),create('circle',{cx:x,cy:y,r:12,class:'dot'}),create('text',{x,y},group.locations.length));
  const choose=()=>{groupFilter=group.id;$('filter').value='';selectLocation(group.locations[0].id);};
  marker.addEventListener('click',choose);marker.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});
  markers.append(marker);
 }
 const term=norm($('filter').value.trim());
 const allowed=groupFilter?new Set(groups.find(g=>g.id===groupFilter)?.locations.map(l=>l.id)??[]):null;
 for(const loc of manifest.locations){
  if(allowed&&!allowed.has(loc.id)||term&&!norm(loc.title+' '+loc.region+' '+loc.archetype).includes(term))continue;
  const b=document.createElement('button');b.type='button';b.className='loc'+(selected===loc.id?' selected':'');b.dataset.location=loc.id;b.setAttribute('aria-pressed',String(selected===loc.id));
  const info=document.createElement('span'),title=document.createElement('strong'),sub=document.createElement('small'),mark=document.createElement('span');
  title.textContent=loc.title;sub.textContent=loc.region+(loc.anchor?' · repère régional':' · non situé');mark.className='mark';mark.textContent=visited.has(loc.id)?'Exploré':'';
  info.append(title,sub);b.append(info,mark);b.addEventListener('click',()=>selectLocation(loc.id));list.append(b);
 }
 if(!list.children.length)list.textContent='Aucun lieu correspondant.';
 applyMapView();
 const restore=focusedLocation?[...list.children].find(el=>el.dataset.location===focusedLocation):focusedGroup?[...markers.children].find(el=>el.dataset.group===focusedGroup):null;
 if(restore)restore.focus({preventScroll:true});
}
function selectLocation(id){
 if(!manifest||!pack)return;
 const idx=manifest.locations.findIndex(l=>l.id===id);if(idx<0)return;
 const loc=manifest.locations[idx];selected=id;held.clear();state=skipCinematic(createCampaign(pack,'visits',idx));
 $('scene-title').textContent=loc.title;$('scene-meta').textContent=loc.region+(loc.reference?' · '+loc.reference:'')+' · décor de fiction';
 renderer.load(pack.scenes[id],pack.materials);msg('scene-status',renderer.ready?'Explorez le décor jusqu’au repère doré.':'WebGL indisponible : la carte et les fiches restent utilisables.');syncEnabled();refresh();
}
function clear(){
 revision++;mapZoom=1;mapCenter=[540,270];applyMapView();manifest=pack=selected=state=groupFilter=null;visited.clear();held.clear();
 $('manifest').value='';$('filter').value='';$('scene-title').textContent='Décor 3D';$('scene-meta').textContent='Sélectionnez un lieu dans le carnet ou sur la carte.';renderer.clear();
 msg('load-status','Aucun scénario importé.');msg('scene-status','Décors expérimentaux, sans itinéraire réel.');syncEnabled();refresh();
}
$('manifest').addEventListener('change',async()=>{
 const file=$('manifest').files?.[0];if(!file)return;
 const version=++revision;mapZoom=1;mapCenter=[540,270];applyMapView();msg('scene-status','Chargement du manifeste…');manifest=pack=selected=state=groupFilter=null;visited.clear();held.clear();renderer.clear();$('filter').value='';refresh();syncEnabled();
 try{
  if(file.size>MAX_MANIFEST_BYTES)throw Error('Fichier trop volumineux');
  const raw=await file.text();if(version!==revision)return;
  const parsed=parseLocationManifest(raw),compiled=buildLocationCampaign(parsed);
  manifest=parsed;pack=compiled;msg('load-status',parsed.locations.length+' lieux importés localement. Aucun envoi réseau.');
  selectLocation(parsed.locations[0].id);
 }catch(e){if(version!==revision)return;msg('load-status','Import refusé : '+(e.message||'manifeste invalide'),true);$('scene-title').textContent='Décor 3D';$('scene-meta').textContent='Aucun lieu actif.';msg('scene-status','Aucun décor actif.');$('manifest').value='';}
});
$('clear').addEventListener('click',clear);
$('filter').addEventListener('input',()=>{groupFilter=null;refresh()});
$('all').addEventListener('click',()=>{groupFilter=null;$('filter').value='';refresh()});
$('reset-camera').addEventListener('click',()=>selected&&selectLocation(selected));
$('focus-map').addEventListener('click',()=>{$('filter').focus();});
function observe(){
 if(!state||!renderer.ready)return;
 if(visited.has(selected)&&state.mode==='stage-complete'){msg('scene-status','Ce lieu a déjà été exploré. Choisissez un autre décor.');return;}
 const next=interactCampaign(pack,state);
 if(next.mode==='stage-complete'){visited.add(selected);msg('scene-status','Lieu exploré ! Sélectionnez une nouvelle destination.');refresh();}
 else msg('scene-status','Approchez-vous du repère doré.');
 state=next;
}
$('observe').addEventListener('click',observe);
const keys={ArrowUp:'forward',w:'forward',z:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',ArrowRight:'right',a:'strafeL',q:'strafeL',d:'strafeR'};
window.addEventListener('keydown',e=>{if(!state||e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement||e.target?.closest?.('.pin'))return;const key=keys[e.key]||keys[e.key.toLowerCase()];if(key){e.preventDefault();held.add(key);}else if(e.key.toLowerCase()==='e'){e.preventDefault();observe();}});
window.addEventListener('keyup',e=>{const key=keys[e.key]||keys[e.key.toLowerCase()];if(key)held.delete(key)});
window.addEventListener('blur',()=>held.clear());
for(const b of buttons){
 const key=b.dataset.key;
 const release=()=>{held.delete(key);b.setAttribute('aria-pressed','false')};
 b.addEventListener('pointerdown',e=>{if(!state||b.disabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);held.add(key);b.setAttribute('aria-pressed','true')});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,release);
}
let drag=null;
canvas.addEventListener('pointerdown',e=>{if(!state)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus()});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||!state||state.mode!=='play')return;state={...state,player:{...state.player,yaw:state.player.yaw+(e.clientX-drag.x)*.006,pitch:Math.max(-1.1,Math.min(1.1,state.player.pitch+(e.clientY-drag.y)*.004))}};drag.x=e.clientX;drag.y=e.clientY});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{drag=null});

function rendererFor(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl)return {ready:false,load(){},clear(){},draw(){}};
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('shader');return s};
 try{
  const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p,n,c;uniform mat4 vp;varying vec3 col,normal,pos;void main(){pos=p;normal=n;col=c;gl_Position=vp*vec4(p,1.);}');
  const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 col,normal,pos;uniform vec3 eye;void main(){vec3 n=normalize(normal);float light=.43+.53*max(dot(n,normalize(vec3(-.6,.9,.4))),0.);float contact=mix(.78,1.,smoothstep(0.,.6,max(pos.y,0.)));vec3 lit=pow(max(col*light*contact,vec3(0.)),vec3(.75));float fog=clamp(1.-exp(-distance(pos,eye)*.027),0.,.65);gl_FragColor=vec4(mix(lit,vec3(.11,.18,.20),fog),1.);}');
  const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('program');gl.useProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(const [name,offset] of [['p',0],['n',12],['c',24]]){const attr=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,40,offset);}
  const vp=gl.getUniformLocation(prog,'vp'),eyeU=gl.getUniformLocation(prog,'eye');let count=0;
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  const mm=(a,b)=>{const out=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)out[col*4+row]+=a[k*4+row]*b[col*4+k];return out};
  function resize(){const w=Math.max(1,Math.min(1200,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.5)))),h=Math.max(1,Math.round(w*10/16));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);}
  function clear(){count=0;resize();gl.clearColor(.055,.105,.13,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  function load(scene,mats){const m=createMeshCollector();addCampaignSet(m,scene,mats,{detail:false});const data=m.data();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);count=data.length/10;}
  function draw(player){resize();gl.clearColor(.11,.18,.20,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!count||!player)return;
   const near=.08,far=110,f=1/Math.tan(.90/2),aspect=canvas.width/canvas.height,pr=new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
   const eye=[player.x,1.63,player.z],yaw=player.yaw,pitch=player.pitch,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
   const v=new Float32Array([right[0],up[0],-forward[0],0,right[1],up[1],-forward[1],0,right[2],up[2],-forward[2],0,-dot(right,eye),-dot(up,eye),dot(forward,eye),1]);
   gl.uniformMatrix4fv(vp,false,mm(pr,v));gl.uniform3fv(eyeU,eye);gl.drawArrays(gl.TRIANGLES,0,count);
  }
  clear();return {ready:true,load,draw,clear};
 }catch{return {ready:false,load(){},draw(){},clear(){}}}
}
const renderer=rendererFor(canvas);
let last=0;
function frame(now){
 const dt=Math.max(0,Math.min(.06,(now-(last||now))/1000));last=now;
 if(state&&renderer.ready){const pressed=k=>held.has(k)?1:0;state=stepCampaign(pack,state,{forward:pressed('forward')-pressed('back'),strafe:pressed('strafeR')-pressed('strafeL'),turn:pressed('right')-pressed('left')},dt);renderer.draw(state.player);const near=isInRange(pack,state);$('observe').textContent=state.mode==='stage-complete'?'Lieu exploré':near?'Observer maintenant':'Observer le repère';}
 requestAnimationFrame(frame);
}
syncEnabled();applyMapView();requestAnimationFrame(frame);
