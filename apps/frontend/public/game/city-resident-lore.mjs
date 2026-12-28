import {moduleTopic} from './city-module-locales.mjs';
import {buildings} from './city-map.mjs';
import {journeys} from './city-journeys.mjs';
import {NEIGHBORHOOD_COUNT} from './city-neighborhood-sites.mjs';

// Original fictional micro-stories. These are not assertions about what
// Nelson Tuduri's portraits mean, who owns them, or any physical artwork.
const places=new Map(buildings.map(b=>[b.id,b]));
const roles=Object.freeze({
 explore:['Je rassemble les impressions des visiteurs','Je dessine les ombres des façades','Je classe mes souvenirs d’expositions','Je travaille sur un carnet des matières','Je raconte les histoires que les quartiers m’inspirent'],
 create:['Je fabrique des maquettes imaginaires','Je tiens un carnet de croquis','Je compare les matières des œuvres','Je prépare une collection fictive','Je dessine des silhouettes et des vêtements'],
 intelligence:['Je compare des observations et des hypothèses','Je garde la trace de mes essais','Je recherche des informations vérifiables','Je dessine les réseaux de la ville','Je documente ce que les machines ne savent pas'],
 finance:['J’étudie la différence entre un prix et une valeur','Je m’exerce à distinguer simulation et réalité','Je m’intéresse aux règles de gouvernance','Je note les risques et les conditions des services','Je discute des usages de la finance, sans donner d’ordre'],
 workspace:['Je m’intéresse aux règles de la cité','Je guide les habitants qui cherchent un service','Je tiens un carnet de démarches fictives','Je veille à la clarté des informations','Je recueille les histoires du quartier'],
 community:['Je dessine un lieu pour les rencontres','Je prépare une exposition avec mes voisins','Je partage des idées de construction','Je prends soin des espaces communs','Je donne un coup de main aux nouveaux visiteurs']
});
const paletteNames=['carmin','ocre','doré','vert','vert','turquoise','cyan','bleu','bleu','violet','violet','rose'];
export function portraitAccentName(color){
 if(!Array.isArray(color)||color.length!==3||!color.every(x=>Number.isFinite(x)&&x>=0&&x<=1))return 'minéral';
 const [r,g,b]=color,max=Math.max(...color),min=Math.min(...color),d=max-min;
 if(d<.09)return 'minéral';
 let h=max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d;
 h=(h+6)%6;return paletteNames[Math.round(h*2)%12];
}
export const neighborhoodMemoryKey='culture-city-neighborhood-memory-v1';
const indexOf=id=>{const m=typeof id==='string'?/^local-(0|[1-9]\d{0,2})$/.exec(id):null;const n=m?Number(m[1]):-1;return n>=0&&n<NEIGHBORHOOD_COUNT?n:-1};
export function readNeighborhoodMemory(raw){
 let source;try{source=typeof raw==='string'?JSON.parse(raw):raw}catch{return Object.create(null)}
 const memory=Object.create(null);
 if(!source||typeof source!=='object'||Array.isArray(source))return memory;
 for(let i=0;i<NEIGHBORHOOD_COUNT;i++){const id='local-'+i;
  if(Object.hasOwn(source,id)&&Number.isSafeInteger(source[id])&&source[id]>0)memory[id]=Math.min(99,source[id]);
 }
 return memory;
}
function progressSet(values){return new Set((Array.isArray(values)?values:[]).filter(id=>places.has(id)))}
export function residentStory(p,progress={},rawMemory=null){
 const i=indexOf(p?.id),place=places.get(p?.place);
 if(i<0||!p.localResident||!place||typeof p.name!=='string')return null;
 const memory=readNeighborhoodMemory(rawMemory),encounters=memory[p.id]||0;
 memory[p.id]=Math.min(99,encounters+1);
 const visited=progressSet(progress?.visited),solved=progressSet(progress?.solved);
 const accent=portraitAccentName(p.color),origin=(roles[place.group]||roles.community)[i%5];
 let destination=place.id,cue;
 if(!visited.has(place.id))cue='Entre dans le lieu pour rencontrer son guide.';
 else if(!solved.has(place.id))cue='Tu connais le lieu ; son quiz peut compléter ta découverte.';
 else{
  // Continue in the actual authored journey, preferring the next unseen step.
  const relevant=journeys.filter(j=>j.stops.includes(place.id));
  const onward=relevant.flatMap(j=>j.stops.slice(j.stops.indexOf(place.id)+1));
  const next=onward.find(id=>!solved.has(id))||relevant.flatMap(j=>j.stops).find(id=>!solved.has(id)&&id!==place.id);
  if(next){destination=next;cue='Tu peux poursuivre vers '+places.get(next).name+'.'}
  else{destination=null;cue='Tu as terminé les étapes liées à mon lieu. Explore librement !';}
 }
 if(p.id==='local-234'&&p.artIndex===268){
  const intro=encounters===0?'Près de '+place.name+', j’observe les formes et leurs perspectives.':encounters===1?'Nous nous retrouvons ; mon œil flotte au-dessus des lignes de la ville.':'Bonjour à nouveau ; je continue à examiner les formes du quartier.';
  return {role:'Œil-cube fantastique · XA-0268',text:intro+' '+cue,destination,memory,accent,portraitNote:'Interprétation fantastique 3D du dessin : cube blanc, signes rouges et noirs, œil flottant et ruban doré ; histoire inventée.'};
 }
 if(p.id==='local-230'&&p.artIndex===264){
  const intro=encounters===0?'Près de '+place.name+', je recueille les histoires du quartier dans mes plumes dorées.':encounters===1?'Nous nous retrouvons, au pied de la galerie.':'Bonjour à nouveau ; j’écoute toujours les histoires de mon quartier.';
  return {role:'Oiseau fantastique · XA-0264',text:intro+' '+cue,destination,memory,accent,portraitNote:'Interprétation fantastique 3D du dessin : plumage ocre tacheté, ailes jaunes et vertes, masque indigo, bec doré ; histoire inventée.'};
 }
 if(p.id==='local-233'&&p.artIndex===267){
  const intro=encounters===0?'Près de '+place.name+', je nage dans l’air comme dans une mer imaginaire, entre les dessins et les rues.':encounters===1?'Nous nous retrouvons, au fil de mon courant d’air.':'Bonjour à nouveau ; mon courant me ramène dans le quartier.';
  return {role:'Poisson fantastique · XA-0267',text:intro+' '+cue,destination,memory,accent,portraitNote:'Interprétation fantastique 3D du dessin : poisson jaune et olive, museau vermillon, motifs d’encre et pipe indigo imaginaire. Son vol relève de la fiction ; histoire inventée.'};
 }
 const intro=encounters===0?origin+' près de '+place.name+'.':encounters===1?'On se retrouve près de '+place.name+'.':'Bonjour à nouveau, je suis toujours dans mon quartier.';
 // One of the five existing residents per site has a distinct editorial specialty.
 // Sfumato retains its five authored educator occupations and dialogue service.
 const specialty=i%5===1&&place.id!=='academy'?moduleTopic(place.id,'fr'):null;
 return {role:'Résident '+p.name+(specialty?' · '+specialty.title:''),...(specialty?{specialty:place.id}:{}),text:intro+' '+cue,destination,memory,accent,
  portraitNote:'Accent '+accent+' extrait de la palette du dessin et repris dans la tenue. Histoire du résident inventée ; sculpture anatomique individuelle en attente.'};
}
