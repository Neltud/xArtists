# Sonde publique — 6 décembre 2026

Lecture seule, `2026-12-06T05:32Z`, avant le merge jeu. Aucun flag commerce, mint ou trading n'a été modifié par cette sonde.

| Surface | Observé |
| --- | --- |
| Pages | **0.141.0** · SHA **`93da9ac992395ffdf515829c511cc225c371e610`** · construit `2026-12-04T13:48:04.894Z` · 143 routes · `lia_live_trading=false` · renderer `sites-v3` |
| Jeu servi à la sonde | [Culture City](https://xartists.art/game/) **ALPHA 04** (le code Alpha 11 n'était pas encore sur `main`) |
| Accueil, Studio, Marketplace, Musée, xOrus | HTTP **200** |
| API Render `/health` | HTTP **200** après un **503** de réveil · `ok=true` · SHA **`66c82b01c1f9bca09ae90e9362a43012818e584a`** (tip `main` au moment de la lecture, plus le runtime du 14 novembre) |
| `api.xartists.art` | **NXDOMAIN** |
| Commerce | `paybox_checkout_enabled=false` · `paybox_mode=prod` · PayBox configuré, non vérifié marchand · Stripe live off · MoonPay off · `auction_enabled=false` · `mint_live_enabled=false` · `mint_dry_run=true` · `studio_media_upload=off` · `tro_solana_bridge=off` · `lia_live_trading=0` |
| xOrus public | HTTP 200, page paper. Pas une autorisation d'exécution |

## Suite de code — pas un GO commercial

[PR #712](https://github.com/Neltud/xArtists/pull/712) fusionnée à `2026-12-06T05:34:19Z`, commit `b4a98abc3953878a7324cff4bd5ce53b0cee5c5d`.

- 24 tests `culture-city` verts en local sur l'arbre de la PR.
- Rollup CI de la PR vert (TypeScript strict, spatial Chromium, finance safety, release stamp, UX local).
- Le workflow Pages `Deploy Vite app to GitHub Pages` a démarré sur ce push (`47613724250`). Le site public ne sert Alpha 11 que lorsque `build-info.json` porte le SHA de ce déploiement. Un workflow vert de build ne prouve pas encore l'URL tant que l'étape de vérification du SHA servi n'est pas passée.

## Publication confirmée

Workflow [47613724250](https://github.com/Neltud/xArtists/actions/runs/47613724250) : build et deploy **success**. Lecture suivante de [build-info.json](https://xartists.art/build-info.json) :

- `source_sha` **`b4a98abc3953878a7324cff4bd5ce53b0cee5c5d`**
- `built_at` `2026-12-06T05:35:34.797Z`
- `release_version` **0.141.0** (le manifeste n'a pas encore été bumpé ; [PR #711](https://github.com/Neltud/xArtists/pull/711) reste le canal de version)
- `lia_live_trading` **false**
- [Culture City](https://xartists.art/game/) affiche **ALPHA 11**

Le commit de documentation `e098b3d` est postérieur et ne redéploie pas Pages (`**.md` ignoré). Le commerce n'a pas été ouvert.

## Bloquants humains inchangés

- [#428](https://github.com/Neltud/xArtists/issues/428) — cycle listing / règlement EGLD prouvé sur Explorer.
- [#341](https://github.com/Neltud/xArtists/issues/341) — réception `hello@xartists.art`.
- [#707](https://github.com/Neltud/xArtists/issues/707) — Coinbase lecture seule d'abord ; Onramp reste fermé. Le widget Guest Checkout hébergé est annoncé déprécié au 30 juin 2026 : ne pas l'intégrer ; Headless Onramp seulement après approbation CDP, et toujours hors de ce dépôt tant que le gate commerce est fermé.

## Veille datée

- MultiversX : PulsAPI, 5 décembre 2026 ~17:28 UTC, composants surveillés opérationnels, pas d'incident actif dans ce relevé. Le statut officiel historique montre des journées dégradées ; ne pas traiter « up » comme une garantie. Supernova reste à intervalles de 600 ms (page réseau, snapshot septembre 2026).
- Cryptographie : MultiversX a indiqué le 4 décembre 2026 une migration post-quantique par étapes, premiers tests visés en décembre, migration Q1 2027. Aucun changement de signer xArtists dans cette sonde.
- Nakamoto Coefficient MultiversX relevé à 14 le 4 décembre 2026 (Chainspect). Indicateur de répartition des validateurs, pas un yield.
- Dépendance ouverte : `@multiversx/sdk-wallet-connect-provider` 5.0.2 → 6.1.5, [PR #459](https://github.com/Neltud/xArtists/pull/459). Ne pas merger sans smoke de pairing. Le correctif amont 6.2.0 n'est pas dans cette PR.

Interdit par cette mise à jour : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.
