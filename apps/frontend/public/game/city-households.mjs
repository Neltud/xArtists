import {neighborhoodSites} from './city-neighborhood-sites.mjs';
const numbered=(base,n)=>Array.from({length:n},(_,i)=>base+i);
const visitors=[
 ...numbered('citizen-',15),...numbered('social-',14),'mystery-archivist',
 ...['light','studio','finance','civic'].flatMap(place=>numbered('gather-'+place+'-court-',3)),
 ...Array.from('abcdef',c=>'museum-guest-'+c)
];
const registry=new Map();
const kin=[['Parent','Enfant adulte','Enfant adulte'],['Fratrie','Fratrie','Fratrie'],['Grand-parent','Parent','Enfant adulte']];
const surnames=['Aubier','Bellune','Cendre','Dorin','Estran','Fauve','Galet','Horizon','Iris','Jaspe','Kermès','Lilas'];
const places=[...new Set(neighborhoodSites.map(row=>row[0]))];
for(const [i,place] of places.entries()){
 const locals=neighborhoodSites.flatMap(([site],j)=>site===place?['local-'+j]:[]);
 for(const [floor,ids] of [locals.slice(0,3),[...locals.slice(3),visitors[i]]].entries()){
  const unit=i*2+floor;
  const members=ids.map((id,k)=>({id,role:kin[unit%3][k]}));
  const household={unit,place,floor:floor+1,members,name:surnames[unit%12]+' '+(1+Math.floor(unit/12))};
  for(const person of members)registry.set(person.id,household);
 }
}
export const household=id=>registry.get(id);
export const residents=()=>[...registry.keys()];

export const finishes=[
 ['Lavande','#514269','#e4c7ff'],['Lagune','#18484a','#86e6ce'],
 ['Argile','#673d39','#ffbd8b'],['Minuit','#243354','#9ebcff']
];
export const studios=['Bibliothèque','Atelier de peinture','Jardin intérieur'];
export function interior(unit,raw){
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
 return {color:valid(raw?.color,4)?raw.color:unit%4,
  studio:valid(raw?.studio,3)?raw.studio:unit%3,
  mirrored:typeof raw?.mirrored==='boolean'?raw.mirrored:unit%2===1};
}

// The public shuttle is an express connection between six district hubs.
export const hubs=['museum','studio','lab','dao','account','civic-hall'];
export function departure(index,time){
 const period=12000,offset=index*2000;
 return Math.ceil((time-offset)/period)*period+offset;
}
export function landing(venue,blocked,vehicles,people){
 for(const [dx,dz] of [[0,0],[1.3,0],[-1.3,0],[0,1.3],[1.3,1.3],[-1.3,1.3]]){
  const x=venue.door.x+dx,z=venue.door.z+dz;
  if(!blocked(x,z,.75)&&!vehicles.some(v=>Math.hypot(v.x-x,v.z-z)<4)&&
   !people.some(p=>Math.hypot(p.x-x,p.z-z)<1.25))return {x,z};
 }
 return null;
}
