# Sonde publique — 15 décembre 2026

Lecture seule. Horodatage des réponses API : `2026-12-15T05:33:30Z` (route Coinbase). Aucun gate commerce n'est levé par cette sonde.

## Ce qui répond

| Surface | Résultat |
| --- | --- |
| [xartists.art](https://xartists.art/) | HTTP 200 |
| [Culture City](https://xartists.art/game/) | HTTP 200 |
| [build-info.json](https://xartists.art/build-info.json) | `release_version` **0.141.0**, `source_sha` **`c7fb519856059fc1fe6addcd273103b4cd9f6c6d`**, `presentation_source_sha` `8a607c8831234fe738a091a5a4caf325811c1b5b`, `lia_live_trading` **false**, `built_at` `2026-12-13T20:49:40.056Z` |
| API Render `/health` | HTTP 200 après un 503 de démarrage à froid. `ok=true`, `source_sha` **`26a3d23d1b76191c1275992291f86716b5dabea0`** (pointe `main`, commits data inclus) |
| `api.xartists.art` | non résolu |
| `GET /v1/xorus/coinbase-public` | HTTP 200, `status=adapter_present_read_disabled`, `quotes=[]`, `network_io_from_this_route=false`, `enabled=false` |

## Flags lus sur `/health`

Checkout PayBox **off** (`paybox_configured=true`, `paybox_mode=prod`, `paybox_checkout_enabled=false`). Stripe live off. MoonPay off (`mode=off`). Enchères off. Mint live off, dry-run on, `mint_oidc_pull_enabled=true` (lecture, pas un mint public). Upload Studio off. Pont $TRO off. OpenSea exécution off. `lia_live_trading=0`. Analyse privée xOrus off. Comptes sans wallet off. SIWX requis. Artprice records off.

## Code de cette tranche — pas un GO commerce

Le planificateur du 10 décembre et l'admission de liquidité du 13 décembre n'étaient pas joints. `services/access-api/src/paperDesk.mjs` accepte une phrase et, seulement si l'appelant fournit déjà des impressions normalisées, les compare. Sans impression, la raison est `prints_absent` : aucun prix n'est inventé. Un achat papier reste `buy_not_routed`. `execution_authorized`, `rebalance_authorized`, `http_mounted` et `multiversx_settlement` sont faux. **Aucune route HTTP.** EGLD-USD n'est pas un règlement MultiversX.

## Veille, sans cotation admise

- MultiversX opérationnel au 15 décembre 2026 (PulsAPI, 9/9, pas d'incident actif). Stats publiques : epoch **2324**, 3 shards, `roundsPassed` **77793**, `roundsPerEpoch` **144000**, `refreshRate` **600** (cache de stats, pas un temps de bloc). Supernova : 600 ms, inchangé.
- DefiLlama, libellé du 15 décembre : TVL chaîne environ **8,18 MUSD**. Hatom affiché **6,45 MUSD** de TVL, xExchange **2,52 MUSD**. Ces chiffres ne sont pas additionnés ici à un emprunt, et ne sont pas des impressions admises de 15 secondes.
- Le prix EGLD affiché par un agrégateur n'est pas reproduit comme fill. La route Coinbase publique reste fermée par l'hôte.
- Post-quantique : annonce du 4 décembre, migration par étapes, aucun signer changé dans ce dépôt.

## Interdit

`LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert, retrait de `COINBASE_PUBLIC_READ=0` depuis git.

## Bloquants humains inchangés

[#428](https://github.com/Neltud/xArtists/issues/428) dépôt vendeur. [#341](https://github.com/Neltud/xArtists/issues/341) boîte mail. [#707](https://github.com/Neltud/xArtists/issues/707) phase 2 est dans le binaire ; la lecture publique reste fermée par l'hôte.
