// Original render-only museum hall millwork; existing works/assets unchanged.
// All pedestal layers stay within authored object collision dimensions.
import {materialColor} from './city-luxury.mjs';
import {appendCityAsset,cityAssetForKind,cityAssetScale} from './city-assets.mjs';
const stone=materialColor([.83,.78,.69],'limestone'),matte=materialColor([.72,.69,.62],'marble');
const foot=materialColor([.32,.30,.27],'stone'),oak=materialColor([.38,.26,.17],'wood'),bronze=materialColor([.59,.43,.26],'metal');
const frost=materialColor([.48,.55,.53],'glass'),linen=materialColor([.76,.74,.68],'limestone'),ink=materialColor([.24,.25,.23],'stone');
export function museumPremiumHall(room,b){return b?.id==='museum'&&room?.zone==='hall'&&room.architecture==='museum-corridor';}
function beveledBlock(m,x,y,z,w,h,d,c,bevel=.055){
 const a=w/2,b=d/2,r=Math.min(bevel,a*.25,b*.25);
 const ring=[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]];
 const p=(u,v,Y)=>[x+u,Y,z+v],lo=ring.map(([u,v])=>p(u,v,y)),hi=ring.map(([u,v])=>p(u,v,y+h));
 // Correct winding for WebGL's existing face normal calculation.
 for(let i=0;i<8;i++){const j=(i+1)%8;m.quad(lo[i],hi[i],hi[j],lo[j],c);}
 for(let i=1;i<7;i++)m.tri(hi[0],hi[i+1],hi[i],c);
}
export function addMuseumPremiumObject(m,o,room,b){
 if(!museumPremiumHall(room,b)||!['vitrine','sculpture','panel'].includes(o?.kind))return false;
 const {x,z,w,h,d,kind}=o;
 const box=(y,W,H,D,c,dx=0,dz=0)=>m.box(x+dx,y,z+dz,W,H,D,c);
 if(kind==='panel'){
  // Freestanding bronze-supported display in the exact existing footprint.
  box(0,w*.82,.095,d*.86,foot);
  for(const s of [-1,1]){box(.095,.075,h-.12,.11,bronze,s*w*.37,-d*.20);box(.10,.18,.055,d*.72,oak,s*w*.37);}
  box(h*.34,w,h*.66,.14,oak);
  box(h*.39,w*.89,h*.55,.042,linen,0,.084);
  // Same abstract graphic lines as existing display; no invented text/art.
  for(let k=0;k<4;k++)box(h*.47+k*h*.105,w*(.25+k*.09),.025,.018,ink,-w*.12,.111);
  box(h*.36,w*.93,.028,.045,bronze,0,.098);
  return true;
 }
 // Limestone plinth, brushed bronze bedding and layered stone top.
 const chamfer=Math.min(.07,w*.05,d*.05),step=Math.min(.10,h*.14),topY=h-.12;
 beveledBlock(m,x,0,z,w*.98,.045,d*.98,foot,chamfer);
 beveledBlock(m,x,.045,z,w,step,d,stone,chamfer);
 beveledBlock(m,x,.045+step,z,w*.91,topY-.045-step,d*.91,kind==='vitrine'?oak:stone,chamfer);
 // Thin classical skirting/reveal, not a featureless violet cube.
 beveledBlock(m,x,topY,z,w*.96,.035,d*.96,bronze,chamfer);
 beveledBlock(m,x,topY+.035,z,w*.98,h+.08-topY-.035,d*.98,matte,chamfer);
 appendCityAsset(m,cityAssetForKind(kind),x,h+.08,z,cityAssetScale(o));
 if(kind==='vitrine'){
  // Open, brass-corner case: no opaque pretend glass pane or obscured sculpture.
  const posts=h+.08,L=h+1.15-posts;
  for(const sx of [-1,1])for(const sz of [-1,1])box(posts,.034,L,.034,bronze,sx*w*.44,sz*d*.42);
  for(const sz of [-1,1])box(h+1.115,w*.90,.035,.034,bronze,0,sz*d*.42);
  for(const sx of [-1,1])box(h+1.115,.034,.035,d*.86,bronze,sx*w*.44);
 }
 return true;
}
export function addMuseumPremiumTerminal(m,room,b){
 if(!museumPremiumHall(room,b))return false;
 const z=room.terminal.z-1.6;
 // Preserve board centre, projected DOM terminal size and collision strip.
 // In cinema with no DOM, closed frosted mineral glass is physically legible
 // rather than a black rectangular hole; no new content/transactions implied.
 m.box(0,1.00,z-.12,5.6,2.85,.22,oak);
 m.box(0,1.05,z+.002,5.4,2.75,.012,frost);
 for(const x of [-2.72,2.72]){m.box(x,.02,z-.10,.14,3.83,.23,bronze);m.box(x,.02,z-.12,.27,.11,.25,foot);}
 for(const y of [1.00,3.80])m.box(0,y,z,5.6,.055,.12,bronze);
 // The faint lower rail and divisions resemble glazing/millwork, never text.
 for(const x of [-1.80,0,1.80])m.box(x,1.07,z+.017,.018,2.70,.015,bronze);
 m.box(0,1.12,z+.018,5.35,.028,.015,stone);
 return true;
}
export function addMuseumPremiumFloorMarkers(m,room,b){
 if(!museumPremiumHall(room,b))return false;
 // Exact original guide target centers; reserve the interaction cue while
 // avoiding a featureless glowing white floor rectangle in film.
 for(const q of [{z:room.entry.z,w:2.6,d:1.4},{z:room.terminal.z,w:2.4,d:2.4}]){
  for(const x of [-q.w/2,q.w/2])m.box(x,.035,q.z,.032,.008,q.d,bronze);
  for(const z of [q.z-q.d/2,q.z+q.d/2])m.box(0,.035,z,q.w,.008,.032,bronze);
 }
 return true;
}
