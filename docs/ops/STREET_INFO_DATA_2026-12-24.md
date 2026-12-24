# Panneaux de rue : données admises, 24 décembre 2026

Les panneaux 3D lisent quatre artefacts déjà publiés par xArtists, sans nouvelle collecte externe : le relevé EGLD de `data/live_news.json`, le vrai titre et l'heure de publication de `game/journal/index.html`, l’archive artistique éditoriale xArtists `data/daily/editions.json` (validateur canonique recopié à l’identique dans l’artefact de compilation, vide = « aucune édition vérifiée publiée »), et les seules métadonnées des œuvres du catalogue `data/museum_catalog_daily.json` explicitement admises « Met Open Access / Public Domain ». Aucun titre RSS tiers ni nouvelle œuvre de décoration n'est reproduit. Les deux DAILY sont séparés : xArtists DAILY éditorial/art et journal xOrus DAILY. Les éditions antérieures sont clairement archivées. Le relevé EGLD, attribué à MultiversX economics, expire après quatre heures suivant son epoch de collecte (et non la date de compilation). Il n'est jamais présenté comme cours en temps réel, ordre ou prix d'exécution. En cas d'échec, la valeur disparaît. TRO, MEX, HTM et les autres actifs restent indisponibles faute de preuve fraîche admise. Les modules financiers historiques restent verrouillés.

## Pistes pour un futur oracle DEX, non activé

La configuration publique du projet, datée du 4 octobre 2026, fournit des adresses candidates (elle ne prouve pas l'état actuel des pools) :

| DEX / paire | Adresse de contrat configurée | LP |
| --- | --- | --- |
| xExchange TRO/WEGLD | `erd1qqqqqqqqqqqqqpgqmmvfh4anzayxwn3cfe23uw6lguu8synr2jpsu3l0am` | `TROWEGLD-891183` |
| xExchange TRO/USDC (ordre API USDC/TRO) | `erd1qqqqqqqqqqqqqpgq9gcl9uldfrymtmj8vtkctrkmjdazw3nj2jpsd3nv2e` | `TROUSDC-2a60c7` |
| OneDex | `erd1qqqqqqqqqqqqqpgqqz6vp9y50ep867vnr296mqf3dduh6guvmvlsu3sujc` | Routeur partagé : aucune identité de pool individuelle prouvée par cette adresse seule |

Sources officielles : [requêtes VM pures](https://docs.multiversx.com/sdk-and-tools/rest-api/virtual-machine/), [infrastructure REST auto-hébergeable](https://docs.multiversx.com/sdk-and-tools/rest-api/), [contrats xExchange et mapping router vers paire](https://github.com/multiversx/mx-exchange-sc). La documentation technique confirme une méthode de lecture sans signature ni transaction ; elle ne vaut pas licence commerciale d'un agrégat de marché.

Avant toute admission : vérifier mainnet, codeHash et ABI déployés, mapping router et adresse, identifiants complets ordonnés `TRO-94c925 / WEGLD-bd4d79` ou `USDC-c76f1f / TRO-94c925`, décimales prouvées, réserves positives cohérentes au même bloc finalisé, hash/nonce du bloc et horodatage collecte. Calculer le rapport décimal exact et contrôler liquidité suffisante, fraîcheur et manipulation (TWAP ou observations indépendantes). Afficher WEGLD/TRO ou USDC/TRO, jamais USD sans conversion USD admise ; un stablecoin n'est pas automatiquement 1 USD. Utiliser des lectures on-chain maîtrisées et des droits de réutilisation explicites si une donnée de fournisseur est utilisée. Ne pas traiter une adresse de routeur partagé ni le solde d'un compte comme un couple de réserves. Pas de flux Coinbase, pas d'agrégateur non autorisé, pas de transaction ni cotation de substitution.
