/** Private, local-only campaign location import and original procedural prototype sets.
 * No scenario data, external requests or executable content in this module.
 */
import { validateCampaign, isWalkable, segmentWalkable } from './mission-campaign-core.mjs';

import {ARCH_MATERIALS,validateLocationDesign,enrichLocationArchitecture} from './mission-campaign-architecture.mjs';

export const LOCATION_SCHEMA='xartists.private-location-atlas.v1';
export const MAX_MANIFEST_BYTES=256*1024;
export const LOCATION_ARCHETYPES=Object.freeze([
 'street','garden','workshop','shelter','chapel','civic','assembly','apartment','roof',
 'desert','coast','cave','mountain','market','camp','lab','transit','medical','airport',
 'office','studio','court','hall',
]);
const validTypes=new Set(LOCATION_ARCHETYPES);
const validId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,69}$/.test(s);
const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
function checkKeys(object,allowed){
 if(!object||typeof object!=='object'||Array.isArray(object)||Object.keys(object).some(k=>!allowed.includes(k)))throw Error('Champs de manifeste invalides');
}
export function parseLocationManifest(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_MANIFEST_BYTES)throw Error('Fichier trop volumineux');
 let m;try{m=JSON.parse(raw)}catch{throw Error('JSON invalide')}
 checkKeys(m,['schema','id','title','locations']);
 if(m.schema!==LOCATION_SCHEMA||!validId(m.id)||!str(m.title,140)||!Array.isArray(m.locations)||m.locations.length===0||m.locations.length>100)throw Error('Manifeste invalide');
 const ids=new Set();
 const locations=m.locations.map(l=>{
  checkKeys(l,['id','title','region','archetype','variant','anchor','reference','design']);
  if(!validId(l.id)||ids.has(l.id)||!str(l.title,120)||!str(l.region,100)||!validTypes.has(l.archetype)||!Number.isInteger(l.variant)||l.variant<0||l.variant>6||(l.reference!==undefined&&!str(l.reference,160)))throw Error('Lieu invalide ou dupliqué');
  ids.add(l.id);
  let anchor=null;
  if(l.anchor!==null){
   checkKeys(l.anchor,['lat','lon']);
   const {lat,lon}=l.anchor;
   if(typeof lat!=='number'||typeof lon!=='number'||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Repère géographique invalide');
   anchor=Object.freeze({lat,lon});
  }
  const design=validateLocationDesign(l.design);
  return Object.freeze({...(design?{design}:{}),id:l.id,title:l.title,region:l.region,archetype:l.archetype,variant:l.variant,anchor,reference:l.reference||''});
 });
 return Object.freeze({schema:LOCATION_SCHEMA,id:m.id,title:m.title,locations:Object.freeze(locations)});
}
export function locationGroups(manifest){
 const groups=new Map(),unplaced=[];
 for(const loc of manifest.locations){
  if(!loc.anchor){unplaced.push(loc);continue;}
  const key=loc.anchor.lat.toFixed(2)+','+loc.anchor.lon.toFixed(2);
  if(!groups.has(key))groups.set(key,{id:key,lat:loc.anchor.lat,lon:loc.anchor.lon,locations:[]});
  groups.get(key).locations.push(loc);
 }
 return {groups:[...groups.values()],unplaced};
}
export function projectLocation(lon,lat){return [(lon+180)*3,(90-lat)*3]}

