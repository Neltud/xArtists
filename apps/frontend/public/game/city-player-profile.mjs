import {buildings,districts} from './city-map.mjs';
import {readProgress,xp,quests} from './city-life.mjs';

export const PROGRESS_KEY='culture-city-progress-v1';
export const LOCAL_NICK_KEY='culture-city-local-nickname-v1';
const districtLabels={explore:'Arts',create:'Création',intelligence:'IA & tech',finance:'Finance',workspace:'Cité',community:'Communauté'};

// This is a local reading of editable game state, NOT a multiplayer score authority.
export function playerProgress(raw){
 const progress=readProgress(raw,buildings.map(b=>b.id));
 const visited=new Set(progress.visited);
 const solved=new Set(progress.solved.filter(id=>visited.has(id)));
 const normalized={...progress,solved:[...solved]};
 const rows=districts.map(d=>{
  const places=buildings.filter(b=>b.group===d.id);
  const missions=places.filter(b=>Object.hasOwn(quests,b.id));
  const complete=missions.filter(b=>solved.has(b.id)).length;
  return {id:d.id,name:districtLabels[d.id]||d.id,visited:places.filter(b=>visited.has(b.id)).length,total:places.length,complete,missions:missions.length,ratio:missions.length?complete/missions.length:0};
 }).sort((a,b)=>b.ratio-a.ratio||a.id.localeCompare(b.id));
 let rank=0,previous=-1;
 for(const [i,row] of rows.entries()){if(!row.complete){row.rank=null;continue}if(row.ratio!==previous){rank=i+1;previous=row.ratio}row.rank=rank}
 return {xp:xp(normalized),visited:visited.size,places:buildings.length,solved:solved.size,missions:Object.keys(quests).length,inspected:normalized.inspected.length,rows};
}
export function localNickname(value){
 if(typeof value!=='string')return '';
 const name=value.trim().normalize('NFC');
 return /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,23}$/u.test(name)?name:'';
}
export function mountPlayerProgress(doc=document,storage){
 const panel=doc.getElementById('playerProgressPanel');if(!panel)return;
 const get=key=>{try{return storage?.getItem(key)||null}catch{return null}};
 const $=id=>doc.getElementById(id);
 function refresh(){
  const local=playerProgress(get(PROGRESS_KEY));
  $('playerProgressSummary').textContent=local.xp+' XP · '+local.solved+'/'+local.missions+' missions · '+local.visited+'/'+local.places+' lieux · '+local.inspected+' observations';
  $('playerNickname').value=localNickname(get(LOCAL_NICK_KEY));
  const list=$('playerDistrictStandings');list.replaceChildren();
  for(const row of local.rows){
   const li=doc.createElement('li');
   li.textContent=(row.rank===null?'—':row.rank+'.')+' '+row.name+' — '+row.complete+'/'+row.missions+' missions · '+row.visited+'/'+row.total+' lieux';
   list.append(li);
  }
 }
 panel.addEventListener('toggle',()=>{if(panel.open)refresh()});
 $('playerProgressRefresh').addEventListener('click',refresh);
 $('playerNicknameForm').addEventListener('submit',event=>{
  event.preventDefault();
  const raw=$('playerNickname').value,nick=localNickname(raw);
  if(raw.trim()&&!nick){$('playerNicknameStatus').textContent='Pseudo : 1 à 24 lettres, chiffres, espaces, tirets ou underscores.';return}
  try{
   if(nick)storage.setItem(LOCAL_NICK_KEY,nick);else storage.removeItem(LOCAL_NICK_KEY);
   $('playerNicknameStatus').textContent=nick?'Pseudo enregistré sur cet appareil seulement.':'Pseudo local effacé.';
  }catch{$('playerNicknameStatus').textContent='Stockage local indisponible.'}
  refresh();
 });
 refresh();
}
if(typeof document!=='undefined'){
 let storage;try{storage=globalThis.localStorage}catch{}
 mountPlayerProgress(document,storage);
}
