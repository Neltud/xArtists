/** Navigation only: no checkout, wallet events, personal data or sale authority. */
export type GuideLang = 'fr' | 'en'
type Step = { title: string; steps: readonly string[]; action: string; path: string; externalPage?: boolean }
export const GUIDE_PATHS = Object.freeze({
  museum: '/explore/museum',
  game: '/game/',
  buy: '/explore/market#xa-market-live-shelf',
  recover: '/explore/market#city-purchase',
  create: '/create/gallery',
  physical: '/explore/market?tab=rwa',
  venue: '/explore/venues',
  services: '/offres#commercial-services',
  genesis: '/offres#commercial-genesis',
} as const)
type Intent = keyof typeof GUIDE_PATHS
type GuideCopy = { kicker: string; title: string; intro: string; notice: string; question: string; fallback: string; advanced: string; legal: string; directory: string; roadmap: string; status: Record<Intent,string>; intents: Record<Intent, Omit<Step,'path'>>; sellerTitle: string; sellerDesc: string; sellerAction: string; extras: readonly {to:string; title:string; lead:string}[] }
const fr: GuideCopy = {
  kicker:'Guide client · Choisissez votre parcours',
  title:'Que souhaitez-vous faire sur xArtists ?',
  intro:'Visitez, jouez, créez ou trouvez une œuvre. Choisissez votre intention : le guide vous indique la prochaine étape et ce qui est réellement disponible.',
  notice:'Aucun paiement ni connexion de portefeuille depuis ce guide. Un achat n’est possible que sur une annonce vérifiée et disponible, après votre propre validation.',
  question:'Choisir une intention', fallback:'Ce guide est disponible en français et en anglais.',
  advanced:'Autres outils et informations', legal:'Informations et conditions', directory:'Tous les espaces', roadmap:'Feuille de route',
  status:{museum:'Visite libre',game:'Exploration gratuite',buy:'Selon annonces vérifiées',recover:'Vérification de reçu',create:'Éditeur libre',physical:'Informations · pas de vente ici',venue:'Location fermée',services:'Souscriptions fermées',genesis:'Achat Genesis fermé'},
  intents:{
    museum:{title:'Visiter le musée et les galeries',steps:['Explorez les œuvres sans acheter.','Aucun portefeuille nécessaire pour la visite.'],action:'Ouvrir le musée'},
    game:{title:'Jouer et explorer le monde 3D',steps:['Ouvrez Culture City et ses destinations disponibles.','Les portails en préparation restent inaccessibles. Aucun achat requis pour ouvrir cette exploration.'],action:'Entrer dans le jeu',externalPage:true},
    buy:{title:'Acheter une œuvre NFT déjà listée',steps:['Ouvrez les annonces vérifiées et choisissez une œuvre réellement disponible. Consultez son prix actuel en EGLD, les frais réseau en sus et son identifiant.','Vérifiez à nouveau l’annonce et le montant. Si le prix change, expire ou si le marché n’est pas vérifiable, n’achetez pas : actualisez.','Connectez votre propre portefeuille uniquement après votre choix. Vérifiez le réseau, le contrat et le montant dans votre portefeuille, puis signez vous-même si vous êtes d’accord.','Une transaction envoyée n’est pas un achat confirmé. Utilisez la vérification du reçu NFT après règlement ; ne recommencez pas si le statut est incertain.'],action:'Voir les annonces vérifiées'},
    recover:{title:'Retrouver un achat NFT',steps:['Ouvrez l’espace de vérification des achats. Connectez le portefeuille utilisé uniquement si vous le souhaitez.','Contrôlez le reçu ou la réception de l’œuvre dans le parcours existant. Un hash seul ne prouve pas le règlement. Ne signez aucun nouvel achat pour retrouver un reçu.'],action:'Retrouver mon achat'},
    create:{title:'Créer mon exposition',steps:['Préparez vos images, titres et cartels dans l’éditeur libre.','Téléchargez votre présentation ; aucun paiement ni portefeuille nécessaire pour cet éditeur. Un accompagnement sur devis est distinct.'],action:'Ouvrir l’éditeur libre'},
    physical:{title:'Découvrir les œuvres physiques',steps:['Consultez les œuvres, les éléments de provenance et leur disponibilité dans le rayon physique. La vente physique n’est pas ouverte dans ce parcours.','Un projet ou devis n’autorise ni paiement ni réservation. Ne partagez aucune donnée personnelle, information de commande ou bancaire dans un canal public.'],action:'Voir les œuvres physiques'},
    venue:{title:'Réserver un espace d’exposition',steps:['Consultez les salles et conditions d’accès. Les locations ne sont pas ouvertes.','Préparez votre exposition sans réservation ni paiement. La page des salles est actuellement en français.'],action:'Voir les salles'},
    services:{title:'Découvrir les services et analyses',steps:['Consultez les offres de services envisagées et leurs conditions.','Les tarifs cibles ne sont pas des devis exécutables ; aucun abonnement ni paiement n’est ouvert.'],action:'Voir les services'},
    genesis:{title:'Découvrir les œuvres Genesis',steps:['Explorez les collections et objectifs de prix, qui ne sont pas des prix à signer.','Les achats des packs Genesis restent fermés ; aucun mint ni paiement ne doit être effectué.'],action:'Voir Genesis'},
  },
  sellerTitle:'Vous possédez déjà un NFT ?',sellerDesc:'Consultez le parcours de mise en vente existant. Une annonce ou un transfert nécessite vos propres vérifications et votre action explicite.',sellerAction:'Voir la mise en vente',
  extras:[{to:'/create/studio',title:'Studio de création',lead:'Explorer les outils de création'},{to:'/dao',title:'Gouvernance',lead:'Découvrir les informations DAO'},{to:'/auction',title:'Enchères',lead:'Consulter les informations et conditions'},{to:'/lia',title:'LIA',lead:'Découvrir les outils d’intelligence'},{to:'/offres',title:'Toutes les offres',lead:'Informations commerciales sans paiement direct'},{to:'/legal',title:'Conditions',lead:'Informations juridiques et conditions d’utilisation'}],
}
const en: GuideCopy = {
  kicker:'Customer guide · Choose your journey',
  title:'What would you like to do on xArtists?',
  intro:'Visit, play, create or find artwork. Choose what you want to do: this guide shows your next step and what is actually available.',
  notice:'No payment or wallet connection takes place in this guide. A purchase is possible only for a verified, available listing, after your own confirmation.',
  question:'Choose what you want to do', fallback:'This guide is available in English and French. English is shown for your selected language.',
  advanced:'Other tools and information',legal:'Information and terms',directory:'All spaces',roadmap:'Roadmap',
  status:{museum:'Free visit',game:'Free exploration',buy:'Subject to verified listings',recover:'Receipt verification',create:'Free editor',physical:'Information · no sale here',venue:'Rentals closed',services:'Subscriptions closed',genesis:'Genesis purchases closed'},
  intents:{
    museum:{title:'Visit the museum and galleries',steps:['Explore artwork without buying.','No wallet is needed to visit.'],action:'Open the museum'},
    game:{title:'Play and explore the 3D world',steps:['Open Culture City and its available destinations.','Portals under development remain unavailable. No purchase is required to open this exploration.'],action:'Enter the game',externalPage:true},
    buy:{title:'Buy an already listed NFT artwork',steps:['Open the verified listings and choose an artwork that is actually available. Check the current EGLD price, additional network fees and identifier.','Recheck the listing and amount. If the price changes, expires or the market cannot be verified, do not buy; refresh.','Connect your own wallet only after choosing. Check the network, contract and amount in your wallet, then sign personally if you agree.','A submitted transaction is not a confirmed purchase. Use NFT receipt verification after settlement; do not retry an uncertain transaction.'],action:'See verified listings'},
    recover:{title:'Recover an NFT purchase',steps:['Open the purchase verification area. Connect the wallet used for the purchase only if you choose to.','Check the receipt or delivery through the existing flow. A transaction hash alone is not settlement proof. Do not sign a new purchase to recover a receipt.'],action:'Recover my purchase'},
    create:{title:'Create my exhibition',steps:['Prepare your images, titles and captions using the free editor.','Download your presentation; this editor needs no payment or wallet. Bespoke services are separate.'],action:'Open the free editor'},
    physical:{title:'Discover physical artworks',steps:['Review artworks, provenance information and availability on the physical art shelf. Physical artwork sales are not open in this journey.','An enquiry or quote does not authorize payment or reservation. Never share personal, order or payment details through a public channel.'],action:'See physical artworks'},
    venue:{title:'Book an exhibition space',steps:['Review spaces and access conditions. Rentals are not open.','Prepare an exhibition without reserving or paying. The venue page is currently in French.'],action:'View exhibition spaces'},
    services:{title:'Discover services and analysis',steps:['Review the planned services and their conditions.','Target prices are not executable quotes; no subscription or payment is open.'],action:'View services'},
    genesis:{title:'Discover Genesis artworks',steps:['Explore the collections and target prices, which are not amounts to sign.','Genesis pack purchases remain closed; no mint or payment should be made.'],action:'View Genesis'},
  },
  sellerTitle:'Already own an NFT?',sellerDesc:'Review the existing listing flow. A listing or transfer requires your own checks and explicit action.',sellerAction:'View the listing flow',
  extras:[{to:'/create/studio',title:'Creator Studio',lead:'Explore creation tools'},{to:'/dao',title:'Governance',lead:'Review DAO information'},{to:'/auction',title:'Auctions',lead:'Review information and conditions'},{to:'/lia',title:'LIA',lead:'Discover intelligence tools'},{to:'/offres',title:'All offers',lead:'Commercial information without direct payment'},{to:'/legal',title:'Terms',lead:'Legal information and terms of use'}],
}
export function classicGuidePath(path:string,language:GuideLang) {
  const [base,hash]=path.split('#');
  return base+(base.includes('?')?'&':'?')+'world=page&lang='+language+(hash?'#'+hash:'')
}
export function clientGuide(requested: string) {
  const language: GuideLang=requested==='fr'?'fr':'en'
  const copy=language==='fr'?fr:en
  return { language, fallback:requested!=='fr'&&requested!=='en', copy,
    intents:(Object.keys(GUIDE_PATHS) as Intent[]).map(id=>({
      id, status:copy.status[id],...copy.intents[id],
      path:id==='game'?GUIDE_PATHS[id]+'?lang='+language:classicGuidePath(GUIDE_PATHS[id],language),
    })) }
}
