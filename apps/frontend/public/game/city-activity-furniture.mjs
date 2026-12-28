import {artDirection} from './city-place-art-direction.mjs';
import {materialColor} from './city-luxury.mjs';
// Original furniture families fitted inside the existing collision footprint.
// Their station IDs, action routing and inspection model remain unchanged.
const families=new Set(['archive','rack','vault','desk','console','counter','screen','panel','display','bench','lounge','podium','stall']);
const color=(a,k=1)=>a.map(v=>Math.max(0,Math.min(1,v*k)));
const actions=Object.freeze({
 vault:['Ouvrir la porte coulissante','Refermer la porte'],
 archive:['Tirer le casier','Rentrer le casier'],
 rack:['Extraire le module','Rentrer le module'],
 desk:['Ouvrir le tiroir','Fermer le tiroir'],
 console:['Ouvrir le tiroir technique','Fermer le tiroir technique']
});
export const activityFurnitureControl=kind=>Object.hasOwn(actions,kind)?actions[kind]:null;
export function activityFurnitureMotion(from,to,ms,reduced=false){
 const t=reduced?1:Math.max(0,Math.min(1,(Number.isFinite(ms)?ms:0)/420));
 return from+(to-from)*t*t*(3-2*t);
}
export function addActivityFurniture(mesh,o,room,b,openness=0){
 const art=artDirection(b?.id);if(!art||!families.has(o.kind)||room?.retail)return false;
 const {x,z,w,h,d,kind}=o,open=Number.isFinite(openness)?Math.max(0,Math.min(1,openness)):0;
 const variant=[...b.id].reduce((n,c)=>n+c.charCodeAt(0),0)%3;
 const frame=materialColor(color(art.trim,.72),'metal'),surface=materialColor(color(art.stone,.87),'wood'),
 pane=materialColor([.10,.19,.23],'glass'),signal=materialColor(art.lamp,'light'),dark=materialColor([.12,.14,.17],'metal');
 // All coordinates normalized to the authored bounding box, including details.
 const B=(u,y,v,a,b,c,p)=>mesh.box(x+u*w,y*h,z+v*d,a*w,b*h,c*d,p);
 const legs=()=>{for(const u of [-.35,.35])for(const v of [-.32,.32])B(u,0,v,.095,.8,.11,frame)};
 const rail=()=>B(0,.05,0,.84,.065,.75,frame);
 if(kind==='archive'||kind==='rack'||kind==='vault'){
  B(0,0,0,.98,1,.96,frame);B(0,.06,.47,.86,.88,.025,dark);
  if(kind==='vault'){
   B(.68*open,.12,.485,.72,.76,.025,surface);
   B(.15+.68*open,.43,.472,.16,.12,.052,frame);B(.15+.68*open,.465,.482,.065,.045,.025,signal);
   for(const y of [.22,.68])B(-.35,y,.475,.085,.12,.035,dark);
  }else{
   const rows=kind==='rack'?5:4;
   for(let i=0;i<rows;i++){
    const y=.12+i*.72/rows;B(0,y,.484,.78,.045,.025,surface);
    const slide=i===1?open*.32:0;
    if(i===1&&open>0)B(0,y+.045,.31+slide*.5,.76,.065,.32+slide,frame);
    if(kind==='rack'){B(-.12,y+.055,.485+slide,.48,.035,.025,dark);for(let k=0;k<3;k++)B(.21+k*.045,y+.055,.485+slide,.018,.024,.025,signal)}
    else for(let j=0;j<4;j++)B(-.29+j*.18,y+.055,.485+slide,.12,.105,.025,j===variant?signal:surface);
   }
  }
 }else if(['screen','panel','display'].includes(kind)){
  rail();for(const u of [-.33,.33])B(u,.1,0,.10,.55,.20,frame);
  B(0,.35,0,.98,.64,.22,frame);B(0,.4,.12,.88,.53,.035,kind==='panel'?surface:pane);
  for(let i=0;i<5;i++){
   const height=.08+((i*3+variant*2)%5)*.064;
   B((i-2)*.145,.46,.146,.075,height,.022,kind==='panel'?frame:signal);
  }
  B(0,.89,.147,.60,.025,.02,signal);
 }else if(kind==='lounge'||kind==='bench'){
  rail();B(0,.12,0,.94,.42,.90,frame);
  for(let i=0;i<3;i++)B((i-1)*.32,.54,.07,.30,.18,.72,surface);
  B(0,.55,-.34,.94,.44,.23,surface);
  if(kind==='lounge')for(const u of [-.44,.44])B(u,.54,0,.10,.30,.78,frame);
 }else if(kind==='podium'){
  rail();B(0,.1,0,.70,.70,.68,frame);B(0,.80,0,.98,.20,.88,surface);
  B(0,.36,.35,.30,.12,.04,signal);
 }else{
  legs();B(0,.78,0,.98,.22,.94,surface);
  if(kind==='counter'||kind==='stall'){
   B(0,.08,.28,.84,.70,.20,frame);B(0,.48,.395,.60,.055,.025,signal);
  }else{
   B(.30,.12,0,.29,.62,.75,frame);
   for(const y of [.25,.47,.64]){
    const slide=y===.47?open*.38:0;
    B(.30,y-.065,.35+slide*.5,.25,.13,.09+slide,frame);
    B(.30,y,.38+slide,.20,.035,.025,signal);
   }
  }
  if(kind==='console'){
   B(0,.71,-.25,.78,.27,.25,pane);
   for(let i=0;i<4;i++)B((i-1.5)*.17,.88,-.09,.10,.045,.04,signal);
  }else if(kind==='desk'){
   for(let i=0;i<3;i++)B(-.22+i*.14,.96,-.13,.11,.025,.26,i===variant?signal:frame);
  }
 }
 return true;
}
