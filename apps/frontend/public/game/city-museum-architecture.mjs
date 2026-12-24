import {materialColor} from './city-luxury.mjs';
import {addHeritageWallBay} from './city-heritage.mjs';
import {corridorSconceRows} from './city-architectural-light.mjs';
import {addTuduriRelief} from './city-silver-moon.mjs';
// Original low-poly museum interiors. Rendered panels and route bounds are local.
const limestone=c=>materialColor(c,'limestone'), metal=c=>materialColor(c,'metal');
const stone=limestone([.78,.74,.66]),top=limestone([.88,.82,.71]),base=limestone([.46,.39,.33]);
const jamb=materialColor([.50,.36,.25],'wood'),brass=metal([.86,.68,.43]),door=materialColor([.39,.27,.20],'wood');
const doorWide=2.24,doorHigh=3.12;
const figures={
 '0':[1,1,1,1,1,1,0], '1':[0,1,1,0,0,0,0],
 '2':[1,1,0,1,1,0,1], '3':[1,1,1,1,0,0,1], '4':[0,1,1,0,0,1,1],
};
function wayfindingPlaque(m,centerX,centerZ,side,text,originY=doorHigh+.12){
 const box=(u,y,depth,w,h,d,c)=>side?m.box(centerX-side*depth,originY+y,centerZ-side*u,d,h,w,c):m.box(centerX+u,originY+y,centerZ-depth,w,h,d,c);
 box(0,0,.005,.68,.32,.11,[.19,.13,.21]);
 box(0,.29,.069,.61,.016,.018,brass);
 const strokes=[[0,.24,.086,.022],[.045,.16,.022,.085],[.045,.061,.022,.085],
  [0,.054,.086,.022],[-.045,.061,.022,.085],[-.045,.16,.022,.085],[0,.152,.086,.022]];
 [...text].forEach((digit,i)=>strokes.forEach(([u,y,w,h],j)=>{
  if(figures[digit]?.[j])box(u+(i-.5)*.167,y,.074,w,h,.018,[1,.89,.68]);
 }));
}

const alabaster=limestone([.88,.83,.73]), warmLight=materialColor([1,.90,.70],'light'), mortar=limestone([.51,.44,.38]), bronze=metal([.56,.40,.26]);
function wallBay(m,room,x,side,a,b){
 const width=b-a;
 if(width<1.6)return;
 const count=Math.floor(width/1.65),span=width/count;
 const front=x-side*.165;addHeritageWallBay(m,room,side>0?[front,a]:[front,b],side>0?[front,b]:[front,a]);
 for(let i=0;i<count;i++){
  const z=a+(i+.5)*span, w=span-.095;
  // Shallow limestone courses, inset from the door frames; no new collider.
  m.box(x-side*.132,.36,z,.034,.82,w,alabaster);
  const face=limestone([.81+(i%3)*.016,.75+(i%3)*.012,.66+(i%3)*.011]);
  m.box(x-side*.132,1.27,z,.034,1.65,w,face);
  // Recessed mortar seams and shallow arrises stay inside the existing wall margin.
  m.box(x-side*.153,1.27,z,.013,.024,w-.04,mortar);
  m.box(x-side*.157,2.88,z,.019,.042,w-.04,alabaster);
  m.box(x-side*.137,3.53,z,.041,.49,w,top);
  m.box(x-side*.16,3.47,z,.045,.026,w,brass);
 }
}
function sconce(m,x,z,side,y){
 m.box(x,y,z,.095,.46,.24,bronze);
 m.box(x-side*.069,y+.077,z,.075,.29,.145,warmLight);
 for(const offset of [-.08,.08])m.box(x-side*.095,y+.050,z+offset,.061,.35,.024,brass);
 m.box(x-side*.059,y+.01,z,.12,.038,.23,brass);
}

