import {journeys} from './city-journeys.mjs';
// Short introductions to the city. Stopping at a place only grants local
// discovery; quizzes, wallet permissions and services keep their existing rules.
const route=(id,title,lesson,stops)=>Object.freeze({id,title,lesson,stops:Object.freeze(stops)});
export const learningRoutes=Object.freeze([
 route('collectionneur','Art et culture','Lis une œuvre, compare les regards, puis découvre les métiers d’une exposition.',['museum','maison','editions','venues']),
 route('artiste','Création','Passe de ton atelier aux droits de l’œuvre, puis monte une exposition.',['studio','world-rights','gallery-builder','collective-gallery']),
 route('crypto','Crypto','Comprends ce que protège une clé, ce que représente un NFT et comment une DAO prend ses décisions. Aucun portefeuille requis.',['wallet','nft-factory','dao']),
 route('tech','Tech et IA','Découvre comment on reconstitue un objet en 3D, puis apprends à vérifier une réponse d’IA.',['twin','lab','lia']),
 route('finance','Finance','Comprends le pouvoir d’achat et compare un scénario simulé à de vraies observations. Ni cotation ni transaction.',['analytics','simulation','daily']),
 route('culture-generale','Arts, techniques et civilisations','Sept escales : de la carte des routes de la soie au centre de contrôle d’Apollo 11. Cherche un indice à chaque terminal.',['tours','history','editions','studio','academy','gallery-builder','command']),
 route('xbtc','XBTC · Les trois encres','Résous les quiz de la simulation, du portefeuille et du musée. Chaque réponse juste révèle une couche de l’estampe. Reviens ici pour choisir son cartel.',['simulation','wallet','museum']),
]);
// Keep seven learning introductions, plus the same nine canonical
// service journeys also shown on the dApp pages. IDs cannot collide.
export const completeLearningRoutes=Object.freeze(journeys.map(j=>route('parcours-'+j.id,j.title,'Parcours complet · visite chaque lieu et réponds à son quiz. Les services conservent leurs propres conditions d’accès.',j.stops)));
export const allLearningRoutes=Object.freeze([...learningRoutes,...completeLearningRoutes]);
export function routeFromPage(id,place){
 return completeLearningRoutes.find(j=>j.id===id&&j.stops.includes(place))||null;
}
// An explicit, unsolved page stop takes precedence over the first unfinished
// step; on a normal reload resume the saved journey without changing progress.
export function initialJourneyStop(id,progress,pageStop=null){
 const route=allLearningRoutes.find(j=>j.id===id);
 if(!route)return null;
 if(pageStop&&route.stops.includes(pageStop)&&!progress.solved.includes(pageStop))return pageStop;
 return route.stops.find(stop=>!progress.solved.includes(stop))||null;
}
export function journeyStepState(route,progress){
 return route.stops.map((id,index)=>({id,index:index+1,status:progress.solved.includes(id)?'solved':progress.visited.includes(id)?'visited':'undiscovered'}));
}
export const districtDisplay=Object.freeze({explore:'Quartier des arts',create:'Quartier de la création',intelligence:'Quartier IA et tech',finance:'Quartier de la finance',workspace:'Quartier civique',community:'Quartier communautaire'});
const words=Object.freeze({'↑':'Tout droit','↗':'Légèrement à droite','→':'À droite','↘':'Derrière à droite','↓':'Fais demi-tour','↙':'Derrière à gauche','←':'À gauche','↖':'Légèrement à gauche'});
export function guidanceText(target,{cue,arrived=false,inside=null,routeReady=true}={}){
 if(!target)return 'Exploration libre · choisis un parcours dans le carnet';
 if(inside===target.id)return target.name+' · rejoins le guide du lieu';
 if(inside)return 'Rejoins la rue · destination suivante : '+target.name;
 if(arrived)return target.name+(target.parcel?' · parcelle à proximité':target.openAir?' · œuvre à proximité':' · entrée à proximité');
 if(cue&&words[cue.direction])return cue.direction+' '+words[cue.direction]+' · '+cue.distance+' m jusqu’au prochain passage · '+target.name;
 return target.name+(routeReady?' · suis le tracé sur le plan':' · repère la destination sur le plan');
}

// Describe what the canvas is actually showing, not the global city map
// when the player is inside a local floor plan.
export function mapPresentation({building=null,shared=false,stair=false,museum=false}={}){
 if(!building)return {id:'street',title:'Plan de la ville',eyebrow:'NAVIGATION URBAINE',height:104,key:'Flèche blanche : ta position et ton regard. Vert clair : itinéraire et destination.',legend:true};
 if(stair&&!shared)return {id:building+':passage',title:'Plan du passage',eyebrow:'ORIENTATION INTÉRIEURE',height:160,key:'Flèche blanche : ta position. Suis le passage jusqu’au palier.',legend:false};
 if(shared||museum)return {id:building+':shared',title:museum?'Plan du musée':'Plan du bâtiment',eyebrow:'ORIENTATION INTÉRIEURE',height:190,key:shared?'Flèche blanche : ta position. Les passages relient les salles. Losange doré : sortie vers la rue.':'Flèche blanche : ta position. Portes numérotées. Losange doré : sortie ou retour au couloir.',legend:false};
 return {id:building+':room',title:'Plan de la salle',eyebrow:'ORIENTATION INTÉRIEURE',height:160,key:'Flèche blanche : ta position. Violet : découverte. Bleu : porte. Vert : terminal. Losange doré : sortie ou retour à l’accueil.',legend:false};
}
