// Read-only scene selection. No inventory, routing or mission state is changed.
const stories={
 'outdoor-echo':['Écho','Le bronze se replie sur lui-même.','Fais le tour. Où finit le ruban ?'],
 'outdoor-orbit':['Orbites','Ces anneaux se touchent ?','Décale-toi. La lumière passe entre les deux.'],
 'outdoor-strata':['Strates','La pierre porte le métal ?','Regarde le point où les deux matières se rencontrent.'],
 'water-memory':['La mémoire des eaux','Quelqu’un lisait au bord du canal.','On a retrouvé le livre sur le quai.'],
 'canal-book':['Le livre des eaux','L’encre a coulé sur la dernière page.','Approche. Quelques lignes restent lisibles.'],
 'canal-bridge':['Le pont','Deux quais, un seul reflet.','Traverse le pont pour voir ce que cache l’autre rive.'],
 'canal-north':['Le quai nord','D’ici, le pont paraît minuscule.','Garde cette vue en mémoire pour le quai sud.'],
 'canal-south':['Le quai sud','Le reflet du pont a changé.','Retrouve le point de vue du quai nord.'],
 path:['Le chemin secret','La piste continue au-delà du cartel.','Lis les indications avant de suivre les traces.'],
 frontier:['La lisière','Les empreintes s’arrêtent ici.','Vérifie sur le cartel la portion ouverte aujourd’hui.'],
 practice:['Atelier de physique','Elle roule encore toute seule !','Pousse la boule vers la première cible dorée.'],
 flight:['Vol électrique','Je vois trois anneaux sur la chaussée.','Franchis-les dans l’ordre, puis pose-toi.'],
 wave:['Sous la vague','Tout semble prêt à engloutir les barques.','Observe le petit triangle au loin.'],
 antibes:['Antibes','On entend la mer derrière les murs.','Cherche le départ de la promenade.'],
 promenade:['La promenade','Les terrasses épousent la pente.','Regarde où la côte disparaît derrière le relief.'],
 moon:['La passerelle lunaire','Trois silhouettes au bout du passage.','Chaque tour s’observe aussi depuis son étage.'],
 'lunar-seuil':['La tour du Seuil','Où commence le ciel ?','Observe la ligne entre la passerelle et la ville.'],
 'lunar-astre':['La tour de l’Astre','Cette lumière vient du sol ?','Monte pour comparer les deux points de vue.'],
 'lunar-maree':['La tour de la Marée','Le reflet semble respirer.','Compare sa couleur à celle de la tour voisine.']
}
function story(key){
 const item=stories[key]
 return item ? {key,title:item[0],lines:item.slice(1)} : null
}
export function sideScene(s){
 if(s.flight==='ready')return story('flight')
 if(s.flight==='flying'||s.driving||s.airborne)return null
 if(s.room){
  if(s.wave&&!s.waveCompleted)return story('wave')
  if(s.loot && !s.claimed){
   const key=s.loot==='key'
   if(key&&s.hasKey)return null
   const title=key?'La clé':s.hasKey?'Le coffre':'Le coffre fermé'
   const lines=key?['Une clé brille près du mur.','Réponds à la question avant de la prendre.']:
    s.hasKey?['La clé devrait convenir.','Essaie la serrure du coffre.']:['La serrure résiste.','Cherche la clé dans l’aile du bâtiment.']
   return {key:s.id+'/'+title,title,lines}
  }
  return null
 }
 if(s.practice&&s.done===0)return story('practice')
 if(s.art)return story(s.art)
 if(s.canal)return story(s.canal)
 if(s.frontier)return story('frontier')
 if(s.path)return story('path')
 if(s.promenade)return story('promenade')
 if(s.antibes)return story('antibes')
 if(s.tower)return story(s.tower)
 if(s.moon)return story('moon')
 if(s.relic)return {key:'relic/'+s.relic.id,title:s.relic.name,lines:[
   'Où retrouver cette relique ?', 'Suis le trajet vers '+s.place+'.']}
 return null
}
