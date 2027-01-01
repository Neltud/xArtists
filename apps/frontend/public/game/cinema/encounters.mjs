import {levels} from './levels.mjs'
import {narrativeMissions} from '../city-narrative.mjs'
import {createLocalDialogueVoice} from '../city-npc-conversation.mjs'

// Two authored beats per canonical objective. Only the game owns progress.
export const exchanges = new Map([
 ['guide','Mon carnet commence par une rue sans nom.','Regarde les couleurs des quartiers. Où sommes-nous ?'],
 ['museum','Ce visage me suit quand je marche.','Décale-toi encore. Que vois-tu de profil ?'],
 ['maison','Cette ligne tremble. Un défaut ?','Peut-être la trace d’un outil disparu.'],
 ['tours','Comment cette perle a-t-elle traversé la mer ?','Suis les escales de ceux qui la portaient.'],
 ['history','Deux récits et une seule date. Qui croire ?','On a retrouvé une lettre. Commençons par là.'],
 ['editions','Pourquoi garder une page aussi raturée ?','Compare-la au livre. Quel mot a disparu ?'],
 ['venues','On entend le souffle des coulisses.','Passe au dernier rang. La voix porte encore ?'],
 ['daily','Tout le quartier raconte la même histoire.','Qui était là quand ça s’est passé ?'],
 ['studio','Tu as laissé le centre de la toile vide.','Ferme un œil. Où va ton regard ?'],
 ['twin','Le dos du buste est tout lisse.','C’est le côté que personne n’a photographié.'],
 ['academy','Tu refais le même geste depuis une heure.','Cette fois, regarde la pression du poignet.'],
 ['lab','La couleur a changé sous la lampe.','Essayons la même lumière sur un témoin.'],
 ['gallery-builder','On perd la sculpture derrière ce mur.','Imagine le trajet depuis le seuil.'],
 ['collective-gallery','Il manque un nom sur le cartel.','Retrouvons la personne qui a fait le tirage.'],
 ['makers-house','J’ai dessiné cette salle. Je peux la céder ?','Relisons ensemble ce que permet le contrat.'],
 ['world-rights','La photo est prête pour l’affiche.','Attends. Qui a autorisé cette diffusion ?'],
 ['legal','J’ai acheté la toile. Et les reproductions ?','Ouvre le dossier des droits avec moi.'],
 ['nft-factory','Les deux fichiers ont le même nom.','Comparons leurs empreintes avant de conclure.'],
 ['rwa','Ce certificat appartient à quelle sculpture ?','Cherche le numéro gravé sous le socle.'],
 ['market','L’œuvre est exposée. Elle est déjà vendue ?','Lis la fiche. Que confirme-t-elle vraiment ?'],
 ['auction','Le marteau est encore sur la table.','Observe le déroulé sans faire d’offre.'],
 ['portfolio','Pourquoi garder un billet de train ici ?','Il raconte le premier voyage du tableau.'],
 ['ads','Cette affiche ressemble à un avis municipal.','Regarde en bas. Qui paie pour ce message ?'],
 ['tip','Le toit de l’atelier prend l’eau.','Voyons comment le mécénat a aidé les voisins.'],
 ['app','Le même dessin apparaît dans trois salles.','Retrouve le service qui les relie.'],
 ['identity','Tu as besoin de mon adresse pour entrer ?','Vérifions quelles informations sont utiles.'],
 ['account','Mon nom est là, mais la porte reste close.','Quel accès ton profil indique-t-il ?'],
 ['wallet','Une clé peut tenir dans un carnet ?','Garde tes secrets. On étudie un exemple.'],
 ['payments','Le devis suffit comme reçu ?','Regarde la date et le statut du document.'],
 ['sale','Le prix tient sur une ligne. Et la suite ?','Repère les conditions et le délai annoncé.'],
 ['packs','Ces deux formules portent le même emblème.','Compare ce que chacune permet de faire.'],
 ['status','Les lampes sont allumées. Tout fonctionne ?','Vérifie chaque service sur le tableau.'],
 ['lightning','Mon message a pris un drôle de détour.','Suis son trajet de relais en relais.'],
 ['entities','Deux noms reliés par un trait. Des associés ?','Lis la légende avant de leur prêter un lien.'],
 ['agents','Je lui ai demandé de classer les dossiers.','A-t-il aussi le droit de les partager ?'],
 ['lia','Tu sembles sûre de toi, LIA.','Demande-moi mes sources. Vérifions ensemble.'],
 ['simulation','Sur le modèle, la passerelle tient.','Que faudrait-il mesurer sur le terrain ?'],
 ['command','Deux équipes signalent des résultats opposés.','Comparons leurs relevés avant de décider.'],
 ['analytics','Cette courbe grimpe presque à la verticale !','Regarde où commence son axe.'],
 ['trading','Et si le cours repartait dans l’autre sens ?','Teste cette hypothèse sur le simulateur.'],
 ['tro','Ce jeton ouvre une porte ?','Cherche les usages décrits dans le registre.'],
 ['tro-crosschain','Même symbole sur deux réseaux. On traverse ?','D’abord, vérifions leur compatibilité.'],
 ['staking','Pourquoi ce registre porte plusieurs signatures ?','Examine le travail des validateurs.'],
 ['liquidity','Une réserve se vide et l’autre se remplit.','Suis les deux niveaux sur la maquette.'],
 ['hatom','Et si la garantie perdait de sa valeur ?','Observons les limites du modèle.'],
 ['burnify','Le total a changé pendant la nuit.','Quelle trace explique cette différence ?'],
 ['dao','La présidente connaît un des candidats.','Comment rendre ce lien visible avant le vote ?'],
 ['civic-hall','Mon carnet est plein. Qu’est-ce qu’on en fait ?','Relis la première page. La rue attend son nom.']
].map(([id,q,a])=>[id,[q,a]]))
const missions = new Map(narrativeMissions.map(m=>[m.id,m]))

