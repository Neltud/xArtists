// Only the artist's verified locally packaged originals. No remote URLs or generated music.
export const ORIGINAL_MUSIC_ROOT='./audio/nelson-tuduri/';
const venues=Object.freeze(['radio','museum','gallery','shop']);
export function validateOriginalMusic(raw){
 if(raw?.version!==1||raw.credit!=='Nelson Tuduri'||!Array.isArray(raw.tracks)||raw.tracks.length>46)return [];
 const ids=new Set(),files=new Set(),result=[];
 for(const t of raw.tracks){
  const v=t?.venues??venues;
  if(!t||typeof t.id!=='string'||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(t.id)||typeof t.title!=='string'||!t.title.trim()||t.title.length>100||typeof t.file!=='string'||!/^[a-z0-9][a-z0-9-]{0,95}\.mp3$/.test(t.file)||!Array.isArray(v)||!v.length||v.some(x=>!venues.includes(x))||ids.has(t.id)||files.has(t.file))continue;
  ids.add(t.id);files.add(t.file);result.push(Object.freeze({id:t.id,title:t.title.trim(),file:t.file,venues:Object.freeze([...new Set(v)])}));
 }
 return Object.freeze(result);
}
export function originalMusicVenue({driving=false,buildingId=null,retail=false}={}){
 if(driving&&!buildingId)return 'radio';
 if(retail||['market','marketplace','shop','commerce'].includes(buildingId))return 'shop';
 if(buildingId==='museum')return 'museum';
 if(['collective-gallery','gallery-builder','gallery','studio'].includes(buildingId))return 'gallery';
 return null;
}
export function createOriginalMusic({request=fetch,createAudio=()=>new Audio(),onChange=()=>{}}={}){
 let tracks=[],scope=null,hidden=false,enabled=false,wanted=false,selected=null,audio=null,loading=false,loaded=false,error='',volume=.45,requestId=0;
 const failed=new Set(),lastByScope=new Map(),positions=new Map();
 const list=()=>tracks.filter(t=>t.venues.includes(scope));
 const playable=()=>list().filter(t=>!failed.has(t.id));
 const state=()=>({scope,enabled,wanted,playing:!!audio&&!audio.paused,loading,loaded,error,volume,tracks:list().map(t=>({...t,unavailable:failed.has(t.id)})),selected,credit:'Nelson Tuduri'});
 const emit=()=>onChange(state());
 function pause(){requestId++;if(audio&&selected&&Number.isFinite(audio.currentTime))positions.set(selected,audio.currentTime);audio?.pause();}
 function release(){pause();if(audio){audio.removeAttribute('src');audio.load();audio=null;}selected=null;}
 function makeAudio(){
  if(audio)return audio;
  audio=createAudio();audio.preload='none';audio.volume=volume;
  audio.addEventListener('ended',()=>{if(selected)positions.delete(selected);if(wanted&&!hidden&&scope){if(audio)audio.currentTime=0;step(1)}});
  audio.addEventListener('loadedmetadata',()=>{const p=positions.get(selected);if(Number.isFinite(p)&&p>0&&p<audio.duration){try{audio.currentTime=p}catch{}}});
  audio.addEventListener('error',()=>{if(!selected)return;failed.add(selected);pause();wanted=false;error='Morceau indisponible. Choisissez un autre titre.';emit()});
  audio.addEventListener('play',emit);audio.addEventListener('pause',emit);
  return audio;
 }
 function choose(id){
  const track=playable().find(t=>t.id===id);if(!track)return false;
  if(selected===track.id&&audio)return true;
  pause();const player=makeAudio();selected=track.id;lastByScope.set(scope,selected);player.src=ORIGINAL_MUSIC_ROOT+track.file;error='';return true;
 }
 async function start(){
  if(!enabled||!wanted||hidden||!scope)return false;
  const track=playable().find(t=>t.id===selected)||playable().find(t=>t.id===lastByScope.get(scope))||playable()[0];
  if(!track){error='Aucun morceau disponible dans ce lieu.';emit();return false}
  choose(track.id);const player=audio,token=++requestId;
  try{await player.play();if(token!==requestId||!scope||hidden||!wanted){if(player===audio&&!wanted||player!==audio||hidden||!scope)player.pause();return false;}error='';emit();return true}
  catch{if(token===requestId){wanted=false;error='Lecture bloquée. Appuyez sur Lecture pour réessayer.';emit()}return false}
 }
 async function load(){
  if(loaded||loading)return;
  loading=true;emit();
  try{const response=await request(ORIGINAL_MUSIC_ROOT+'manifest.json',{credentials:'same-origin',cache:'no-cache'});if(!response.ok)throw Error('catalogue unavailable');tracks=validateOriginalMusic(await response.json());error=tracks.length?'':'Catalogue musical indisponible.';}
  catch{tracks=[];error='Catalogue musical indisponible.'}
  finally{loading=false;loaded=true;emit();}
 }
 function context(next,isHidden=false){
  if(next!==null&&!venues.includes(next))next=null;
  const previous=scope,wasHidden=hidden;
  if(scope===next&&hidden===isHidden)return;
  pause();scope=next;hidden=isHidden;
  if(previous!==scope&&selected&&!playable().some(t=>t.id===selected))release();
  if(scope&&!loaded&&!loading)void load();
  if(scope&&enabled&&wanted&&!hidden&&(previous!==scope||wasHidden))void start();
  emit();
 }
 async function toggle(){
  if(!scope||hidden)return false;
  if(wanted){wanted=false;pause();emit();return false}
  enabled=true;wanted=true;emit();
  if(!loaded){await load();if(loading){wanted=false;error='Catalogue en chargement. Réessayez dans un instant.';emit();return false}}
  return start();
 }
 function step(delta){
  const available=playable();if(!enabled||!available.length)return false;
  const i=available.findIndex(t=>t.id===selected);const next=i<0?available[delta<0?available.length-1:0]:available[(i+(delta<0?-1:1)+available.length)%available.length];
  if(!choose(next.id))return false;if(wanted&&!hidden)void start();emit();return true;
 }
 function select(id){if(!enabled||!choose(id))return false;if(wanted&&!hidden)void start();emit();return true}
 function setVolume(value){const n=Number(value);if(!Number.isFinite(n))return;volume=Math.max(0,Math.min(1,n));if(audio)audio.volume=volume;emit()}
 function stop(){wanted=false;release();scope=null;emit()}
 return {context,toggle,step,select,setVolume,stop,state}
}
