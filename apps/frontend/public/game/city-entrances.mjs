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
function surfaces(a){
 return {stone:materialColor(a.stone,'limestone'),trim:materialColor(a.trim,'metal'),wood:materialColor(a.timber,'wood'),
  glazed:materialColor(a.glass,'glass'),lamp:materialColor([.94,.83,.62],'light'),ink:materialColor([.16,.14,.17],'metal')};
}
// Vestibule: side plinths, shallow canopy connected to facade, inlaid threshold.
// The shared pure footprint supplies matching collision at the sides.
export function addEntranceFrame(m,b,{interior=false,room=null}={}){
 if(b.gate&&!interior)return addEntranceFrame(gateMesh(m,b),b.gate.local,{interior,room});
 const a=entranceProfile(b),c=surfaces(a),x=interior?0:b.door.x,z=interior?room.depth/2-.08:entrancePlane(b),w=a.width,h=a.height;
 const jamb=a.style==='civic'||a.style==='gallery'?.24:.16;
 for(const s of [-1,1]){
  m.box(x+s*(w/2+jamb/2),.08,z,jamb,h,.26,c.trim);
  m.box(x+s*(w/2+jamb/2),.11,z,jamb+.18,.23,.38,c.stone);
  m.box(x+s*(w/2+jamb/2),h-.05,z,jamb+.18,.18,.38,c.stone);
  if(!interior){
   // Fixed pocket conceals the powered leaf while open.
   const pocket=entranceObstacles(b).find(o=>Math.sign(o.x-x)===s&&o.z>z);
   m.box(pocket.x,.13,pocket.z,pocket.w,h-.07,pocket.d,c.stone);
   m.box(pocket.x,h-.18,pocket.z+.13,pocket.w-.12,.07,.07,c.trim);
   m.box(x+s*(w/2+.29),.13,z-.75,.17,h-.16,1.52,c.stone);
   m.box(x+s*(w/2+.20),.16,z-.75,.08,.14,1.50,c.trim);
   m.box(x+s*(w/2+.03),h*.60,z+.17,.075,.36,.065,c.lamp);
  }
 }
 m.box(x,h+.08,z,w+2*jamb,.18,.32,c.trim);
 // Curved keystone, stepped metal cornice, or angular lintel by use.
 if(['civic','gallery','timber'].includes(a.style)){
  const r=w*.52,arcH=.41+.045*a.sign;
  for(let i=0;i<12;i++){
   const t=i*Math.PI/12,u=(i+1)*Math.PI/12,P=(v,f)=>[x+r*Math.cos(v)*f,h+.24+arcH*Math.sin(v)*f,z+.18];
   m.quad(P(t,1.1),P(u,1.1),P(u,.85),P(t,.85),c.stone);
  }
  m.box(x,h+arcH+.22,z+.165,.18,.20,.14,c.trim);
 }else{
  for(let i=0;i<=a.sign;i++)m.box(x,h+.29+i*.075,z,w+.22-i*.17,.055,.27,c.trim);
 }
 if(!interior){
  m.box(x,h+.18,z-.77,w+.77,.17,1.66,c.stone);
  m.box(x,h+.16,z-.08,w-.18,.055,.12,c.lamp);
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
  const base=glass?c.glazed:a.style==='industrial'||a.style==='secure'?c.ink:c.wood;
  m.box(panel,.13,z,half,h-.20,.095,base);
  // Far leaves retain their true moving silhouette and frame but omit fine ornament.
  if(!detail){m.box(panel,h-.18,front,half,.08,.08,c.trim);continue;}
  for(const off of [-1,1])m.box(panel+off*(half/2-.035),.13,front, .065,h-.20,.07,c.trim);
  m.box(panel,.14,front,half,.10,.08,c.trim);m.box(panel,h-.18,front,half,.08,.08,c.trim);
  if(glass){
   for(let i=1;i<=1+a.pattern;i++)m.box(panel,.31+(i*(h-.55)/(2+a.pattern)),front+sign*.04,half-.13,.06,.035,c.trim);
   if(a.style==='gallery')m.box(panel,.31,front+sign*.043,.055,h-.55,.04,c.trim);
  }else if(a.style==='secure'||a.style==='industrial'){
   for(let i=0;i<2+a.pattern;i++)m.box(panel,.42+i*(h-.7)/(3+a.pattern),front+sign*.04,half-.21,.075,.043,c.trim);
   if(a.style==='secure')m.box(panel,.86,front+sign*.05,half*.48,.30,.05,c.stone);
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
