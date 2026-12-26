// Grand Bibliothèque des civilisations — original neutral game-native volumes.
// Large separately loaded room; matching relocated street envelope, existing door handoff.
// All solid furnishings share exact coordinates with pedestrian & camera collision.
import {materialColor} from './city-luxury.mjs';
const M=materialColor;
const stone=M([.80,.73,.60],'limestone'),ivory=M([.94,.88,.77],'plaster'),trim=M([.62,.49,.30],'metal'),walnut=M([.37,.23,.15],'wood'),bevel=M([.54,.35,.21],'wood'),dark=M([.22,.16,.12],'wood'),brass=M([.77,.57,.27],'metal'),leather=M([.31,.43,.37],'wood'),paper=M([.90,.84,.70],'limestone'),glass=M([.70,.81,.82],'light'),light=M([1,.83,.50],'light');
const shelfColors=[[.34,.20,.16],[.27,.37,.31],[.67,.50,.29],[.43,.30,.42],[.25,.36,.48],[.64,.57,.42],[.37,.29,.21],[.44,.48,.33]];
const hash=(a,b,c)=>((Math.imul(a+23,73856093)^Math.imul(b+19,19349663)^Math.imul(c+7,83492791))>>>0)%997/997;
const fixture=(kind,x,z,w,d,h,extra={})=>Object.freeze({kind,x,z,w,d,h,...extra});
export const librarySize=Object.freeze({width:28,depth:34,height:12});
export const libraryColumns=Object.freeze([-15,-7,1,9].flatMap(z=>[-5,5].map(x=>fixture('library-column',x,z,.82,.82,8.35))));
export const libraryShelves=Object.freeze([-12,-5,2,9].flatMap((z,i)=>[-1,1].flatMap(side=>[
 fixture('library-stack',side*10.4,z,1.42,5.25,5.65,{seed:i*3+side+10,double:true}),
 fixture('library-stack',side*13.19,z,1.16,5.25,6.35,{seed:i*7+side+20,double:false,face:-side})
])));
export const libraryTables=Object.freeze([-11,-3,5].flatMap((z,i)=>[-1,1].map(side=>fixture('library-reading',side*7.15,z,2.3,3.2,1.35,{seed:i+side+7}))));
export const libraryLightRows=Object.freeze([-12,-4,4,12]);
export const libraryFixtures=Object.freeze([...libraryColumns,...libraryShelves,...libraryTables]);
export function libraryRoom(base){
 const {width,depth,height}=librarySize;
 const objects=base.objects.map((o,i)=>({...o,x:[-6.7,6.7,-8.6][i],z:[14.3,14.3,-16.3][i],w:[3.0,2.6,2.2][i],d:[1.65,1.35,1.25][i],h:[1.2,2.2,1.12][i],libraryRole:['editorial','reference','lectern'][i]}));
 return {...base,...librarySize,objects,fixtures:libraryFixtures,libraryScene:true,architecture:'library-nave',title:'Grande Bibliothèque des civilisations',role:'Bibliothécaire · Éditions',desk:'Bibliothèque et maison des éditions',
  entry:{x:0,z:14.7},exit:{x:0,z:16,label:'Rue'},terminal:{x:0,z:-12.25},
  portals:[{to:'wing',label:'Atelier des éditions',x:-12.4,z:14.7},{to:'upper',label:'Salon éditorial · étage 1',x:12.4,z:14.7}],
  stationLabels:['Table des éditions','Répertoire documentaire','Pupitre de lecture'],stationLocations:[{x:-3.9,z:14.3},{x:4.1,z:14.3},{x:-6.45,z:-16.3}]};
}
function xy(m,xa,ya,xb,yb,z,c){m.quad([xa,ya,z],[xb,ya,z],[xb,yb,z],[xa,yb,z],c);}
function xz(m,xa,za,xb,zb,y,c){m.quad([xa,y,za],[xa,y,zb],[xb,y,zb],[xb,y,za],c);}
function yz(m,ya,za,yb,zb,x,c){m.quad([x,ya,za],[x,yb,za],[x,yb,zb],[x,ya,zb],c);}
function shelf(m,o){
 const {x,z,w,d,h,seed,double,face}=o;
 m.box(x,0,z,w,.18,d,dark);m.box(x,.18,z,w*.94,.30,d*.97,walnut);
 m.box(x,.48,z,double?.14:w*.18,h-.72,d-.15,dark);
 for(const sign of [-1,1])m.box(x,.24,z+sign*(d/2-.08),w,h-.24,.16,walnut);
 for(let j=0;j<7;j++){
  const y=.53+j*(h-.97)/7,rise=(h-.97)/7;
  m.box(x,y,z,w,.082,d-.12,walnut);
  for(const s of [-1,1]){
   if(!double&&s!==face)continue;
   const bx=x+s*w*.29,deep=w*.33;
   let k=0,from=z-d/2+.24,end=z+d/2-.22;
   while(from+.10<end&&k<16){
    const u=hash(k,j,seed+s*11),bw=Math.min(.24+u*.20,end-from),bh=rise*(.57+hash(k+9,j,seed)*.28);
    if(bw<.08)break;
    const c=M(shelfColors[Math.floor(hash(k,j+9,seed+s)*shelfColors.length)],'wood');
    m.box(bx,y+.082,from+bw/2,deep,bh,bw-.018,c);
    // Quiet gilded spine band, not text, actual neutral volumes.
    if(k%3===0){const edge=bx+s*(deep/2+.002);yz(m,y+.15,from+.035,y+.173,from+bw-.035,edge,brass);}
    from+=bw;k++;
   }
  }
 }
 m.box(x,h-.16,z,w,.16,d,bevel);
}
function column(m,o){
 const {x,z,w,d,h}=o;
 m.box(x,0,z,w,.20,d,stone);m.box(x,.20,z,.74,.18,.74,ivory);
 m.prism(x,.38,z,.31,h-.9,stone,10,.30);
 m.box(x,h-.52,z,.70,.19,.70,ivory);m.box(x,h-.33,z,w,.28,d,stone);
}
function bookOnTable(m,x,z,y,w=.45,d=.31){
 m.box(x,y,z,w,.063,d,dark);m.box(x,y+.063,z,w*.93,.055,d*.91,paper);
 m.box(x,y+.118,z,w,.025,d,bevel);
 m.box(x,y+.144,z,.018,.009,d*.90,brass);
}
function table(m,o){
 const {x,z,w,d}=o;
 // All chair and table parts are inside the same collision footprint.
 m.box(x,.75,z,w*.77,.095,d*.86,walnut);
 for(const dx of [-1,1])for(const dz of [-1,1])m.box(x+dx*w*.29,0,z+dz*d*.34,.12,.75,.12,bevel);
 for(const dz of [-1,1]){
  const cz=z+dz*d*.37;
  m.box(x,.42,cz,.62,.11,.48,leather);
  m.box(x,.52,cz+dz*.23,.65,.49,.09,walnut);
  for(const dx of [-.22,.22])m.box(x+dx,0,cz,.09,.43,.10,walnut);
  bookOnTable(m,x-.30,z+dz*.57,.845,.39,.28);
 }
 m.box(x+.26,.845,z,.22,.025,.22,brass);m.prism(x+.26,.87,z,.055,.37,brass,8,.045);m.prism(x+.26,1.19,z,.25,.13,light,10,.12);
}
export function addLibraryObject(m,o){
 if(!o?.libraryRole)return false;
 const {x,z,w,d,h}=o;
 if(o.libraryRole==='reference'){shelf(m,{...o,w,d,h,seed:87,double:false,face:-1});return true;}
 m.box(x,0,z,w*.78,.15,d*.79,dark);
 m.box(x,.15,z,w*.69,.71,d*.70,walnut);
 m.box(x,.86,z,w,.16,d,bevel);
 if(o.libraryRole==='editorial'){for(const dx of [-.78,0,.78])bookOnTable(m,x+dx,z,1.02,.52,.38);}
 else {m.box(x,1.02,z,w*.78,.055,d*.76,paper);m.box(x,1.075,z,.025,.025,d*.65,brass);}
 return true;
}
export function addLibraryFixture(m,o){if(o.kind==='library-stack')shelf(m,o);else if(o.kind==='library-column')column(m,o);else if(o.kind==='library-reading')table(m,o);else return false;return true;}
export function addLibraryArchitecture(m,room){
 if(!room.libraryScene)return false;
 const w=room.width,d=room.depth,H=room.height,X=w/2,Z=d/2;
 m.box(0,-.17,0,w,.17,d,stone);
 // Large honed limestone floor; central contrasting marble ribbon and 2mm seams.
 for(let z=-Z;z<Z;z+=2)for(let x=-X;x<X;x+=2){
  const tone=.95+hash(x,z,7)*.07,c=M([.67*tone,.62*tone,.53*tone],'marble');
  xz(m,x+.009,z+.009,x+1.991,z+1.991,.002,c);
 }
 for(const s of [-1,1])xz(m,s*3.1-.05,-Z+.12,s*3.1+.05,Z-.12,.006,brass);
 m.box(0,0,-Z+.09,w,8.35,.18,stone);
 for(const side of [-1,1]){
  m.box(side*(X-.09),0,0,.18,8.35,d,stone);
  m.box(side*(X-.19),.08,0,.17,.28,d,walnut);
  m.box(side*(X-.16),6.63,0,.19,.18,d,ivory);
  for(let z=-15;z<=15;z+=6){
   // Clerestory glazed inset, stone surrounds; does not claim realtime transparency.
   yz(m,6.95,z-1.42,8.06,z+1.42,side*(X-.19),glass);
   for(const a of [-1.4,0,1.4])m.box(side*(X-.23),6.91,z+a,.11,1.20,.07,brass);
   m.box(side*(X-.25),6.86,z,.20,.10,2.88,ivory);m.box(side*(X-.25),8.09,z,.20,.10,2.88,ivory);
  }
 }
 for(const x of [-9,-3,3,9]){m.box(x,0,-Z+.24,.38,8,.30,ivory);m.box(x,7.88,-Z+.30,.56,.27,.39,stone);}
 m.box(0,7.96,-Z+.22,w,.35,.30,ivory);
 for(const o of room.fixtures)addLibraryFixture(m,o);
 return true;
}
// Real closed high barrel ceiling and front door openings. Separate buffer
// is used only when the camera is inside, not when inspecting/overhead.
export function addLibraryVault(m,room){
 if(!room.libraryScene)return false;
 const X=room.width/2,Z=room.depth/2,spring=8.35,rise=3.45,N=20,sections=7;
 const A=t=>[X*Math.cos(t),spring+rise*Math.sin(t)];
 for(let i=0;i<N;i++){
  const a=A(i*Math.PI/N),b=A((i+1)*Math.PI/N);
  for(let j=0;j<sections;j++){
   const z=-Z+j*2*Z/sections,e=-Z+(j+1)*2*Z/sections;
   m.quad([a[0],a[1],z],[a[0],a[1],e],[b[0],b[1],e],[b[0],b[1],z],ivory);
   if(j===0||j===sections-1){const front=j===0?-Z+.08:Z-.08;m.quad([a[0],spring,front],[b[0],spring,front],[b[0],b[1],front],[a[0],a[1],front],stone);}
  }
  for(const z of [-15,-7,1,9,16]){
   const y=a[1]-.12,yb=b[1]-.12;
   m.quad([a[0],y,z-.11],[b[0],yb,z-.11],[b[0],yb,z+.11],[a[0],y,z+.11],stone);
  }
 }
 // Exact doorway centers/widths, front stone never blocks the live leaves.
 const doors=[room.exit,...room.portals].map(p=>p.x).sort((a,b)=>a-b);
 let cursor=-X;for(const x of doors){const left=x-1.40,right=x+1.40;if(left>cursor)xy(m,cursor,0,left,spring,Z-.08,stone);xy(m,left,3.39,right,spring,Z-.08,stone);cursor=right;}
 if(cursor<X)xy(m,cursor,0,X,spring,Z-.08,stone);
 for(const z of libraryLightRows){
  const y=5.8;
  m.prism(0,y+.42,z,.055,11.4-(y+.42),brass,8,.05);
  m.prism(0,y,z,1.05,.16,brass,16,1.05);
  for(let i=0;i<8;i++){const t=i*Math.PI/4,x=Math.cos(t)*.77,dz=Math.sin(t)*.77;
   m.prism(x,y+.16,z+dz,.10,.26,light,8,.075);}
 }
 return true;
}
export function libraryLightFixtures(room){return room.libraryScene?[...libraryLightRows.map(z=>({x:0,y:5.95,z,power:2.55,kind:'chandelier'})),...libraryTables.map(t=>({x:t.x+.26,y:1.28,z:t.z,power:1.03,kind:'reading-lamp'}))]:[];}
// Source-original exterior, built to the actual relocated footprint and
// height. Main mass/eaves and shallow barrel roof agree with interior hall.
export function addLibraryExterior(m,b){
 if(b.id!=='editions')return false;
 const {x,z,w,depth:d,height:H}=b,X=w/2,Z=d/2,eaves=9.0;
 const B=(dx,y,dz,a,h,c,mat)=>m.box(x+dx,y,z+dz,a,h,c,mat);
 // Solid limestone shell in the footprint. Door frame remains the city's
 // canonical physical entrance assembly in front of this façade.
 B(0,0,0,w-.24,eaves,d-.24,stone);
 B(0,.01,0,w,.32,d,ivory);
 B(0,eaves-.35,0,w,.27,d,ivory);
 const N=20,A=t=>[X*Math.cos(t),eaves+(H-eaves)*Math.sin(t)];
 for(let i=0;i<N;i++){
  const a=A(i*Math.PI/N),q=A((i+1)*Math.PI/N);
  m.quad([x+a[0],a[1],z-Z],[x+q[0],q[1],z-Z],[x+q[0],q[1],z+Z],[x+a[0],a[1],z+Z],M([.29,.40,.39],'metal'));
  for(const s of [-1,1])m.quad([x+a[0],eaves,z+s*Z],[x+q[0],eaves,z+s*Z],[x+q[0],q[1],z+s*Z],[x+a[0],a[1],z+s*Z],stone);
  if(i%2===0)m.quad([x+a[0],Math.min(H,a[1]+.018),z-Z],[x+a[0],Math.min(H,a[1]+.018),z+Z],[x+a[0]-.028,Math.min(H,a[1]+.018),z+Z],[x+a[0]-.028,Math.min(H,a[1]+.018),z-Z],brass);
 }
 // Recessed-looking bays use strictly inset axes, not a flying façade.
 for(const side of [-1,1])for(let dz=-15;dz<=15;dz+=6){
  const px=side*(X-.07);
  B(px,1.05,dz,.11,4.90,2.1,dark);
  B(side*(X-.045),1.25,dz,.055,4.45,1.83,M([.31,.48,.52],'glass'));
  for(const a of [-.57,0,.57])B(side*(X-.025),1.25,dz+a,.04,4.45,.045,brass);
  B(side*(X-.09),3.49,dz,.10,.08,2.1,brass);
  B(side*(X-.20),6.12,dz,.38,.20,2.43,ivory);
  B(side*(X-.16),7.03,dz,.24,1.23,2.15,M([.52,.68,.69],'glass'));
 }
 for(let dx=-12;dx<=12;dx+=4){
  if(dx===0)continue;
  for(const s of [-1,1]){
   B(dx,1.15,s*(Z-.06),2.36,5.25,.10,dark);
   B(dx,1.34,s*(Z-.035),2.1,4.88,.055,M([.33,.47,.50],'glass'));
   for(const a of [-.67,0,.67])B(dx+a,1.34,s*(Z-.025),.055,4.88,.04,brass);
   B(dx,3.8,s*(Z-.025),2.1,.07,.04,brass);
  }
 }
 for(const dx of [-13,-9,-5,5,9,13]){
  B(dx,0,Z-.23,.68,.34,.45,ivory);B(dx,.34,Z-.23,.47,7.36,.45,stone);
  B(dx,7.70,Z-.23,.74,.34,.45,ivory);
 }
 B(0,8.06,Z-.23,w-.6,.38,.45,ivory);
 // Tall central arched surround with the standard city portal aligned to door.
 B(0,.36,Z-.095,3.20,4.60,.14,dark);
 for(const side of [-1,1])B(side*1.72,.1,Z-.23,.52,5.55,.44,stone);
 B(0,5.66,Z-.22,4.0,.38,.44,ivory);
 B(0,6.38,Z-.08,3.14,.42,.12,brass);
 return true;
}
