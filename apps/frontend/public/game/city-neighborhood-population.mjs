import {blocked,buildings} from './city-map.mjs';
import {neighborhoodSites,NEIGHBORHOOD_COUNT} from './city-neighborhood-sites.mjs';
import {genesisRoster} from './city-genesis-npc.mjs';
import {portraitPalettes} from './city-genesis-palettes.mjs';
import {residentForm} from './city-resident-form.mjs';
import {residentStory} from './city-resident-lore.mjs';
import {academyRoutine} from './city-academy-npcs.mjs';
import {localGoalPose,LOCAL_MAX_GOAL_RANGE} from './city-resident-routines.mjs';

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
 const t=Number.isFinite(seconds)?seconds:0,hasCenter=finite(player)&&Number.isFinite(radius)&&radius>0,limit=hasCenter?(radius+1)**2:Infinity;
 return profiles.flatMap((p,i)=>{
  if(hasCenter&&(p.x-player.x)**2+(p.z-player.z)**2>(radius+1+LOCAL_MAX_GOAL_RANGE)**2)return [];
  // Academy retains its authored meetings and educational routines. Other
  // locals now choose verified local goals, ease their gait and pause.
  const omega=speedPhase(i),a=t*omega+p.phase,s=Math.sin(a),v=Math.cos(a);
  const pose=academyRoutine(p,t,s,omega*v)??localGoalPose(p,t);
  let {x,z}=pose;
  if(blocked(x,z,.44)){x=p.x;z=p.z;if(blocked(x,z,.44))return [];Object.assign(pose,{moving:false,speed:0,gesture:'observe'});}
  if(hasCenter&&(x-player.x)**2+(z-player.z)**2>limit)return [];
  return [{...p,...pose,x,z}];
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
 const form=residentForm(p.artIndex),t=seconds*6*(form?.cadence||1)+p.phase,s=p.moving?Math.sin(t)*.12*(form?.stride||1):0,cos=Math.cos(p.facing),sin=Math.sin(p.facing),y=.15;
 const [sx,sy,sz]=form?.scale||p.bodyScale||[1,1,1],rad=Math.sqrt(sx*sz);
 const world=(x,z)=>[p.x+cos*x*sx+sin*z*sz,p.z-sin*x*sx+cos*z*sz];
 const prism=(x,z,h,r,hh,c,n=6,top=r)=>{const a=world(x,z);m.prism(a[0],y+h*sy,a[1],r*rad,hh*sy,c,n,top*rad)};
 const jacket=p.color,boots=[.12,.13,.16],pants=jacket.map(v=>.12+v*.26),hair=form?.hairColor||[.12,.10,.10];
 const shoulder=.26+(form?.shoulder||0),hem=.19+(form?.hem||0),long=['vintage','nocturne','curator'].includes(form?.outfit),bottom=long?.68:.84;
 prism(0,0,bottom,hem,1.4-bottom,jacket,8,shoulder);
 prism(0,0,1.39,.075,.09,p.skin,6);
 const hw=form?.headWidth||1,hh=form?.headHeight||1;
 prism(0,0,1.47,.125*hw,.25*hh,p.skin,8,.108*hw);
 const headTop=1.47+.25*hh;
 const kind=form?.hair||'close';
 prism(0,-.015,headTop-.052,.13*hw,kind==='shaved'?.046:.10,hair,8,.087*hw);
 if(kind==='crest')prism(0,-.025,headTop+.02,.076,.13,hair,6,.034);
 else if(kind==='bun')prism(0,-.146,headTop-.065,.062,.105,hair,6,.049);
 else if(kind==='swept')prism(.052,-.015,headTop+.015,.076,.083,hair,6,.035);
 else if(kind==='braid')prism(-.065,-.127,1.33,.034,.32,hair,6,.045);
 else if(kind==='bob')prism(0,-.048,1.49,.129*hw,.19,hair,8,.136*hw);
 else if(kind==='waves'){prism(-.055,-.025,headTop-.015,.079,.09,hair,6,.047);prism(.055,-.025,headTop-.015,.079,.09,hair,6,.047);}
 for(const side of [-1,1]){
  const offset=side*s;prism(side*.105,offset,.10,.066,.77,pants,6,.10);
  prism(side*.11,offset,.0,.08,.115,boots,6,.074);
  prism(side*(shoulder+.015),-offset,.80,.060,.53,jacket,6,.078);
  prism(side*(shoulder+.015),-offset,.74,.052,.09,p.skin,6,.057);
 }
}
