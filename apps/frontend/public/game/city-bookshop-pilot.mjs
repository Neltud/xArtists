// Original contemporary fictional editorial merchandising. No real product/brand,
// price, inventory, supplier, purchase, payment, sale, entitlement or XP.
export const BOOKSHOP_ID='book-hall';
export const BOOKSHOP_CONCEPTS=Object.freeze([
 Object.freeze({name:'ATLAS',kind:'bookshop-atlas',label:'ATLAS',x:-2.7,z:.10}),
 Object.freeze({name:'MEMO',kind:'bookshop-memo',label:'MEMO',x:3.8,z:-2.75}),
 Object.freeze({name:'FORMA',kind:'bookshop-forma',label:'FORMA',x:3.8,z:1.55})
]);
// New individually measured rear shelving and compact side service terminal.
export const BOOKSHOP_REAR_FIXTURES=Object.freeze([-3.6,.1].map(x=>Object.freeze({kind:'premium-rear-library',x,z:-5.15,w:3.2,d:.9,h:3.4,side:0})));
export const BOOKSHOP_FOREGROUND_FIXTURES=Object.freeze([
 Object.freeze({kind:'premium-lounge-chair',x:-2.35,z:2.65,w:1,d:1,h:1.05,side:0}),
 Object.freeze({kind:'premium-potted-plant',x:-1.75,z:-1.7,w:.85,d:.85,h:1.75,side:0})
]);
export const BOOKSHOP_WALL_SCREEN=Object.freeze({mount:Object.freeze({x:6.82,z:0}),face:Object.freeze({x:6.575,z:0}),stand:Object.freeze({x:5.325,z:0}),tangent:Object.freeze([0,1]),normal:Object.freeze([-1,0]),width:2.2,height:1.1,low:1.0,top:2.1,kind:'new-return'});
export const bookshopRole=room=>room?.retail===true&&room.retailShopId===BOOKSHOP_ID;
export function bookshopRoom(room){
 const objects=BOOKSHOP_CONCEPTS.map(p=>({kind:p.kind,x:p.x,z:p.z,w:1.15,d:.92,h:1.82}));
 const stationLocations=objects.map(o=>({x:o.x-Math.sign(o.x)*1.45,z:o.z}));
 return {...room,retailShopId:BOOKSHOP_ID,objects,stationLocations,stationLabels:BOOKSHOP_CONCEPTS.map(p=>p.label),fixtures:[...(room.fixtures||[]),...BOOKSHOP_REAR_FIXTURES,...BOOKSHOP_FOREGROUND_FIXTURES],wallScreen:BOOKSHOP_WALL_SCREEN,terminal:BOOKSHOP_WALL_SCREEN.stand};
}
export const newBookshopState=()=>Object.freeze({order:Object.freeze([]),solved:false});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function bookshopSelection(room,p,station,state,blocked){
 if(!bookshopRole(room)||!validPoint(p)||typeof blocked!=='function')return null;
 const i=BOOKSHOP_CONCEPTS.findIndex((q,i)=>station?.id===BOOKSHOP_ID+':'+i&&room.objects?.[i]?.kind===q.kind),at=room.stationLocations?.[i];
 if(i<0||!validPoint(at)||dist(p,at)>1.35||blocked(p.x,p.z,.12))return null;
 const n=Math.max(1,Math.ceil(dist(p,at)/.15));
 for(let k=0;k<=n;k++){const t=k/n;if(blocked(p.x+(at.x-p.x)*t,p.z+(at.z-p.z)*t,.12))return null;}
 let order=Array.isArray(state?.order)&&state.order.length<=3&&state.order.every((x,j)=>x===j)?state.order.slice():[];
 if(order.length===3&&state.solved===true)return {state,feedback:'complete'};
 if(order.length===3)order=[];
 const correct=i===order.length;
 if(correct)order.push(i);else order=i===0?[0]:[];
 const solved=order.length===3;
 return {state:Object.freeze({order:Object.freeze(order),solved}),feedback:solved?'complete':correct?'accepted':'retry'};
}
const localeIds=['fr','en','es','de','ru','uk','zh','ar'];
const copy={
 accepted:['Association correcte','Correct association','Asociación correcta','Richtige Zuordnung','Верное соответствие','Правильна відповідність','匹配正确','مطابقة صحيحة'],
 retry:['Reprends l’ordre du panneau','Follow the sign order again','Sigue de nuevo el orden del cartel','Reihenfolge am Schild erneut beachten','Повтори порядок на табличке','Повтори порядок на табличці','请按标牌顺序重试','كرر الترتيب على اللوحة'],
 complete:['Parcours éditorial complété · Démonstration locale','Editorial trail complete · Local demo','Recorrido editorial completo · Demostración local','Redaktionspfad abgeschlossen · Lokale Demo','Редакционный маршрут завершён · Локальная демо','Редакційний маршрут завершено · Локальна демо','编辑流程完成 · 本地演示','اكتمل المسار التحريري · عرض محلي'],
 'bookshop-atlas':['Album d’art fictif : observe le monde avant de créer. Aucune vente.','Fictional art album: observe the world before making art. Not for sale.','Álbum de arte ficticio: observa el mundo antes de crear. No se vende.','Fiktiver Kunstband: erst die Welt beobachten. Nicht käuflich.','Вымышленный альбом: наблюдай мир перед творчеством. Не продаётся.','Вигаданий альбом: спостерігай світ перед творчістю. Не продається.','虚构艺术画册：先观察世界。非卖品。','ألبوم فني خيالي: راقب العالم أولاً. غير معروض للبيع.'],
 'bookshop-memo':['Carnet d’atelier fictif : compose ton idée après l’observation. Aucune vente.','Fictional sketchbook: compose your idea after observing. Not for sale.','Cuaderno ficticio: compón tu idea tras observar. No se vende.','Fiktives Skizzenbuch: nach dem Beobachten gestalten. Nicht käuflich.','Вымышленный блокнот: создай замысел после наблюдения. Не продаётся.','Вигаданий блокнот: створи задум після спостереження. Не продається.','虚构创作手册：观察后构思。非卖品。','دفتر خيالي: صغ فكرتك بعد الملاحظة. غير معروض للبيع.'],
 'bookshop-forma':['Tirage d’atelier fictif : présente une création après l’avoir composée. Aucune vente.','Fictional art print: present a work after composing it. Not for sale.','Lámina ficticia: presenta tu creación tras componerla. No se vende.','Fiktiver Kunstdruck: nach dem Gestalten präsentieren. Nicht käuflich.','Вымышленный отпечаток: представь созданную работу. Не продаётся.','Вигаданий відбиток: представ створений твір. Не продається.','虚构艺术印刷品：构思后展示。非卖品。','طبعة فنية خيالية: اعرض العمل بعد تأليفه. غير معروضة للبيع.']
};
const loc=(key,lang)=>copy[key]?.[Math.max(0,localeIds.indexOf(lang))]||null;
export const bookshopDescription=(kind,lang='fr')=>BOOKSHOP_CONCEPTS.some(p=>p.kind===kind)?loc(kind,lang):null;
export function bookshopFeedback(result,lang='fr'){return loc(result?.feedback,lang)+' · '+result.state.order.length+'/3';}
// Pixel nameplates use the existing original glyph helper and no external logos.
function word(m,text,x,y,z,width,M,signPixels,limit=.09){
 const g=signPixels(text),unit=Math.min(limit,width/g.width),c=M([.94,.76,.44],'light');
 for(const [col,row] of g.pixels){const px=x+(col-(g.width-1)/2)*unit,py=y+(2-row)*unit,r=unit*.41;
  m.quad([px-r,py-r,z],[px+r,py-r,z],[px+r,py+r,z],[px-r,py+r,z],c);}
}
export function appendBookshopObject(m,o,room,M,signPixels){
 if(!bookshopRole(room)||!BOOKSHOP_CONCEPTS.some(p=>p.kind===o.kind))return false;
 const {x,z,kind,w,d}=o,wood=M([.31,.17,.10],'wood'),stone=M([.74,.68,.56],'limestone'),bronze=M([.76,.50,.23],'metal'),ink=M([.13,.14,.23],'plaster'),ivory=M([.90,.84,.68],'plaster');
 const B=(dx,y,dz,W,H,D,c)=>m.box(x+dx,y,z+dz,W,H,D,c);
 for(const a of [-1,1])for(const b of [-1,1])B(a*.38,0,b*.30,.055,.86,.055,bronze);
 B(0,.82,0,w,.08,d,stone);
 // A low fascia below the tabletop keeps the real product silhouette unobstructed.
 B(0,.54,d/2-.055,w*.91,.24,.055,wood);
 const product=BOOKSHOP_CONCEPTS.find(p=>p.kind===kind);
 if(kind==='bookshop-atlas'){
  // Open book: physical spine and layered pages; original abstract cartographic pattern.
  B(0,.91,-.06,.82,.055,.58,bronze);
  // Raised rear supports and two sloped page planes, all original geometry.
  B(0,.96,-.27,.74,.28,.10,wood);B(0,.96,.20,.74,.035,.08,wood);
  const plane=(u,v)=>[x+u,1.03+(.21-v)*.58,z+v];
  for(const [a,b] of [[-.40,-.022],[.022,.40]]){
   m.quad(plane(a,.21),plane(b,.21),plane(b,-.29),plane(a,-.29),ivory);
   for(let n=0;n<5;n++){const v=-.23+n*.083,c=M(n%2?[.29,.40,.42]:[.42,.51,.28],'plaster'),u=a+.05;
    const P=(u,v)=>{const q=plane(u,v);q[1]+=.008;return q};
    m.quad(P(u,v),P(b-.04-n*.017,v),P(b-.04-n*.017,v+.023),P(u,v+.023),c);}
  }
  m.quad(plane(-.021,.21),plane(.021,.21),plane(.021,-.29),plane(-.021,-.29),ink);
  for(const a of [-1,1])B(a*.39,.96,.20,.023,.04,.045,bronze);
 }else if(kind==='bookshop-memo'){
  // Notebook with pages, soft cover, visible binding and a pencil.
   B(-.07,.91,-.16,.68,.67,.11,ink);B(-.07,.94,-.099,.63,.61,.018,ivory);B(-.07,.945,-.084,.59,.59,.025,M([.20,.38,.32],'plaster'));
  for(let n=0;n<6;n++)B(-.37,.99+n*.087,-.048,.036,.023,.05,bronze);
  B(-.07,1.14,-.066,.36,.041,.009,bronze);B(-.07,1.48,-.065,.24,.020,.008,ivory);
  B(.32,.91,.10,.025,.028,.42,bronze);B(-.07,.91,.06,.70,.05,.38,wood);
 }else{
  // Framed contemporary abstract print, all original geometry, no claimed artwork.
  B(0,.91,-.14,.84,.83,.09,wood);B(0,.95,-.083,.75,.75,.018,ivory);
  B(-.18,1.06,-.070,.18,.50,.009,M([.32,.37,.52],'plaster'));
  B(.14,1.30,-.070,.34,.19,.009,M([.54,.26,.17],'plaster'));
  B(.035,1.02,-.070,.23,.17,.009,M([.28,.45,.37],'plaster'));
  for(const a of [-1,1])B(a*.398,.925,-.068,.022,.79,.015,bronze);
  B(0,1.714,-.070,.76,.018,.014,bronze);B(0,.93,-.068,.76,.018,.014,bronze);
  B(0,.91,-.23,.78,.04,.44,bronze);
 }
 word(m,product.name,x,.66,z+d/2-.025,w*.76,M,signPixels);
 return true;
}
export function addBookshopClue(m,room,M,signPixels){
 if(!bookshopRole(room))return false;
 // Wall-mounted clue: left-to-right association, directional chevrons, no quiz dialog.
 const z=-room.depth/2+.145,y=room.height-.68;
 m.box(0,y-.34,z,8.25,.64,.07,M([.16,.11,.08],'wood'));
 for(let i=0;i<3;i++)word(m,BOOKSHOP_CONCEPTS[i].name,(i-1)*2.65,y,z+.042,1.95,M,signPixels,.112);
 word(m,'DEMO',0,y+.275,z+.043,.76,M,signPixels);
 const c=M([.94,.76,.44],'light');
 for(const x of [-1.325,1.325])m.quad([x-.14,y+.11,z+.05],[x+.14,y,z+.05],[x-.14,y-.11,z+.05],[x-.07,y,z+.05],c);
 // Shelf fascias and miniature original book motifs remain inside each fixture.
 for(const f of room.fixtures||[]){
  const front=f.x-f.side*f.w*.46;
  for(let n=0;n<3;n++)m.box(front,.30+n*.60,f.z,.025,.025,f.d*.86,M([.68,.47,.23],'metal'));
  for(const zOff of [-.56,0,.56])m.box(front,2.52,f.z+zOff,.035,.055,.28,M([.94,.76,.44],'light'));
 }
 return true;
}
export function addBookshopWindow(m,site,dx,y,z,glow,M){
 if(site?.id!==BOOKSHOP_ID)return false;
 const x=site.x+dx,ivory=M([.88,.82,.66],'plaster'),bronze=M([.76,.50,.23],'metal'),ink=M([.16,.23,.30],'plaster');
 for(const [i,colour] of [[0,[.28,.44,.37]],[1,[.58,.29,.19]],[2,[.34,.27,.46]]]){
  const off=(i-1)*.14,h=.32+(i%2)*.10;
  m.box(x+off,y,z,.125,h,.28,M(colour,'plaster'));
  m.box(x+off,y+.035,z+.145,.10,.024,.012,i%2?ivory:bronze);
 }
 m.box(x,y-.025,z,.51,.025,.53,ink);
 return true;
}
const forecourtCache=new WeakMap(),emptyForecourt=Object.freeze([]);
export function bookshopForecourt(site){
 if(site?.id!==BOOKSHOP_ID)return emptyForecourt;
 if(!forecourtCache.has(site)){const front=site.z+site.depth/2;forecourtCache.set(site,Object.freeze([-1,1].map(s=>Object.freeze({x:site.x+s*4.45,z:front+2.95,w:1.85,d:.66,h:.82}))));}
 return forecourtCache.get(site);
}
export function bookshopForecourtBlocked(site,x,z,r=.65){
 return bookshopForecourt(site).some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
}
export function addBookshopForecourt(m,site,M){
 if(site?.id!==BOOKSHOP_ID)return false;
 const front=site.z+site.depth/2,bronze=M([.64,.42,.18],'metal'),wood=M([.35,.20,.12],'wood'),stone=M([.60,.55,.44],'limestone'),light=M([.90,.72,.44],'light');
 // Flush public forecourt: no impassable riser, preserve central entrance.
 m.box(site.x,.041,front+2.25,site.w-.24,.008,4.35,stone);
 for(let i=0;i<7;i++)m.box(site.x,.051,front+.4+i*.52,.12,.005,.23,light);
 for(const b of bookshopForecourt(site)){
  for(const side of [-1,1])m.box(b.x+side*.68,.052,b.z,.12,.43,.47,bronze);
  for(let i=0;i<4;i++)m.box(b.x,.48,b.z+(i-1.5)*.15,b.w,.075,.126,wood);
  for(let i=0;i<3;i++)m.box(b.x,.565+i*.079,b.z-.29,b.w,.064,.055,wood);
  for(const side of [-1,1])m.box(b.x+side*.68,.565,b.z-.29,.055,.255,.060,bronze);
 }
 return true;
}