const rooms={
  "guide": {
    "wing": [
      "Quelle rue rejoint le musée ?",
      "Suis le quartier des arts."
    ],
    "upper": [
      "Et depuis les toits ?",
      "Dessine ton propre chemin de retour."
    ]
  },
  "museum": {
    "wing": [
      "La même spirale sur deux continents ?",
      "Regarde les dates avant de relier les motifs."
    ],
    "upper": [
      "Pourquoi tant de blanc ?",
      "Contourne le vide. Le cadre change avec toi."
    ],
    "modern": [
      "La surface semble rugueuse.",
      "Observe les reliefs sous une lumière rasante."
    ],
    "cabinet": [
      "Ce fragment tient dans la paume.",
      "Et pourtant, il raconte tout un voyage."
    ]
  },
  "maison": {
    "wing": [
      "Qui posait près de la fenêtre ?",
      "Une amie du peintre. Elle aussi peignait."
    ],
    "upper": [
      "Ces initiales me disent quelque chose.",
      "Compare-les à la signature du portrait."
    ]
  },
  "tours": {
    "wing": [
      "La perle vient de ce port ?",
      "C’est là qu’on en perd la trace."
    ],
    "upper": [
      "Le bateau a changé de cap ?",
      "La saison des vents explique le détour."
    ]
  },
  "history": {
    "wing": [
      "La lettre porte deux dates.",
      "Distingue le jour écrit du jour d’envoi."
    ],
    "upper": [
      "Qui a consulté cette page ?",
      "Regarde l’ordre des entrées au registre."
    ]
  },
  "editions": {
    "wing": [
      "On voit les lettres à l’envers !",
      "Imagine-les pressées contre le papier."
    ],
    "upper": [
      "Tu as rétabli le mot ?",
      "Je l’ai gardé dans une note en marge."
    ]
  },
  "venues": {
    "wing": [
      "Le foyer résonne autrement.",
      "Les rideaux changent tout. Écoute."
    ],
    "upper": [
      "On joue à quelle heure ?",
      "La troupe attend le retour du dernier car."
    ]
  },
  "daily": {
    "wing": [
      "Un témoin a appelé.",
      "Qu’a-t-il vu de ses propres yeux ?"
    ],
    "upper": [
      "Le titre a changé depuis ce matin.",
      "Cherche la trace de la correction."
    ]
  },
  "studio": {
    "wing": [
      "C’est du sable sous la couleur ?",
      "Regarde la façon dont les grains accrochent la lumière."
    ],
    "upper": [
      "Le centre est encore vide.",
      "Il attend le dessin que tu choisiras."
    ]
  },
  "twin": {
    "wing": [
      "Il faut tourner autour de la pièce ?",
      "Garde une partie de la vue précédente."
    ],
    "upper": [
      "Le modèle semble complet.",
      "Même les zones jamais vues par l’objectif ?"
    ]
  },
  "academy": {
    "wing": [
      "Le trait s’épaissit dans le virage.",
      "Laisse ton coude guider la courbe."
    ],
    "upper": [
      "Qui enseignait ce geste ?",
      "Cherche le récit de son apprentissage."
    ]
  },
  "lab": {
    "wing": [
      "La lumière rase révèle des creux.",
      "Quelle ombre suit le relief ?"
    ],
    "upper": [
      "On conserve les essais ratés ?",
      "Surtout ceux qui contredisent nos attentes."
    ]
  },
  "gallery-builder": {
    "wing": [
      "La maquette tient dans ma main.",
      "Essaie de voir à hauteur d’enfant."
    ],
    "upper": [
      "Comment revenir à la sortie ?",
      "Trace le parcours sans couper les cloisons."
    ]
  },
  "collective-gallery": {
    "wing": [
      "Cette série a plusieurs auteurs ?",
      "Chacun a repris le trait du précédent."
    ],
    "upper": [
      "Le public peut participer ?",
      "Demandons aux artistes ce qu’ils souhaitent partager."
    ]
  },
  "makers-house": {
    "wing": [
      "Le toit paraît suspendu.",
      "Repère les appuis du prototype."
    ],
    "upper": [
      "Où finit mon terrain ?",
      "Compare ton dessin aux limites de la parcelle."
    ]
  },
  "world-rights": {
    "wing": [
      "Le nom du photographe manque.",
      "Reprenons la piste depuis le premier tirage."
    ],
    "upper": [
      "L’accord vaut aussi pour le livre ?",
      "Cherche les supports mentionnés."
    ]
  },
  "legal": {
    "wing": [
      "Le cadre fait partie de la vente ?",
      "Qu’ont écrit les deux parties ?"
    ],
    "upper": [
      "Où trouver la bonne version ?",
      "Commence par vérifier la date du texte."
    ]
  },
  "nft-factory": {
    "wing": [
      "Une image manque dans la série.",
      "Quel numéro vient après la lacune ?"
    ],
    "upper": [
      "L’adresse du fichier a changé.",
      "Vérifions aussi son contenu."
    ]
  },
  "rwa": {
    "wing": [
      "Une fissure près du socle ?",
      "Elle figure sur la photo d’origine."
    ],
    "upper": [
      "Deux certificats pour une seule pièce ?",
      "Regarde lequel mentionne la restauration."
    ]
  },
  "market": {
    "wing": [
      "L’artiste expose aussi ses essais.",
      "Vois comment le motif a évolué."
    ],
    "upper": [
      "Qui détenait cette série avant nous ?",
      "Commence par le catalogue de sa première exposition."
    ]
  },
  "auction": {
    "wing": [
      "Pourquoi ces petites plaques ?",
      "Elles distinguent les participants à la vente."
    ],
    "upper": [
      "Deux estimations différentes ?",
      "Lis les réserves de chaque expert."
    ]
  },
  "portfolio": {
    "wing": [
      "Les mêmes bleus reviennent partout.",
      "C’était le fil conducteur de la collection."
    ],
    "upper": [
      "Un numéro a été rayé.",
      "L’objet est peut-être parti en prêt."
    ]
  },
  "ads": {
    "wing": [
      "Pourquoi ce rouge si vif ?",
      "Recule jusqu’à lire le message d’un regard."
    ],
    "upper": [
      "Le portrait peut rester sur l’affiche ?",
      "Relis la durée de l’autorisation."
    ]
  },
  "tip": {
    "wing": [
      "Ils veulent aussi réparer le four.",
      "Quel projet sert à tout le quartier ?"
    ],
    "upper": [
      "Qui a financé les premières briques ?",
      "Retrouve les contributeurs du premier atelier."
    ]
  },
  "app": {
    "wing": [
      "Où les visiteurs commencent-ils ?",
      "Chacun arrive ici avec une envie différente."
    ],
    "upper": [
      "Deux services pour une même image ?",
      "L’un la conserve, l’autre la présente."
    ]
  },
  "identity": {
    "wing": [
      "Qui a signé ce papier ?",
      "Identifie d’abord son émetteur."
    ],
    "upper": [
      "On garde toutes les copies ?",
      "Demande pourquoi chacune est conservée."
    ]
  },
  "account": {
    "wing": [
      "Deux habitants portent le même nom.",
      "Ne confonds pas leurs espaces personnels."
    ],
    "upper": [
      "Puis-je changer ce que les autres voient ?",
      "Repère les réglages de visibilité."
    ]
  },
  "wallet": {
    "wing": [
      "Puis-je regarder sans connecter de compte ?",
      "Oui. Reste sur la démonstration."
    ],
    "upper": [
      "On me réclame ma phrase secrète.",
      "Ne la partage jamais. Fermons cette demande."
    ]
  },
  "payments": {
    "wing": [
      "Ce reçu correspond à quel devis ?",
      "Compare les références des deux documents."
    ],
    "upper": [
      "Et si le paiement est interrompu ?",
      "Cherche le dernier état confirmé."
    ]
  },
  "sale": {
    "wing": [
      "Deux offres au même prix ?",
      "Compare ce qui est inclus."
    ],
    "upper": [
      "La livraison est prévue quand ?",
      "Repère le délai et son point de départ."
    ]
  },
  "packs": {
    "wing": [
      "Qui prend en charge ma demande ?",
      "Lis le rôle de chaque assistant."
    ],
    "upper": [
      "Ce service a une limite ?",
      "Cherche la durée et les usages compris."
    ]
  },
  "status": {
    "wing": [
      "Un seul voyant s’est éteint.",
      "Quel service en dépend ?"
    ],
    "upper": [
      "La panne a duré longtemps ?",
      "Compare les heures du premier et du dernier signal."
    ]
  },
  "lightning": {
    "wing": [
      "Deux chemins relient ces points.",
      "Imagine que l’un soit coupé."
    ],
    "upper": [
      "Ce délai est inhabituel ?",
      "Compare-le aux mesures précédentes."
    ]
  },
  "entities": {
    "wing": [
      "Pourquoi deux traits différents ?",
      "L’un décrit un prêt, l’autre un don."
    ],
    "upper": [
      "Même nom, même personne ?",
      "Cherche une seconde source indépendante."
    ]
  },
  "agents": {
    "wing": [
      "Les deux assistants ont le même dossier.",
      "Qui lit et qui vérifie ?"
    ],
    "upper": [
      "Peut-on retirer une autorisation ?",
      "Regarde sa portée et sa durée."
    ]
  },
  "lia": {
    "wing": [
      "J’ai trouvé une autre explication.",
      "Quelle observation nous départagerait ?"
    ],
    "upper": [
      "Il manque une référence.",
      "Laissons la conclusion ouverte."
    ]
  },
  "simulation": {
    "wing": [
      "La passerelle bouge sous le vent.",
      "Change un seul paramètre à la fois."
    ],
    "upper": [
      "On avait supposé le sol stable.",
      "Recommence en faisant varier cet appui."
    ]
  },
  "command": {
    "wing": [
      "Quelle équipe a vu le signal ?",
      "Regarde les heures de passage."
    ],
    "upper": [
      "Qui a retenu cette solution ?",
      "Retrouve la décision et ses motifs."
    ]
  },
  "analytics": {
    "wing": [
      "La moyenne me paraît élevée.",
      "Une seule valeur peut-elle la déplacer ?"
    ],
    "upper": [
      "Qui manque dans cette enquête ?",
      "Vérifie comment le groupe a été choisi."
    ]
  },
  "trading": {
    "wing": [
      "Tout bouge en même temps.",
      "Choisis une période pour ton observation."
    ],
    "upper": [
      "La simulation oublie les frais ?",
      "Ajoute-les et compare les scénarios."
    ]
  },
  "tro": {
    "wing": [
      "Cette règle a toujours existé ?",
      "Relis la première version du protocole."
    ],
    "upper": [
      "Deux versions portent le même titre.",
      "Cherche la date de révision."
    ]
  },
  "tro-crosschain": {
    "wing": [
      "Les deux réseaux se ressemblent.",
      "Vérifie leurs identifiants."
    ],
    "upper": [
      "Un passage est indiqué sur la carte.",
      "Une ligne dessinée suffit-elle à prouver un lien ?"
    ]
  },
  "staking": {
    "wing": [
      "Les validateurs sont tous d’accord ?",
      "Observe comment le réseau tranche."
    ],
    "upper": [
      "Que se passe-t-il en cas d’absence ?",
      "Lis les conditions de participation."
    ]
  },
  "liquidity": {
    "wing": [
      "Le premier niveau a baissé.",
      "Où se trouve la différence ?"
    ],
    "upper": [
      "Et si la réserve devient très petite ?",
      "Observe l’effet sur le modèle."
    ]
  },
  "hatom": {
    "wing": [
      "À quoi sert ce seuil ?",
      "Vois comment le modèle réagit autour de lui."
    ],
    "upper": [
      "La garantie reste identique ?",
      "Sa valeur peut varier au fil du temps."
    ]
  },
  "burnify": {
    "wing": [
      "Une partie du total a disparu.",
      "Compare les quantités avant et après."
    ],
    "upper": [
      "Comment vérifier le changement ?",
      "Cherche la trace de l’opération."
    ]
  },
  "dao": {
    "wing": [
      "Qui peut prendre la parole ?",
      "Regarde les règles de la séance."
    ],
    "upper": [
      "Le vote était serré ?",
      "Retrouve le compte rendu du débat."
    ]
  },
  "civic-hall": {
    "wing": [
      "Tout le monde propose un autre nom.",
      "Écoute d’abord ceux qui vivent dans la rue."
    ],
    "upper": [
      "Et si on l’appelait passage des Ateliers ?",
      "Écris-le au crayon. Les voisins décideront."
    ]
  }
}

