# xArtists — proposition de tarification des 48 modules
Date : 2026-12-28. Statut : PROPOSITION À VALIDER, pas un catalogue exécutable.
Sources internes au commit main 1bdf96c65804905716f6bbd513b224006b595b18 :
- services/access-api/src/commercialRails.mjs et publicCommercialCatalog.mjs
- apps/frontend/src/config/agentPacks.ts
- docs/public/PACKS_OVERVIEW.md, docs/CLUB_NEWS_OFFCHAIN_SUBSCRIPTION.md, docs/WHOP_TCA_MEMBERSHIP.md
- apps/frontend/public/game/city-map.mjs et game/GAMING-PASS.md

## Accès et plans

Les 48 bâtiments restent visitables gratuitement, ainsi que leurs missions, PNJ, mini-jeux pédagogiques de base, informations publiques, consultation des œuvres/offres, accès au compte et contrôles de sécurité. Ni achat, ni wallet, ni dépôt d'actifs n'est requis pour terminer le parcours culturel gratuit. Les services payants restent facultatifs, associés à une prestation clairement décrite, pas à l'entrée d'un bâtiment. Aucun achat ne donne un avantage compétitif financier supposé.

Les trois prix mensuels existants (centimes 379/579/979) sont des cibles pré-lancement, pas des paiements disponibles. Proposition de périmètre, à approuver :
| SKU existant | Nom de travail | Prix indicatif TTC / mois | Périmètre proposé |
|---|---|---:|---|
| aucun | Libre | 0 € | Jeu, missions, informations et démonstrations de base |
| fiat_379 | Culture Plus | 3,79 € | Carnets thématiques, parcours personnalisés, sauvegardes avancées de visite et de collection (pas Club News intégral) |
| fiat_579 | Créateur | 5,79 € | Culture Plus + projets, export local avancé, outils et modèles créatifs; pas de GPU facturé inclus |
| fiat_979 | Intelligence | 9,79 € | Créateur + simulations avancées et analyses dérivées xOrus contingentées, sous réserve de droits et livraison vérifiés |

Droits de service mensuels sans NFT, sans wallet obligatoire. Ne pas décider une table de droits d'accès d'après l'ordre des SKU : faire valider la correspondance avant implémentation. Limites initiales proposées (non garanties) : 5 projets exportables par mois côté Créateur; 6 rapports dérivés/mois au total côté Intelligence (Marchés, DeFi, Risque, sans données temps réel commerciales non licenciées). Ajuster après pilote et mesure du coût unitaire. Pas de GPU, API premium, stockage illimité, exécution de trades ou conseil personnalisé inclus par défaut. Les outils locaux pouvant fonctionner sans serveur ne nécessitent pas de frais à l'usage.

## Matrice complète des 48 lieux

Codes : L = socle libre; C = Culture Plus (3,79); CR = Créateur (5,79); I = Intelligence (9,79); N = Club News distinct (10/mois); T = TCA distinct (29/mois); G = Genesis achat unique; U = achat/prestation particulier; EXT = opération externe explicitement consentie, éventuels frais tiers affichés séparément. Tout résultat payant demeure une cible non ouverte tant que non vérifié. Chaque lieu ci-dessous conserve L, même si sa capacité premium est mentionnée.

