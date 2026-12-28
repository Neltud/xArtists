// Canonical educational storyline. It does not award XP or write progression;
// the existing room quiz is the only way to validate a chapter objective.
export const NARRATIVE_ID='chroniques-xartists';
const chapters=[
 ['I · Le regard et la mémoire','Tu arrives à Culture City avec un carnet vide. Pour comprendre la cité, commence par observer ce qu’elle préserve.',[
  ['guide','Le premier repère','Apprends à lire les quartiers et découvre comment te diriger dans la ville.'],
  ['museum','Les formes du regard','Observe les œuvres : reconnaître plusieurs points de vue permet de mieux comprendre leurs auteurs.'],
  ['maison','L’artiste et son époque','Découvre comment une technique de création garde la trace de son époque.'],
  ['tours','Les routes des civilisations','Relie les échanges entre peuples aux objets et savoirs qu’ils ont transmis.'],
  ['history','La mémoire de la cité','Apprends à distinguer les traces du passé de ce que l’on en raconte.'],
  ['editions','Transmettre les connaissances','Découvre comment l’écrit et l’édition rendent les savoirs accessibles.'],
  ['venues','Partager la culture','Comprends ce qui permet à un public de rencontrer une œuvre ou un spectacle.'],
  ['daily','Vérifier avant de raconter','Compare les sources : la mémoire collective vaut par la qualité des faits.']
 ]],
 ['II · L’atelier des savoir-faire','Tu sais observer. Apprends maintenant comment une idée devient une œuvre, une recherche ou un lieu partagé.',[
  ['studio','La naissance d’une œuvre','Examine le geste de création, ses matériaux et la composition de l’image.'],
  ['twin','Du réel au numérique','Découvre comment mesurer un objet pour reconstruire son relief sans l’inventer.'],
  ['academy','Apprendre à regarder','Étudie une technique, sa pratique et son histoire pour enrichir ton regard.'],
  ['lab','L’expérience et la preuve','Teste la différence entre hypothèse, observation et résultat vérifiable.'],
  ['gallery-builder','Concevoir un espace','Apprends à organiser un parcours d’exposition qui respecte les œuvres et les visiteurs.'],
  ['collective-gallery','Exposer ensemble','Découvre les conditions qui permettent de présenter les créations d’autres artistes.'],
  ['makers-house','Construire pour tous','Comprends la différence entre concevoir un lieu virtuel et en posséder les droits.'],
  ['world-rights','Protéger l’œuvre','Avant de diffuser, apprends à consulter les droits, licences et provenance.']
 ]],
 ['III · Les œuvres en circulation','Une œuvre voyage dans le monde. Apprends à reconnaître ses droits, sa provenance et les règles qui protègent la création.',[
  ['legal','Le droit du créateur','Distingue la possession d’un objet des droits d’auteur qui lui restent associés.'],
  ['nft-factory','L’empreinte numérique','Comprends comment une empreinte vérifie l’intégrité d’un fichier numérique.'],
  ['rwa','L’œuvre et son certificat','Apprends à relier la provenance d’un objet réel à sa documentation.'],
  ['market','La galerie marchande','Découvre la différence entre une annonce, une œuvre et une transaction.'],
  ['auction','Comprendre les enchères','Observe les règles d’une vente sans participer ni engager de fonds.'],
  ['portfolio','Constituer une collection','Apprends à documenter une collection et à distinguer valeur et provenance.'],
  ['ads','Une image dans la ville','Comprends le rôle d’une affiche et les règles de la communication.'],
  ['tip','Soutenir la création','Découvre le mécénat et la manière dont il peut aider un projet culturel.']
 ]],
 ['IV · Habiter la cité','Tu connais les œuvres et leurs échanges. Apprends à utiliser les institutions et services qui rendent une cité vivante.',[
  ['app','La Maison xArtists','Comprends comment les différents services s’articulent dans la ville.'],
  ['identity','Identité et confiance','Distingue une identité, une attestation et les informations que tu choisis de partager.'],
  ['account','Le citoyen numérique','Apprends à reconnaître les outils associés à ton compte et leurs limites.'],
  ['wallet','La maîtrise des clés','Découvre le rôle des clés dans un portefeuille sans devoir en connecter un.'],
  ['payments','Comprendre un paiement','Apprends à distinguer un devis, une confirmation et un paiement effectif.'],
  ['sale','L’échange transparent','Comprends les conditions d’un service avant tout engagement.'],
  ['packs','Choisir un service','Compare le rôle et les limites des services numériques. Aucun achat requis.'],
  ['status','La disponibilité des systèmes','Apprends à reconnaître ce qui fonctionne et ce qui reste indisponible.']
 ]],
 ['V · L’esprit scientifique','Deviens enquêteur : les outils techniques et l’intelligence artificielle ne valent que par leurs preuves.',[
  ['lightning','Les réseaux techniques','Comprends comment un réseau permet à des informations de circuler.'],
  ['entities','Cartographier les relations','Découvre comment représenter des entités et leurs relations sans extrapoler.'],
  ['agents','Des agents responsables','Apprends pourquoi un agent doit respecter ses permissions et ses limites.'],
  ['lia','La preuve et l’incertitude','Vérifie pourquoi une réponse d’IA doit distinguer preuve, doute et hypothèse.'],
  ['simulation','Expérimenter sans risque','Compare un scénario simulé à une observation avant de conclure.'],
  ['command','La décision collective','Découvre comment une équipe coordonne ses observations avant d’agir.'],
  ['analytics','Lire les indicateurs','Comprends ce qu’un indicateur révèle sur les prix et le pouvoir d’achat.'],
  ['trading','Comprendre le risque','Étudie les marchés et les risques sans ordre de bourse ni conseil d’achat.']
 ]],
 ['VI · Construire l’avenir','Tu sais maintenant créer, vérifier et transmettre. Termine ton apprentissage par les mécanismes de gouvernance et la responsabilité commune.',[
  ['tro','Le rôle d’un jeton','Comprends les usages possibles d’un jeton numérique sans promesse de valeur.'],
  ['tro-crosschain','Relier les réseaux','Découvre les différences entre réseaux et les précautions de compatibilité.'],
  ['staking','Participer à un réseau','Apprends le rôle des validateurs et les risques des mécanismes de participation.'],
  ['liquidity','Comprendre les réserves','Étudie la liquidité et le fonctionnement des pools sans y déposer de fonds.'],
  ['hatom','Garanties et responsabilité','Comprends le rôle d’une garantie et les limites d’un protocole.'],
  ['burnify','Les preuves de modification','Découvre les mécanismes qui modifient une quantité en circulation et leur vérification.'],
  ['dao','Délibérer ensemble','Apprends à reconnaître les règles de transparence et les conflits d’intérêts.'],
  ['civic-hall','Le carnet de Culture City','Relie tous les savoirs acquis : préserver, créer, vérifier et respecter les espaces communs.']
 ]]
];
export const narrativeMissions=Object.freeze(chapters.flatMap(([chapter,intro,rows],ci)=>rows.map(([id,title,reason],i)=>Object.freeze({id,index:ci*8+i+1,chapter,chapterIndex:ci+1,intro,title,reason}))));
export const narrativeRoute=Object.freeze({id:NARRATIVE_ID,title:'Chroniques xArtists · 48 missions',lesson:'Un fil conducteur en six chapitres. Réussis le quiz du lieu pour avancer. Libre exploration possible à tout moment.',stops:Object.freeze(narrativeMissions.map(m=>m.id))});
export function narrativeStatus(progress){
 const solved=new Set(progress?.solved||[]),visited=new Set(progress?.visited||[]);
 const next=narrativeMissions.find(m=>!solved.has(m.id))||null;
 const done=narrativeMissions.filter(m=>solved.has(m.id)).length;
 const steps=narrativeMissions.map(m=>({...m,status:solved.has(m.id)?'solved':m.id===next?.id?(visited.has(m.id)?'visited':'current'):'later'}));
 return {next,done,total:narrativeMissions.length,steps};
}
export function narrativeInitialChoice({stored=null,seen=false,progress={},embedded=false,explicitPlace=false,validRoutes=[]}={}){
 if(typeof stored==='string'&&validRoutes.includes(stored))return stored;
 if(seen||embedded||explicitPlace||(progress.visited||[]).length||(progress.solved||[]).length)return null;
 return NARRATIVE_ID;
}
