import {addVault} from './city-room-access.mjs';
import {addHeritageWallBay} from './city-heritage.mjs';
// Deterministic original wall reliefs: 45 room identities, five visual families.
// All detail is attached to the existing back wall; nothing enters the walkable area.
const seedFor=id=>[...id].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
const shade=(c,k)=>c.map(x=>Math.max(0,Math.min(1,x*k)))
export function roomIdentity(room){
 const seed=seedFor(room.id+'::'+(room.zone||'hall')),kind=seed%5;
 return {seed,kind,asym:(seed%17-8)*.013,vertical:.80+(seed%11)*.035,spacing:.87+(seed%13)*.018};
}
export function roomWallDesign(room,building,finish){
 const {seed,asym,vertical,spacing}=roomIdentity(room),panels=[]
 for(let i=0;i<3;i++){
  const hash=(Math.imul(seed^(i*0x9e3779b9),2246822519)>>>0),x=(i-1)*Math.min(4,room.width/4)*spacing+room.width*asym*.25,z=-room.depth/2+.24
  const w=Math.min(2.5,room.width/5)*(.87+(hash%9)*.026),h=Math.min(1.75,1.52*vertical),base=shade(building.color,.48+(hash%7)*.035)
  panels.push({x,y:1.55+(hash%9)*.025,z,w,h,base,accent:finish.light,variant:hash%13,style:finish.style})
 }
 return panels
}
export function addRoomWallDesign(mesh,room,building,finish){
 // Shared museum grammar: rear-wall bays, framed reliefs, plinth trim and indirect lighting.
 const back=-room.depth/2, edge=room.width/2, accent=finish.light,identity=roomIdentity(room);
 addVault(mesh,room,finish,identity.kind);
 if(room.id!=='dao')addHeritageWallBay(mesh,room,[-edge+.14,back+.20],[edge-.14,back+.20]);
 mesh.box(0,.09,back+.20,room.width-.3,.20,.16,finish.trim);
 mesh.box(0,room.height-.36,back+.20,room.width-.3,.16,.18,finish.trim);
 for(const side of [-1,1]){
  const x=side*(edge-.55);
  mesh.box(x,.13,back+.22,.62,.22,.38,finish.trim);
  mesh.box(x,.35,back+.22,.27,room.height-.93,.24,shade(finish.wall,1.3));
  mesh.box(x,room.height-.58,back+.22,.60,.16,.36,finish.trim);
 }
 // Gallery arches attached to the rear wall, preserving walkable floor.
 const archCenters=identity.kind===0?[0]:identity.kind===1?[-room.width*.32,room.width*.18]:identity.kind===2?[-room.width*.18,room.width*.32]:[-room.width*.30,room.width*.30];
 for(const x0 of archCenters){
  const x=x0+room.width*identity.asym*.12,radius=Math.min(1.40,room.width*.11)*identity.vertical,baseY=Math.min(2.60,room.height-radius-.42),z=back+.31;
  for(let i=0;i<16;i++){
   const a=Math.PI*i/16,b=Math.PI*(i+1)/16;
   const P=(r,t)=>[x+r*Math.cos(t),baseY+r*Math.sin(t),z];
   mesh.quad(P(radius,a),P(radius,b),P(radius-.095,b),P(radius-.095,a),finish.trim);
  }
  for(const s of [-1,1])mesh.box(x+s*(radius-.047),.38,z-.03,.095,baseY-.38,.07,finish.trim);
  mesh.box(x,baseY+radius+.11,z-.04,.64,.06,.08,accent);
 }
 for(const p of roomWallDesign(room,building,finish)){
  const {x,y,z,w,h,base,accent,variant,style}=p
  mesh.box(x,y-.07,z-.07,w+.16,h+.14,.12,finish.trim)
  mesh.box(x,y,z,w,h,.055,base)
  const q=(a,b,c)=>mesh.tri([x+a[0]*w,y+a[1]*h,z+.04],[x+b[0]*w,y+b[1]*h,z+.04],[x+c[0]*w,y+c[1]*h,z+.04],accent)
  if(style==='gallery'){
   for(let j=0;j<5;j++){const v=((variant+j*3)%11)/10;q([-.46+j*.17,.08],[.45,.12+v*.78],[-.32+j*.15,.9])}
  }else if(style==='workshop'){
   for(let j=0;j<6;j++){const u=(j-2.5)*w/6;mesh.box(x+u,y+.18,z+.045,.035,h*.75,.04,shade(accent,.72));mesh.box(x,y+.2+j*h*.11,z+.05,w*.82,.025,.035,shade(accent,.85))}
   mesh.box(x+((variant%5)-2)*w*.12,y+h*.32,z+.07,w*.23,h*.3,.035,accent)
  }else if(style==='lab'){
   for(let j=0;j<5;j++){const yy=y+.17+j*.26,xx=x+((variant+j*2)%7-3)*w*.09;mesh.box(xx,yy,z+.055,w*.4,.035,.035,accent);mesh.box(xx-w*.2,yy,z+.055,.035,.16,.035,accent);mesh.box(xx+w*.2,yy-.025,z+.06,.09,.09,.045,accent)}
  }else if(style==='stone'){
   for(let j=0;j<6;j++){const hh=.18+((variant+j*7)%11)*.09;mesh.box(x+(j-2.5)*w*.14,y+.12,z+.05,w*.08,hh,.045,shade(accent,.75+j*.035))}
   mesh.box(x,y+.12,z+.05,w*.84,.035,.045,accent)
  }else{
   for(let j=0;j<7;j++){const hh=.72+((variant+j*3)%7)*.1;mesh.box(x+(j-3)*w*.11,y+.2,z+.045,w*.065,hh,.045,shade(accent,.48+(j%3)*.14))}
   mesh.box(x,y+.08,z+.055,w*.85,.04,.04,accent)
  }
 }
}
