// The atlas is a directory of existing xArtists catalogue entries, not live event data.
export const atlasRegions = Object.freeze(['europe','americas','asia','africa','oceania']);
const idPattern = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const clean = (value,max=180) => typeof value==='string' && value.trim().length>0 && value.length<=max;
export const normalizeAtlasText = value => String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();

export function readAtlas(data) {
  if(!data || !Array.isArray(data.locations) || data.locations.length>500 || !clean(data.updated,40) || !Number.isFinite(Date.parse(data.updated))) throw Error('Invalid cultural catalogue');
  const ids=new Set();
  const locations=data.locations.map(row=>{
    if(!row || typeof row.id!=='string' || !idPattern.test(row.id) || ids.has(row.id) || !atlasRegions.includes(row.region) ||
      !clean(row.city) || !clean(row.country) || !clean(row.focus,400) ||
      !Number.isFinite(row.lat) || Math.abs(row.lat)>90 || !Number.isFinite(row.lng) || Math.abs(row.lng)>180 ||
      !Array.isArray(row.venues) || row.venues.length>30 || !row.venues.every(v=>clean(v))) throw Error('Invalid cultural destination');
    ids.add(row.id);
    // Deliberately omit the undocumented score and all unrecognized fields.
    return {id:row.id,city:row.city,country:row.country,region:row.region,focus:row.focus,lat:row.lat,lng:row.lng,venues:[...row.venues]};
  });
  return {updated:data.updated,locations};
}

export function readPassport(raw) {
  try {
    const ids=JSON.parse(raw??'[]');
    return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='string'&&idPattern.test(id)))].slice(0,500):[];
  } catch { return []; }
}
export function togglePassport(ids,id) {
  if(typeof id!=='string'||!idPattern.test(id)) return [...ids];
  return ids.includes(id)?ids.filter(x=>x!==id):ids.length<500?[...ids,id]:[...ids];
}
export function filterAtlas(locations,{region='all',query='',savedOnly=false,saved=[]}={}) {
  const terms=normalizeAtlasText(query).split(/\s+/).filter(Boolean);
  return locations.filter(row=>{
    if(region!=='all'&&row.region!==region || savedOnly&&!saved.includes(row.id))return false;
    const hay=normalizeAtlasText([row.city,row.country,row.focus,...row.venues].join(' '));
    return terms.every(term=>hay.includes(term));
  });
}
// No fuzzy museum substitution: a destination with no exact city match is a directory entry only.
export function atlasMuseums(location,museums) {
  return museums.filter(m=>m.id!=='xartists'&&normalizeAtlasText(m.city)===normalizeAtlasText(location.city));
}
export function exportPassport(atlas,ids) {
  const byId=new Map(atlas.locations.map(row=>[row.id,row]));
  return {schema:'xartists-cultural-passport-v1',catalogueUpdated:atlas.updated,kind:'personal-wishlist-not-bookings',destinations:[...new Set(ids)].map(id=>byId.get(id)).filter(Boolean)};
}
