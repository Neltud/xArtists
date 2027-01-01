// Read-only guidance on Culture City's canonical local geometry. No teleport,
// progress award, URL, storage, network service, access grant or service action.
import {localMapProjection} from './city-exploration.mjs';
import {findRoute,segmentClear,routeLength,navigationCue} from './city-motion.mjs';
import {buildings,districts,vehicleDoorRadius} from './city-map.mjs';
import {localizedBuildingName,localizedDistrictName} from './city-place-names-locale.mjs';
import{gpsExtra}from'./city-gps-extra-locales.mjs';
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=p=>({x:p.x,z:p.z});
const copy={fr:{gps:'GPS · Lieux',map:'Mini-carte',mapHide:'Replier la carte',mapShow:'Afficher la carte',choose:'Choisir une destination',hint:'Choisis un lieu réel sur la carte ou dans la liste. GPS manuel : le carnet ou la boussole remplace ce repère; aucun déplacement automatique.',clear:'Annuler le GPS',status:'GPS inactif',outside:'Suis la sortie du bâtiment pour calculer le trajet de rue.',here:'Tu es dans le lieu sélectionné · aucun quiz validé',paused:'GPS en pause',flight:'Itinéraire au sol indisponible ici',noRoute:'Aucun trajet vérifié',arrived:'Proximité du repère · aucune mission validée',route:'Itinéraire au sol',mission:'Missions réussies',visited:'Visités',next:'Objectif suivant',mapAria:'Mini-carte locale. Clique sur un bâtiment visible pour le sélectionner, ou utilise la liste GPS.',unavailable:'Carte GPS indisponible sans moteur 3D',allDone:'Tous les quiz réussis',district:'Culture City'},en:{gps:'GPS · Places',map:'Minimap',mapHide:'Collapse map',mapShow:'Show map',choose:'Choose a destination',hint:'Choose a real place on the map or in the list. Manual GPS: a journal or compass route replaces this waypoint; no automatic movement.',clear:'Clear GPS',status:'GPS inactive',outside:'Follow the building exit to calculate the street route.',here:'You are inside the selected place · no quiz completed',paused:'GPS paused',flight:'Ground route unavailable here',noRoute:'No verified route',arrived:'Near waypoint · no mission completed',route:'Ground route',mission:'Quizzes passed',visited:'Visited',next:'Next objective',mapAria:'Local minimap. Click a visible building to select it, or use the GPS list.',unavailable:'GPS map unavailable without the 3D engine',allDone:'All quizzes passed',district:'Culture City'},...gpsExtra};
const locale=l=>Object.hasOwn(copy,l)?l:'fr';
const byId=new Map(buildings.map(b=>[b.id,b]));
export const gpsDestination=id=>byId.get(id)||null;
export const gpsRegistry=()=>districts.map(d=>({district:d,places:buildings.filter(b=>b.group===d.id)}));
export function gpsHit(player,width,height,x,y){
 if(!finite(player)||![width,height,x,y].every(Number.isFinite)||width<=0||height<=0||x<0||x>width||y<0||y>height)return null;
 const {x:X,z:Z,scale}=localMapProjection(player,width,height);const matches=[];
 for(const b of buildings){if(Math.abs(b.x-player.x)>70||Math.abs(b.z-player.z)>70)continue;const l=X(b.x-b.w/2),r=X(b.x+b.w/2),u=Z(b.z-b.depth/2),d=Z(b.z+b.depth/2);if(x>=l&&x<=r&&y>=u&&y<=d&&scale>0)matches.push(b)}
 // Always reject overlapping footprints instead of guessing at a hidden door.
 return matches.length===1?matches[0]:null;
}
const samePoint=(a,b)=>distance(a,b)<1e-5;
export function validateGpsPath(player,destination,path,vehicle=false,clear=segmentClear){
 const d=gpsDestination(destination?.id);if(!d||d!==destination||!finite(player)||!Array.isArray(path)||path.length<2||path.length>4096||!path.every(finite)||!samePoint(path[0],player))return [];
 const end=path.at(-1),r=vehicle?2.2:.75,allowed=vehicle?vehicleDoorRadius(r)+3.01:.001;
 if(distance(end,d.door)>allowed)return [];
 for(let i=1;i<path.length;i++)if(!clear(path[i-1],path[i],r,vehicle))return [];
 return path.map(point);
}
function trimPath(path,player,clear,vehicle){
 if(path.length<2)return [];
 const r=vehicle?2.2:.75,cap=Math.min(4,path.length-1);let index=1;
 // A reached corner may be passed only when the exact collision predicate
 // verifies the new leg. Never connect the moving player through a wall.
 for(let i=1;i<cap;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
  if(l>0&&((player.x-a.x)*dx+(player.z-a.z)*dz)/l>.92&&distance(player,b)<2.2)index=i+1;
 }
 const next=path[index];if(!next||!clear(player,next,r,vehicle))return [];
 return [{...point(player)},...path.slice(index)];
}
export function createGpsController({planner=findRoute,clear=segmentClear,cue=navigationCue}={}){
 let selected=null,cached=[],view={manual:false,route:[],state:'status'},anchor=null,last=-Infinity,lastValidation=-Infinity,lastVehicle=false,lastScope=null,attempted=false;
 function choose(id){const b=gpsDestination(id);if(!b)return false;selected=b;cached=[];anchor=null;last=-Infinity;lastValidation=-Infinity;attempted=false;view={manual:true,target:b,route:[],state:'paused'};return true}
 function reset(){selected=null;cached=[];anchor=null;last=-Infinity;lastValidation=-Infinity;attempted=false;view={manual:false,route:[],state:'status'}}
 function update(s){
  // Read only: don't pass the canonical player object to callbacks.
  const pose=finite(s?.player)?point(s.player):null,now=Number.isFinite(s?.time)?s.time:0,vehicle=s?.driving===true,scope=s?.scope;
  if(!selected)return view={manual:false,route:[],state:'status'};
  const base={manual:true,target:selected,route:[]};let reason=!s?.live?'unavailable':s?.paused?'paused':scope==='room'?(s.insideId===selected.id?'here':'outside'):scope!=='street'||!pose?'flight':null;
  if(reason){cached=[];anchor=null;attempted=false;lastScope=scope;return view={...base,state:reason}}
  const changed=!attempted||lastScope!==scope||lastVehicle!==vehicle||now<last;
  let path=changed?[]:trimPath(cached,pose,clear,vehicle);
  // Normal walking follows the cached, verified path rather than running the
  // expensive City search once per few metres. Recheck all remaining legs on
  // a bounded interval; dynamic obstruction invalidates the displayed route.
  if(path.length&&now-lastValidation>=2){path=validateGpsPath(pose,selected,path,vehicle,clear);lastValidation=now}
  const retry=!path.length&&(changed||anchor&&distance(pose,anchor)>2.0||cached.length>0&&now-last>=2);
  if(retry){attempted=true;lastScope=scope;lastVehicle=vehicle;anchor=pose;last=now;lastValidation=now;cached=[];try{path=validateGpsPath(pose,selected,planner({...pose},{...selected.door},vehicle),vehicle,clear)}catch{path=[]}}
  if(!path.length){cached=[];return view={...base,state:'noRoute'}}
  cached=path; // canonical player read only; this is a disposable local list
  const meters=routeLength(path),arrived=meters<=(vehicle?2.5:1.2);
  return view={...base,route:arrived?[]:path,state:arrived?'arrived':'route',meters:Number.isFinite(meters)?Math.round(meters):null,arrow:arrived?null:cue(pose,path,s.yaw,vehicle)?.direction||null,origin:pose};
 }
 // Ground markers only use paths computed in the same live coordinate frame.
 function current(s){if(!view.manual)return view;if(!s?.live||s.paused||s.scope!=='street'||s.driving!==lastVehicle||!finite(s.player)||!view.origin||distance(view.origin,s.player)>2.1)return {...view,route:[]};return view}
 return {choose,reset,update,current,selected:()=>selected};
}
// Caller must first verify an explicit route selection. No progress or story changes here.
export function releaseManualWaypoint(gps){gps?.clear()}
export function mountCityGps({doc=document,nav,panel,canvas,label,snapshot,controller=createGpsController()}={}){
 if(!nav||!panel||!canvas||!label||typeof snapshot!=='function')return null;
 // Scoped external stylesheet; no external origins or executable input.
 if(!doc.getElementById('cityGpsStyles')){const link=doc.createElement('link');link.id='cityGpsStyles';link.rel='stylesheet';link.href=new URL('./city-gps.css',import.meta.url).href;doc.head.append(link)}
 const add=(parent,tag,id,txt='')=>{const el=doc.createElement(tag);if(id)el.id=id;if(txt)el.textContent=txt;parent.append(el);return el};
 const section=doc.createElement('section');section.id='cityGps';section.setAttribute('aria-labelledby','cityGpsSummary');nav.after(section);const row=add(section,'div','cityGpsRow'),details=add(row,'details','cityGpsDetails'),summary=add(details,'summary','cityGpsSummary'),mapToggle=add(row,'button','cityGpsMapToggle');mapToggle.type='button';mapToggle.setAttribute('aria-pressed','false');mapToggle.setAttribute('aria-controls',canvas.id);const fields=add(section,'div','cityGpsFields');fields.hidden=true;const selectLabel=add(fields,'label','cityGpsSelectLabel');selectLabel.htmlFor='cityGpsSelect';const select=add(fields,'select','cityGpsSelect'),clear=add(fields,'button','cityGpsClear');clear.type='button';const hint=add(fields,'small','cityGpsHint');const status=add(section,'small','cityGpsStatus');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const progress=add(fields,'small','cityGpsProgress'),next=add(fields,'small','cityGpsNext');
 let lang=null,lastStatus='',lastSnapshot=null,showMap=false;
 const txt=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 function setLocale(l){const k=locale(l);if(k===lang)return;lang=k;section.lang=k;section.dir=k==='ar'?'rtl':'ltr';panel.lang=k;panel.dir=section.dir;const w=copy[k],id=controller.selected()?.id||'';select.replaceChildren();let empty=add(select,'option',null,w.choose);empty.value='';for(const {district,places} of gpsRegistry()){let g=add(select,'optgroup');g.label=localizedDistrictName(district.id,k)||district.name;for(const b of places){let o=add(g,'option',null,localizedBuildingName(b,k));o.value=b.id}}select.value=id;txt(hint,w.hint);txt(selectLabel,w.choose);txt(clear,w.clear);canvas.setAttribute('aria-label',w.mapAria);canvas.title=w.mapAria;panel.setAttribute('aria-label',w.map);lastStatus=''}
 function apply(s){lastSnapshot=s;setLocale(s?.lang);const w=copy[lang];const v=controller.update(s);const ready=!!s?.live&&!s?.paused&&s?.scope==='street'&&finite(s.player);section.hidden=!s?.visible;panel.dataset.gpsMapHidden=String(!showMap);canvas.dataset.gpsInteractive=String(ready&&showMap);select.disabled=!s?.live||!!s?.paused||!['street','room'].includes(s.scope);clear.disabled=!v.manual;mapToggle.disabled=!s?.live;mapToggle.setAttribute('aria-pressed',String(showMap));txt(mapToggle,showMap?w.mapHide:w.mapShow);
  const name=v.manual?localizedBuildingName(v.target,lang):'';const meters=v.meters!=null?' · '+v.meters+' m':'';txt(summary,w.gps+(name?' · '+name:'')+(v.arrow?' '+v.arrow:'')+meters);summary.title=summary.textContent;const message=w[v.state]||w.status;if(message!==lastStatus){txt(status,message);lastStatus=message}status.hidden=!v.manual&&s?.live;progress.textContent=w.mission+' '+(s?.mission?.done??0)+' / '+(s?.mission?.total??48)+' · '+w.visited+' '+(s?.visited??0)+' / '+buildings.length;next.textContent=s?.mission?.next? w.next+' · '+localizedBuildingName(gpsDestination(s.mission.next)||{id:s.mission.next,name:s.mission.next},lang):w.allDone;if(s?.mapLabel)txt(label,s.mapLabel);return v}
 function eventUpdate(){const s=snapshot();if(s)apply(s)}
 function collapseGps(focus=false){details.open=false;fields.hidden=true;if(focus)summary.focus({preventScroll:true})}
 select.addEventListener('change',()=>{if(select.value){if(!controller.choose(select.value))return}else controller.reset();collapseGps(true);eventUpdate()});clear.addEventListener('click',()=>{controller.reset();select.value='';collapseGps(true);eventUpdate()});details.addEventListener('toggle',()=>{fields.hidden=!details.open});section.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'&&details.open){e.preventDefault();details.open=false;fields.hidden=true;summary.focus({preventScroll:true})}});
 mapToggle.addEventListener('click',()=>{if(!lastSnapshot?.live)return;showMap=!showMap;eventUpdate()});
 canvas.addEventListener('click',e=>{const s=snapshot(),r=canvas.getBoundingClientRect();if(!s?.live||s.paused||s.scope!=='street'||!showMap||!r.width||!r.height)return;const b=gpsHit(s.player,canvas.width,canvas.height,(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height);if(b){controller.choose(b.id);select.value=b.id;collapseGps(false);eventUpdate()}});
 return{update:apply,current:s=>controller.current(s),selected:controller.selected,clear:()=>{controller.reset();select.value='';collapseGps(false);eventUpdate()}};
}