function buildSide(m,room,side,portals){
 const x=side*room.width/2,start=-room.depth/2,end=room.depth/2;
 let cursor=start;
 const strip=(a,b)=>{if(b-a>.01){
  const z=(a+b)/2,d=b-a;
  m.box(x,0,z,.24,room.height,d,stone);
  m.box(x-side*.15,.06,z,.14,.24,d,base);
  m.box(x-side*.13,2.99,z,.05,.05,d,top);
  wallBay(m,room,x,side,a+.14,b-.14);
 }};
 for(const p of portals.sort((a,b)=>a.z-b.z)){
  const a=p.z-doorWide/2,b=p.z+doorWide/2;
  strip(cursor,a);
  m.box(x,doorHigh,p.z,.24,room.height-doorHigh,doorWide,stone);
  for(const z of [a,b])m.box(x-side*.12,0,z,.32,doorHigh,.14,jamb);
  m.box(x-side*.13,doorHigh-.12,p.z,.33,.13,doorWide,brass);
  if(!room.continuous){m.box(x+side*.11,.03,p.z,.035,doorHigh-.07,doorWide-.27,door);
  for(const z of [p.z-.35,p.z+.35])m.box(x-side*.03,.25,z,.15,2.34,.075,jamb);
  m.box(x-side*.25,1.22,p.z+.53,.18,.12,.19,brass)}
  m.box((x+p.x)/2,.035,p.z,Math.abs(x-p.x)+.31,.04,doorWide,brass);
  wayfindingPlaque(m,x-side*.21,p.z,side,p.number);
  cursor=b;
 }
 strip(cursor,end);
 for(const z of corridorSconceRows){
  m.box(x-side*.24,0,z,.48,room.height,.34,top);
  m.box(x-side*.38,room.height-.36,z,.75,.22,.62,brass);
  sconce(m,x-side*.50,z,side,room.height-1.54);
 }
}
export function addMuseumArchitecture(m,room){
 if(!room.architecture)return;
 if(room.architecture.startsWith('module-')){addModuleArchitecture(m,room);return;}
 if(room.architecture==='museum-gallery'){
  if(room.number)wayfindingPlaque(m,0,room.depth/2-.16,0,room.number,3.10);
  for(const side of [-1,1]){
   const x=side*room.width/2;
   m.box(x,.55,0,.2,room.height-.55,room.depth,stone);
   m.box(x-side*.16,.07,0,.09,.16,room.depth,base);
   for(const z of [-room.depth/2+3,0,room.depth/2-3]){
    m.box(x-side*.14,0,z,.19,room.height-.2,.24,top);
    m.box(x-side*.26,room.height-.78,z,.42,.09,.55,brass);
    m.box(x-side*.36,room.height-.79,z,.34,.044,.40,warmLight);
   }
  }
  return;
 }
 for(const side of [-1,1])buildSide(m,room,side,room.portals.filter(p=>p.side===side));
 // An actual front threshold below the 3D camera's cutaway. No ceiling plane
 // covers the room in wide view; shallow beams frame the central procession.
 const front=room.depth/2-.14;
 const sideWidth=(room.width-3.4)/2;
 for(const side of [-1,1]){
  m.box(side*(1.7+sideWidth/2),0,front,sideWidth,1.12,.34,stone);
  m.box(side*1.72,0,front,.35,3.45,.35,jamb);
  m.box(side*1.74,0,front-.22,.35,.13,.53,bronze);
  m.box(side*1.75,3.19,front-.10,.42,.13,.53,alabaster);
  m.box(side*1.81,.16,front-.187,.11,2.96,.053,brass);
 }
 m.box(0,3.35,front,3.8,.24,.42,brass);
 // A small original relief belongs to the architecture, not the artwork wall.
 addTuduriRelief(m,room.width/2-.32,1.82,8.66,.68,'x');
 m.box(0,.035,11.05,3.05,.026,2.45,bronze);
 m.box(0,.064,11.05,2.88,.014,2.27,[.38,.29,.39]);
 for(const x of [-1.365,1.365])m.box(x,.081,11.05,.024,.009,2.15,brass);
 for(const z of [10.01,12.09])m.box(0,.081,z,2.74,.009,.024,brass);
 for(const z of corridorSconceRows){
  m.box(0,room.height-.25,z,room.width,.18,.34,top);
  m.box(0,room.height-.28,z+.13,room.width-.7,.04,.05,[.94,.76,.53]);
  // Two slim rails leave the centre open from the elevated camera.
  for(const x of [-3.35,3.35]){
   m.box(x,room.height-.31,z,.78,.055,.23,mortar);
   m.box(x,room.height-.34,z,.57,.035,.15,warmLight);
  }
 }
 // Runner and subtle inlaid edges provide an orientation cue even without signs.
 m.box(0,.014,0,2.75,.019,room.depth-.65,[.31,.24,.33]);
 for(const x of [-1.4,1.4])m.box(x,.035,0,.03,.012,room.depth-.75,brass);
 for(const x of [-1.51,1.51])m.box(x,.026,0,.016,.009,room.depth-.75,bronze);
 for(let z=-room.depth/2+1.6;z<room.depth/2-2.85;z+=2.1){
  for(const x of [-1.27,1.27])m.box(x,.036,z,.13,.009,.023,brass);
 }
}

