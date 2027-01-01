---
description: >-
  Priorités xArtists vérifiées au 14 novembre 2026 : bêta publique, Studio/IPFS
  et preuves de transactions avant ouverture commerciale.
icon: route
---

# Feuille de route

**Référence historique du 14 novembre :** [**version 0.139.0**](https://xartists.art/build-info.json) **· SHA `7b280ccf…` · 14 novembre 2026.** Les annonces de fonctionnalités ne remplacent ni les tests en conditions réelles ni les reçus sur la blockchain.

xArtists privilégie une dApp simple pour les artistes, les galeries et les visiteurs : **découvrir → exposer → préparer une œuvre → publier de façon consentie → créer un NFT signé → vendre seulement quand l'achat et la livraison sont prouvés**.

## Actualisation du 31 décembre 2026

### Mise à jour du 1er janvier 2027 — Librairie Horizon V6

Le [lot #988](https://github.com/Neltud/xArtists/pull/988) est en ligne sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `d1c24cca6120132bd20a8aeb25b57c1c8fb0d9fe`, 143 routes déclarées et `lia_live_trading: false`. La nouvelle librairie est accessible depuis le plan de [Culture City](https://xartists.art/game/?lang=fr). Elle propose un décor intérieur 3D travaillé, un personnage animé, un plan compact, un accès aux éditions et une énigme physique de trois repères. Deux essais natifs mobiles complémentaires ont vérifié l’entrée, les interactions, la sortie, le retour, puis l’énigme complète avec refus d’une mauvaise réponse et conservation de la progression globale ; le test navigateur de sortie physique sur ordinateur a également réussi. Les 53 contrôles de révision et les six workflows de publication ont réussi. Les 137 vérifications publiques ont confirmé les fichiers statiques de la librairie, son bundle généré et les références patrimoniales existantes ; ce contrôle des octets n’est pas un nouveau test WebGL en production. Les 46 ressources d’origine sont documentées. Le décor reste une création 3D interprétée, pas une photographie ou une scène finale de cinéma. Aucune vente, transaction, récompense artificielle ou publication de média privé n’est activée par ce lot.

### Mise à jour du 1er janvier 2027 — deux parcours d’exploration 3D

Le [lot #989](https://github.com/Neltud/xArtists/pull/989) est en ligne sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `1a171137e9800b5825061de8d34ed4edcd7c7d13`, 143 routes déclarées et `lia_live_trading: false`. Depuis l’[atlas en mode Exploration](https://xartists.art/game/heritage/world-atlas/?experience=exploration&lang=fr), deux parcours artistiques à la première personne sont accessibles : [Teotihuacán](https://xartists.art/game/heritage/trails/?site=teotihuacan&lang=fr) et [Sacsayhuamán](https://xartists.art/game/heritage/trails/?site=sacsayhuaman&lang=fr). Balises, guidage, joystick, clavier et réglages HD/Ultra sont intégrés. Les 11 workflows de révision (30 contrôles) et les 5 workflows de publication ont réussi, dont les quatre essais navigateur des deux parcours (390 et 960 pixels). Les sept fichiers publics modifiés ont été contrôlés par HTTP 200 et par empreinte exacte. Cette vérification publique ne prétend pas refaire les essais WebGL. Ces décors interprétés ne sont pas des restitutions scientifiques ; les vues documentaires mesurées demeurent distinctes. Les parcours ne créent ni crédit de mission, ni récompense, ni achat, ni nouvelle fiche dans l’atlas.

### Mise à jour du 1er janvier 2027 — interface immersive du jeu

Le [lot #983](https://github.com/Neltud/xArtists/pull/983) est en ligne sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `64aa08c776eeead81e4108463ddf792ff2fba181`, 143 routes déclarées et `lia_live_trading: false`. Il améliore le HUD compact sur mobile, la navigation et la carte, l’inspection et le retour aux salles, ainsi que l’interface immersive activable des modules dans les huit langues. Accès direct : [Culture City](https://xartists.art/game/?lang=fr) et [Studio 3D](https://xartists.art/create/studio/?view=immersive&lang=fr). Les 28 workflows de révision et les 6 workflows de publication ont réussi, dont les essais navigateur des dix groupes spatiaux, des quatre cas de façade et des conditions de ciel et de lumière. Les 79 vérifications publiques ont réussi : les six fichiers statiques modifiés du jeu et les références patrimoniales correspondent aux empreintes attendues ; les routes et ressources applicatives sont accessibles et le module chargé à la demande contient les marqueurs de la nouvelle interface. Ce contrôle public ne constitue ni une vérification octet par octet de tout JavaScript compilé ni un nouvel essai WebGL public. Aucun nouveau décor photoréaliste ni commerce réel n’est activé. La dépendance d’interface de la Librairie Horizon V6 est levée ; son intégration et sa publication restent à valider.

### Patrimoine mesuré : Teotihuacán — 1er janvier 2027

Le [lot #986](https://github.com/Neltud/xArtists/pull/986) est publié sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `833ba926362a3d146ef0ede07bb8556999beb2c8`, 143 routes déclarées et `lia_live_trading: false`. Les 11 workflows de révision et les 5 workflows de publication ont réussi ; les 59 requêtes de contrôle public ont répondu HTTP 200 et les fichiers attendus correspondent aux empreintes vérifiées. Le [relief documentaire 3D de Teotihuacán](https://xartists.art/game/heritage/teo-survey/?lang=fr&atlasLang=fr) est accessible par un lien distinct dans le pied de page de l’atlas, sans ajouter de 25e fiche ni ouvrir une mission. La base documentaire INEGI comporte 1 160 523 échantillons valides à 1,5 m, issus d’un DSM par photogrammétrie satellitaire, et non LiDAR. Les [sources, référentiels et conditions](https://xartists.art/game/heritage/teo-survey/NOTICE.md) sont documentés. Un essai natif local à 390 × 844 pixels a contrôlé l’accès, les pas du maillage de 12, 6 et 4,5 m, la rotation, le zoom et le retour à l’atlas de 24 destinations, sans erreur ni écriture de progression. Les vérifications publiques ont porté sur la disponibilité et les octets, sans nouvel essai WebGL public. Prochain jalon : acquérir et vérifier les références architecturales et photographiques, les droits et les raccordements avant une restitution détaillée, puis valider le parcours narratif dans le jeu. Ce relief mesuré, non texturé, n’est ni une photographie, ni une restitution des façades et des pierres, ni une reconstitution photoréaliste. Aucun certificat, crédit de mission, récompense ou vente n’en découle.

### Patrimoine mesuré : Sacsayhuamán — 1er janvier 2027

Le [lot #984](https://github.com/Neltud/xArtists/pull/984), publié après 11 workflows de révision et 5 de publication réussis, met à disposition une [consultation documentaire indépendante](https://xartists.art/game/heritage/sacsay-survey/?lang=fr&atlasLang=fr). La [version publique 0.144.0](https://xartists.art/build-info.json), SHA `b4d8bc9860624e4e94a495d4cbf242cbff03c485`, confirme 143 routes déclarées ; les requêtes de contrôle public et les fichiers du relief et de la mission existante ont été vérifiés. Le relief de 400 × 300 m (environ 1 m, 120 000 échantillons valides) dérive du relevé de Nicodemo Abate, CNR ISPC, juin 2024 ([DOI 10.5281/zenodo.23139323](https://doi.org/10.5281/zenodo.23139323), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Prochains jalons : vérifier le référentiel vertical et la classification DSM/DTM avant toute fusion géométrique, puis acquérir les données architecturales et photographiques dont les droits sont vérifiés. Les essais natifs locaux restent distincts des vérifications publiques. Ce lot ne certifie pas les pierres individuelles ni un rendu photoréaliste ; l’atlas conserve ses 24 fiches et la mission demeure inchangée. Aucun certificat, crédit de mission, récompense ou vente n’en découle.

### Accessibilité, interface immersive et librairie — 31 décembre

Le [lot #981](https://github.com/Neltud/xArtists/pull/981) est en ligne sur [0.144.0](https://xartists.art/build-info.json) (`e4a04c2132d173281aad8913f9cb9a88bdc5d196`) : mode de lecture seule de Gizeh lorsque WebGL 2 est indisponible, huit langues, retour à l’atlas et commandes désactivées. Les 11 workflows de révision et 5 de publication sont réussis ; les essais natifs locaux à 390 et 960 pixels demeurent distincts des vérifications publiques. Le [lot #979](https://github.com/Neltud/xArtists/pull/979) fusionné concerne les preuves de capture dans la chaîne CI, pas une nouvelle scène jouable.

Prochains jalons : poursuivre les finitions artistiques de la librairie publiée ; poursuivre l’amélioration des interfaces, matières, personnages et décors, ainsi que l’intégration des prises de vue réellement tournées dans le moteur. Ces travaux ne sont pas annoncés comme disponibles. La consultation, la navigation et la projection virtuelle n’autorisent ni transaction ni progression fictive de mission.

### Lieux et commerces virtuels — 31 décembre, 21 h 17

Le [pilote #974](https://github.com/Neltud/xArtists/pull/974) est déployé sur la version publique 0.144.0 (`80be7fe428401cf5ad4a7772cec042eeee4c5f6e`). Les interactions avec les trois objets virtuels de Gizeh ont été testées en conditions natives locales sur mobile et ordinateur. Les prochaines étapes sont la finition des décors, l'accessibilité lorsque WebGL est indisponible et l'extension des interactions à d'autres lieux après validation. Aucun paiement ni contrat fournisseur n'est impliqué. L'atlas comprend 24 entrées documentées dont cinq accès à des expériences 3D dédiées ; Culture City compte 48 lieux fonctionnels, soit 45 services distincts et trois lieux communautaires reliés à ceux-ci. Les lieux narratifs et les modules métiers restent deux usages complémentaires, pas 72 missions 3D achevées.

### Suite de la localisation et des parcours — 31 décembre, 20 h 34

Le [lot #973](https://github.com/Neltud/xArtists/pull/973) est effectivement publié sur la [version 0.144.0](https://xartists.art/build-info.json) (`c5289174741ce698d6b3294dc1a1665660a72339`). Les corrections ciblées du Marketplace et des commandes du lecteur musical volontaire ont été contrôlées en russe et en arabe sur le site public. Le travail de traduction intégrale des autres interfaces et missions continue. La découverte des boutiques virtuelles liées aux destinations doit être validée en 3D avant chaque nouvelle publication ; toute vente d’un produit physique exige en plus un fournisseur et des conditions commerciales vérifiés. Les prototypes privés, simulations et offres indicatives ne constituent pas une ouverture commerciale.

Le jeu et la dApp sont désormais proposés comme deux modes accessibles depuis le même accueil. La carte mondiale est un atlas évolutif, et les missions ne deviennent jouables qu'après validation de leur parcours. Le chantier cinéma privilégie les prises de vue réellement rendues dans le moteur, après amélioration des décors, personnages, animations et éclairages. Le scénario privé reste en développement ; ni une adaptation finale ni un film complet ne sont annoncés comme disponibles.

Les [lots #970](https://github.com/Neltud/xArtists/pull/970) et [#971](https://github.com/Neltud/xArtists/pull/971) de localisation des interfaces sont en production : le lot jeu couvre notamment Culture City, l'atlas, Gizeh et les relevés patrimoniaux ; le lot dApp couvre les modules de présentation ciblés. La prochaine étape de localisation consiste à traiter les textes d'interface résiduels, les dialogues, les missions et les contrôles de rendu sur appareils réels, sans annoncer une traduction universelle ni une progression validée par la seule ouverture d'un écran.

La [revue du jeu et de l’atlas](jeu-carte-et-cinema.md) distingue les livraisons publiques, les étapes de validation et les travaux à venir. Les blocages propres aux paiements, droits, stockage et transactions restent indépendants et ne sont pas levés par les progrès du jeu.

## Déjà livré en bêta au 14 novembre

* **Parcours visiteurs #590** : musée, galerie 3D, Studio, marketplace et navigation mobile ; découverte sans wallet. Les quatre choix débutants ne masquent pas les modules avancés.
* **Expositions 3D portables** : brouillons locaux jusqu'à 16 œuvres, export et réimport JSON, sans publication automatique ni vendeur fictif.
* **Catalogue NFT honnête #592** : retrait des originaux Drive du catalogue. Les NFT réellement trouvés sur MultiversX restent consultables ; l'index externe non certifié reste signalé.
* **Préparation du stockage** : script de coffre privé à empreinte SHA-256, tests d'intégrité et configuration Kubo auto-hébergée **non démarrée**. Aucun original Drive réel ni pin n'est créé par ces livraisons.
* **xOrus** : interface de signaux et analyses en mode simulation (_paper_), sans trading live ni abonnement commercial certifié.

## Prochains jalons avec preuves exigées

| Priorité                     | Réalisation                                                                                                               | Condition de validation                                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P0 — Wallet xPortal #506** | Autoriser les domaines exacts dans Reown et corriger la connexion réelle.                                                 | QR/URI depuis le site public, approbation dans xPortal, adresse correcte affichée ; aucune signature de paiement implicite.                       |
| **P0 — Base Studio**         | Identifier le Postgres **externe** de l'API, en faire la sauvegarde puis appliquer 004 → 005, 006 pour GLB si nécessaire. | Le statut Studio ne renvoie plus `migration_004_missing` ; schéma contrôlé **sur la DB réelle**, index et statuts vérifiés.                       |
| **P0 — Médias et IPFS**      | Authentifier le créateur, contrôler ses droits et publier une œuvre de recette autorisée.                                 | Octets originaux et SHA-256, CID, métadonnées, lecture indépendante et sauvegarde testée ; upload activé uniquement après le préflight.           |
| **P0 — Marketplace #428**    | Listing propriétaire signé, dépôt, achat par un wallet différent et réception du NFT.                                     | Hash de transaction et preuve de livraison on-chain, frais/prix réconciliés, pas de ventes simulées.                                              |
| **P1 — Comptes et services** | Consolider comptes sans wallet, rôles artistes/galeries, permissions et moyens de paiement.                               | Session email vérifiée, contrôle d'accès, webhooks, livraison et réconciliation du paiement sur chaque produit.                                   |
| **P1 — Galerie en ligne**    | Publier de vraies expositions 3D hébergées, avec catalogues et oeuvres distincts des tokens.                              | Origine et droits, médias hébergés, contrôle d'accès, liens NFT vérifiables et retrait documenté.                                                 |
| **P2 — Intelligence xOrus**  | Rendre les signaux, sources gratuites autorisées, analyses dérivées et agents décisionnels compréhensibles.               | Provenance et licences vérifiées, mode paper par défaut, consentement, limitations de risque et droits d'accès certifiés avant commercialisation. |
| **P2 — Art physique et 3D**  | Jumeaux numériques, certificats de provenance et parcours sculptures.                                                     | Preuves techniques, droits, chaîne de garde et livraison physique indépendamment du NFT.                                                          |

## Le cycle Drive → serveur → IPFS → MultiversX

1. Google Drive reste la **réserve privée des originaux**, non une source directe du catalogue NFT.
2. Un artiste autorise **chaque** œuvre ; sa copie originale est conservée sur un volume privé xArtists et contrôlée par SHA-256 avec sauvegarde hors site.
3. Une copie publique autorisée peut être épinglée sur Pinata ou un nœud Kubo administré ; le Studio existant utilise Pinata et l'option Kubo **n'a pas d'adaptateur d'upload intégré** à ce jour.
4. L'artiste valide ses métadonnées puis signe **lui-même** le mint MultiversX ; un CID ou un bouton ne vaut pas confirmation blockchain.
5. La mise en vente et la livraison restent soumises au contrôle spécifique **#428**.

**Au diagnostic du 14 novembre :** l'API annonçait `studio_media_upload=off` et le diagnostic PostgreSQL `migration_004_missing`. Aucune migration ne sera lancée sans base identifiée et sauvegardée. Le compte Render n'héberge pas de PostgreSQL ; **l'hôte externe exact n'est pas encore identifié de façon sûre**.

## Méthode de publication

Une PR fusionnée ou une CI verte prouve un état du code, pas une transaction, un accès wallet ni une conservation IPFS durable. Les drapeaux financiers restent fermés jusqu'aux preuves requises et au consentement explicite du propriétaire. Les simulations xOrus ne passent pas automatiquement en exécution.

Les partenariats peuvent commencer par des œuvres autorisées, des expositions **brouillon**, des tests de compatibilité et des revues techniques sans promesse commerciale.

[**État détaillé du produit**](etat-du-produit.md) · [**Guide Drive, sculpture et mint**](creer-vendre-nft-ipfs-drive.md) · [**Présentation**](./) · [**Contribuer**](contribuer-et-partenariats.md)
