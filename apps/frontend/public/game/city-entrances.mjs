import {gateLocal,gateWorld,gateMesh} from './city-stadium-gates.mjs';
// Canonical building vestibules, all original geometry. The market keeps its
// established dedicated explicit doorway. Same profiles drive street leaves,
// hall frames, opening state and the actual playable crossing.
import {materialColor} from './city-luxury.mjs';
import {facadeIdentity} from './city-signature.mjs';
import {entranceSeed,entranceDimensions,entrancePlane,entranceObstacles} from './city-entrance-layout.mjs';
export {entrancePlane};
const types=Object.freeze({
 villa:'timber',press:'deco',atelier:'atelier',factory:'industrial',billboard:'deco',
 campus:'civic',archives:'timber',vault:'secure',bank:'civic',exchange:'deco',palace:'civic',parliament:'civic',
 market:'glass',portal:'glass',museum:'gallery',arena:'gallery',globe:'glass',observatory:'glass',fountain:'gallery',
 spire:'industrial',network:'industrial',tower:'deco',command:'secure',lab:'atelier',twin:'glass'
});
export function entranceProfile(b){
 const seed=entranceSeed(b.id),style=types[b.shape]||'civic',f=facadeIdentity(b);
 // Purpose-specific infill with stable, fine dimensional and ornament differences.
 const {width,height}=entranceDimensions(b);
 return {id:b.id,style,width,height,sign:(seed>>>16)%4,pattern:(seed>>>12)%3,
  timber:f.wood,stone:f.stone,trim:f.trim,glass:f.glass,openingSeconds:.43+(seed%7)*.035};
}
export const entranceReturn=b=>b.gate?gateWorld(b,entranceReturn(b.gate.local)):({x:b.door.x,z:entrancePlane(b)+.82});
export const entranceAssistPoint=b=>b.gate?gateWorld(b,entranceAssistPoint(b.gate.local)):({x:b.door.x,z:entrancePlane(b)-.28});
export function entranceAligned(b,p){
 if(!b||!p||![p.x,p.z].every(Number.isFinite))return false;
 if(b.gate)return entranceAligned(b.gate.local,gateLocal(b,p));
 const a=entranceDimensions(b);
 return Math.abs(p.x-b.door.x)<=a.width/2-.68&&p.z>=entrancePlane(b)-.13&&p.z<=b.door.z+2.55;
}
export function approachEntrance(buildings,p){
 let best=null,dist=Infinity;
 for(const b of buildings){if(b.id==='market'||!entranceAligned(b,p))continue;
  const d=Math.hypot(p.x-b.door.x,p.z-b.door.z);if(d<dist){best=b;dist=d}}
 return best;
}
export function nearEntrance(buildings,p){
 let best=null,dist=Infinity;
 for(const b of buildings){const q=gateLocal(b,p),a=b.gate?.local||b;if(b.id==='market'||Math.abs(q.x-a.door.x)>entranceDimensions(a).width/2+.1||q.z<entrancePlane(a)-.13||q.z>a.door.z+2.55)continue;
  const d=Math.hypot(p.x-b.door.x,p.z-b.door.z);if(d<dist){best=b;dist=d}}
 return best;
}
export function entranceOpening(b,value,dt,requested,reduced=false){
 if(reduced)return requested?1:0;
 const prior=Number.isFinite(value)?value:0,t=Number.isFinite(dt)?Math.max(0,dt):0;
 return Math.min(1,Math.max(0,prior+(requested?1:-1)*t/(.43+(entranceSeed(b.id)%7)*.035)));
}
// The same centered capsule aperture that opens is used in the step test.
// A side approach cannot trigger a scene change; a closed leaf stops forward
// travel but lateral retreat is still possible.
export function entranceStep(b,from,to,opening){
 if(b.gate){const r=entranceStep(b.gate.local,gateLocal(b,from),gateLocal(b,to),opening);return {...r,point:gateWorld(b,r.point)};}
 const plane=entrancePlane(b),a=entranceDimensions(b),across=a.width/2-.68;
 if(to.z>=from.z||from.z<plane-.01)return {point:to,enters:false};
 if(opening<1&&to.z<plane+.61&&Math.abs(to.x-b.door.x)<=a.width/2+.1){
  return {point:{x:to.x,z:Math.min(from.z,plane+.61)},enters:false};
 }
 if(opening===1&&to.z<plane){
  const t=(from.z-plane)/(from.z-to.z),x=from.x+(to.x-from.x)*Math.max(0,Math.min(1,t));
  if(Math.abs(x-b.door.x)<=across)return {point:to,enters:true,offset:x-b.door.x};
 }
 return {point:to,enters:false};
}
export function hallExitStep(room,from,to){
 if(!room?.exit||room.zone!=='hall'||to.z<=from.z||from.z>=room.exit.z||to.z<room.exit.z)return false;
 const t=(room.exit.z-from.z)/(to.z-from.z),x=from.x+t*(to.x-from.x);
 return Math.abs(x-room.exit.x)<=.67;
}
// Finishes deliberately derived from the building identity, not a copied brand.
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
const classic=a=>['civic','timber','gallery'].includes(a.style);
function surfaces(a){
 const stone=classic(a)?mix(a.stone,[.91,.86,.78],a.style==='civic'?.79:.40):a.stone;
 const pale=a.style==='civic'?mix([.83,.85,.85],a.trim,.08):a.style==='gallery'?mix(a.glass,[.30,.38,.43],.4):a.timber;
 return {stone:materialColor(stone,'limestone'),stoneShade:materialColor(stone.map(v=>v*.82),'limestone'),
  stoneLight:materialColor(stone.map(v=>Math.min(.96,v*1.11)),'limestone'),
  trim:materialColor(a.trim,'metal'),wood:materialColor(a.timber,'wood'),
  lacquer:materialColor(pale,'metal'),lacquerLight:materialColor(pale.map(v=>Math.min(.95,v*1.15)),'metal'),
  lacquerShade:materialColor(pale.map(v=>v*.75),'metal'),
  glazed:materialColor(a.glass,'glass'),lamp:materialColor([.94,.83,.62],'light'),ink:materialColor([.16,.14,.17],'metal')};
}
// Solid segmental pediment: face, outer return and sculpted lower reveal.
// Entirely above the existing opening (no change to capsule or jamb collision).
function pediment(m,x,y,z,w,rise,depth,c){
 const n=14,point=(i,inner,at)=>{const u=i/n,xx=(u-.5)*w;return [x+xx,y+4*u*(1-u)*rise-(inner?.13:0),at];};
 for(let i=0;i<n;i++){
  const a=point(i,false,z),b=point(i+1,false,z),d=point(i+1,true,z),e=point(i,true,z);
  m.quad(a,b,d,e,c.stoneLight);
  m.quad(a,point(i,false,z-depth),point(i+1,false,z-depth),b,c.stone);
  m.quad(e,d,point(i+1,true,z-depth),point(i,true,z-depth),c.stoneShade);
  // Fill the authentic tympanum; no floating or hollow arc over the lintel.
  m.quad(e,d,[d[0],y-.131,z],[e[0],y-.131,z],c.stone);
 }
}
// Generic canopy returns into the ACTUAL podium or curved drum, not merely
// the larger conservative collision footprint. Dedicated civic entrances
// retain their separately authored dimensions and support geometry.
export function entranceCanopyPlan(b){
 const z=entrancePlane(b),w=entranceProfile(b).width+.77;
 if(['museum','dao','venues','hatom'].includes(b.id))return {z:z-.77,d:1.66,w,dedicated:true,back:z-1.60};
 const curved=['arena','globe','observatory','fountain','parliament'].includes(b.shape);
 // Curved chord conservatively enters both sides of the actual 20-face drum.
 const anchor=b.id==='editions'?b.z+b.depth/2-.16:b.z+b.depth*(curved?.385:b.shape==='twin'?.43:.46)-.04;
 const front=z+.075;return {z:(anchor+front)/2,d:front-anchor,w,back:anchor,dedicated:false};
}
// Vestibule: all new reliefs sit on the established solid pockets or lintel.
// Physical side faces, plane, leaves' travel and useful aperture remain unchanged.
export function addEntranceFrame(m,b,{interior=false,room=null}={}){
 if(b.gate&&!interior)return addEntranceFrame(gateMesh(m,b),b.gate.local,{interior,room});
 const a=entranceProfile(b),c=surfaces(a),x=interior?0:b.door.x,z=interior?room.depth/2-.08:entrancePlane(b),w=a.width,h=a.height;
 const jamb=classic(a)?.24:.16,front=interior?-1:1,face=z+front*.135;
 for(const s of [-1,1]){
  const j=x+s*(w/2+jamb/2);
  m.box(j,.08,z,jamb,h,.26,classic(a)?c.stoneShade:c.trim);
  m.box(j,.11,z,jamb+.18,.23,.38,c.stone);
  m.box(j,h-.05,z,jamb+.18,.18,.38,c.stone);
  if(classic(a)){
   // Nested reveal / chamfer imitation stays outside the useful opening.
   m.box(j+s*.045,.34,face,.11,h-.50,.07,c.stoneLight);
   m.box(j+s*.12,.34,face+front*.035,.085,h-.50,.06,c.stoneShade);
   m.box(j+s*.095,.29,face,.17,.065,.11,c.stoneLight);
  }else{
   m.box(j+s*.035,.37,face,.055,h-.65,.04,c.trim);
  }
  if(!interior){
   const pocket=entranceObstacles(b).find(o=>Math.sign(o.x-x)===s&&o.z>z);
   m.box(pocket.x,.13,pocket.z,pocket.w,h-.07,pocket.d,c.stone);
   m.box(pocket.x,h-.18,pocket.z+.13,pocket.w-.12,.07,.07,c.trim);
   m.box(x+s*(w/2+.29),.13,z-.75,.17,h-.16,1.52,c.stone);
   m.box(x+s*(w/2+.20),.16,z-.75,.08,.14,1.50,c.trim);
   if(classic(a)){
    // Real shallow raised ashlar courses; staggered joint rather than a texture.
    const n=a.style==='civic'?6:4,course=(h-.44)/n;
    for(let i=0;i<n;i++){
     const y=.32+i*course;
     m.box(pocket.x,y,pocket.z+.119,pocket.w-.08,course-.035,.045,i%2?c.stone:c.stoneLight);
     if(a.style==='civic'&&i%2===1)m.box(pocket.x+s*.14,y+.012,pocket.z+.146,.024,course-.055,.014,c.stoneShade);
    }
    const p=x+s*(w/2+.30);
    m.box(p,.25,z+.26,.23,h-.39,.12,c.stoneShade);
    m.box(p,.35,z+.332,.12,h-.60,.042,c.stoneLight);
    m.box(p,.21,z+.25,.32,.14,.22,c.stoneLight);
    m.box(p,h-.14,z+.25,.32,.14,.22,c.stoneLight);
   }else if(a.style==='deco'){
    for(let i=0;i<3;i++)m.box(pocket.x+s*(i-1)*.20,.35,pocket.z+.135,.045,h-.60,.046,c.trim);
   }else{
    // Contemporary transparent-looking inset on a solid pocket, not a fake passage.
    m.box(pocket.x,.44,pocket.z+.139,pocket.w-.29,h-.81,.038,['glass','atelier'].includes(a.style)?c.glazed:c.ink);
    m.box(pocket.x,h-.39,pocket.z+.16,pocket.w-.28,.045,.055,c.trim);
   }
   m.box(x+s*(w/2+.13),h*.60,z+.20,.075,.36,.065,c.lamp);
  }
 }
 m.box(x,h-.065,z,w,.145,.22,classic(a)?c.stoneShade:c.ink);
 if(classic(a)){
  // Three layered stone profiles with a continuous sill-like shadow line.
  m.box(x,h+.08,z,w+2*jamb,.18,.32,c.stoneShade);
  m.box(x,h+.245,z,w+2*jamb+.08,.11,.41,c.stoneLight);
  m.box(x,h+.355,z,w+2*jamb+.22,.10,.46,c.stone);
  if(a.style==='civic'){
   pediment(m,x,h+.47,z+front*.24,w+2*jamb+.22,.43+.05*a.sign,.18,c);
   m.box(x,h+.38,z+front*.23,.21,.24,.14,c.stoneShade);
  }else if(a.style==='gallery'){
   m.box(x,h+.46,z,w+.28,.08,.33,c.trim);
  }else{
   pediment(m,x,h+.41,z+front*.20,w+.31,.31+.045*a.sign,.15,c);
  }
 }else{
  m.box(x,h+.08,z,w+2*jamb,.18,.32,c.trim);
  for(let i=0;i<=a.sign;i++)m.box(x,h+.29+i*.075,z,w+.22-i*.17,.055,.27,c.trim);
 }
 if(!interior){
  // Continuous overhead connector to actual structural facade.
  const canopy=entranceCanopyPlan(b);m.box(x,h+.18,canopy.z,canopy.w,.17,canopy.d,c.stone);
  m.box(x,h+.16,z-(canopy.dedicated?.08:.20),w-.18,.055,.12,c.lamp);
  m.box(x,.13,z-.72,w-.15,.025,1.50,c.stone);
 }
 m.box(x,.115,z,w-.1,.027,.24,c.trim);
}
export function addEntranceLeaves(m,b,opening,{interior=false,room=null,detail=true}={}){
 if(b.gate&&!interior)return addEntranceLeaves(gateMesh(m,b),b.gate.local,opening,{interior,room,detail});
 const a=entranceProfile(b),c=surfaces(a),w=a.width,h=a.height,x=interior?0:b.door.x,z=interior?room.depth/2-.075:entrancePlane(b);
 const f=opening*opening*(3-2*opening),half=w/2-.035;
 const front=z+(interior?-.045:.045),sign=interior?-1:1;
 // Paired recessed sliding panels: full opening leaves the center clear.
 for(const s of [-1,1]){
  const panel=x+s*(half/2+.018+f*(half+.08)),glass=['glass','atelier','gallery'].includes(a.style);
  const base=a.style==='civic'?c.lacquer:glass?c.glazed:a.style==='industrial'||a.style==='secure'?c.ink:c.wood;
  m.box(panel,.13,z,half,h-.20,.095,base);
  // Far leaves retain their true moving silhouette and frame but omit fine ornament.
  if(!detail){m.box(panel,h-.18,front,half,.08,.08,c.trim);continue;}
  for(const off of [-1,1])m.box(panel+off*(half/2-.035),.13,front, .065,h-.20,.07,c.trim);
  m.box(panel,.14,front,half,.10,.08,c.trim);m.box(panel,h-.18,front,half,.08,.08,c.trim);
  if(a.style==='civic'){
   // Four recessed moulded panels per leaf, raised boss at each centre.
   // Their thickness is perpendicular to travel; all translate with the leaf.
   const band=(h-.48)/4;
   for(let i=0;i<4;i++){
    const py=.25+i*band;
    m.box(panel,py,front+sign*.032,half-.20,band-.055,.038,c.lacquerShade);
    m.box(panel,py+.036,front+sign*.055,half-.29,band-.125,.034,c.lacquerLight);
    m.box(panel,py+.073,front+sign*.074,half-.39,band-.195,.034,c.lacquer);
    m.box(panel,py+band*.43,front+sign*.097,.13,.115,.045,c.lacquerShade);
    m.box(panel,py+band*.45,front+sign*.123,.085,.075,.025,c.lacquerLight);
   }
  }else if(glass){
   for(let i=1;i<=1+a.pattern;i++)m.box(panel,.31+(i*(h-.55)/(2+a.pattern)),front+sign*.04,half-.13,.06,.035,c.trim);
   if(a.style==='gallery')m.box(panel,.31,front+sign*.043,.055,h-.55,.04,c.trim);
   else if(a.style==='atelier')for(const s of [-1,1])m.box(panel+s*half*.24,.31,front+sign*.06,.035,h-.55,.025,c.trim);
  }else if(a.style==='secure'||a.style==='industrial'){
   for(let i=0;i<2+a.pattern;i++)m.box(panel,.42+i*(h-.7)/(3+a.pattern),front+sign*.04,half-.21,.075,.043,c.trim);
   if(a.style==='secure')m.box(panel,.86,front+sign*.05,half*.48,.30,.05,c.stone);
  }else if(a.style==='deco'){
   for(let i=0;i<3+a.pattern;i++)m.box(panel+(i-(2+a.pattern)/2)*(half-.25)/(3+a.pattern),.37,front+sign*.04,.045,h-.63,.035,c.trim);
   m.box(panel,h*.47,front+sign*.07,half-.28,.24,.042,c.wood);
  }else{
   for(let i=0;i<2+a.pattern;i++){
    const py=.33+i*(h-.57)/(2+a.pattern);
    m.box(panel,py,front+sign*.04,half-.22,(h-.66)/(2+a.pattern)-.08,.04,c.trim);
    m.box(panel,py+.055,front+sign*.063,half-.35,(h-.66)/(2+a.pattern)-.18,.032,c.wood);
   }
  }
  m.box(panel-s*(half/2-.17),1.02,front+sign*.10,.075,.39,.09,c.trim);
 }
}
