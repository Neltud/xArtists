import {streetGatherings} from '../../city-street-gatherings.mjs';
import {personality,response} from '../../city-social.mjs';

const cast=streetGatherings.flatMap(group=>group.names.map((name,i)=>({
 id:'gather-'+group.id+'-'+i,name,traits:personality('gather-'+group.id+'-'+i)
})));
const situations=[
 ['veut terminer son croquis','attend pour prendre une photo'],
 ['veut suivre le groupe','préfère revenir sur ses pas'],
 ['souhaite enregistrer les sons du lieu','répète son commentaire à voix haute'],
 ['propose une visite rapide','demande une pause à chaque étape'],
 ['veut prendre une photo de groupe','ne souhaite pas apparaître sur la photo'],
 ['cherche un endroit calme','lance un débat sur la restauration du site']
];
const lines={
 protest:'Je voudrais qu’on m’écoute aussi !',
 withdraw:'Je vais prendre un peu de recul.',
 listen:'D’accord, raconte-moi ce qui te gêne.',
 mediate:'On peut trouver une solution pour tout le monde.',
 yield:'Vas-y, je peux attendre.'
};
const visits=new Map();
export function renderEncounter(root,site,index,world,sites,t=x=>x){
 const a=cast[index%cast.length],b=cast[(index+3+Math.floor(index/cast.length))%cast.length];
 const [one,two]=situations[index%situations.length];
 const box=document.createElement('section');
 root.append(box);
 function add(tag,text){
  const child=document.createElement(tag);
  child.textContent=text;box.append(child);return child;
 }
 add('h3',t('Scène fictive')+' · '+site);
 add('p',a.name+' '+t(one)+'. '+b.name+' '+t(two)+'.');
 const log=add('p','');
 log.setAttribute('aria-live','polite');
 const state=visits.get(site)??{tension:.77,turn:0};
 visits.set(site,state);
 const actions=[];
 const journey=world?add('p',''):null;
 const travel=world?add('button',''):null;
 function itinerary(){
  const trip=world.trip(),here=trip?.site===index;
  const id=trip?.id??'citizen-'+index%15;
  const who=t('Voyageur nº')+' '+(Number(id.slice(8))+1);
  journey.textContent=trip?who+' · '+sites[trip.site].Site+' · '+t('Retour automatique dans cinq minutes au plus.'):
   who+' · '+t('Navette de Culture City disponible pour une expédition fictive.');
  travel.textContent=here?(state.tension<=.25?t('Rentrer après la médiation'):t('Rentrer en ville')):
   trip?t('Déjà en voyage'):t('Inviter à')+' '+site;
  travel.disabled=!!trip&&!here||!world.persistent();
  if(!world.persistent())journey.textContent=t('Voyage indisponible sans stockage local.');
  travel.onclick=()=>{
   if(here)world.homecoming(index,state.tension<=.25?a.id:null);
   else world.depart(id,index);
   if(!here&&world.trip()?.site===index){
    state.turn=0;state.tension=.77;
   }
   update();
  };
 }
 function update(){
  const actor=state.turn%2?b:a;
  const mode=response(actor.traits,state.tension);
  const settled=state.tension<=.25;
  log.textContent=settled?t('Accord trouvé.')+' '+a.name+' '+t('et')+' '+b.name+' '+t('reprennent la visite ensemble.'):
   actor.name+' — « '+t(lines[mode])+' »';
  actions.forEach(button=>button.hidden=settled);
  reset.hidden=!settled;
  if(world)itinerary();
 }
 for(const [label,effect] of [
  ['Écouter chacun',t=>.21+.22*t.empathy],
  ['Proposer un compromis',t=>.17+.28*t.patience],
  ['Presser le groupe',t=>-.24*t.confidence]
 ]){
  const button=add('button',t(label));
  actions.push(button);
  button.onclick=()=>{
   const actor=state.turn%2?b:a;
   state.tension=Math.min(1,state.tension-effect(actor.traits));
   state.turn++;update();
   if(!reset.hidden)reset.focus();
  };
 }
 const reset=add('button',t('Rejouer la scène'));
 reset.onclick=()=>{state.turn=0;state.tension=.77;update();actions[0].focus();};
 update();
}