// Authored brass chandelier: eight bowed arms, cups and opaline flames. The
// geometry stays suspended above the existing walkable clearance.
export function addParliamentChandelier(m,h,z,metallic,glow){
 const center=h-1.10;
 m.prism(0,h-.42,z,.17,.10,metallic,12,.10);
 m.prism(0,center,z,.044,.70,metallic,10);
 m.prism(0,center-.17,z,.24,.14,metallic,12,.18);
 m.prism(0,center-.22,z,.12,.08,metallic,12,.22);
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4,c=Math.cos(a),q=Math.sin(a);
  const ring=(r,y)=>Array.from({length:6},(_,k)=>{
   const angle=k*Math.PI/3,side=.038*Math.cos(angle),lift=.038*Math.sin(angle);
   return [c*r-q*side,y+lift,z+q*r+c*side];
  });
  const sequence=[[.12,center-.12],[.31,center-.29],[.53,center-.36],[.72,center-.27],[.86,center-.12]];
  for(let i=1;i<sequence.length;i++){
   const prev=ring(...sequence[i-1]),next=ring(...sequence[i]);
   for(let k=0;k<6;k++){const k2=(k+1)%6;m.quad(prev[k],prev[k2],next[k2],next[k],metallic)}
  }
  const x=c*.86,y=center-.12,zz=z+q*.86;
  m.prism(x,y-.05,zz,.12,.055,metallic,10,.16);
  m.prism(x,y+.005,zz,.16,.045,metallic,10,.11);
  m.prism(x,y+.05,zz,.058,.17,glow,10,.048);
  m.prism(x,y+.22,zz,.048,.095,glow,10,.006);
 }
}

