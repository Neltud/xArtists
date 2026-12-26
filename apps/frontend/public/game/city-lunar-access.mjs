// Original Culture City pedestrian extension to the existing Lune d'argent
// skyline. No canonical building, parcel, route, wallet or ownership added.
export const LUNAR_SEAM=Object.freeze({x:109,z:97});
export const LUNAR_BANK=127;
export const LUNAR_EXTENT=Object.freeze([88,97,130,136.2]);
export const lunarTowers=Object.freeze([
 {id:'lunar-seuil',name:'Tour du Seuil',x:97,theme:'seuil',color:[.69,.48,.30]},
 {id:'lunar-astre',name:'Tour de l’Astre',x:109,theme:'astre',color:[.34,.43,.65]},
 {id:'lunar-maree',name:'Tour de la Marée',x:121,theme:'maree',color:[.22,.55,.57]}
].map(t=>Object.freeze({...t,z:LUNAR_BANK,w:6.85,depth:6.9,height:22.21,shape:'campus',group:'explore',kind:'landmark',door:Object.freeze({x:t.x,z:123.05})})));
const rect=(x,z,a,b,c,d)=>x>=a&&x<=c&&z>=b&&z<=d;
const bridgeHalf=3.10,bankY=2.05,plinthY=2.8,stairStart=120.8,stairEnd=122.8,stairCount=5;
export const lunarThreshold=123.55;
export const lunarReturn=t=>({x:t.x,z:123.0});
export const isLunarTower=id=>lunarTowers.some(t=>t.id===id);
export const lunarRegion=p=>!!p&&p.z>=97.2&&lunarSurfacePoint(p.x,p.z)!==null;
export function lunarSurfacePoint(x,z){
 if(![x,z].every(Number.isFinite))return null;
 if(rect(x,z,109-bridgeHalf,97.2,109+bridgeHalf,118.2)){
  return .15+(bankY-.15)*Math.max(0,Math.min(1,(z-98)/20));
 }
 if(!rect(x,z,90.0,118.0,128.0,135.7))return null;
 for(const t of lunarTowers){
  if(Math.abs(x-t.x)>=1.48&&Math.abs(x-t.x)<=1.64&&z>=stairStart&&z<stairEnd)return null;
  if(Math.abs(x-t.x)<=1.48&&z>=stairStart&&z<stairEnd){
   return bankY+Math.min(stairCount,Math.floor((z-stairStart)/((stairEnd-stairStart)/stairCount))+1)*.15;
  }
  if(Math.abs(x-t.x)<=1.20&&z>=stairEnd&&z<122.825)return plinthY;
  if(Math.abs(x-t.x)<=4.175&&Math.abs(z-LUNAR_BANK)<=4.175){
   // Plinth is climbed only via its real stair. The portal recess has a
   // physically open 2.4m doorway, not the solid tower wall.
   return Math.abs(x-t.x)<=1.20&&z<=124.65?plinthY:null;
  }
 }
 return bankY;
}
export function lunarGround(p){const y=lunarSurfacePoint(p.x,p.z);return y===null?null:y-.15;}
export function lunarCollision(x,z,r=.65){
 if(![x,z,r].every(Number.isFinite)||r<0)return null;
 // The old crest plaque is a real solid visual outside the central aisle.
 if(Math.abs(x-114.5)<.675+r&&Math.abs(z-82.55)<.125+r)return true;
 if(z<=98-r)return null;
 if(x<88-r||x>130+r||z>136.2+r)return null;
 const ok=(x,z)=>z<=98?x>=88&&x<=130&&z>=96:lunarSurfacePoint(x,z)!==null;
 if(!ok(x,z))return true;
 for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!ok(x+Math.cos(a)*r,z+Math.sin(a)*r))return true;}
 return false;
}
export const lunarVehicleBlocked=(x,z,r=2.2)=>z>96-r&&Math.abs(x-109)<bridgeHalf+r||z>98;
export const lunarDoorAligned=(t,p)=>!!t&&!!p&&Math.abs(p.x-t.x)<=.55&&p.z>=122.7&&p.z<=123.65;
export const lunarTowerNear=p=>lunarTowers.find(t=>lunarDoorAligned(t,p))||null;
export function lunarEntryStep(from,to){
 if(!from||!to||to.z<=from.z||from.z>lunarThreshold||to.z<lunarThreshold)return null;
 const x=from.x+(to.x-from.x)*(lunarThreshold-from.z)/(to.z-from.z);
 return lunarTowers.find(t=>Math.abs(x-t.x)<=.55)||null;
}
// Small local collision-aware grid, separate from the original 2m urban map.
// Each edge and final attachment is checked along the actual walkable surface.
function localRoute(start,end,blocked){
 const clear=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.15));for(let i=0;i<=n;i++){const t=i/n;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.65))return false;}return true;};
 if(clear(start,end))return [{...start},{...end}];
 const S=.5,x0=89,z0=97,NX=81,NZ=79,pos=k=>({x:x0+k%NX*S,z:z0+Math.floor(k/NX)*S});
 const attach=p=>{const ix=Math.round((p.x-x0)/S),iz=Math.round((p.z-z0)/S),list=[];for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const a=ix+dx,b=iz+dz;if(a>=0&&a<NX&&b>=0&&b<NZ){const k=b*NX+a,q=pos(k);if(clear(p,q))list.push([k,Math.hypot(q.x-p.x,q.z-p.z)]);}}list.sort((a,b)=>a[1]-b[1]);return list[0]?.[0]??-1;};
 const s=attach(start),t=attach(end);if(s<0||t<0)return [];
 const prev=new Int32Array(NX*NZ).fill(-1),q=[s];prev[s]=s;
 for(let i=0;i<q.length&&prev[t]<0;i++){const k=q[i],x=k%NX,z=Math.floor(k/NX);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz;if(X<0||X>=NX||Z<0||Z>=NZ)continue;const n=Z*NX+X;if(prev[n]>=0||!clear(pos(k),pos(n)))continue;prev[n]=k;q.push(n);}}
 if(prev[t]<0)return [];
 const path=[{...end}];for(let k=t;k!==s;k=prev[k])path.push(pos(k));path.push(pos(s),{...start});path.reverse();
 const out=[path[0]];for(let i=0;i<path.length-1;){let j=Math.min(i+24,path.length-1);while(j>i+1&&!clear(path[i],path[j]))j--;out.push(path[j]);i=j;}return out;
}
export function lunarRoute(player,target,vehicle,blocked,urbanRoute){
 const here=player?.z>97.2&&lunarSurfacePoint(player.x,player.z)!==null,go=isLunarTower(target?.id);
 if(!here&&!go)return null;if(vehicle||!target?.door)return [];
 const seam=LUNAR_SEAM;
 if(here&&go)return localRoute(player,target.door,blocked);
 if(go){const a=urbanRoute(player,seam,false),b=localRoute(seam,target.door,blocked);return a.length&&b.length?[...a,...b.slice(1)]:[];}
 const a=localRoute(player,seam,blocked),b=urbanRoute(seam,target.door,false);return a.length&&b.length?[...a,...b.slice(1)]:[];
}