export const LOCATION_MATERIALS=Object.freeze({...ARCH_MATERIALS,...Object.fromEntries(Object.entries({
 stone:[.55,.47,.38], brick:[.52,.29,.21], concrete:[.42,.45,.48], plaster:[.72,.69,.60],
 floor:[.35,.40,.42], marble:[.75,.72,.63], wood:[.36,.24,.14], woodlight:[.58,.42,.25],
 water:[.16,.44,.55], grass:[.23,.42,.26], earth:[.39,.30,.21], leaves:[.17,.43,.23],
 leaves2:[.34,.53,.23], sand:[.76,.58,.34], road:[.24,.27,.31], rock:[.40,.43,.45],
 snow:[.90,.92,.94], steel:[.43,.50,.53], rust:[.49,.28,.18], gold:[.77,.57,.23],
 glass:[.23,.53,.64], cloth:[.58,.47,.38], redfabric:[.58,.17,.19], navy:[.16,.25,.38],
 teal:[.14,.43,.46], pink:[.66,.35,.37], paper:[.86,.81,.65], screen:[.13,.53,.68],
 lamp:[.85,.70,.41], coldlamp:[.64,.85,.96], amber:[.90,.49,.18], electric:[.20,.69,.76]
}).map(([id,color])=>[id,Object.freeze({color:Object.freeze(color)})]))});
const outside=new Set(['street','garden','roof','desert','coast','mountain','camp']);
const groundFor={street:'road',garden:'grass',roof:'concrete',desert:'sand',coast:'sand',cave:'rock',mountain:'rock',camp:'earth',chapel:'stone',civic:'marble',court:'marble',medical:'floor',lab:'floor',market:'marble'};
const accents=['teal','redfabric','navy','gold','pink','steel','woodlight'];
/** Stylized sets only: bounded original geometry, no surveyed floorplans. */
export function buildLocationScene(loc){
 const objects=[],v=loc.variant,accent=accents[v],bounds=[-12,12,-16,16];
 const put=(shape,x,y,z,w,h,d,material,solid=true,rotation=0)=>objects.push({
  id:'o'+objects.length,shape,center:[x,y,z],size:[w,h,d],material,solid,rotation,
 });
 const box=(x,y,z,w,h,d,m,s=true)=>put('box',x,y,z,w,h,d,m,s);
 const sphere=(x,y,z,w,h,d,m,s=true)=>put('sphere',x,y,z,w,h,d,m,s);
 const column=(x,y,z,w,h,m)=>put('cylinder',x,y,z,w,h,w,m);
 const tree=(x,z,i=0)=>{column(x,1.15,z,.55,2.3,'wood');sphere(x,2.8,z,2.6,2.8,2.6,i%2?'leaves':'leaves2',false);};
 const bench=(x,z,m='wood')=>{box(x,.45,z,2.1,.2,.65,m);box(x-.75,.20,z,.14,.4,.5,'steel');box(x+.75,.20,z,.14,.4,.5,'steel');};
 const desk=(x,z,m='wood')=>{box(x,1.0,z,2.6,.18,1.35,m);box(x-1,.46,z,.18,.92,1.0,'steel');box(x+1,.46,z,.18,.92,1.0,'steel');};
 const rock=(x,z,n=0)=>put('boulder',x,1.2+n*.3,z,3+n,2.4+n*.6,3.8,'rock',true,n*.45);
 const sides=(fn,zs=[-11,-5,2,9])=>{for(const sign of [-1,1])zs.forEach((z,i)=>fn(sign,z,i));};
 box(0,-.16,0,24,.30,32,groundFor[loc.archetype]||'floor',false);
 if(!outside.has(loc.archetype)&&loc.archetype!=='cave'){
  box(-11.8,2.25,0,.4,4.5,32,loc.archetype==='shelter'?'concrete':'plaster');
  box(11.8,2.25,0,.4,4.5,32,loc.archetype==='shelter'?'concrete':'plaster');
  box(0,2.25,-15.8,24,4.5,.4,'plaster'); box(0,2.25,15.8,24,4.5,.4,'concrete');
  // overhead fixtures, open ceiling for the original prototype view
  sides((s,z)=>box(s*5,4.05,z,2,.12,.4,'lamp',false),[-11,-3,5,12]);
 }
 switch(loc.archetype){
  case 'street':
   for(const s of [-1,1]){
    box(s*8,.05,0,7,.1,32,'stone',false);
    for(let i=0;i<5;i++){const z=-12+i*6,h=4+((i+v)%4)*1.3;
     box(s*10,h/2,z,3.3,h,5.3,i%2?'brick':'plaster');
     for(let k=1;k<h-1;k+=1.65)box(s*8.27,k,z, .12,.85,3.0,'glass',false);
     column(s*5,2,z,.17,4,'steel');sphere(s*5,4.1,z,.45,.3,.45,'lamp',false);
    }
   }for(let z=-12;z<=12;z+=4)box(0,.01,z,.12,.02,1.7,'paper',false);
   break;
  case 'garden':
   box(0,.03,0,4,.06,31,'stone',false);sides((s,z,i)=>{tree(s*7,z,i+v);bench(s*4,z+1.5);});
   for(const s of [-1,1])box(s*9,.25,0,4,.5,29,'leaves',true);
   break;
  case 'workshop':
   sides((s,z,i)=>{desk(s*6,z);put(i%2?'sphere':'pyramid',s*6,1.75,z,1.35,1.35,1.35,i%2?'stone':accent,true);box(s*10.8,2.15,z,.3,2.2,3.2,'wood');});
   box(-4,1.1,-13,4,2.2,.6,'woodlight');box(4,1.1,-13,4,2.2,.6,'woodlight');break;
  case 'shelter':
   sides((s,z,i)=>{box(s*7,.38,z,4,.76,1.55,i%2?'cloth':'navy');box(s*7,1.5,z-1.6,4,3,.4,'concrete');});
   box(-5,1.4,-12,4,2.8,1.6,'steel');box(5,1.4,-12,4,2.8,1.6,'steel');break;
  case 'chapel':
   sides((s,z)=>{column(s*9,2.25,z,.85,4.5,'stone');bench(s*4.8,z,'wood');});
   box(0,.25,-13,12,.5,1.9,'marble');put('torus',0,3.0,-15,3.8,3.8,.7,'glass',false);break;
  case 'civic': case 'office':
   sides((s,z,i)=>{desk(s*6,z,i%2?'wood':'woodlight');box(s*6,1.55,z,.8,.65,.16,'screen',false);column(s*10,2.3,z,.72,4.6,'marble');});
   box(0,.30,-13,9,.6,3,'marble');box(0,1.25,-13,6,1.6,1.8,'wood');break;
  case 'assembly': case 'court': case 'hall':
   sides((s,z,i)=>{box(s*5.7,.45,z,7,.35,.75,i%2?'woodlight':'wood');box(s*5.7,.85,z+.40,7,.8,.16,accent);});
   box(0,.35,-13.5,18,.7,3.2,'woodlight');box(0,1.45,-14,2.7,1.5,.8,loc.archetype==='court'?'wood':'marble');break;
  case 'apartment':
   sides((s,z,i)=>{box(s*7,.52,z,3.6,.7,1.2,i%2?'cloth':accent);box(s*8.5,1.0,z,.6,1.2,1.2,accent);desk(s*4.9,z-2.0,'woodlight');},[-9,-1,8]);
   box(-6,.48,-13,4.0,.95,2.1,'cloth');box(6,1.4,-13,4,2.8,.3,'glass',false);break;
  case 'roof':
   for(const s of [-1,1]){box(s*11.7,.95,0,.55,1.9,32,'concrete');for(let i=0;i<5;i++){const z=-12+i*6,h=3+((i+v)%5);box(s*15,h/2,z,3.5,h,4,'concrete',false);box(s*10,.7,z,1.7,1.4,1.5,'steel');}}
   box(0,.95,-15.7,24,1.9,.55,'concrete');break;
  case 'desert': case 'mountain': case 'cave':
   sides((s,z,i)=>{rock(s*(6.7+i%2),z,(i+v)%3);if(loc.archetype==='mountain')put('cone',s*10.2,4.7,z,5.5,9.4,6,i%2?'snow':'rock');if(loc.archetype==='cave')put('stalactite',s*4.8,4.5,z,1.4,3.5,1.4,'rock',false);});
   if(loc.archetype==='desert')sides((s,z,i)=>put('boulder',s*10,1.0,z,5,2,7,'sand',true,i*.6));
   if(loc.archetype==='cave'){box(-11,2.3,0,1,4.6,32,'rock');box(11,2.3,0,1,4.6,32,'rock');box(0,2.7,-15.4,22,5.4,.8,'rock');}
   break;
  case 'coast':
   box(8,.01,0,8,.06,32,'water',false);for(let z=-13;z<=13;z+=5){rock(-8,z,1);rock(5,z,0);box(8,.05,z,7,.08,.23,'snow',false);}
   break;
  case 'market':
   sides((s,z,i)=>{desk(s*6.4,z,i%2?'woodlight':'wood');box(s*8,2.4,z,6,.3,3.1,accent,false);for(let k=0;k<3;k++)box(s*6.4-.7+k*.7,1.35,z,.45,.55,.45,i%2?'paper':'gold');});
   break;
  case 'camp':
   sides((s,z,i)=>{put('pyramid',s*7,1.45,z,5,2.9,4.8,i%2?'cloth':accent,true);bench(s*4.2,z+2);});break;
  case 'lab': case 'medical':
   sides((s,z,i)=>{desk(s*6,z,'steel');box(s*6,1.4,z,1.2,.75,.22,'screen',false);if(loc.archetype==='medical')box(s*9,.6,z,2,.9,2.7,'paper');else put('cylinder',s*9,1.3,z,1.0,2.6,1.0,'glass');});
   break;
  case 'transit': case 'airport':
   sides((s,z,i)=>{bench(s*5,z,accent);column(s*9,2.25,z,.65,4.5,'steel');box(s*10.8,2.4,z,.3,1.3,3.8,'glass',false);});
   if(loc.archetype==='transit')for(const s of [-1,1])box(s*10,.05,0,1.3,.12,31,'steel',false);
   else box(0,3.15,-14,12,1.4,.25,'screen',false);break;
  case 'studio':
   sides((s,z,i)=>{desk(s*6,z);box(s*6,1.63,z,2,.95,.18,'screen',false);box(s*10,2.1,z,.55,2.6,2.4,i%2?'navy':'teal');});
   break;
  default:throw Error('Décor inconnu');
 }
 // A visible, non-blocking observation marker. Its position and route are checked.
 box(0,.025,-9,2.3,.05,2.3,'gold',false);column(-1.6,.38,-9,.19,.76,'gold');
 const scene={id:loc.id,title:loc.title,region:loc.region,atlasPlacement:loc.anchor?{kind:'regional',...loc.anchor}:null,
  bounds,spawn:[0,12,0],objects,points:[{id:'observation',label:'Repère d’observation',position:[0,-9]}]};
 if(!isWalkable(scene,0,-9)||!segmentWalkable(scene,[0,12],[0,-9],.26))throw Error('Parcours de décor bloqué');
 return enrichLocationArchitecture(scene,loc);
}
export function buildLocationCampaign(manifest){
 const scenes=Object.fromEntries(manifest.locations.map(loc=>[loc.id,buildLocationScene(loc)]));
 const stages=manifest.locations.map(loc=>({id:'visit-'+loc.id,set:loc.id,title:loc.title,intro:'Décor original de repérage, sans récit ni action imposée.',npcs:[],tasks:[
  {id:'observe',kind:'inspect',point:'observation',radius:1.55,label:'Observer le repère',result:'Lieu exploré'},
 ]}));
 return validateCampaign({schema:3,id:manifest.id,revision:'local-atlas-v1',scenes,materials:LOCATION_MATERIALS,characters:{},missions:[{id:'visits',title:manifest.title,stages}]});
}
