// Read-only editorial catalogue shared by the standalone city and the dApp.
// Dated, original factual paraphrases, not a feed or a rights transfer.
const catalogueURL=new URL('./place-information.json',import.meta.url);
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const nonempty=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
export function validatePlaceCatalog(data){
 if(data?.version!==1||data.basis!=='original-factual-paraphrase'||!/^\d{4}-\d{2}-\d{2}$/.test(data.reviewedOn)||!record(data.sources)||!record(data.places))return null;
 if(!Object.keys(data.places).length||!Object.keys(data.sources).length)return null;
 for(const [id,s] of Object.entries(data.sources)){
  if(!/^[a-z0-9-]+$/.test(id)||!nonempty(s?.name,80)||!nonempty(s?.url,500))return null;
  try{const u=new URL(s.url);if(u.protocol!=='https:'||u.username||u.password)return null}catch{return null}
 }
 for(const [id,p] of Object.entries(data.places)){
  if(!/^[a-z0-9-]+$/.test(id)||!p||!Object.hasOwn(data.sources,p.source)||
   !nonempty(p.titleFr,70)||!nonempty(p.titleEn,70)||!nonempty(p.fr,300)||!nonempty(p.en,300))return null;
 }
 return data;
}
let pending=null;
export async function loadPlaceCatalog(fetchImpl=globalThis.fetch){
 async function read(){
  try{
   const response=await fetchImpl(catalogueURL,{credentials:'omit'});
   if(!response.ok)return null;
   const body=await response.text();
   return body.length<=96_000?validatePlaceCatalog(JSON.parse(body)):null;
  }catch{return null}
 }
 if(fetchImpl!==globalThis.fetch)return read();
 if(!pending)pending=read().then(data=>{if(!data)pending=null;return data});
 return pending;
}
export function placeInformation(catalog,id){
 if(!record(catalog?.places)||!record(catalog?.sources)||typeof id!=='string'||!Object.hasOwn(catalog.places,id))return null;
 const place=catalog.places[id],source=catalog.sources[place?.source];
 if(!place||!source)return null;
 return {...place,source,reviewedOn:catalog.reviewedOn};
}
export function setPlaceInfoCard(card,catalog,id,name=''){
 if(!card)return;
 const info=placeInformation(catalog,id),key=info?JSON.stringify([id,name,info.reviewedOn]):'';
 if(card.dataset.infoKey===key){card.hidden=!info;return}
 card.dataset.infoKey=key;card.hidden=!info;
 if(!info)return;
 card.querySelector('[data-info-title]').textContent=(name?name+' · ':'')+info.titleFr;
 card.querySelector('[data-info-text]').textContent=info.fr;
 const a=card.querySelector('[data-info-source]');a.textContent='Source : '+info.source.name;a.href=info.source.url;
 card.querySelector('[data-info-note]').textContent='Repère pédagogique · '+info.reviewedOn+' · reformulation originale · droits des sources réservés';
}
// Small non-solid luminous plaque, within the existing facade zone.
export function addPlacePlaque(m,b,materialColor,signPixels){
 const x=b.x-b.w*.27,z=b.z+b.depth/2+.11,y=1.94;
 const dark=materialColor([.045,.055,.075],'metal'),glow=materialColor([.36,.91,.85],'light');
 m.box(x,y-.07,z,1.52,.62,.11,dark);m.box(x,y-.07,z+.075,1.53,.04,.055,glow);
 m.box(x,y+.51,z+.075,1.53,.04,.055,glow);
 const {width,pixels}=signPixels('INFO'),unit=Math.min(.052,1.3/width);
 for(const [col,row] of pixels){const px=x+(col-(width-1)/2)*unit,py=y+.23+(2-row)*unit,pz=z+.085,r=unit*.41;
  m.quad([px-r,py-r,pz],[px+r,py-r,pz],[px+r,py+r,pz],[px-r,py+r,pz],glow)}
}
