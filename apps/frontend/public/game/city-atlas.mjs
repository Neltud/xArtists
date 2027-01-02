// Culture City cartography: no external tiles, geocoding, wallet or network.
// Every symbol comes from the current world registry or an observed engine pose.
export const ATLAS_GROUPS=Object.freeze({
 explore:{icon:'A',label:'Arts et culture',color:'#b9a2ff'},
 create:{icon:'C',label:'Création',color:'#79dce8'},
 intelligence:{icon:'I',label:'IA et technologie',color:'#caa0ee'},
 finance:{icon:'F',label:'Finance',color:'#e4c078'},
 workspace:{icon:'V',label:'Cité et services',color:'#91d5b0'},
 community:{icon:'P',label:'Communauté',color:'#e0a4b9'}
});
export const ATLAS_KINDS=Object.freeze({
 shop:{icon:'B',label:'Commerce',color:'#f6c982'},landmark:{icon:'M',label:'Monument',color:'#f4dfaa'},
 art:{icon:'O',label:'Œuvre extérieure',color:'#ffe2a4'},gate:{icon:'E',label:'Accès',color:'#a7e8d2'},
 path:{icon:'R',label:'Parcours',color:'#b9e8a4'},protectedRoad:{icon:'━',label:'Parvis protégés',color:'#e4b575'},local:{icon:'L',label:'Projet local',color:'#cbe9ad'},
 station:{icon:'D',label:'Découverte',color:'#c5a5ff'},terminal:{icon:'T',label:'Terminal',color:'#c6ec8e'},
 door:{icon:'E',label:'Porte / sortie',color:'#96e2e1'}
});
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const rectOf=o=>finite(o)&&Number.isFinite(o.w)&&o.w>0&&Number.isFinite(o.depth)&&o.depth>0?
 [o.x-o.w/2,o.z-o.depth/2,o.x+o.w/2,o.z+o.depth/2]:null;
