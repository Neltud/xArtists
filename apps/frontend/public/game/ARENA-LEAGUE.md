# ART HUNTER — Ligue des Trois Lunes | protocole de preuve (pilote)

**État : simulation locale, aucune inscription sur blockchain.** Le football et le basketball sont disputés par des PNJ ; le jeu calcule réellement la possession, les passes, les tirs et le score. Il ne propose ni mise, ni cote financière, ni gain convertible, ni frais de participation.

## Ce qui peut être vérifié maintenant

Un reçu contient la version du moteur, la discipline, les deux identifiants de club, la graine initiale, le journal des commandes et le résultat (score et statistiques). Un vérificateur indépendant rejoue jusqu'au terme du match et recalcule une empreinte SHA-256 du reçu dans le format convenu, canonisé selon les champs attendus (indépendant de l'ordre des clés). Le moteur utilise encore des nombres flottants et Math.hypot/sin ; la concordance entre runtimes n'est pas prouvée. Cela prouve la cohérence interne d'une simulation reproduite, pas la provenance d'un résultat officiellement accepté. Un fichier local n'est ni une signature ni une décision de consensus.

Format local v1 : `{proof, sha256}`, avec `proof.version=xa-arena-match-v1`, `scope=local-fictional-sports`, discipline, clubs (indices dans les quatre clubs), seed initial, entrées de jeu normalisées et résultat complet. Les champs étrangers sont refusés ; replay avant empreinte.

Pour le pilote, distinguer la partie exhibition (commande joueur possible) du futur calendrier officiel (PNJ autonomes, règles figées). Les classements locaux ne sont pas un classement mondial. Les équipes ne possèdent aucune valeur ni droit financier.

## Registre MultiversX envisagé — étapes de validation

1. Définir une règle publique et versionnée, un calendrier non financier et un identifiant de rencontre unique. Associer à chaque version l'empreinte du moteur et ses paramètres. Vérifier les résultats identiques sur différents runtimes ; si non, migrer la logique décisive vers une arithmétique déterministe à entiers et fournir des vecteurs de conformité.
2. Concevoir le format de reçu canonique indépendant de l'ordre des clés JSON et des paramètres régionaux. Contraintes explicites : taille maximale, équipes et disciplines valides, une seule rencontre officielle par identifiant, résultat complet, provenance de la version et du calendrier.
3. Faire rejouer la rencontre par plusieurs vérificateurs indépendants et documenter leur gouvernance, leur règle de quorum et le traitement des désaccords. Le hash seul n'est pas une preuve d'exécution ou d'origine. Le calendrier officiel et le moteur doivent être publiquement vérifiables.
4. Concevoir un registre **sans transfert de valeur** et sans endpoint payable : historique versionné, inscription d'un résultat dûment validé, prévention des doublons, gestion transparente d'un résultat contesté. Tester sur une chaîne de développement après revue, sans promesse de déploiement. Aucun déploiement mainnet n'est effectué.
5. Le jeu récupérera ensuite les résultats via une fonction de lecture du registre : séparer les états « local », « soumis », « enregistré », « finalisé » et « contesté ». Le lien explorateur et l'identifiant de transaction ne seront affichés qu'après vérification. Pas de connexion wallet nécessaire à la consultation.

## Critères d'acceptation avant d'utiliser le mot décentralisé

- Deux implémentations ou environnements indépendants concordent sur des vecteurs de test incluant égalités, tirs, interceptions et fins de match.
- Format de reçu stable ; score falsifié, mauvaise version, discipline invalide et calendrier incohérent refusés.
- Quorum et gouvernance documentés ; aucun résultat publié par le seul navigateur du joueur.
- Identifiants contrat/chaîne vérifiés, code et ABI versionnés, preuve de finalité observée ; tests en environnement de développement avant toute décision de production.
- Aucune mise, transaction financière, remise de token, cote ou lot convertible. Les paris sur les compétitions de jeux vidéo ne sont pas autorisés en France (ANJ), indépendamment du registre technique.

## Références officielles
- MultiversX, [vues en lecture seule](https://docs.multiversx.com/sdk-and-tools/sdk-js/cookbook/smart-contracts-call/query-contract-view/).
- MultiversX, [annotations et événements](https://docs.multiversx.com/developers/developer-reference/sc-annotations/).
- MultiversX, [builds reproductibles](https://docs.multiversx.com/developers/reproducible-contract-builds/).
- MultiversX, [finalité et FAQ intégrateur](https://docs.multiversx.com/integrators/faq/).
- ANJ, [les paris sportifs](https://www.anj.fr/index.php/les-paris-sportifs).