| ID canonique | Socle libre | Extension payante facultative |
|---|---|---|
| maison | Visite et découverte des artistes | C : carnets/collections; U : œuvres |
| daily | Articles publics, actualités et aperçu | N : magazine et veille éditoriale réservés |
| museum | Visite, œuvres autorisées, médiation et missions | C : parcours thématiques approfondis; U : exposition culturelle spéciale si livrable |
| auction | Consultation des enchères et règles | EXT/U : participation ou vente quand le mécanisme est certifié, frais transparents |
| rwa | Consultation des fiches et preuves vérifiables | U : œuvre physique, dossier, logistique sur devis; aucun titre inféré |
| market | Consultation, vérification des annonces, accès wallet gratuit | U : prix des œuvres/NFT au choix du vendeur et frais explicités |
| tours | Destinations et itinéraires gratuits | C : parcours personnalisés; U : réservation réelle ou guide sur devis |
| analytics | Indicateurs publics et pédagogie | I : analyses dérivées contingentées; G selon droits certifiés |
| editions | Bibliothèque, extraits autorisés, découverte | U : éditions premium, livres et tirages, prix par produit |
| venues | Découverte du stade et activités de base | U : billets d'événement distincts, si événement réel ou jeu explicitement identifié |
| guide | Carte, aide et accessibilité | Aucun paywall |
| world-rights | Informations, licences et provenance disponibles | U : traitement ou dossier documentaire sur devis; pas d'avis juridique implicite |
| studio | Aperçu procédural et création locale de base | CR : outils et export avancés; U : rendu GPU / prestation sur devis |
| gallery-builder | Construire et prévisualiser une galerie locale | CR : modèles/export/projets; U : hébergement ou location certifiée |
| nft-factory | Brouillon, métadonnées et prévisualisation | CR : export de séries; U/EXT : mint éventuel, coûts et droits vérifiés |
| twin | Démonstration de jumeaux numériques | CR : export avancé; U : numérisation et fabrication sur devis |
| academy | Missions et leçons d'initiation | T : parcours encadrés / ateliers selon capacité; CR : supports créatifs |
| ads | Découverte et brouillon de campagne | U : campagne identifiée, emplacement et durée convenus |
| lia | Veille publique, échantillons et simulation | I : analyses dérivées contingentées; T/G : droits distincts certifiés |
| agents | Catalogue, démos et explication des limites | G : Pulse, Yield, Sentinel à l'achat unique; pas de promesse de rendement |
| command | Démonstration du hub et statut | I : tableaux de bord et rapports supplémentaires; G selon droits certifiés |
| lightning | Information et démonstration | EXT : frais réseau/opérateur réel distincts, si intégration vérifiée |
| lab | Expériences de base | CR/I : modèles et simulations avancés; U : calcul ponctuel sur devis |
| simulation | Simulation paper et apprentissage de base | I : scénarios, exports et analyses plus poussés, sans exécution financière |
| entities | Fiches publiques et graphes de base | I : analyses dérivées et export, sous réserve de droits |
| trading | Information publique, apprentissage et paper | I/G : outil d'analyse selon droits; EXT : exécution tierce éventuelle, non incluse |
| tro | Information officielle et pédagogie | EXT : opération autorisée distincte, aucun paywall informatif |
| tro-crosschain | Information des réseaux et avertissements | EXT : transfert/bridge uniquement si certifié, prix et risque expliqués |
| staking | Information et simulation | EXT : protocole tiers, aucun achat obligatoire |
| liquidity | Information des pools et simulation | EXT : apport/retrait volontaire, frais et risques séparés |
| hatom | Présentation du protocole et risques | EXT : opération tierce volontaire, pas de rendement garanti |
| burnify | Informations et démonstration | EXT : action éventuelle explicitement consentie, jamais incluse automatiquement |
| dao | Information et découverte de la gouvernance | EXT : frais réseau s'il y a lieu; pas de droit de vote vendu par abonnement |
| sale | Catalogue des produits et conditions | U : produits et services commandés à l'unité |
| tip | Information et libre choix | U/EXT : soutien volontaire; aucun accès gratuit conditionné au don |
| app | Navigation de la dApp et du jeu | Les plans s'appliquent aux capacités, jamais à l'accès à l'application |
| wallet | Accès, connexion et sécurité | EXT : frais réseau, pas de connexion payante |
| portfolio | Consultation de ses actifs et inventaire | C/CR : organisation et export supplémentaires; I : analyses dérivées |
| packs | Consultation et comparaison | G : acquisition Genesis sur parcours vérifié; droits affichés par produit |
| account | Accès compte, sécurité, suppression et gestion | Aucun paywall |
| identity | Information et gestion de ses attestations | EXT : frais d'un tiers vérifié uniquement si nécessaires et acceptés |
| payments | Devis, preuve et historique des paiements | EXT : frais éventuels du rail réel, détaillés avant engagement |
| history | Historique propre et justificatifs disponibles | Aucun paywall sur les informations propres et justificatifs |
| status | Transparence et disponibilité des services | Aucun paywall |
| legal | Conditions, confidentialité, droits et assistance de base | Aucun paywall |
| civic-hall | Espaces communautaires et missions | U : événement volontaire, si prestation vendable et livrable |
| collective-gallery | Expositions publiques autorisées | U : achat d'œuvre ou événement spécifique; C : visite personnalisée |
| makers-house | Prototypes et aperçu de parcelles | CR : projets/export; U : personnalisation locale ou fabrication sur devis, sans titre de propriété implicite |

