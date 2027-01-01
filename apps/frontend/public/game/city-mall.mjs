import {personality} from './city-social.mjs';
import {MERCH_UNIT_ID,addMerchShelf,addMerchMannequins,MERCH_VENDOR_ROLE} from './city-merch-catalog.mjs';
// Grand Galerie des Horizons: one actual pedestrian floor in an existing
// cultural retail site. Units are physical design references only: NOT
// cadastral parcels, available offers, leases, ownership or financial claims.
// Material factory is injected by existing renderer to keep the layout
// dependency acyclic: city-map -> city-shopping -> this pure plan.
const palette=M=>({stone:M([.77,.73,.65],'limestone'),white:M([.88,.84,.75],'plaster'),dark:M([.19,.25,.28],'stone'),bronze:M([.70,.52,.30],'metal'),walnut:M([.39,.24,.14],'wood'),glass:M([.57,.72,.76],'glass'),light:M([.98,.83,.57],'light'),green:M([.20,.38,.27],'stone')});
export const MALL_SITE='stage-hall';
export const MALL_STATUS='Local de projet · disponibilité, loyer et bail non validés';
const placements=[
 ['Atelier des livres','Culture et lecture',[.55,.37,.22]],['Galerie des objets','Art et design',[.22,.47,.56]],['Salon des étoffes','Mode et création',[.55,.32,.43]],['Café des voyageurs','Rencontre et découverte',[.37,.48,.28]],
 ['Studio des matières','Création numérique',[.31,.43,.58]],['Cabinet des curiosités','Objets et patrimoine',[.63,.43,.25]],['Maison des images','Photo et illustration',[.49,.33,.62]],['Salon des spectacles','Scène et culture',[.31,.49,.48]]
];
const X=19,Z=18,frontX=10.4,unitDepth=5.8,unitWidth=X-frontX,doorWidth=2.65;
const signNames=['LIVRES','OBJETS','MODE','CAFE','STUDIO','PATRIMOINE','IMAGES','SCENE'];
const freeze=Object.freeze;
export const mallUnits=freeze(placements.map(([name,theme,color],i)=>{
 const s=i<4?-1:1,row=i%4,z=(row-1.5)*unitDepth;
 return freeze({id:'GH-'+String(i+1).padStart(2,'0'),name,theme,color:freeze(color),side:s,row,z,
  rect:freeze([s<0?-X:frontX,z-unitDepth/2,s<0?-frontX:X,z+unitDepth/2]),
  door:freeze({x:s*frontX,z}),desk:freeze({x:s*13.4,z:z+1.25}),guide:freeze({x:s*16.35,z}),
  area:Number((unitWidth*unitDepth).toFixed(2)),status:MALL_STATUS,
  leaseEnabled:false,price:null,ownership:null});
}));
const F=(kind,x,z,w,d,h,extra={})=>freeze({kind,x,z,w,d,h,...extra});
const walls=[];
for(const s of [-1,1]){
 for(let i=0;i<=4;i++)walls.push(F('mall-partition',s*(frontX+X)/2,(i-2)*unitDepth,unitWidth,.18,4.35));
 for(const u of mallUnits.filter(q=>q.side===s)){
  const span=(unitDepth-doorWidth)/2;
  for(const a of [-1,1])walls.push(F('mall-showcase-wall',s*frontX,u.z+a*(doorWidth/2+span/2),.24,span,1.05,{unit:u.id,accent:u.color}));
 }
}
const displayFixtures=mallUnits.flatMap(u=>[
 F('mall-display',u.side*17.65,u.z,1.38,4.45,2.7,{unit:u.id,theme:u.theme,accent:u.color,index:u.row+4*(u.side>0)}),
 F('mall-counter',u.side*15.3,u.z+1.25,1.75,1.05,1.13,{unit:u.id,accent:u.color}),
 F('mall-plinth',u.side*13.45,u.z-1.62,1.35,1.0,1.10,{unit:u.id,accent:u.color})
]);
const atriumFixtures=[
 F('mall-island',0,0,3.8,5.6,.68),...[-1,1].flatMap(s=>[-4.8,4.8].map(z=>F('mall-seat',s*5.7,z,2.6,1.40,1.05))),
 ...[-1,1].map(s=>F('mall-column',s*9.12,-12.1,.84,.84,8.1))
];
export const mallFixtures=freeze([...walls,...displayFixtures,...atriumFixtures]);
export function mallRoom(site,base){
 if(site.id!==MALL_SITE)return null;
 const objects=base.objects.map((o,i)=>({...o,x:[-6.1,6.1,6.1][i],z:[-15.15,-13.7,-16.2][i],w:[2.3,2.6,2.6][i],d:[1.55,1.2,.8][i],h:Math.min(o.h,1.8)}));
 return {...base,width:38,depth:36,height:11.2,objects,fixtures:mallFixtures,
  mallScene:true,retail:true,zone:'hall',floor:0,architecture:'mall-atrium',title:site.name,role:'Forum des spectacles · galerie marchande culturelle',desk:'Terminal du Forum des spectacles',
  quest:null,portals:[],entry:{x:0,z:15.8},exit:{x:0,z:17,label:'Rue'},terminal:{x:0,z:-13.55},
  stationLabels:['Tribune du Forum','Salon des spectacles','Écran de programmation'],stationLocations:[{x:-3.95,z:-15.15},{x:3.85,z:-13.7},{x:3.85,z:-16.2}]};
}
export function mallNearUnit(room,p){if(!room?.mallScene||!p||![p.x,p.z].every(Number.isFinite))return null;return mallUnits.find(q=>Math.hypot(p.x-q.desk.x,p.z-q.desk.z)<=1.4)||null;}
export function mallUnitAt(room,p){if(!room?.mallScene||!p)return null;return mallUnits.find(q=>p.x>q.rect[0]&&p.x<q.rect[2]&&p.z>q.rect[1]&&p.z<q.rect[3])||null;}
export function mallInForum(room,p){return !!room?.mallScene&&p.z<-11.6;}
const visitors=Array.from({length:6},(_,i)=>personality('visitor-'+i));
export function mallResidents(room,elapsed,observer){
 if(!room?.mallScene||!observer||!Number.isFinite(elapsed))return [];
 const people=mallUnits.map((u,i)=>({id:u.id,x:u.guide.x,z:u.guide.z,facing:u.side>0?-Math.PI/2:Math.PI/2,role:u.id===MERCH_UNIT_ID?MERCH_VENDOR_ROLE:'Guide du local',color:u.color,phase:i,walking:false}));
 for(let i=0;i<6;i++){
  const t=elapsed*(.22+.05*visitors[i].energy)+i*1.07,x=(i%2?8.2:-8.2)+.32*Math.sin(t*.8),z=11.2*Math.sin(t);
  people.push({id:'visitor-'+i,x,z,facing:Math.cos(t)>0?Math.PI:0,role:'Visiteur',color:placements[i][2],phase:i+5,walking:true});
 }
 return people.sort((a,b)=>Math.hypot(a.x-observer.x,a.z-observer.z)-Math.hypot(b.x-observer.x,b.z-observer.z)).filter(p=>Math.hypot(p.x-observer.x,p.z-observer.z)<18).slice(0,8);
}
function wallX(m,x,y,z,w,h,d,c){m.box(x,y,z,w,h,d,c);}
// Build pixels in the viewer's local right/up frame. Left-shop fronts
// face +X (camera-right is -Z); right-shop fronts face -X (+Z).
// Forward/backward Z-facing signs likewise reverse the X axis when needed.
// Winding is outward, so lighting follows the same intended reading side.
export function mallGlyph(m,text,x,y,z,axis,side,signPixels,size=.145,c){
 const {width,pixels}=signPixels(text),unit=size;
 const P=(u,v)=>axis==='x'?[x+side*.012,y+v,z-side*u]:[x+side*u,y+v,z+side*.012];
 for(const [col,row] of pixels){const u=(col-(width-1)/2)*unit,v=(2-row)*unit,r=unit*.39;
  m.quad(P(u-r,v-r),P(u+r,v-r),P(u+r,v+r),P(u-r,v+r),c);
 }
}
function unitFront(m,u,signPixels,M,P){
 const {stone,dark,bronze,glass,light}=P;
 const s=u.side,x=s*frontX,z=u.z,p=M(u.color,'metal'),span=(unitDepth-doorWidth)/2;
 // Transparent-looking openings are physically actual empty space above
 // collision-aligned display sill walls; no opaque plane covers merchandise.
 for(const a of [-1,1]){
  const center=z+a*(doorWidth/2+span/2);
  m.box(x,0,center,.24,1.05,span,dark);
  m.box(x,1.05,center,.31,.095,span,stone);
  m.box(x,3.26,center,.23,.55,span,glass);
  for(const zz of [z+a*doorWidth/2,z+a*(unitDepth/2-.08)])m.box(x,0,zz,.28,3.88,.13,p);
  m.box(x,2.70,center,.18,.06,span,p);
 }
 // Actual walkable door opening 2.65m; jambs outside width, head above.
 m.box(x,3.82,z,.36,.78,unitDepth-.08,p);
 m.box(x,4.60,z,.30,.11,unitDepth-.08,bronze);
 mallGlyph(m,signNames[mallUnits.indexOf(u)],x-s*.205,4.26,z,'x',-s,signPixels,.10,light);
 mallGlyph(m,u.id+' PROJET',x-s*.205,3.98,z,'x',-s,signPixels,.065,light);
 m.box(x-s*.52,.012,z,1.15,.016,2.55,p);
}
function furniture(m,o,M,P){
 const {stone,dark,walnut,bronze,glass,green,white}=P;
 const x=o.x,z=o.z,accent=M(o.accent||[.37,.45,.37],'wood');
 if(o.kind==='mall-display'){
  m.box(x,0,z,o.w,.12,o.d,dark);m.box(x,2.55,z,o.w,.15,o.d,walnut);
  for(const dz of [-1,1])m.box(x,.12,z+dz*(o.d/2-.06),o.w,2.43,.12,walnut);
  // The actual decorative displays are authored by theme, not a row
  // of identical cubes. Neutral original assets; no brands or copied art.
  const side=Math.sign(x),px=x-side*.14;
  for(let i=0;i<3;i++){
   const y=.15+i*.79;m.box(x,y,z,o.w,.08,o.d-.15,stone);
   const ink=M([.19,.25,.30],'wood'),cream=M([.88,.82,.68],'limestone');
   if(o.index===0){ // Books with varied spine widths and modest raised bands.
    for(let j=0;j<13;j++){const h=.28+((i*3+j)%5)*.045,zz=z+(j-6)*.30;
     m.box(px,y+.08,zz,.42,h,.22+(j%3)*.035,M(placements[(i+j)%8][2],'wood'));
     m.box(px-side*.218,y+.24,zz,.018,.024,.15,bronze);
    }
   }else if(o.index===1||o.index===5){ // Original urns/objects on three shelves.
    for(const zz of [z-1.28,z,z+1.28]){
     const c=M(placements[(i+2+o.index)%8][2],'plaster');
     m.prism(px,y+.08,zz,.16,.13,c,10,.21);m.prism(px,y+.21,zz,.21,.23,c,10,.12);m.prism(px,y+.44,zz,.12,.08,bronze,10,.15);
    }
   }else if(o.unit===MERCH_UNIT_ID){ // xArtists collection preview in existing textile showroom.
    addMerchShelf(m,o,y,i,M,P);
   }else if(o.index===7){ // Cloth displays, hanging sculptural textiles.
    for(let j=0;j<4;j++){const zz=z+(j-1.5)*.92,c=M(placements[(i+j+3)%8][2],'fabric');
     m.box(px,y+.08,zz,.37,.11,.44,walnut);
     m.box(px,y+.19,zz,.31,.39,.33,c);m.box(px,y+.53,zz,.31,.075,.49,c);m.box(px,y+.61,zz,.27,.11,.29,bronze);
    }
   }else if(o.index===3){ // Cafe cups and saucers, no actual checkout.
    for(let j=0;j<7;j++){const zz=z+(j-3)*.53,c=M(placements[(i+j)%8][2],'plaster');m.prism(px,y+.08,zz,.17,.025,cream,10,.17);m.prism(px,y+.105,zz,.10,.15,c,10,.12);m.prism(px,y+.255,zz,.12,.025,cream,10,.11);}
   }else if(o.index===4){ // Original technical samples and neutral monitors.
    for(const zz of [z-1.26,z,z+1.26]){m.box(px,y+.08,zz,.39,.07,.63,dark);m.box(px-side*.12,y+.15,zz,.13,.43,.58,bronze);m.box(px-side*.196,y+.20,zz,.012,.33,.48,glass);}
   }else{ // Original blank frames with abstract color blocks, not photographs.
    for(const zz of [z-1.28,z,z+1.28]){m.box(px,y+.08,zz,.12,.62,.68,walnut);m.box(px-side*.064,y+.15,zz,.022,.49,.53,cream);m.box(px-side*.079,y+.25,zz,.014,.22,.35,M(placements[(i+o.index)%8][2],'plaster'));}
   }
  }
 }else if(o.kind==='mall-counter'||o.kind==='mall-plinth'){
  m.box(x,0,z,o.w*.87,o.h-.11,o.d*.86,accent);m.box(x,o.h-.11,z,o.w,.11,o.d,stone);
  if(o.kind==='mall-counter')m.box(x,o.h,z,.58,.08,.42,bronze);
  else if(o.unit===MERCH_UNIT_ID)addMerchMannequins(m,o,M,P);
  else m.prism(x,o.h,z,.23,.42,accent,10,.13);
 }else if(o.kind==='mall-seat'){
  m.box(x,0,z,o.w,.22,o.d,dark);m.box(x,.22,z,o.w*.92,.29,o.d*.85,walnut);m.box(x,.51,z+.43,o.w*.92,.47,.17,walnut);
 }else if(o.kind==='mall-island'){
  m.box(x,0,z,o.w,.35,o.d,stone);m.box(x,.35,z,o.w-.18,.18,o.d-.18,green);
  for(const a of [-1,0,1])m.prism(x+a*.82,.53,z,.36,.28,green,10,.20);
 }else if(o.kind==='mall-column'){
  m.box(x,0,z,o.w,.28,o.d,stone);m.prism(x,.28,z,.32,7.50,stone,10,.31);m.box(x,7.78,z,o.w,.25,o.d,white);
 }
}
export function addMallArchitecture(m,room,signPixels,M){
 if(!room.mallScene)return false;
 const P=palette(M),{stone,white,dark,walnut,bronze,glass,light}=P;
 m.box(0,-.16,0,room.width,.16,room.depth,stone);
 for(let x=-X;x<X;x+=2)for(let z=-Z;z<Z;z+=2){
  const n=((Math.imul(x+51,73856093)^Math.imul(z+43,19349663))>>>0)%7*.007;
  m.quad([x+.01,.004,z+.01],[x+.01,.004,z+1.99],[x+1.99,.004,z+1.99],[x+1.99,.004,z+.01],M([.68+n,.64+n,.57+n],'marble'));
 }
 for(const s of [-1,1]){
  m.box(s*(X-.075),0,0,.15,8.25,room.depth,white);
  m.box(s*8.98,.009,0,.06,.008,room.depth-.3,bronze);
  m.box(s*9.85,4.75,0,.45,.32,24.3,stone);
 }
 m.box(0,0,-Z+.1,room.width,8.25,.20,white);
 // Front closure retains the real center exit; large windows on either side.
 for(const s of [-1,1]){m.box(s*(X+1.45)/2,0,Z-.1,X-1.45,8.25,.20,white);m.box(s*5.6,2.25,Z-.22,6.0,3.5,.04,glass);}
 m.box(0,3.25,Z-.10,2.9,5.0,.2,stone);
 for(const o of room.fixtures){if(o.kind==='mall-partition')m.box(o.x,0,o.z,o.w,o.h,o.d,white);else if(o.kind!=='mall-showcase-wall')furniture(m,o,M,P);}
 for(const u of mallUnits)unitFront(m,u,signPixels,M,P);
 // Forum stage wing, visible and accessible along the same broad ground floor.
 m.box(0,.005,-15,18.3,.014,5.6,walnut);
 for(let i=-3;i<=3;i++){const x=i*2.35;m.box(x,.45,-Z+.21,1.96,3.70,.20,dark);for(let j=0;j<3;j++)m.box(x,.60+j*1.10,-Z+.34,1.74,.055,.05,bronze);}

 m.box(0,4.1,-12.1,18.3,.38,.45,stone);
 mallGlyph(m,'FORUM',0,4.39,-11.85,'z',1,signPixels,.12,bronze);
 mallGlyph(m,'HORIZONS',0,6.0,Z-.24,'z',-1,signPixels,.17,light);
 return true;
}
export function addMallVault(m,room,M){
 if(!room.mallScene)return false;
 const {white,bronze,light}=palette(M);
 // Daylit double-height atrium (actual roof, no inaccessible fake floor).
 const X=room.width/2,Z=room.depth/2,spring=8.25,rise=2.65,N=14,A=t=>[X*Math.cos(t),spring+rise*Math.sin(t)];
 for(let i=0;i<N;i++){
  const a=A(i*Math.PI/N),b=A((i+1)*Math.PI/N);
  for(let j=0;j<6;j++){
   const z=-Z+j*2*Z/6,e=-Z+(j+1)*2*Z/6;
   m.quad([a[0],a[1],z],[a[0],a[1],e],[b[0],b[1],e],[b[0],b[1],z],i>=4&&i<=9?M([.65,.78,.81],'glass'):white);
  }
  for(const z of [-14,-7,0,7,14])m.quad([a[0],a[1]-.12,z-.095],[b[0],b[1]-.12,z-.095],[b[0],b[1]-.12,z+.095],[a[0],a[1]-.12,z+.095],bronze);
  for(const s of [-1,1])m.quad([a[0],spring,s*(Z-.08)],[b[0],spring,s*(Z-.08)],[b[0],b[1],s*(Z-.08)],[a[0],a[1],s*(Z-.08)],white);
 }
 for(const z of [-10.5,0,10.5]){m.prism(0,6.5,z,.055,4.2,bronze,8,.055);m.prism(0,6.35,z,1.03,.15,bronze,16,1.03);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;m.prism(Math.cos(a)*.80,6.5,z+Math.sin(a)*.80,.10,.25,light,8,.07);}}
 return true;
}
export const mallLightFixtures=room=>room.mallScene?[...[-10.5,0,10.5].map(z=>({x:0,y:6.62,z,power:2.55})),...mallUnits.map(u=>({x:u.side*12.3,y:3.9,z:u.z,power:1.55}))]:[];
export function addMallExterior(m,s,signPixels,M){
 if(s.id!==MALL_SITE)return false;
 const {stone,white,dark,bronze,glass,light}=palette(M);
 const {x,z,w,depth:d,height:H}=s,X=w/2,Z=d/2;
 const B=(u,y,v,a,h,c,mat)=>m.box(x+u,y,z+v,a,h,c,mat);
 // Body inset enough for real relief, roof curved over the enclosed atrium.
 B(0,.01,0,w,.24,d,white);
 // Construct actual continuous shell perimeter and a genuinely empty main
 // doorway; no black panel or solid mass behind the central portal.
 B(0,.25,-Z+.24,w-.32,8.75,.12,stone);
 for(const side of [-1,1]){
  B(side*(X-.24),.25,0,.12,8.75,d-.32,stone);
  B(side*(X+1.48)/2,.25,Z-.24,X-1.48,8.75,.12,stone);
  B(side*1.52,.25,Z-1.35,.20,4.1,2.10,white);
 }
 B(0,4.35,Z-.24,2.96,4.65,.12,stone);
 B(0,4.30,Z-1.32,3.3,.16,2.25,white);
 B(0,4.26,Z-1.05,2.65,.055,.18,light);
 for(const side of [-1,1])for(let q=-14;q<=14;q+=5.6){
  const fw=side===1&&Math.abs(q)<3.5?2.16:3.7;
  B(q,1.1,side*(Z-.09),fw,5.5,.12,dark);
  B(q,1.35,side*(Z-.045),fw-.28,5.0,.055,glass);
  B(q,1.35,side*(Z-.015),.055,5.0,.025,bronze);
  B(q,6.6,side*(Z-.06),fw+.12,.22,.11,white);
  B(side*(X-.09),1.1,q,.12,5.5,3.7,dark);
  B(side*(X-.045),1.35,q,.055,5.0,3.42,glass);
  B(side*(X-.015),1.35,q,.025,5.0,.055,bronze);
 }
 for(const u of [-15,-9,-3,3,9,15])B(u,.25,Z-.22,.43,8.2,.43,white);
 B(0,8.55,Z-.18,w-.5,.37,.35,white);
 const eaves=9,N=16,A=t=>[X*Math.cos(t),eaves+(H-eaves)*Math.sin(t)];
 for(let i=0;i<N;i++){const a=A(i*Math.PI/N),b=A((i+1)*Math.PI/N);m.quad([x+a[0],a[1],z-Z],[x+b[0],b[1],z-Z],[x+b[0],b[1],z+Z],[x+a[0],a[1],z+Z],i>4&&i<11?glass:dark);
  for(const side of [-1,1])m.quad([x+a[0],eaves,z+side*Z],[x+b[0],eaves,z+side*Z],[x+b[0],b[1],z+side*Z],[x+a[0],a[1],z+side*Z],stone);}
 // Standard site doorway remains reachable before the solid border.
 for(const a of [-1,1])B(a*1.50,.24,Z-.20,.43,4.1,.38,bronze);
 B(0,4.4,Z-.19,4.0,.45,.34,white);
 mallGlyph(m,'HORIZONS',x,6.96,z+Z-.04,'z',1,signPixels,.16,light);
 B(0,.024,Z+2.25,w,.012,4.5,stone);B(0,.04,Z+2.4,2.3,.017,2.20,bronze);
 return true;
}


