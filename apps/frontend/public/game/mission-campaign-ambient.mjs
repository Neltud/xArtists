/** Local-only ambient sound bank, safe import and user-activated Web Audio mixer. */
import {AMBIENCE_FAMILIES} from './mission-campaign-architecture.mjs';
export const AMBIENT_SCHEMA='xartists.private-ambient-bank.v1';
export const MAX_AMBIENT_BYTES=3*1024*1024;
const families=new Set(AMBIENCE_FAMILIES),maxClip=420000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const title=v=>typeof v==='string'&&v.trim().length>0&&v.length<=100&&!/[\u0000-\u001f\u007f]/.test(v);
function plain(o,fields){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>fields.includes(k))}
export function parseAmbientBank(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_AMBIENT_BYTES)throw Error('Banque sonore trop volumineuse');
 let b;try{b=JSON.parse(raw)}catch{throw Error('JSON sonore invalide')}
 if(!plain(b,['schema','clips'])||b.schema!==AMBIENT_SCHEMA||!b.clips||typeof b.clips!=='object'||Array.isArray(b.clips)||Object.keys(b.clips).length===0||Object.keys(b.clips).some(k=>!families.has(k)))throw Error('Schéma sonore invalide');
 const clips=Object.fromEntries(Object.entries(b.clips).map(([k,c])=>{
  if(!plain(c,['label','mime','data','seconds'])||!title(c.label)||c.mime!=='audio/mpeg'||typeof c.data!=='string'||c.data.length<32||c.data.length>maxClip||c.data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(c.data)||typeof c.seconds!=='number'||!Number.isFinite(c.seconds)||c.seconds<.5||c.seconds>30)throw Error('Son local invalide');
  // MP3 header only: no URL, embedded HTML, script or arbitrary MIME.
  const h=atob(c.data.slice(0,12));
  if(!h.startsWith('ID3')&&!(h.charCodeAt(0)===255&&(h.charCodeAt(1)&224)===224))throw Error('Entête MP3 invalide');
  return [k,Object.freeze({...c})];
 }));
 return Object.freeze({schema:AMBIENT_SCHEMA,clips:Object.freeze(clips)});
}
export function ambienceForLocation(loc){
 if(loc?.design?.ambience&&families.has(loc.design.ambience))return loc.design.ambience;
 const type=loc?.archetype;
 if(type==='coast')return 'coast';if(['garden','desert','mountain','camp'].includes(type))return 'nature';
 if(['street','roof','market'].includes(type))return 'city';if(type==='cave')return 'cavern';
 if(['transit','airport','lab'].includes(type))return 'transit';return 'interior';
}
const defaultContext=()=>{const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Web Audio indisponible');return new C()};
export function createAmbientMixer({contextFactory=defaultContext,onChange=()=>{}}={}){
 let bank=null,ctx=null,master=null,current=null,enabled=false,activating=false,volume=.72,ducked=false,target=null,rev=0,status='Aucune banque sonore',cache=new Map();
 const live=new Set();
 const emit=()=>onChange(snapshot());
 function snapshot(){return {hasBank:Boolean(bank),enabled,activating,volume,target,label:bank?.clips[target]?.label||'',status,playing:current?.id||null}}
 function fadeOut(voice,seconds=.6){
  if(!voice||voice.stopped)return;voice.stopped=true;const t=ctx.currentTime,p=voice.gain.gain;
  p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(0,t+seconds);
  try{voice.source.stop(t+seconds+.04)}catch{}
 }
 function stopAll(seconds=.18){if(ctx)for(const voice of live)fadeOut(voice,seconds);current=null}
 function applyLevel(){if(!master||!ctx)return;const t=ctx.currentTime,p=master.gain;p.cancelScheduledValues(t);p.setTargetAtTime(volume*(ducked?.42:1),t,.20)}
 function setBank(value){rev++;stopAll();enabled=false;activating=false;bank=value;cache=new Map();status=bank?Object.keys(bank.clips).length+' ambiances chargées. Activez le son pour les écouter.':'Aucune banque sonore';emit()}
 async function decoded(id){
  if(cache.has(id))return cache.get(id);
  const c=bank?.clips[id];if(!c)throw Error('Ambiance absente');
  const bytes=Uint8Array.from(atob(c.data),x=>x.charCodeAt(0)),promise=ctx.decodeAudioData(bytes.buffer).then(buffer=>{if(!buffer||!Number.isFinite(buffer.duration)||Math.abs(buffer.duration-c.seconds)>1.2)throw Error('Durée audio incohérente');return buffer});
  cache.set(id,promise);try{return await promise}catch(e){if(cache.get(id)===promise)cache.delete(id);throw e}
 }
 async function startTarget(){
  const id=target,version=++rev;
  if(!enabled||!bank||!ctx)return;
  if(!id||!bank.clips[id]){stopAll();status='Ambiance non fournie pour ce lieu';emit();return}
  if(current?.id===id&&!current.stopped){status=bank.clips[id].label;emit();return}
  try{
   status='Chargement sonore…';emit();const buffer=await decoded(id);
   if(version!==rev||!enabled||target!==id)return;
   const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime,voice={id,source,gain,stopped:false};
   source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration;source.connect(gain);gain.connect(master);
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.9);
   source.onended=()=>{live.delete(voice);try{source.disconnect();gain.disconnect()}catch{}};
   source.start(t);live.add(voice);if(current)fadeOut(current,.9);current=voice;status=bank.clips[id].label;emit();
  }catch(e){if(version!==rev)return;status='Ambiance indisponible : '+(e.message||'décodage impossible');stopAll();emit()}
 }
 function select(id){if(id!==null&&!families.has(id))return;if(target===id){if(enabled&&!current)void startTarget();return}target=id;if(enabled)void startTarget();else emit()}
 async function enable(){
  if(!bank){status='Importez une banque sonore';emit();return false}
  if(enabled)return true;if(activating)return false;
  const version=++rev;activating=true;status='Activation audio…';emit();
  try{
   if(!ctx){ctx=contextFactory();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination)}
   await ctx.resume();if(version!==rev)return false;activating=false;enabled=true;applyLevel();await startTarget();return enabled;
  }catch(e){if(version!==rev)return false;activating=false;enabled=false;status='Son indisponible : '+(e.message||'Web Audio');emit();return false}
 }
 function disable(){rev++;activating=false;enabled=false;stopAll();status=bank?'Son désactivé':'Aucune banque sonore';emit()}
 function setVolume(v){volume=clamp(Number(v),0,1);applyLevel();emit()}
 function setDucked(v){v=Boolean(v);if(v===ducked)return;ducked=v;applyLevel()}
 return Object.freeze({setBank,select,enable,disable,setVolume,setDucked,snapshot});
}
