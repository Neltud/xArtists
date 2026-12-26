// Sound effects default on, but note browser policy: only a trusted gesture may start audio.
export const ambientPreferenceKey='culture-city-ambient-v1';
export function readAmbientPreference(storage){
 try{return storage?.getItem(ambientPreferenceKey)!=='off'}catch{return true}
}
export function createAmbientPreference({storage,createAudio,canStart=()=>true,onState=()=>{},onAudio=()=>{}}){
 let enabled=readAmbientPreference(storage),phase=enabled?'waiting':'off',active=null,pending=null,generation=0;
 const announce=()=>onState({enabled,phase});
 const save=()=>{try{storage?.setItem(ambientPreferenceKey,enabled?'on':'off')}catch{}};
 const close=audio=>{if(audio)try{void Promise.resolve(audio.stop()).catch(()=>{})}catch{}};
 function suspend(){
  generation++;const old=active,opening=pending;active=null;pending=null;onAudio(null);
  close(old);close(opening);phase=enabled?'waiting':'off';announce();
 }
 function gesture(trusted){
  if(trusted!==true||!enabled||phase!=='waiting'||active||pending||!canStart())return Promise.resolve(false);
  let audio;try{audio=createAudio()}catch{phase='unavailable';announce();return Promise.resolve(false)}
  if(!audio){phase='unavailable';announce();return Promise.resolve(false)}
  const ticket=++generation;pending=audio;phase='starting';announce();
  let started;try{started=audio.toggle()}catch{started=false}
  return Promise.resolve(started).catch(()=>false).then(running=>{
   if(ticket!==generation||!enabled){close(audio);return false}
   pending=null;
   if(running===true){active=audio;onAudio(audio);phase='running'}
   else{close(audio);phase='unavailable'}
   announce();return running===true;
  });
 }
 function toggle(trusted){
  if(trusted!==true)return Promise.resolve(false);
  enabled=!enabled;save();
  if(!enabled){suspend();return Promise.resolve(false)}
  phase='waiting';announce();return gesture(trusted);
 }
 announce();return {gesture,toggle,suspend,state:()=>({enabled,phase})};
}
