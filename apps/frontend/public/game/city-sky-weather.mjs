// Local, deterministic sky treatment. Never changes physics or claims real weather.
const profiles=Object.freeze({
 clear:Object.freeze({cloud:.16,haze:.02,label:'Ciel dégagé'}),
 cloud:Object.freeze({cloud:.64,haze:.15,label:'Nuageux'}),
 mist:Object.freeze({cloud:.78,haze:.42,label:'Brume légère'}),
});
const cycle=['clear','cloud','mist','cloud'];
const duration=90,transition=22;
export function normalizeSkyMode(mode){return ['auto',...Object.keys(profiles)].includes(mode)?mode:'auto'}
export function skyWeather(seconds,{mode='auto',inside=false,cinematic=false,reduced=false,performance=false,lunar=0}={}){
 const t=Number.isFinite(seconds)?Math.max(0,seconds):0,selection=normalizeSkyMode(mode);
 if(inside||cinematic)return {cloud:0,haze:0,driftX:0,driftZ:0,label:'Décor fixe'};
 const index=Math.floor(t/duration)%cycle.length,phase=t%duration;
 const before=profiles[cycle[(index+cycle.length-1)%cycle.length]],after=profiles[cycle[index]];
 const x=Math.min(1,phase/transition),blend=x*x*(3-2*x);
 // Begin clear and crossfade every subsequent state, with no sudden wrap.
 const a=selection!=='auto'?profiles[selection]:reduced||t<duration?profiles.clear:before;
 const b=selection!=='auto'?profiles[selection]:reduced||t<duration?profiles.clear:after;
 const strength=1-Math.max(0,Math.min(1,Number.isFinite(lunar)?lunar:0));
 const drift=reduced||performance?0:(t%2400)*Math.PI/1200;
 return {
  cloud:(a.cloud+(b.cloud-a.cloud)*blend)*strength,
  haze:Math.min(.42,a.haze+(b.haze-a.haze)*blend)*strength,
  driftX:reduced||performance?0:Math.sin(drift)*.9,
  driftZ:reduced||performance?0:(1-Math.cos(drift))*.6,
  label:blend<.5?a.label:b.label,
 };
}
