// Short introductions to the city. Stopping at a place only grants local
// discovery; quizzes, wallet permissions and services keep their existing rules.
const route=(id,title,lesson,stops)=>Object.freeze({id,title,lesson,stops:Object.freeze(stops)});
export const learningRoutes=Object.freeze([
 route('collectionneur','Art et culture','Lis une œuvre, compare les regards, puis découvre les métiers d’une exposition.',['museum','maison','editions','venues']),
 route('artiste','Création','Passe de ton atelier aux droits de l’œuvre, puis monte une exposition.',['studio','world-rights','gallery-builder','collective-gallery']),
 route('crypto','Crypto','Comprends ce que protège une clé, ce que représente un NFT et comment une DAO prend ses décisions. Aucun portefeuille requis.',['wallet','nft-factory','dao']),
 route('tech','Tech et IA','Découvre comment on reconstitue un objet en 3D, puis apprends à vérifier une réponse d’IA.',['twin','lab','lia']),
 route('finance','Finance','Comprends le pouvoir d’achat et compare un scénario simulé à de vraies observations. Ni cotation ni transaction.',['analytics','simulation','daily']),
 route('xbtc','XBTC · Les trois encres','Résous les quiz de la simulation, du portefeuille et du musée. Chaque réponse juste révèle une couche de l’estampe. Reviens ici pour choisir son cartel.',['simulation','wallet','museum']),
]);
export const districtDisplay=Object.freeze({explore:'Quartier des arts',create:'Quartier de la création',intelligence:'Quartier IA et tech',finance:'Quartier de la finance',workspace:'Quartier civique',community:'Quartier communautaire'});
const words=Object.freeze({'↑':'Tout droit','↗':'Légèrement à droite','→':'À droite','↘':'Derrière à droite','↓':'Fais demi-tour','↙':'Derrière à gauche','←':'À gauche','↖':'Légèrement à gauche'});
export function guidanceText(target,{cue,arrived=false,inside=null,routeReady=true}={}){
 if(!target)return 'Exploration libre · choisis un parcours dans le carnet';
 if(inside===target.id)return target.name+' · rejoins le guide du lieu';
 if(inside)return 'Rejoins la rue · destination suivante : '+target.name;
 if(arrived)return target.name+' · entrée à proximité';
 if(cue&&words[cue.direction])return target.name+' · '+cue.direction+' '+words[cue.direction]+' · '+cue.distance+' m jusqu’au prochain passage';
 return target.name+(routeReady?' · suis le tracé sur le plan':' · repère la destination sur le plan');
}
