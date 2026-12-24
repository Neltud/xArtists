import {blocked,buildings} from './city-map.mjs';
import {neighborhoodSites,NEIGHBORHOOD_COUNT} from './city-neighborhood-sites.mjs';
import {genesisRoster} from './city-genesis-npc.mjs';
import {portraitPalettes} from './city-genesis-palettes.mjs';
import {residentStory} from './city-resident-lore.mjs';
import {academyRoutine} from './city-academy-npcs.mjs';

// 30 existing city residents + 12 gathering residents + 6 museum guests.
export const PERMANENT_RESIDENTS=48+NEIGHBORHOOD_COUNT;
const byBuilding=new Map(buildings.map(b=>[b.id,b]));
const skins=[[.78,.57,.45],[.57,.38,.28],[.88,.69,.56],[.43,.30,.23],[.67,.47,.35],[.35,.22,.16]];
const styles=['visitor','vintage','curator','future','architect','solar','nocturne'];
const activities=['Se promène','Observe l’architecture','Prépare un rendez-vous culturel','Prend un moment dans le quartier','Partage un croquis'];
const speedPhase=i=>.39+(i%7)*.034;
const profiles=neighborhoodSites.map(([place,x,z,dx,dz],i)=>{
 const art=genesisRoster('local-'+i);
 const b=byBuilding.get(place);
 return {id:'local-'+i,place,x,z,dx,dz,artIndex:art.index,phase:((i*37)%360)*Math.PI/180,
  color:portraitPalettes[art.index-1],skin:skins[i%skins.length],style:styles[(i+Math.floor(i/5))%styles.length],
  // Fictional, bounded silhouette variation; not inferred anatomy from the artwork.
  bodyScale:Object.freeze([.92+(i*17%19)*.009,.90+(i*13%21)*.008,.93+(i*7%17)*.008]),
  name:art.id,activity:activities[(i+Math.floor(i/9))%activities.length],destination:b.id,localResident:true};
});
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function neighborhoodResidents(seconds,player=null,radius=54){
 const t=Number.isFinite(seconds)?seconds:0,limit=finite(player)&&Number.isFinite(radius)&&radius>0?(radius+1)**2:Infinity;
 return profiles.flatMap((p,i)=>{
  if(finite(player)&&(p.x-player.x)**2+(p.z-player.z)**2>limit)return [];
  // Continuous short strolls with pauses. Every anchor and travel segment was
  // validated away from roads, entrances, and sale plots.
  const omega=speedPhase(i),a=t*omega+p.phase,s=Math.sin(a),v=Math.cos(a),walking=Math.abs(v)>.18;
  const routine=academyRoutine(p,t,s,omega*v);
  let x=routine?.x??p.x+p.dx*s,z=routine?.z??p.z+p.dz*s;
  if(blocked(x,z,.44)){x=p.x;z=p.z;if(blocked(x,z,.44))return [];}
  const dx=p.dx*v,dz=p.dz*v;
  return [{...p,moving:walking,speed:walking?.22+Math.abs(v)*.23:0,
   facing:Math.atan2(dx,-dz),gesture:walking?'none':i%3===0?'observe':'listen',...routine,x,z}];
 });
}
export const neighborhoodDialogue=(p,progress={},memory=null)=>residentStory(p,progress,memory);
// Low graphics mode retains every logical resident, but limits distant
// procedural geometry and crowd simulation. Nearby dialogue/collision stays
// identical in both tiers.
export function neighborhoodRenderBudget(quality='auto',scale=1){
 return quality==='performance'||scale<.75?{sample:40,visible:32,full:12}:{sample:54,visible:42,full:17};
}
export function neighborhoodDetailSet(people,player,detail){
 if(!detail||!finite(player))return new Set();
 return new Set(people.filter(p=>p.localResident).map(p=>({id:p.id,d:Math.hypot(p.x-player.x,p.z-player.z)}))
  .filter(p=>p.d<8).sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id)).slice(0,4).map(p=>p.id));
}
// Distant characters are still animated 3D geometry, not image billboards.
// Keep the full procedural anatomy and individual Genesis rigs for close views.
export function appendNeighborhoodSilhouette(m,p,seconds=0){
 const t=seconds*6+p.phase,s=p.moving?Math.sin(t)*.12:0,cos=Math.cos(p.facing),sin=Math.sin(p.facing),y=.15;
 const [sx,sy,sz]=p.bodyScale||[1,1,1],rad=Math.sqrt(sx*sz);
 const world=(x,z)=>[p.x+cos*x*sx+sin*z*sz,p.z-sin*x*sx+cos*z*sz];
 const prism=(x,z,h,r,hh,c,n=6,top=r)=>{const a=world(x,z);m.prism(a[0],y+h*sy,a[1],r*rad,hh*sy,c,n,top*rad)};
 const jacket=p.color,boots=[.12,.13,.16],pants=jacket.map(v=>.12+v*.26);
 prism(0,0,.84,.19,.56,jacket,8,.26);
 prism(0,0,1.39,.075,.09,p.skin,6);
 prism(0,0,1.47,.125,.25,p.skin,8,.108);
 prism(0,0,1.67,.13,.10,[.12,.10,.10],8,.087);
 for(const side of [-1,1]){
  const offset=side*s;prism(side*.105,offset,.10,.066,.77,pants,6,.10);
  prism(side*.11,offset,.0,.08,.115,boots,6,.074);
  prism(side*.275,-offset,.80,.060,.53,jacket,6,.078);
  prism(side*.275,-offset,.74,.052,.09,p.skin,6,.057);
 }
}
