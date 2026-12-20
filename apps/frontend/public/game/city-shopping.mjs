// Four original walk-in cultural stores. Canonical services are not duplicated.
const rows=[
 ['book-hall','editions','Librairie Horizon','BOOKS',-115,68,14,12,5.2,[.68,.46,.26]],
 ['design-hall','gallery-builder','Design Lab 2056','DESIGN',-60,72,16,14,5.6,[.28,.72,.82]],
 ['travel-hall','tours','Horizon Voyages','TRAVEL',60,68,14,12,5.0,[.28,.66,.72]],
 ['stage-hall','venues','Forum des spectacles','STAGE',128,67,16,14,5.8,[.64,.42,.80]]
];
export const shoppingSites=Object.freeze(rows.map(([id,service,name,signText,x,z,w,depth,height,color])=>Object.freeze({
 id,service,name,signText,x,z,w,depth,height,color:Object.freeze(color),
 door:Object.freeze({x,z:z+depth/2+2.4})
})));
export function shoppingBlocked(x,z,r=.65){
 return shoppingSites.some(s=>Math.abs(x-s.x)<s.w/2+r&&Math.abs(z-s.z)<s.depth/2+r);
}
export function nearbyShopping(p){
 if(!p||![p.x,p.z].every(Number.isFinite))return null;
 return shoppingSites.find(s=>Math.abs(p.x-s.x)<=1.25&&p.z>=s.z+s.depth/2+.64&&p.z<=s.door.z+1.5)||null;
}
// A walk towards the actual doorway enters before the solid collision boundary.
// Side approaches, vehicles and walking away never trigger the transition.
export function shoppingEntry(from,to){
 if(!from||!to||![from.x,from.z,to.x,to.z].every(Number.isFinite))return null;
 return shoppingSites.find(s=>{
  const threshold=s.z+s.depth/2+.92;
  return from.z>threshold&&to.z<=threshold&&Math.abs(from.x-s.x)<=1.05&&Math.abs(to.x-s.x)<=1.05;
 })||null;
}
export function shoppingRoom(site,base){
 const width=site.w-.36,depth=site.depth-.36,height=site.height-.35;
 // Use canonical service furniture and labels, but an independent, single-floor plan.
 const side=width/2-2.0;
 const objects=base.objects.map((o,i)=>({...o,x:i===0?-side:side,z:i===2?-depth/2+.95:1.0,
  w:Math.min(o.w,2.1),d:Math.min(o.d,1.35),h:Math.min(o.h,2.2)}));
 return {...base,width,depth,height,objects,retail:true,zone:'hall',floor:0,title:site.name,role:'Boutique culturelle',
  desk:'Terminal · '+site.name,quest:null,portals:[],entry:{x:0,z:depth/2-2.1},
  exit:{x:0,z:depth/2-1.0,label:'Rue'},terminal:{x:0,z:-depth/2+3.3}};
}
export function addShoppingBuilding(m,s,M,signPixels){
 const {x,z,w,depth:d,height:h}=s,front=z+d/2,back=z-d/2;
 const shell=M([.19,.21,.25],'stone'),metal=M(s.color,'metal'),glow=M(s.color.map(v=>Math.min(1,v+.24)),'light'),glass=M([.13,.25,.32],'glass'),dark=M([.07,.08,.11],'stone');
 const box=(dx,y,dz,W,H,D,c)=>m.box(x+dx,y,z+dz,W,H,D,c);
 box(0,.01,0,w,.12,d,shell);
 box(0,.13,-d/2+.16,w,h-.45,.32,shell);
 for(const side of [-1,1]){
  box(side*(w/2-.16),.13,0,.32,h-.45,d,shell);
  // Glazed facade bays on both sides of the clear 2.4m central entrance.
  const bay=(w-2.4)/2,center=side*(1.2+bay/2);
  box(center,.13,d/2-.15,bay,.48,.30,shell);
  box(center,.61,d/2-.19,bay-.12,2.6,.18,glass);
  for(let i=0;i<4;i++)box(side*(1.24+i*(bay-.12)/3),.58,d/2-.09,.08,2.72,.16,metal);
  box(side*1.25,.13,d/2-.12,.13,3.2,.23,metal);
  box(side*1.32,.13,d/2-.04,.035,3.05,.05,glow);
  // Merchandise visible in the street windows: original abstract objects.
  for(let i=0;i<3;i++){
   const dx=side*(2.1+i*(bay-1.4)/3);
   box(dx,.14,d/2-.8,.62,.65,.65,metal);
   m.prism(x+dx,.79,front-.8,.23,.55+(i%2)*.22,glow,6+i*2,.09);
  }
 }
 box(0,3.25,d/2-.16,w,.62,.32,dark);
 box(0,3.88,d/2-.12,w,.06,.24,glow);
 box(0,h-.32,0,w,.32,d,metal);
 if(s.id==='book-hall')box(0,h-.58,0,w*.82,.26,d*.86,shell);
 if(s.id==='design-hall')for(const side of [-1,1])box(side*w*.29,h-.58,0,w*.16,.26,d*.80,glass);
 if(s.id==='travel-hall')for(let i=-2;i<=2;i++)box(i*w*.15,h-.65,0,.10,.33,d*.78,glow);
 if(s.id==='stage-hall')for(let i=-2;i<=2;i++)box(i*w*.14,h-.68,0,.24,.36,d*.76,metal);
 const {width,pixels}=signPixels(s.signText),unit=Math.min(.09,(w-2)/width);
 for(const [col,row] of pixels){const px=x+(col-(width-1)/2)*unit,py=3.56+(2-row)*unit,pz=front+.005,r=unit*.4;m.quad([px-r,py-r,pz],[px+r,py-r,pz],[px+r,py+r,pz],[px-r,py+r,pz],glow)}
 // The walk-in threshold is flush, outside the collision body.
 m.box(x,.035,s.door.z,2.3,.018,2.2,glow);
}
