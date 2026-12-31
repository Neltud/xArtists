import {MERCH_UNIT_ID,MERCH_DISCLOSURE,merchDossier,MERCH_VENDOR_GREETING} from './city-merch-catalog.mjs';
// Local visitor information, never a new service/parcel or an entitlement.
import {mallUnits,MALL_STATUS} from './city-mall.mjs';
import {insideBlocked} from './city-life.mjs';
const cafe=mallUnits.find(u=>u.id==='GH-04');
export const mallStops=Object.freeze([{id:'GH-04',name:'GH-04 · Café des voyageurs'},{id:'forum',name:'Forum des spectacles'},{id:MERCH_UNIT_ID,name:'GH-03 · Atelier photo'}].map(Object.freeze));
export const mallStop=id=>mallStops.find(q=>q.id===id)||null;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x,z)=>({x,z});
// Exact swept line against the expanded solid furniture AABBs. Sample-only
// clearance can miss a very short diagonal corner crossing after relocation.
function sweptBox(a,b,x0,z0,x1,z1){
 let lo=0,hi=1;
 for(const [p,q,min,max] of [[a.x,b.x,x0,x1],[a.z,b.z,z0,z1]]){
  const d=q-p;if(Math.abs(d)<1e-10){if(p<=min||p>=max)return false;continue;}
  const t0=(min-p)/d,t1=(max-p)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(hi<=lo+1e-10)return false;
 }return hi>lo+1e-10;
}
function clear(room,a,b){
 if(insideBlocked(room,a.x,a.z,.65)||insideBlocked(room,b.x,b.z,.65))return false;
 for(const o of [...room.objects,...(room.fixtures||[])])if(sweptBox(a,b,o.x-o.w/2-.65,o.z-o.d/2-.65,o.x+o.w/2+.65,o.z+o.d/2+.65))return false;
 const s=room.wallScreen;if(s){const local=p=>({x:(p.x-s.mount.x)*s.tangent[0]+(p.z-s.mount.z)*s.tangent[1],z:(p.x-s.mount.x)*s.normal[0]+(p.z-s.mount.z)*s.normal[1]});if(sweptBox(local(a),local(b),-s.width/2-.725,-.675,s.width/2+.725,.92))return false;}
 else if(sweptBox(a,b,-3.47,room.terminal.z-1.6-.77,3.47,room.terminal.z-1.6+.77))return false;
 return true;
}
const staticEdges=new WeakMap();
// Visibility graph of the real walking aisles and doors. No position writes.
export function mallPath(room,from,stop){
 if(!room?.mallScene||!mallStop(stop)||!from||![from.x,from.z].every(Number.isFinite))return [];
 const nodes=[from,cafe.desk,room.terminal,room.entry,point(0,-12.5),point(0,12.5),...[-8.2,8.2].flatMap(x=>[-13,-11.2,-8.7,-5.7,-2.9,0,2.9,5.7,8.7,11.2,13].map(z=>point(x,z))),...mallUnits.flatMap(u=>[point(u.side*9.1,u.z),point(u.side*11.4,u.z),u.desk])];
 const target=stop==='forum'?2:nodes.indexOf(mallUnits.find(u=>u.id===stop).desk,1);let cache=staticEdges.get(room);if(!cache){cache=new Map();staticEdges.set(room,cache);}
 const edge=(i,j)=>{if(!i||!j)return clear(room,nodes[i],nodes[j]);const k=Math.min(i,j)*100+Math.max(i,j);if(!cache.has(k))cache.set(k,clear(room,nodes[i],nodes[j]));return cache.get(k);};
 const cost=nodes.map(()=>Infinity),done=new Set(),prev=[];cost[0]=0;
 while(done.size<nodes.length){let i=-1;for(let j=0;j<nodes.length;j++)if(!done.has(j)&&Number.isFinite(cost[j])&&(i<0||cost[j]<cost[i]))i=j;
  if(i<0)break;if(i===target){const result=[];for(let q=i;q!==undefined;q=prev[q])result.unshift(nodes[q]);return result;}done.add(i);
  for(let j=0;j<nodes.length;j++)if(!done.has(j)){const c=cost[i]+distance(nodes[i],nodes[j]);if(c<cost[j]&&edge(i,j)){cost[j]=c;prev[j]=i;}}
 }
 return [];
}
export function mallVisitMemory(){const seen=new Set(),marked=new Set();return Object.freeze({
 has:id=>marked.has(id),toggle(id){if(!mallUnits.some(u=>u.id===id))return false;if(marked.has(id)){marked.delete(id);return false;}marked.add(id);return true;},
 greeting(id){if(!mallUnits.some(u=>u.id===id))return '';const returning=seen.has(id);seen.add(id);if(id===MERCH_UNIT_ID&&!returning)return 'Conseiller xArtists : '+MERCH_VENDOR_GREETING;return returning?(marked.has(id)?'Guide du local : bon retour ! Ton repère reste dans ce carnet de session.':'Guide du local : ravi de te revoir dans cette galerie.'):'Guide du local : bienvenue ! Découvre le projet, sans engagement.';}
});}
export function mallDossier(unit){if(!mallUnits.includes(unit))return null;return {title:unit.id+' · '+unit.name,details:unit.area.toFixed(2).replace('.',',')+' m² bruts · '+unit.theme+' · RDC'+(unit.id===MERCH_UNIT_ID?' · '+merchDossier():''),status:(unit.id===MERCH_UNIT_ID?MERCH_DISCLOSURE+' ': '')+MALL_STATUS+'. Aucune réservation, location, priorité ou transaction n’est activée.'};}


