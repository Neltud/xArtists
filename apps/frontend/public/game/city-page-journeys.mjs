import {buildings} from './city-map.mjs';
import {journeys} from './city-journeys.mjs';

// Read-only bridge between a physical location and its canonical service.
const places=new Map(buildings.map(b=>[b.id,b]));
const titlesEn=Object.freeze({
 artiste:'From studio to gallery',collectionneur:'The collector’s journey',
 recherche:'City of research',civique:'Citizen of Culture City',media:'Cultural publishing',
 finance:'Understanding financial services',services:'The House and its services',
 tech:'The city’s engineers',community:'Building together',
});
const serviceId=b=>b.serviceId||b.id;
const pack=(b,journey=null)=>({id:b.id,serviceId:serviceId(b),name:b.name,path:b.path,
 gameHref:'/game/?place='+encodeURIComponent(b.id)+(journey?'&journey='+encodeURIComponent('parcours-'+journey):'')});
export function pageJourneyLinks(id,requestedPlace=''){
 const location=places.get(requestedPlace);
 const current=location&&serviceId(location)===id?location:places.get(id);
 if(!current)return null;
 // Community venues remain distinct even when their service is shared.
 const alternatives=buildings.filter(b=>serviceId(b)===id&&b.id!==current.id).map(b=>pack(b));
 const routes=journeys.filter(j=>j.stops.includes(current.id)).map(j=>{
  const index=j.stops.indexOf(current.id);
  return {id:j.id,titleFr:j.title,titleEn:titlesEn[j.id],index:index+1,total:j.stops.length,
   previous:index>0?pack(places.get(j.stops[index-1]),j.id):null,
   next:index+1<j.stops.length?pack(places.get(j.stops[index+1]),j.id):null,
   first:pack(places.get(j.stops[0]),j.id)};
 });
 // A final stop must not end navigation: link back to its journey start.
 return {current:pack(current),alternatives,routes};
}