export function scriptFor(id,room) {
  const mission=missions.get(id)
  const title=room.title || mission?.title || 'Culture City'
  if(mission && !room.retail && !room.mallScene && !room.lunarScene){
    if(room.zone==='hall')return {title:mission.title,lines:exchanges.get(id)}
    const lines=rooms[id]?.[room.zone]
    if(Array.isArray(lines))return {title,lines}
  }
  return {title,lines:[`On entre dans « ${title} » ?`,room.quest?.question || 'Fais quelques pas. Je te rejoins à l’intérieur.']}
}

// Keep the collision-tested eye. Only turn the lens towards visible speakers.
export function lens(pose,target,seconds,aspect) {
  const w=Math.min(1,Math.max(0,(8-seconds)/1.6))
  const blend=w*w*(3-2*w)
  if(!blend)return pose
  const {eye,center,fov}=pose
  const delta=center.map((v,i)=>v-eye[i])
  let aim=center
  if(target){
    const vector=[target.x-eye[0],1.47-eye[1],target.z-eye[2]]
    const d=Math.hypot(...vector),length=Math.hypot(...delta)
    if(d>.8 && vector.reduce((a,v,i)=>a+v*delta[i],0)>.54*d*length)
      aim=vector.map((v,i)=>eye[i]+v*length/d)
  }
  const weight=blend*(seconds<3.4?.76+.24*seconds/3.4:1)
  return {...pose,center:center.map((v,i)=>v+(aim[i]-v)*weight),
    fov:fov*(1-blend*(aspect<.8?.08:.18))}
}