const inExtent=(p,e)=>finite(p)&&p.x>=e[0]&&p.x<=e[2]&&p.z>=e[1]&&p.z<=e[3];
const extentOk=e=>Array.isArray(e)&&e.length===4&&e.every(Number.isFinite)&&e[0]<e[2]&&e[1]<e[3];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function atlasFeatures({buildings=[],shoppingSites=[],gardenShops=[],landmarks=[],works=[],exhibitions=[],gates=[],extra=[],draft=null,shopRouteFor=()=>null,shopLabel=s=>s.name,shopRoutingEnabled=true}={}){
 const rows=[],ids=new Set();
 const add=(o,kind,point=o,route=false,source=o)=>{
  if(!o||typeof o.id!=='string'||ids.has(o.id)||!finite(point))return;
  ids.add(o.id);rows.push({id:o.id,name:String(o.name||o.label||o.id),x:point.x,z:point.z,kind,
   group:o.group,rect:rectOf(o),door:finite(o.door)?{x:o.door.x,z:o.door.z}:null,route,source});
 };
 for(const b of buildings)add(b,'building',b,true);
 // The atlas uses canonical walk-in/kiosk endpoints from the same
 // existing shop registry as the journal. Never route to a facade centre.
 const shop=(s,point,indoor)=>{
  const destination=shopRouteFor(s.id);
  const valid=destination?.shop===true&&destination.id===s.id&&destination.indoor===indoor&&destination.service===s.service&&finite(destination.door)&&finite(s.door)&&destination.door.x===s.door.x&&destination.door.z===s.door.z;
  add({...s,name:valid?shopLabel(destination):s.name},'shop',point,valid&&shopRoutingEnabled,valid?destination:s);
 };
 for(const s of shoppingSites)shop(s,s,true);
 for(const s of gardenShops)shop({...s,id:s.shopId,door:s.approach,w:undefined,depth:undefined},s.kiosk,false);
 for(const a of landmarks)add(a,'landmark');
 for(const w of [...works,...exhibitions])add(w,'art');
 for(const g of gates)add({...g,name:g.name||g.label||'Accès du stade'},'gate',g.door);
 for(const item of extra)add(item,item.kind||'path',finite(item)?item:item.door,item.route===true);
 if(draft)add(draft,'local');
 return rows;
}
export function localAtlasModel(room,stations=[],stair=null){
 if(stair?.rects?.length){
  const rs=stair.rects.filter(extentOk);if(!rs.length)return null;
  return {extent:[Math.min(...rs.map(r=>r[0])),Math.min(...rs.map(r=>r[1])),Math.max(...rs.map(r=>r[2])),Math.max(...rs.map(r=>r[3]))],areas:rs,features:[],obstacles:[]};
 }
 if(!room||!Number.isFinite(room.width)||!Number.isFinite(room.depth)||room.width<=0||room.depth<=0)return null;
 const extent=[-room.width/2,-room.depth/2,room.width/2,room.depth/2],features=[];
 const add=(id,name,p,kind)=>{if(finite(p))features.push({id,name,x:p.x,z:p.z,kind,route:false})};
 for(const s of stations)add(s.id,s.label,s,'station');
 add('local-terminal','Terminal du lieu',room.terminal,'terminal');
 for(const p of room.portals||[])add('local-door:'+p.to,p.label||'Passage '+p.to,{x:p.side?p.side*room.width/2:p.x,z:p.side?p.z:room.depth/2-.16},'door');
 add('local-exit','Sortie vers la rue',room.exit,'door');
 const outline=room.form?.points;
 return {extent,features,obstacles:[...(room.objects||[]),...(room.fixtures||[])].map(o=>rectOf({...o,depth:o.d})).filter(Boolean),
  outline:Array.isArray(outline)&&outline.length>=3&&outline.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))?outline:null};
}
// Samples are the engine's *current* actor positions, never the canonical roster
// or a schedule prediction. Reject duplicates, invalid/out-of-frame coordinates.
export function atlasResidents(rows,extent){
 if(!extentOk(extent)||!Array.isArray(rows))return [];
 const seen=new Set(),out=[];
 for(const p of rows){
  if(typeof p?.id!=='string'||!p.id||seen.has(p.id)||!inExtent(p,extent))continue;
  seen.add(p.id);out.push({id:p.id,name:String(p.name||p.role||p.id).slice(0,100),x:p.x,z:p.z,moving:!!(p.moving??p.walking),important:!!(p.mystery||p.important),destination:typeof p.destination==='string'?p.destination:null});
 }
 return out;
}
// Only append accepted observed points. Scope/identity change or disappearance
// discards the old trail, so different floors and absent actors never connect.
export function trackAtlasResident(previous,{scope,id,rows,time}){
 const row=rows.find(p=>p.id===id);
 if(!row||!Number.isFinite(time))return null;
 const same=previous?.scope===scope&&previous.id===id&&time>=previous.time;
 const points=same?previous.points.slice(-23):[],last=points.at(-1);
 if(!last||last.x!==row.x||last.z!==row.z)points.push({x:row.x,z:row.z,time});
 return {scope,id,time,points:points.filter(p=>time-p.time<=6000),row};
}
export function atlasTransform(extent,width,height,{zoom=1,center=null}={}){
 if(!extentOk(extent)||!(width>0&&height>0))return null;
 const pad=12,mid={x:(extent[0]+extent[2])/2,z:(extent[1]+extent[3])/2};
 const scale=Math.max(.001,Math.min((Math.max(1,width-2*pad))/(extent[2]-extent[0]),(Math.max(1,height-2*pad))/(extent[3]-extent[1])))*clamp(zoom,1,8);
 const c=finite(center)?{x:clamp(center.x,extent[0],extent[2]),z:clamp(center.z,extent[1],extent[3])}:mid;
 return {scale,center:c,point:p=>({x:width/2+(p.x-c.x)*scale,y:height/2+(p.z-c.z)*scale}),
  world:(x,y)=>({x:c.x+(x-width/2)/scale,z:c.z+(y-height/2)/scale})};
}
const SPECIAL=Object.freeze({museum:'M',market:'N',venues:'S',editions:'L',academy:'E',dao:'G',wallet:'W',studio:'C',lia:'X'});
const DISTRICT_CAPTION=Object.freeze({explore:'ARTS',create:'CRÉATION',intelligence:'IA / TECH',finance:'FINANCE',workspace:'CITÉ',community:'COMMUNAUTÉ'});
const styleFor=f=>f.kind==='building'?{...(ATLAS_GROUPS[f.group]||ATLAS_GROUPS.workspace),icon:SPECIAL[f.id]||(ATLAS_GROUPS[f.group]||ATLAS_GROUPS.workspace).icon}:(ATLAS_KINDS[f.kind]||ATLAS_KINDS.landmark);
export function atlasHit(features,point,transform,radius=18){
 if(!transform||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
 const world=transform.world(point.x,point.y),candidates=[];
 for(const f of features){
  const snap=transform.point(f),d=Math.hypot(snap.x-point.x,snap.y-point.y);
  const inside=f.rect&&world.x>=f.rect[0]&&world.x<=f.rect[2]&&world.z>=f.rect[1]&&world.z<=f.rect[3];
  if(d<=radius||inside)candidates.push({f,d,inside:!!inside});
 }
 return candidates.sort((a,b)=>a.d-b.d||a.f.id.localeCompare(b.f.id))[0]?.f||null;
}
function drawAtlas(ctx,model,transform,selected,track,showPeople,features){
 const w=ctx.canvas.width,h=ctx.canvas.height,P=transform.point;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#131b25';ctx.fillRect(0,0,w,h);
 const line=(points,color,width=1)=>{
  if(!points?.length)return;ctx.beginPath();for(const [i,p] of points.entries()){const q=P(Array.isArray(p)?{x:p[0],z:p[1]}:p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
 };
 const rect=(r,fill,stroke)=>{
  if(!extentOk(r))return;const a=P({x:r[0],z:r[1]}),b=P({x:r[2],z:r[3]});
  if(fill){ctx.fillStyle=fill;ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y)}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)}
 };
 const mark=(p,r,fill,stroke)=>{const a=P(p);ctx.beginPath();ctx.arc(a.x,a.y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}return a};
 ctx.font='600 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const d of model.districts||[]){const c=ATLAS_GROUPS[d.id]?.color||'#9bacc0';rect(d.rect,c+'18',c+'65');if(transform.scale>.8){const label=DISTRICT_CAPTION[d.id]||d.name,p=P({x:(d.rect[0]+d.rect[2])/2,z:d.rect[1]-4});ctx.font='700 9px system-ui';if(ctx.measureText(label).width+8<(d.rect[2]-d.rect[0])*transform.scale){ctx.fillStyle=c;ctx.fillText(label,p.x,p.y)}}}
 for(const a of model.areas||[])rect(a.rect||a,a.color||'#263b46','#56717b');
 for(const r of model.roads||[]){const thick=Math.max(1.2,(r.width||2)*transform.scale);line(r.path,'#66717a',thick);if(thick>3)line(r.path,'#364550',thick-1.6)}
 for(const p of model.parcels||[])rect(p.rect,null,'#71976d');
 for(const r of model.obstacles||[])rect(r,'#555264','#a99dbe');
 if(model.outline){line([...model.outline,model.outline[0]],'#c5b2df',2)}else if(model.scope!=='street'&&model.scope!=='antibes')rect(model.extent,null,'#c5b2df');
 for(const path of model.paths||[])line(path.points,path.color||'#9ebd89',2);
 for(const f of features){const style=styleFor(f);if(f.rect)rect(f.rect,style.color+'38',style.color+'a0')}
 for(const f of features){const style=styleFor(f),q=P(f),focus=f.id===selected;
  const r=focus?9:f.kind==='building'?5:4.5;
  ctx.fillStyle=focus?'#fff5db':'#19232c';ctx.strokeStyle=style.color;ctx.lineWidth=focus?2:1;
  if(f.kind==='building'||f.kind==='local'){ctx.fillRect(q.x-r,q.y-r,2*r,2*r);ctx.strokeRect(q.x-r,q.y-r,2*r,2*r)}
  else{ctx.beginPath();
   if(f.kind==='landmark'||f.kind==='terminal')ctx.arc(q.x,q.y,r,0,Math.PI*2);
   else if(f.kind==='gate'||f.kind==='door'){ctx.moveTo(q.x,q.y-r);ctx.lineTo(q.x+r,q.y+r);ctx.lineTo(q.x-r,q.y+r);ctx.closePath()}
   else{ctx.moveTo(q.x,q.y-r);ctx.lineTo(q.x+r,q.y);ctx.lineTo(q.x,q.y+r);ctx.lineTo(q.x-r,q.y);ctx.closePath()}
   ctx.fill();ctx.stroke();
  }
  ctx.fillStyle=focus?'#17232b':style.color;ctx.font=focus?'bold 11px system-ui':'bold 8px system-ui';ctx.fillText(style.icon,q.x,q.y+.2);
  if(focus){if(f.door){line([f,f.door],style.color,1.2);mark(f.door,3,style.color,'#19232c')}ctx.font='bold 12px system-ui';const text=f.name.length>42?f.name.slice(0,39)+'…':f.name;ctx.fillStyle='#111b25';const size=ctx.measureText(text).width;const x=clamp(q.x,size/2+6,w-size/2-6),y=clamp(q.y-18,8,h-12);ctx.fillRect(x-size/2-4,y-8,size+8,16);ctx.fillStyle='#fff4dc';ctx.fillText(text,x,y)}
 }
 if(model.route?.length>1)line(model.route,'#d7f79c',2.4);
 if(finite(model.target?.door)){const q=mark(model.target.door,7,'#162a20','#d7f79c');ctx.fillStyle='#d7f79c';ctx.font='bold 10px system-ui';ctx.fillText('→',q.x,q.y)}
 if(showPeople){
  if(track?.points?.length>1)line(track.points,'#8de7ff',2);
  for(const p of model.residents||[])mark(p,p.important?4:2.5,p.important?'#f8d875':p.moving?'#74dcea':'#a0b7c8','#172330');
  if(track?.row){const q=mark(track.row,6,'#8de7ff','#f5fbff');ctx.fillStyle='#e7fcff';ctx.font='bold 11px system-ui';ctx.fillText(track.row.name.slice(0,30),clamp(q.x,45,w-45),clamp(q.y+15,12,h-8))}
 }
 if(finite(model.player)){const q=P(model.player),a=Number.isFinite(model.heading)?model.heading:0;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#172330';ctx.lineWidth=1.4;ctx.stroke();ctx.restore()}
 ctx.fillStyle='#f9ebce';ctx.font='bold 12px system-ui';ctx.fillText('N ↑',w-24,12);
 const unit=transform.scale>4?5:transform.scale>1?20:50,bar=unit*transform.scale;
 if(bar<w/2){ctx.strokeStyle='#e7ddc9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(12,h-13);ctx.lineTo(12+bar,h-13);ctx.stroke();ctx.textAlign='left';ctx.font='10px system-ui';ctx.fillText(unit+' m',12,h-22);ctx.textAlign='center'}
}
export function mountCityAtlas({panel,trigger,close,canvas,place,resident,follow,people,zoomIn,zoomOut,recenter,panButtons,routeButton,summary,status,detail,legend,onRoute,onClose=()=>{}}){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 let state=null,zoom=1,center=null,selected='',tracked='',track=null,last=-Infinity,scope=null,featureKey='',residentKey='',transform=null,visibleFeatures=[];
 const option=(value,text)=>{const el=document.createElement('option');el.value=value;el.textContent=text;return el};
 function list(select,rows,empty,selection){
  select.replaceChildren(option('',empty),...rows.map(r=>option(r.id,r.name)));
  select.value=rows.some(r=>r.id===selection)?selection:'';
 }
 // Read-only observation of the exact selected actor already drawn on the
 // visible atlas. Coordinates and stamp are from the accepted engine sample,
 // not from a guessed trajectory. A hidden/closed atlas retains no trace.
 const clearObservation=()=>{for(const key of ['residentId','observedAt','observedX','observedZ','observedMoving','observedTrailSize'])delete detail.dataset[key]};
 function render(){
  if(!state||panel.hidden)return;
  const w=Math.max(300,Math.min(1200,Math.round(canvas.clientWidth||600))),h=Math.max(140,Math.min(480,Math.round(canvas.clientHeight||220)));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  transform=atlasTransform(state.extent,w,h,{zoom,center:follow.checked&&track?track.row:center});
  visibleFeatures=state.features;
  drawAtlas(ctx,state,transform,selected,track,people.checked,visibleFeatures);
  const f=state.features.find(x=>x.id===selected),r=track?.row;
  const description=f?f.name+' · X '+f.x.toFixed(1)+' / Z '+f.z.toFixed(1)+(f.door?' · entrée '+f.door.x.toFixed(1)+' / '+f.door.z.toFixed(1):''):r?'PNJ sélectionné':'Sélectionne un lieu sur le plan ou dans la liste.';
  const selectedText=r?(' · '+r.name+' : X '+r.x.toFixed(1)+' / Z '+r.z.toFixed(1)+' · '+(r.moving?'en déplacement':'immobile')):'';
  const nextDetail=description+selectedText;if(detail.textContent!==nextDetail)detail.textContent=nextDetail;
  if(r&&track)Object.assign(detail.dataset,{residentId:r.id,observedAt:String(track.time),observedX:String(r.x),observedZ:String(r.z),observedMoving:String(r.moving),observedTrailSize:String(track.points.length)});else clearObservation();
  routeButton.disabled=!f?.route||!state.routeEnabled||state.insideId===f?.id;
  const count=state.insideId?state.features.length+' repères de salle':state.features.filter(x=>x.kind==='building').length+' bâtiments';
  const nextSummary=state.title+' · '+count+' · '+state.residents.length+' PNJ observés'+(state.live?(state.paused?' · simulation en pause':' · simulation locale'):' · positions PNJ non disponibles');
  if(summary.textContent!==nextSummary)summary.textContent=nextSummary;
 }
 function update(model,time=performance.now(),force=false){
  if(panel.hidden||!model||!extentOk(model.extent))return;
  if(!force&&time-last<250)return;last=time;
  const changed=scope!==model.scope;scope=model.scope;
  if(changed){zoom=1;center=null;selected='';tracked='';track=null;follow.checked=false;featureKey='';residentKey='';status.textContent='Plan '+model.title+'.'}
  const residents=atlasResidents(model.residents,model.extent);
  state={...model,residents};
  const key=model.features.map(x=>x.id+':'+x.name).join('|');
  if(key!==featureKey){featureKey=key;list(place,model.features,'Choisir un lieu',selected)}
  const rk=residents.slice().sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  const next=rk.map(x=>x.id+':'+x.name).join('|');
  if(next!==residentKey){residentKey=next;list(resident,rk,'Choisir un PNJ',tracked)}
  if(tracked&&!residents.some(p=>p.id===tracked)){tracked='';track=null;follow.checked=false;resident.value='';status.textContent='Ce PNJ ne fait plus partie de la zone observée.'}
  track=tracked?trackAtlasResident(track,{scope,id:tracked,rows:residents,time}):null;
  follow.disabled=!track;
  render();
 }
 function select(id,focus=true){
  selected=id;place.value=id;const f=state?.features.find(x=>x.id===id);
  if(f&&focus){follow.checked=false;center=f;zoom=Math.max(zoom,3)}
  render();
 }
 const pan=(x,z)=>{if(!transform||!state)return;follow.checked=false;center={x:transform.center.x+x*canvas.width/transform.scale*.22,z:transform.center.z+z*canvas.height/transform.scale*.22};render()};
 const zoomBy=factor=>{zoom=clamp(zoom*factor,1,8);render()};
 trigger.onclick=()=>{panel.hidden=false;trigger.setAttribute('aria-expanded','true');canvas.focus({preventScroll:true});render()};
 close.onclick=()=>{panel.hidden=true;trigger.setAttribute('aria-expanded','false');track=null;tracked='';clearObservation();follow.checked=false;last=-Infinity;scope=null;onClose();trigger.focus({preventScroll:true})};
 place.onchange=()=>select(place.value);resident.onchange=()=>{tracked=resident.value;track=null;follow.checked=false;if(state&&tracked){track=trackAtlasResident(null,{scope,id:tracked,rows:state.residents,time:performance.now()});if(track){center=track.row;zoom=Math.max(zoom,4.5)}}follow.disabled=!track;render()};
 follow.onchange=()=>{if(track){center=track.row;if(follow.checked){zoom=Math.max(zoom,5);people.checked=true}}render()};
 people.onchange=()=>{if(!people.checked)follow.checked=false;render()};zoomIn.onclick=()=>zoomBy(1.5);zoomOut.onclick=()=>zoomBy(1/1.5);
 recenter.onclick=()=>{zoom=1;center=null;follow.checked=false;render()};
 for(const b of panButtons)b.onclick=()=>pan(Number(b.dataset.panX),Number(b.dataset.panZ));
 canvas.onclick=e=>{if(!transform)return;const r=canvas.getBoundingClientRect();const hit=atlasHit(visibleFeatures,{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height},transform);if(hit)select(hit.id,false)};
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.click()}else e.stopPropagation()});
 canvas.onkeydown=e=>{
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(arrows[e.key]){e.preventDefault();e.stopPropagation();pan(...arrows[e.key])}
  else if(['+','=','-','Home','Escape'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='Escape')close.click();else if(e.key==='Home')recenter.click();else zoomBy(e.key==='-'?1/1.5:1.5)}
 };
 routeButton.onclick=()=>{const f=state?.features.find(row=>row.id===selected);if(f?.route&&state.routeEnabled){onRoute(f.source);close.click()}};
 legend.replaceChildren(...[...Object.values(ATLAS_GROUPS),...Object.values(ATLAS_KINDS)].map(({icon,label,color})=>{const el=document.createElement('span');el.textContent=icon+' '+label;el.style.color=color;return el}));
 return {update,open:()=>!panel.hidden,hide:()=>{if(!panel.hidden)close.click()}};
}