## Produits séparés : ne pas facturer deux fois les mêmes droits

| Offre | Prix de référence/cible | Droit prévu, non garanti avant ouverture |
|---|---:|---|
| Genesis Sentinel | 50 € achat unique | NFT d'édition + périmètre Risque, à certifier |
| Genesis Yield | 75 € achat unique | NFT d'édition + périmètre DeFi, à certifier |
| Genesis Pulse | 110 € achat unique | NFT d'édition + périmètre Marchés/Hub, à certifier |
| Club News | 10 €/mois | Magazine, TV News, veille éditoriale autorisée et réservée |
| TCA Access | 29 €/mois ou 290 €/an | Services TCA et formation/communauté selon contenu réellement disponible |
| TCA Studio | 79 €/mois, futur | Atelier et revue de portfolio, si capacité de service prouvée |

Les droits Genesis durables liés au NFT ne doivent pas être facturés une seconde fois via un abonnement; une prestation récurrente additionnelle est possible uniquement si clairement distincte, avec quotas et conditions. Aucun abonnement ne mint un NFT. Les anciens repères en EGLD divergent du contrat observé : aucun montant payable n'est calculé ici. Utiliser uniquement des devis serveur expirables et vérifiés, avec frais, actif, réseau et destinataire.

## Estimations de prestations à l'unité (nouveaux prix proposés, pas de vente)

| Produit | Estimation |
|---|---:|
| Objet cosmétique / décoration locale du jeu | 0,99–4,99 € |
| Ensemble de décoration / personnalisation de salle | 4,99–14,99 € |
| Kit pédagogique ou édition numérique | 2,99–9,99 € |
| Export 3D supplémentaire hors plan | 2,99–9,99 € selon format/complexité |
| Location de mur d'exposition certifiée | 9–29 €/mois, selon surface/durée |
| Campagne d'affichage signalée | 15–49 € / 7 jours selon emplacement et audience réelle |
| Billet d'événement/prestation culturelle | 5–25 €, selon prestation |
| Service de création sur mesure / scan / GPU / impression | Devis coût mesuré + marge; aucun lancement de job sans accord explicite |
| Œuvre originale, NFT ou objet physique | Prix défini par le vendeur; frais/transport/commission annoncés. Commission plateforme cible à étudier : 5 %, sans la déclencher |

La version gratuite reste jouable intégralement; pas de pay-to-win, paywall des missions, ni revente/rendement garanti des cosmétiques. Prix publics en EUR; ne pas figer une conversion crypto. Ne pas assimiler Gaming Pass, Black Art Pass, NFT Genesis, droits d'auteur, accès d'abonnement et propriété d'actif. Les tarifications de location restent fermées jusqu'à validation des droits, disponibilité et livraison.

## Économie et lancement

Les prix proposés ne constituent pas une estimation certifiée de marge; il manque les coûts réels de calcul, licences, stockage, paiement, fiscalité et support. Pour fixer les quotas, viser au départ des coûts variables de service (hors frais fixes) sous environ 25–30 % du revenu net réellement encaissé après taxes/frais; mesurer les usages en pilote, mettre un cap dur, ne pas promettre l'illimité. Exemple indicatif brut, sans prévision : 100 abonnés Culture + 50 Créateur + 25 Intelligence = 379 + 289,50 + 244,75 = 913,25 €/mois avant coûts, taxes, annulations et frais; aucun revenu n'est garanti.

Ordre recommandé : maintenir le jeu gratuit, vérifier la livraison locale et les droits des contenus, arrêter les périmètres exacts des trois plans, mesurer les coûts via pilote, valider compte/entitlement serveur, prix autoritaire, paiements et remboursements en sandbox, vérifier la livraison et la révocation, puis décision opérateur séparée avant l'ouverture. Garder les clés, fonds et permissions financières hors de ce chantier. Le catalogue public actuel reste pré-lancement et les checkouts ne sont pas activés par ce document.