export function createEncounters(doc,canvas) {
  const voice=createLocalDialogueVoice()
  const bar=doc.createElement('section')
  const label=doc.createElement('div'),line=doc.createElement('div')
  const skip=doc.createElement('button'),audio=doc.createElement('button')
  bar.lang='fr'
  bar.style.cssText='position:absolute;z-index:24;left:50%;transform:translateX(-50%);bottom:21%;width:min(94%,660px);box-sizing:border-box;text-align:center;background:linear-gradient(90deg,transparent,#090711ec 12%,#090711ec 88%,transparent);color:white;padding:10px 6%;font:500 clamp(15px,2vw,20px)/1.35 system-ui;pointer-events:none'
  label.style.cssText='color:#f4d9ac;font-size:13px;letter-spacing:.04em'
  line.setAttribute('role','status')
  skip.textContent='Passer ›'
  audio.textContent='Activer la voix'
  for(const button of [audio,skip]){
    button.type='button'
    button.style.cssText='pointer-events:auto;background:transparent;color:white;font:14px system-ui;border:none;min-height:44px;padding:0 12px;cursor:pointer'
  }
  bar.append(label,line,audio,skip)
  const seen=new Set()
  let current=null,lastRoom=null,spoken=false
  let playerAudio=null
  function stopRecording(){
    const clip=playerAudio
    playerAudio=null
    if(!clip)return
    clip.onerror=null
    clip.pause()
    clip.removeAttribute('src')
    clip.load()
    delete canvas.dataset.dub
  }
  function playRecording(){
    if(!spoken||!current?.recording)return
    const clip=doc.createElement('audio')
    playerAudio=clip
    const failure=()=>{
      if(playerAudio!==clip||!current)return
      stopRecording()
      current.recording=null
      audio.hidden=!voice.available('fr-FR')
      if(current.beat>=0)speak()
    }
    clip.onerror=failure
    clip.src=new URL('./voix/'+current.recording+'.mp3',import.meta.url).href
    canvas.dataset.dub='loading'
    try{clip.play().then(()=>{
      if(playerAudio===clip)canvas.dataset.dub='playing'
    }).catch(failure)}catch{failure()}
  }
  function stop(){
    if(!current)return
    current=null
    stopRecording()
    voice.stop()
    bar.remove()
    delete canvas.dataset.encounter
  }
  function speak(){
    voice.stop()
    if(spoken && current && !playerAudio)voice.start(current.lines[current.beat],'fr-FR')
  }
  audio.onclick=()=>{
    if(!current)return
    spoken=!spoken
    audio.textContent=spoken?'Couper la voix':'Activer la voix'
    if(spoken&&current.recording){
      current.start=performance.now()
      current.beat=-1
      playRecording()
    }else{
      if(playerAudio)current.start=performance.now()-playerAudio.currentTime*1000
      stopRecording()
      speak()
    }
  }
  skip.onclick=stop
  doc.addEventListener('keydown',e=>{
    if(!current||bar.contains(e.target)&&e.key!=='Escape')return
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}
    stop()
  },true)
  doc.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))stop()},true)
  doc.addEventListener('visibilitychange',stop)
  doc.defaultView.addEventListener('blur',stop)
  return {
    stop,
    update({room,id,player,enabled,now,side=null,allowIntro=true}){
      const changed=lastRoom!==room
      if(changed || (current?.side && current.side!==side?.key)) stop()
      lastRoom=room
      const intro=changed && room && allowIntro
      if(!current && enabled && (intro || (side && !seen.has(side.key)))){
        const script=intro?scriptFor(id,room):side
        const key=intro?null:side.key
        if(key)seen.add(key)
        current={...script,side:key,start:now,x:player.x,z:player.z,beat:-1}
        current.recording=intro&&script.lines===exchanges.get(id)&&Object.hasOwn(levels,id)?id:null
        audio.hidden=!current.recording&&!voice.available('fr-FR')
        audio.textContent=spoken?'Couper la voix':'Activer la voix'
        canvas.parentElement.append(bar)
        canvas.dataset.encounter=key||id
        playRecording()
      }
      if(!current)return
      const elapsed=Math.max(0,(now-current.start)/1000)
      const seconds=playerAudio?playerAudio.currentTime:elapsed
      if(!enabled||playerAudio?.ended||elapsed>12||seconds>=8||(!current.side&&Math.hypot(player.x-current.x,player.z-current.z)>.22)){stop();return}
      const beat=seconds<(playerAudio?3.75:3.4)?0:1
      if(beat!==current.beat){
        current.beat=beat
        label.textContent=current.title+' · '+(beat?'Guide':'Vous')
        line.textContent=current.lines[beat]
        speak()
      }
      bar.style.opacity=String(Math.min(1,(8-seconds)*2))
      const mouth=playerAudio
        ? (playerAudio.paused?0:parseInt(levels[current.recording][Math.floor(seconds*30)]||'0',16)/15)
        : voice.mouth()
      return {seconds,beat,side:current.side,mouth}
    }
  }
}