// Four material/lighting families on the existing wall margin only; circulation is unchanged.
function addModuleArchitecture(m,room){
 const {style,palette}=room.design,accent=metal(palette),lit=materialColor([.86,.94,.98],'light');
 const wall=materialColor(palette.map(v=>.45+v*.49),style==='laboratory'?'metal':'plaster');
 const dark=materialColor(palette.map(v=>v*.45),style==='library'?'wood':'metal');
 const h=room.height;
 for(const side of [-1,1]){
  const x=side*room.width/2;
  const doors=room.portals.filter(p=>p.side===side);
  let cursor=-room.depth/2;
  const segment=(a,b)=>{
   if(b-a<.02)return;
   m.box(x,0,(a+b)/2,.22,h,b-a,wall);
   const count=Math.max(1,Math.floor((b-a)/2.2));
   for(let i=0;i<count;i++){
    const z=a+(i+.5)*(b-a)/count,span=(b-a)/count-.16;
    if(span<.3)continue;
    if(style==='library'){
     for(let j=0;j<4;j++)m.box(x-side*.15,.7+j*.66,z,.16,.045,span,dark);
     m.box(x-side*.18,.52,z,.18,.13,span,accent);
    }else if(style==='laboratory'){
     m.box(x-side*.13,1.05,z,.032,2.25,span,dark);
     for(let j=0;j<3;j++)m.box(x-side*.16,1.25+j*.68,z,.04,.028,span*.7,lit);
    }else if(style==='civic'){
     m.box(x-side*.16,0,z,.20,h-.24,.26,accent);
     m.box(x-side*.20,h-.4,z,.36,.19,.52,dark);
     if(room.id==='dao'){
      const stone=limestone([.89,.83,.72]),gold=metal([.84,.64,.31]),blue=materialColor([.25,.44,.61],'glass');
      const ww=Math.min(span*.63,1.35),sill=1.65,wh=h*.52,px=x-side*.215;
      m.box(px,sill-.14,z,.10,wh+.28,ww+.22,stone);
      m.box(px-side*.062,sill,z,.045,wh,ww,blue);
      m.box(px-side*.092,sill,z,.028,wh,.06,gold);
      m.box(px-side*.091,sill+wh*.48,z,.03,.075,ww,gold);
      m.box(px-side*.14,sill-.19,z,.22,.11,ww+.34,gold);
      m.box(px-side*.13,sill+wh+.09,z,.19,.18,ww+.35,stone);
     }
    }else{
     m.box(x-side*.15,.85,z,.06,2.5,span,dark);
     m.box(x-side*.19,1.03,z,.06,2.14,span*.86,accent);
    }
    m.box(x-side*.16,h-.34,z,.11,.08,span*.65,lit);
   }
  };
  if(room.zone==='hall'){
   for(const p of doors.sort((a,b)=>a.z-b.z)){
    const a=p.z-doorWide/2,b=p.z+doorWide/2;
    segment(cursor,a);m.box(x,doorHigh,p.z,.22,h-doorHigh,doorWide,wall);
    for(const z of [a,b])m.box(x-side*.13,0,z,.31,doorHigh,.14,accent);
    m.box(x-side*.15,doorHigh-.12,p.z,.31,.12,doorWide,lit);
    m.box((x+p.x)/2,.035,p.z,Math.abs(x-p.x)+.31,.04,doorWide,accent);
    wayfindingPlaque(m,x-side*.21,p.z,side,p.number);
    cursor=b;
   }
   segment(cursor,room.depth/2);
  }else{
   // Higher-level rooms have open cutaway facade and a portal on their front wall.
   segment(cursor,room.depth/2);
  }
 }
 if(room.zone==='hall'){
  const front=room.depth/2-.14,fw=(room.width-3.1)/2;
  for(const s of [-1,1])m.box(s*(1.55+fw/2),0,front,fw,1.05,.22,dark);
  m.box(0,3.35,front,3.3,.19,.28,accent);
  m.box(0,.034,room.exit.z,2.5,.024,1.1,lit);
 }
 if(room.id==='dao'){
  const gold=metal([.87,.67,.29]),cream=limestone([.86,.80,.69]),red=materialColor([.43,.10,.14],'wood'),walnut=materialColor([.28,.15,.09],'wood');
  const back=-room.depth/2+.24;
  for(const x of [-room.width*.34,-room.width*.18,room.width*.18,room.width*.34]){
   m.box(x,.12,back,.65,.3,.55,walnut);
   m.box(x,.42,back,.36,h-.96,.32,cream);
   m.box(x,h-.63,back,.75,.22,.61,gold);
  }
  for(const x of [-room.width*.26,0,room.width*.26]){
   m.box(x,1.12,back+.19,room.width*.17,h*.60,.09,walnut);
   m.box(x,1.30,back+.26,room.width*.15,h*.55,.05,red);
   m.box(x,h*.67,back+.28,room.width*.16,.09,.07,gold);
  }
  // Seats follow shallow fan-shaped rows; each raised block is a real solid
  // fixture in the shared collision layout, with open central and side aisles.
  if(room.zone==='wing'){
   for(const f of room.fixtures){
    m.box(f.x,0,f.z,f.w,f.h-.22,f.d,walnut);
    m.box(f.x,f.h-.22,f.z,f.w-.10,.22,f.d-.09,red);
    m.box(f.x,f.h,f.z-.39,f.w-.09,.52,.15,red);
    m.box(f.x,f.h+.43,f.z-.42,f.w,.07,.17,gold);
   }
   m.box(0,.045,-room.depth/2+4,room.width*.38,.025,4.0,red);
   m.box(0,.075,-room.depth/2+4,room.width*.36,.02,3.8,gold);
  }
  for(const z of [-room.depth*.30,0,room.depth*.28]){
   m.box(0,h-.3,z,room.width*.72,.14,.30,cream);
   m.box(0,h-.35,z,room.width*.55,.04,.16,gold);
   addParliamentChandelier(m,h,z,gold,lit);
  }
 }
 // Floor inlays distinguish each purpose while keeping the hall navigable.
 const k=room.zone==='upper'?1.5:room.zone==='wing'?.9:1;
 m.box(0,.016,0,style==='civic'?3.4:2.1*k,.018,room.depth-1,dark);
 for(const s of [-1,1])m.box(s*(style==='civic'?1.73:1.07*k),.038,0,.033,.014,room.depth-1,accent);
}
