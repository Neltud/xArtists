# Sonde publique — 24 décembre 2026

Fenêtre de lecture : `2026-12-24T05:33Z` à environ `05:40Z`. Aucun flag d’encaissement, de mint ou de trading n’a été modifié.

## Identité servie

| Surface | Lecture |
| --- | --- |
| [build-info.json](https://xartists.art/build-info.json) | `release_version=0.143.0`, `source_sha=6ef5b2818cb1577abf196b2ed0e12a833bd8e110`, `public_route_count=143`, `lia_live_trading=false`, `built_at=2026-12-24T05:26:51.731Z`, workflow `51517535796` |
| [health](https://xartists-access-api.onrender.com/health) | HTTP 200, `ok=true`, **même SHA** |
| `api.xartists.art` | NXDOMAIN |
| Studio store | HTTP 503, `table_ready=false`, `schema_ready=false` |
| `GET /v1/xorus/coinbase-public` | HTTP 200, `status=adapter_present_read_disabled`, `quotes=[]`, `network_io_from_this_route=false`, `usable_as_fill=false`, `checked_at=2026-12-24T05:33:22.374Z` |
| `GET /v1/public/go` | HTTP 404. La matrice `assessGoLive` n’est toujours pas montée. |

## Flags financiers

`paybox_configured=true`, `paybox_mode=prod`, `paybox_checkout_enabled=false`. `stripe_live_checkout_enabled=false`. `moonpay_mode=off`. `auction_enabled=false`. `mint_dispatch_enabled=false`, `mint_live_enabled=false`, `mint_dry_run=true`, `mint_oidc_pull_enabled=true` (lecture, pas un mint public). `studio_media_upload=off`. `tro_solana_bridge=off`. `opensea_order_execution_enabled=false`. `require_siwx=true`. `lia_live_trading=0`.

## Jeu

[ART HUNTER](https://xartists.art/game/) répond. Le bandeau dit « Ville 3D locale · aucune transaction ». Le panneau Marchés affiche des symboles « indisponible » et la phrase « Les cotations ne sont pas activées ». Le test navigateur interdit tout appel fournisseur depuis ces écrans : ce n’est pas une coupure xExchange. Le budget d’œuvres compare des annonces vérifiées, pas un prix inventé.

Cette tranche ajoute le dossier « Distributeur NFT · fermé » : référence catalogue 2,50 EGLD, rails EGLD / ESDT / carte fermés, zéro réseau.

## Décision

Découverte **GO**. Terminal paper **LOCAL_ONLY**. Commerce, signature, exécution, on-ramp, mint live, rééquilibrage : **NO**.

## Après publication

Commit `e166333`. Pages sert ce SHA (`built_at` `2026-12-24T05:40:22.720Z`, workflow [51519447040](https://github.com/Neltud/xArtists/actions/runs/51519447040)). `/health` `source_sha` est le même. `paybox_checkout_enabled=false`, `mint_live_enabled=false`, `mint_dry_run=true`, `lia_live_trading=0`, upload off, MoonPay off. `https://xartists.art/game/city-vending-paper.mjs` répond HTTP 200. Le commerce n’a pas été ouvert.
