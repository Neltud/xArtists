// Original low-poly museum interiors. Rendered panels and route bounds are local.
const stone=[.62,.55,.49],top=[.76,.66,.54],base=[.23,.18,.19];
const jamb=[.43,.31,.23],brass=[.91,.73,.47],door=[.32,.22,.20];
const doorWide=2.24,doorHigh=3.12;

function buildSide(m,room,side,portals){
 const x=side*room.width/2,start=-room.depth/2,end=room.depth/2;
 let cursor=start;
 const strip=(a,b)=>{if(b-a>.01){
  const z=(a+b)/2,d=b-a;
  m.box(x,0,z,.24,room.height,d,stone);
  m.box(x-side*.15,.06,z,.14,.24,d,base);
  m.box(x-side*.13,2.1,z,.05,.05,d,top);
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
  m.box(x-side*.19,doorHigh+.16,p.z,.13,.23,.62,brass);
  cursor=b;
 }
 strip(cursor,end);
 for(const z of [-8.35,.35,9.1]){
  m.box(x-side*.24,0,z,.48,room.height,.34,top);
  m.box(x-side*.38,room.height-.36,z,.75,.22,.62,brass);
  m.box(x-side*.36,room.height-1.06,z,.43,.075,.48,[1,.87,.61]);
 }
}
export function addMuseumArchitecture(m,room){
 if(!room.architecture)return;
 if(room.architecture==='museum-gallery'){
  for(const side of [-1,1]){
   const x=side*room.width/2;
   m.box(x,.55,0,.2,room.height-.55,room.depth,stone);
   m.box(x-side*.16,.07,0,.09,.16,room.depth,base);
   for(const z of [-room.depth/2+3,0,room.depth/2-3]){
    m.box(x-side*.14,0,z,.19,room.height-.2,.24,top);
    m.box(x-side*.26,room.height-.78,z,.42,.09,.55,brass);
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
 }
 m.box(0,3.35,front,3.8,.24,.42,brass);
 m.box(0,.035,11.05,3.05,.05,2.45,brass);
 for(const z of [-8.35,.35,9.1]){
  m.box(0,room.height-.25,z,room.width,.18,.34,top);
  m.box(0,room.height-.28,z+.13,room.width-.7,.04,.05,[.94,.76,.53]);
 }
 // Runner and subtle inlaid edges provide an orientation cue even without signs.
 m.box(0,.014,0,2.75,.019,room.depth-.65,[.34,.24,.26]);
 for(const x of [-1.4,1.4])m.box(x,.035,0,.03,.012,room.depth-.75,brass);
}
