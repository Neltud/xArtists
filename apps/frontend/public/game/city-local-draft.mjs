// A single private architectural study, persisted locally; never a deed, public listing, or checkout.
import {architectSpec,validateArchitectPlacement} from './ai-architect.mjs';
export const DRAFT_KEY='xartists.architect.local-draft.v1';
const colors={violet:[.48,.36,.65],ivory:[.85,.78,.62],industrial:[.40,.48,.52],civic:[.38,.54,.67],atelier:[.64,.42,.29]};
const tidy=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
export function draftCards(value,slots){
 const count=Math.max(0,Math.min(16,Number.isInteger(slots)?slots:0));
 return Array.from({length:count},(_,i)=>{const item=Array.isArray(value)?value[i]:null;return {title:tidy(item?.title,72),purpose:item?.purpose==='product'?'product':'exhibit',price:typeof item?.price==='number'&&Number.isFinite(item.price)&&item.price>=0&&item.price<=100000?Math.round(item.price*100)/100:null}});
}
export function decodeLocalDraft(raw){
 let value;try{value=JSON.parse(raw)}catch{return null}
 if(value?.version!==1||!value.spec||typeof value.spec!=='object'||Array.isArray(value.spec))return null;
 const spec=architectSpec(value.spec);
 return {version:1,spec,cards:draftCards(value.cards,spec.slots)};
}
export function draftBuilding(draft,parcels){
 if(!draft||!validateArchitectPlacement(draft.spec,parcels).ok)return null;
 const spec=draft.spec,plot=parcels.find(p=>p.id===spec.parcelId),[x0,z0,x1,z1]=plot.rect;
 const x=(x0+x1)/2,z=(z0+z1)/2;
 return {id:'local-draft',name:'Galerie · brouillon privé',parcelId:plot.id,x,z,w:spec.width,depth:spec.depth,height:spec.height,color:colors[spec.theme]||colors.violet,door:{x,z:z+spec.depth/2+1.6},style:spec.style,materials:spec.materials};
}
export function draftFootprintBlocked(b,x,z,r=.65){return !!b&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.depth/2+r}
export function nearDraft(b,p,max=3.5){return !!b&&p.z>=b.z+b.depth/2&&Math.hypot(p.x-b.door.x,p.z-b.door.z)<=max}
export function addDraftBuilding(m,b,M,signPixels){
 if(!b)return;
 const {x,z,w,depth:d,height:h}=b,front=z+d/2,back=z-d/2;
 const wall=M(b.color,b.materials==='wood'?'wood':b.materials==='concrete'?'concrete':'limestone'),trim=M([.27,.30,.34],'metal'),glass=M([.19,.33,.40],'glass'),light=M([.78,.91,.65],'light');
 const box=(dx,y,dz,W,H,D,c)=>m.box(x+dx,y,z+dz,W,H,D,c),opening=2.2,bay=(w-opening)/2;
 box(0,.01,0,w,.17,d,wall);box(0,.17,-d/2+.18,w,h-.34,.36,wall);
 for(const side of [-1,1]){
  box(side*(w/2-.16),.17,0,.32,h-.34,d,wall);
  box(side*(opening/2+bay/2),.17,d/2-.16,bay,.55,.3,wall);
  box(side*(opening/2+bay/2),.72,d/2-.18,bay,Math.min(2.2,h-1.1),.18,glass);
  box(side*(opening/2+bay/2),h-.42,d/2-.16,bay,.42,.32,wall);
  box(side*(opening/2),.17,d/2-.1,.20,h-.34,.35,trim);
  for(let n=1;n<Math.ceil(bay/1.35);n++)box(side*(opening/2+bay*n/Math.ceil(bay/1.35)),.61,d/2-.07,.09,Math.min(2.4,h-.85),.15,trim);
  if(b.style==='classic')box(side*(w/2-.45),.17,d/2+.03,.23,h-.25,.36,wall);
  if(b.style==='brutalist')box(side*(w/2-.32),.17,d/2+.03,.50,h-.25,.35,wall);
 }
 box(0,h-.3,0,w,.30,d,trim);box(0,Math.min(2.5,h-.45),d/2+.08,opening+.25,.13,.28,light);
 box(0,.035,d/2+.58,opening,.05,1.08,light);
 // The sign uses the existing fixed city pixel font rather than untrusted user text.
 if(signPixels){const {width,pixels}=signPixels('LOCAL'),unit=Math.min(.09,(w-2)/width);for(const [col,row] of pixels){const px=x+(col-(width-1)/2)*unit,py=h-.22+(2-row)*unit,pz=front+.18,r=unit*.4;m.quad([px-r,py-r,pz],[px+r,py-r,pz],[px+r,py+r,pz],[px-r,py+r,pz],light)}}
 // No real door passage into the exterior collision volume: the local studio opens at the threshold.
}
