// One city directory, three views. A destination pin is not a service grant.
export const navigationThemes=Object.freeze({
 all:'Tous',art:'Art',techniques:'Techniques',civilisations:'Civilisations',services:'Services',
});
const art=new Set(['maison','daily','museum','auction','rwa','market','editions','venues','studio','gallery-builder','ads','collective-gallery']);
const techniques=new Set(['analytics','nft-factory','twin','lia','agents','command','lightning','lab','simulation','entities','burnify','makers-house']);
const civilisations=new Set(['world-rights','tours','academy','dao','identity','history','legal','guide','civic-hall']);
export const navigationTheme=b=>art.has(b?.id)?'art':techniques.has(b?.id)?'techniques':civilisations.has(b?.id)?'civilisations':'services';
export const navigationViews=Object.freeze({map:'Explorer',notebook:'Découverts',services:'Services'});
export const navigationAvailability=Object.freeze({all:'Tous les lieux',undiscovered:'À découvrir',discovered:'Déjà visités'});
// Search vocabulary describes existing districts, not an entitlement to
// a financial service or access to an undiscovered building.
const placeWords=Object.freeze({
 lia:'xorus tour journal daily intelligence artificielle',
 market:'acheter vendre marketplace marché nft œuvres',
 museum:'galerie exposition tableaux collection',
 'makers-house':'architecture construire atelier plans',
 venues:'stade arcade jeux arène',
});
const groupWords=Object.freeze({
 explore:'arts culture exposition collection patrimoine musée',
 create:'création artiste atelier dessin formation nft',
 intelligence:'ia intelligence artificielle données technologie tech recherche',
 finance:'finance crypto cryptomonnaie multiversx egld token defi',
 workspace:'compte portefeuille wallet services identité',
 community:'communauté quartier collectif gouvernance'
});
export const normalizeNavigationSearch=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
export function navigationRows(buildings,{visited=[],view='notebook',theme='all',group='all',availability='all',query='',position=null,insideId=null,labelFor=b=>b.name}={}){
 const safeView=Object.hasOwn(navigationViews,view)?view:'notebook',seen=new Set(Array.isArray(visited)?visited:[]),terms=normalizeNavigationSearch(query).split(/\s+/).filter(Boolean);
 const status=safeView==='map'&&Object.hasOwn(navigationAvailability,availability)?availability:'all',rows=[];
 for(const b of Array.isArray(buildings)?buildings:[]){
  const discovered=seen.has(b.id),category=navigationTheme(b);
  if(safeView!=='map'&&!discovered||theme!=='all'&&category!==theme||group!=='all'&&b.group!==group||status==='discovered'&&!discovered||status==='undiscovered'&&discovered)continue;
  const label=typeof labelFor==='function'?labelFor(b):b.name;
  const text=normalizeNavigationSearch([b.name,typeof label==='string'?label:'',placeWords[b.id]||'',b.id.replace(/-/g,' '),b.group,navigationThemes[category],groupWords[b.group]||''].join(' '));
  if(!terms.every(q=>text.includes(q)))continue;
  const here=insideId===b.id;
  const distance=here?0:position&&[position.x,position.z,b.door.x,b.door.z].every(Number.isFinite)?Math.round(Math.hypot(position.x-b.door.x,position.z-b.door.z)):null;
  rows.push({building:b,discovered,category,here,distance});
 }
 // Map prioritises nearby places; notebook retains its established order.
 if(safeView==='map')rows.sort((a,b)=>(a.distance??Infinity)-(b.distance??Infinity)||a.building.name.localeCompare(b.building.name,'fr'));
 return rows;
}
export function navigationDistanceLabel(distance,{here=false,inside=false}={}){
 if(here)return 'Sur place';
 if(!Number.isFinite(distance))return 'Distance non disponible';
 return '≈ '+distance+' m'+(inside?' depuis la sortie':' à vol d’oiseau');
}

// Scroll only the reserved notebook pane, keeping the focused control beneath
// its real sticky header. A parent-section anchor may leave focus offscreen.
export function notebookControlScroll({scrollTop,maxScroll,controlTop,controlBottom,panelTop,panelBottom,headerBottom},margin=8){
 const values=[scrollTop,maxScroll,controlTop,controlBottom,panelTop,panelBottom,headerBottom,margin];
 if(!values.every(Number.isFinite)||controlBottom<controlTop||panelBottom<=panelTop||maxScroll<0||margin<0)return scrollTop;
 const top=Math.max(panelTop,headerBottom)+margin,bottom=panelBottom-margin;
 if(controlTop>=top&&controlBottom<=bottom)return scrollTop;
 const available=bottom-top,height=controlBottom-controlTop;
 const desiredTop=available>=height?top+(available-height)/2:top;
 return Math.max(0,Math.min(maxScroll,scrollTop+controlTop-desiredTop));
}
