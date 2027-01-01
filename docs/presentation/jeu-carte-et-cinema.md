---
description: État public du jeu xArtists, de l’atlas patrimonial et feuille de route des futurs parcours et cinématiques.
icon: globe
---

# Jeu, carte mondiale et chantiers en cours

**Point de situation du 31 décembre 2026.** La version publique 0.144.0 a été observée après la mise en ligne des PR [#961](https://github.com/Neltud/xArtists/pull/961) et [#962](https://github.com/Neltud/xArtists/pull/962), puis le [lot de localisation #966](https://github.com/Neltud/xArtists/pull/966), déployé le 30 décembre. Les lots [#970](https://github.com/Neltud/xArtists/pull/970) (modules dApp) et [#971](https://github.com/Neltud/xArtists/pull/971) (jeu, carte et patrimoine) ont chacun passé 25 contrôles GitHub sur leur révision finale et sont fusionnés. Le déploiement du second lot inclut le premier. Le [fichier de version publique](https://xartists.art/build-info.json) confirme 0.144.0, SHA `51f41b5a23a5c8ee5ecb6b40c54693477a90c063`, 143 routes déclarées et `lia_live_trading: false` (build du 31 décembre à 05:36:33 UTC, [déploiement réussi](https://github.com/Neltud/xArtists/actions/runs/52909449015)).

### Mise à jour du 1er janvier 2027 — Librairie Horizon V6

Le [lot #988](https://github.com/Neltud/xArtists/pull/988) est en ligne sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `d1c24cca6120132bd20a8aeb25b57c1c8fb0d9fe`, 143 routes déclarées et `lia_live_trading: false`. La nouvelle librairie est accessible depuis le plan de [Culture City](https://xartists.art/game/?lang=fr). Elle propose un décor intérieur 3D travaillé, un personnage animé, un plan compact, un accès aux éditions et une énigme physique de trois repères. Deux essais natifs mobiles complémentaires ont vérifié l’entrée, les interactions, la sortie, le retour, puis l’énigme complète avec refus d’une mauvaise réponse et conservation de la progression globale ; le test navigateur de sortie physique sur ordinateur a également réussi. Les 53 contrôles de révision et les six workflows de publication ont réussi. Les 137 vérifications publiques ont confirmé les fichiers statiques de la librairie, son bundle généré et les références patrimoniales existantes ; ce contrôle des octets n’est pas un nouveau test WebGL en production. Les 46 ressources d’origine sont documentées. Le décor reste une création 3D interprétée, pas une photographie ou une scène finale de cinéma. Aucune vente, transaction, récompense artificielle ou publication de média privé n’est activée par ce lot.

### Mise à jour du 1er janvier 2027 — deux parcours d’exploration 3D

Le [lot #989](https://github.com/Neltud/xArtists/pull/989) est en ligne sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `1a171137e9800b5825061de8d34ed4edcd7c7d13`, 143 routes déclarées et `lia_live_trading: false`. Depuis l’[atlas en mode Exploration](https://xartists.art/game/heritage/world-atlas/?experience=exploration&lang=fr), deux parcours artistiques à la première personne sont accessibles : [Teotihuacán](https://xartists.art/game/heritage/trails/?site=teotihuacan&lang=fr) et [Sacsayhuamán](https://xartists.art/game/heritage/trails/?site=sacsayhuaman&lang=fr). Balises, guidage, joystick, clavier et réglages HD/Ultra sont intégrés. Les 11 workflows de révision (30 contrôles) et les 5 workflows de publication ont réussi, dont les quatre essais navigateur des deux parcours (390 et 960 pixels). Les sept fichiers publics modifiés ont été contrôlés par HTTP 200 et par empreinte exacte. Cette vérification publique ne prétend pas refaire les essais WebGL. Ces décors interprétés ne sont pas des restitutions scientifiques ; les vues documentaires mesurées demeurent distinctes. Les parcours ne créent ni crédit de mission, ni récompense, ni achat, ni nouvelle fiche dans l’atlas.

### Mise à jour du 1er janvier 2027 — interface immersive du jeu

Le [lot #983](https://github.com/Neltud/xArtists/pull/983) est en ligne sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `64aa08c776eeead81e4108463ddf792ff2fba181`, 143 routes déclarées et `lia_live_trading: false`. Il améliore le HUD compact sur mobile, la navigation et la carte, l’inspection et le retour aux salles, ainsi que l’interface immersive activable des modules dans les huit langues. Accès direct : [Culture City](https://xartists.art/game/?lang=fr) et [Studio 3D](https://xartists.art/create/studio/?view=immersive&lang=fr). Les 28 workflows de révision et les 6 workflows de publication ont réussi, dont les essais navigateur des dix groupes spatiaux, des quatre cas de façade et des conditions de ciel et de lumière. Les 79 vérifications publiques ont réussi : les six fichiers statiques modifiés du jeu et les références patrimoniales correspondent aux empreintes attendues ; les routes et ressources applicatives sont accessibles et le module chargé à la demande contient les marqueurs de la nouvelle interface. Ce contrôle public ne constitue ni une vérification octet par octet de tout JavaScript compilé ni un nouvel essai WebGL public. Aucun nouveau décor photoréaliste ni commerce réel n’est activé. La dépendance d’interface de la Librairie Horizon V6 est levée ; son intégration et sa publication restent à valider.

### Mise à jour du 1er janvier 2027 — relief documentaire de Teotihuacán

Le [lot #986](https://github.com/Neltud/xArtists/pull/986) est publié sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `833ba926362a3d146ef0ede07bb8556999beb2c8`, 143 routes déclarées et `lia_live_trading: false`. Les 11 workflows de révision et les 5 workflows de publication ont réussi ; les 59 requêtes de contrôle public ont répondu HTTP 200 et les fichiers attendus correspondent aux empreintes vérifiées. Le [relief documentaire 3D de Teotihuacán](https://xartists.art/game/heritage/teo-survey/?lang=fr&atlasLang=fr) est accessible par un lien distinct dans le pied de page de l’atlas, sans ajouter de 25e fiche ni ouvrir une mission. Le modèle numérique de surface INEGI E14B21B1 (UPC 794551134504) provient de la photogrammétrie stéréoscopique satellitaire, non du LiDAR : images 2018 et 2023, référence du 24 mars 2024. Le recadrage de 981 × 1 183 cellules conserve 1 160 523 échantillons valides à 1,5 m, sans rééchantillonnage (ITRF2008, UTM 14N, géoïde gravimétrique mexicain 2010). Les [métadonnées et limites](https://xartists.art/game/heritage/teo-survey/NOTICE.md), l’attribution et les [conditions INEGI](https://inegi.org.mx/inegi/terminos.html) sont conservées ; il ne s’agit pas d’une licence Creative Commons ni d’une approbation institutionnelle. Un essai natif local à 390 × 844 pixels a contrôlé l’accès, les pas du maillage de 12, 6 et 4,5 m, la rotation, le zoom et le retour à l’atlas de 24 destinations, sans erreur ni écriture de progression. Les vérifications publiques ont porté sur la disponibilité et les octets, sans nouvel essai WebGL public. Ce relief mesuré, non texturé, n’est ni une photographie, ni une restitution des façades et des pierres, ni une reconstitution photoréaliste. Aucun certificat, crédit de mission, récompense ou vente n’en découle.

### Mise à jour du 1er janvier 2027 — relief documentaire de Sacsayhuamán

Le [lot #984](https://github.com/Neltud/xArtists/pull/984) est publié sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `b4d8bc9860624e4e94a495d4cbf242cbff03c485`, 143 routes déclarées. Les 11 workflows de révision et les 5 workflows de publication ont réussi. Les 38 requêtes de contrôle public ont répondu HTTP 200 ; les huit fichiers de la nouvelle expérience et les vingt fichiers du parcours de mission existant correspondent aux sources attendues. Le [relief documentaire 3D](https://xartists.art/game/heritage/sacsay-survey/?lang=fr&atlasLang=fr) est une route distincte, accessible depuis la fiche Sacsayhuamán de l’atlas, en français et anglais. Le modèle dérive du relevé de juin 2024 de Nicodemo Abate, CNR ISPC ([DOI 10.5281/zenodo.23139323](https://doi.org/10.5281/zenodo.23139323), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) : emprise de 400 × 300 m, rééchantillonnée à environ 1 m, 120 000 échantillons valides. La classification de surface DSM/DTM (surface avec éléments émergents ou sol nu) et le référentiel vertical ne sont pas vérifiés. Ce relief n’est ni un relevé des façades et des pierres individuelles, ni une photographie ou une restitution photoréaliste. Les essais natifs locaux sur mobile à 390 pixels ont contrôlé l’entrée depuis la fiche existante, l’orbite, le déplacement et le retour ; la vérification publique porte sur le déploiement et les fichiers, non sur une répétition du parcours WebGL. Les 24 fiches et le parcours de mission existant restent inchangés ; aucun certificat, crédit de mission, récompense ou vente n’est attribué par cette consultation documentaire.

### Mise à jour du 31 décembre — accessibilité de Gizeh

Le [lot #981](https://github.com/Neltud/xArtists/pull/981) est en production sur la [version publique 0.144.0](https://xartists.art/build-info.json), SHA `e4a04c2132d173281aad8913f9cb9a88bdc5d196` : 143 routes déclarées et `lia_live_trading: false`. Ses 11 workflows de révision et 5 de publication ont réussi. Lorsque WebGL 2 ne peut pas démarrer, Gizeh affiche un mode de lecture seule dans les huit langues, désactive les commandes et propose le véritable retour à l’atlas. Le parcours 3D natif via l’atlas et les trois inspections virtuelles ont été contrôlés localement à 390 et 960 pixels. Cette preuve technique et la vérification des sources publiques ne certifient pas la fluidité sur tous les appareils ni un rendu cinéma.

Le [lot #979](https://github.com/Neltud/xArtists/pull/979), fusionné, améliore uniquement la chaîne de contrôle technique des captures natives ; il ne rend pas un nouveau décor ou film disponible. À cette étape, le HUD immersif avait réussi un essai 3D local sur mobile. Son lot #983 est depuis publié. La refonte V6 de la librairie a depuis été publiée avec #988.

### Mise à jour du 31 décembre, 21 h 17 (CET)

Le [lot #974](https://github.com/Neltud/xArtists/pull/974), passé par 11 workflows de révision et 5 de publication, est disponible dans le build public 0.144.0, SHA `80be7fe428401cf5ad4a7772cec042eeee4c5f6e` ([publication](https://github.com/Neltud/xArtists/actions/runs/53031337622)). Le stand fictif de Gizeh propose l'inspection directe de trois objets dans le décor et un panneau compact, validés par des entrées natives locales à 390 et 960 pixels. Aucun crédit de mission, vente, commande ou transfert n'en découle. Le chargement de la page publique et les sources ont été vérifiés ; le navigateur de contrôle public sans WebGL n'a pas permis de rejouer le parcours 3D.

**Deux réseaux complémentaires :** l'atlas propose 24 fiches dont cinq accès dédiés (deux reliefs IGN, le plateau de Gizeh et deux missions autonomes, Bucegi et Sacsayhuamán). Ces cinq accès historiques répondent en ligne. Les vues documentaires et les deux nouveaux parcours d’exploration s’ajoutent par des liens distincts ; les 24 fiches ne correspondent pas toutes à des expéditions complètes. Culture City comporte 48 lieux fonctionnels : 45 services distincts et trois lieux communautaires qui réutilisent des services canoniques. La liaison progressive du scénario aux lieux et l'intégration native des services sont des chantiers séparés et complémentaires. Les missions, décors et films non publiés ne sont pas annoncés comme disponibles.

## Accéder aux deux univers

- [Accueil xArtists](https://xartists.art/?lang=fr) : choisir le mode Jeu ou le mode dApp, sans connexion obligatoire au portefeuille pour découvrir les espaces publics.
- [Culture City](https://xartists.art/game/?lang=fr) : accès direct au jeu, avec retour à l'accueil et possibilité de changer de mode.
- [Mode dApp](https://xartists.art/?view=page&lang=fr) : accès direct aux services et catalogues publics.

Le [choix d’accueil #962](https://github.com/Neltud/xArtists/pull/962) conserve les liens directs et les parcours existants. La découverte publique ne constitue pas un contrat ou une autorisation de paiement.

## Ce qui est livré dans le jeu

La [mise à jour #961](https://github.com/Neltud/xArtists/pull/961) rassemble quatre modules de Culture City :

- **Guidage et mini-carte** : choisir une destination, afficher son itinéraire et distinguer le guidage manuel des objectifs de la mission.
- **Carnet de missions** : repérer les lieux, les objectifs et leur progression locale. Consulter une fiche ou ouvrir un portail ne valide pas à lui seul un objectif.
- **Inventaire visuel et équipement** : consulter les objets virtuels disponibles, les équiper et les retirer selon les règles de jeu. Aucun NFT, droit réel ni achat ne découle d'un équipement virtuel.
- **Commandes mobiles** : joystick circulaire tactile, boutons et panneaux adaptés à la taille de l'écran. Les contrôles clavier sont conservés.

Ces fonctions ont été intégrées et contrôlées avant publication. Le fichier de version et les routes publiques ont été observés ; le rendu et la fluidité sur chaque appareil réel restent à contrôler. Les huit langues disponibles dans certains parcours ne signifient pas que chaque contenu du site et du jeu est déjà traduit. Le lot #966 est en ligne : les textes communs de l’accueil dApp ont été vérifiés dans les huit langues (français, anglais, espagnol, allemand, russe, ukrainien, chinois et arabe), avec lecture de droite à gauche en arabe. Les lots suivants étendent ce périmètre :

- **#970 :** libellés de présentation des modules dApp couverts, dont le catalogue d'art, le choix du réseau, la location, xOrus et les offres Genesis. [Le Marketplace en russe](https://xartists.art/marketplace?view=page&lang=ru) a été contrôlé en ligne : catalogue, catégories et avertissements traduits ; noms d'œuvres et de produits conservés. Certains liens et libellés restent dans une autre langue, notamment en français ou en anglais.
- **#971 :** interfaces de Culture City, de l'atlas, de Gizeh et des relevés patrimoniaux couvertes par le lot. [L'atlas en russe](https://xartists.art/game/heritage/world-atlas/?experience=story&lang=ru) et [en arabe](https://xartists.art/game/heritage/world-atlas/?experience=story&lang=ar) a été observé en ligne avec ses 24 destinations ; l'arabe s'affiche de droite à gauche. Lorsqu'une mission n'est pas traduite, l'atlas indique explicitement le retour au français.

La livraison ne signifie pas que tous les écrans, dialogues et missions sont traduits ou que toutes les interactions natives ont été validées sur chaque appareil. Les textes sources, œuvres et noms propres doivent rester distincts des éléments d'interface à localiser.

Le [correctif #965](https://github.com/Neltud/xArtists/pull/965) préserve la progression en ne restaurant les quiz résolus que pour les lieux réellement visités.

## Carte mondiale et patrimoine

[Ouvrir la carte mondiale](https://xartists.art/game/heritage/world-atlas/?lang=fr). L'atlas répertorie 24 destinations documentées ; une fiche documentaire n'est pas nécessairement une mission jouable. La carte schématique et les modèles interprétés sont des représentations numériques, non des relevés exhaustifs ni des autorisations de visite réelle.

| Destination | Accès et limites |
| --- | --- |
| Gavrinis | [Relief 3D](https://xartists.art/game/heritage/survey-experience/?site=gavrinis&lang=fr), données d'altitude et photographie aérienne IGN ; la restitution intégrale pierre par pierre reste à acquérir. |
| Locmariaquer | [Relief 3D](https://xartists.art/game/heritage/survey-experience/?site=locmariaquer&lang=fr), terrain et photographie IGN, emplacements de référence documentés. Les intérieurs ne sont pas déclarés intégralement reproduits. |
| Gizeh | [Plateau 3D](https://xartists.art/game/heritage/giza/?lang=fr) ; relief régional et proportions documentées, maquette interprétée et non relevé photogrammétrique intégral. Les séquences d'enquête et passages fictifs sont distincts des éléments archéologiques documentés. |
| Bucegi | [Fiche et accès depuis l’atlas](https://xartists.art/game/heritage/world-atlas/?site=bucegi&lang=fr). Parcours autonome avec relief régional et formes naturelles interprétées ; les passages scénarisés ne constituent pas une découverte archéologique réelle. |
| Sacsayhuamán | [Fiche et accès depuis l’atlas](https://xartists.art/game/heritage/world-atlas/?site=sacsayhuaman&lang=fr). Parcours autonome validé dans sa version de recette, à ouvrir depuis la fiche lorsque son lien de lancement est disponible. La reconstruction exhaustive du monument n'est pas annoncée comme achevée. |

Teotihuacán dispose désormais d’un parcours d’exploration artistique distinct de son relief documentaire. Les sites du Salvador restent des pistes documentaires ou de développement : une extension de leur jouabilité ne doit pas être annoncée avant validation et publication. Les lieux supplémentaires seront incorporés progressivement.

Le [registre public des sources de l’atlas](https://github.com/Neltud/xArtists/blob/main/apps/frontend/public/game/heritage/world-atlas/SOURCES.md) décrit les fonds Natural Earth, les données IGN, les archives du Sphinx et les limites des modèles. Les crédits et licences sont nécessaires avant toute réutilisation commerciale d'un nouveau média ou modèle.

## Prochaine étape : jeu et cinéma de qualité

L'objectif est de construire un univers d'exploration où le joueur conserve la maîtrise du déplacement et peut découvrir des séquences cinématographiques intégrées. Les travaux scénaristiques et visuels non publiés demeurent privés. Les critères de livraison sont les suivants :

1. **Décors** : échelle et relief documentés, matières détaillées, éclairage, ombres, reflets, géométrie et collisions crédibles. La fidélité scientifique d'une restitution doit être distinguée de sa qualité visuelle.
2. **Personnages** : modèles animés, gestuelle, expressions et dialogues adaptés ; circulation et interactions crédibles. Les figurants et la vie sociale persistante sont des objectifs de développement, non des fonctionnalités multijoueur certifiées.
3. **Jouabilité** : objectif lisible, repères discrets, caméra subjective et commandes intuitives ; tests de déplacement, collision, interaction et sauvegarde sur ordinateur et mobile.
4. **Progression narrative** : départ, actions réellement contrôlées, dialogues, continuité et reprise de partie. Le visionnage, le saut d'une cinématique ou sa relecture ne doivent pas attribuer une validation de mission.
5. **Cinéma** : prises de vue rendues par le moteur, plans et transitions rattachés au parcours, contrôle du cadrage, de la lumière, du son et des droits de diffusion. Les essais techniques et courts plans de recette ne sont ni un film terminé ni un montage final prêt à diffuser. La revue finale cible un rendu natif d’au moins 1080p, puis un master 4K natif lorsque le rendu réel le permet ; aucune mise à l’échelle ne doit être présentée comme une définition native.
6. **Validation** : essais natifs du rendu et des commandes, vérification de la reprise, distinction des contenus réels et fictifs, accessibilité et cohérence des langues. La publication ne suivra qu'après les contrôles propres à chaque parcours.

## Commerce et droits : limites inchangées

Les objets d'enquête et récompenses ludiques sont virtuels. Ils ne représentent ni des biens archéologiques originaux ni des titres de propriété. Les projets de boutiques, fournisseurs locaux et mise en valeur du fonds patrimonial ne valent pas activation commerciale. Les œuvres du fonds patrimonial ne sont pas proposées à la vente ; une reproduction, une photographie ou un film exige les droits de diffusion correspondants.

Le commerce réel, la livraison, le paiement, la création ou le transfert de NFT restent soumis à leurs contrôles spécifiques. Il n'y a pas de feu vert commercial général obtenu du seul fait de ces livraisons du jeu. L'indicateur public xOrus confirme également que l'exécution réelle des ordres de marché reste désactivée.

[Statut réel du produit](etat-du-produit.md) · [Feuille de route](feuille-de-route.md) · [Droits et livraison](../security/pricing-delivery.md)
