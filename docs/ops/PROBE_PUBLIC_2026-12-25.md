# Sonde publique — 25 décembre 2026

Fenêtre de lecture : `2026-12-25T05:33Z` à `2026-12-25T05:36Z`. Aucun flag d’encaissement, de mint ou de trading n’a été modifié.

## Identité servie

| Surface | Lecture |
| --- | --- |
| [build-info.json](https://xartists.art/build-info.json) | `release_version=0.144.0`, `source_sha=0dde7cdbd78df2b4db30bc99660fcd8dd1da940e`, `public_route_count=143`, `lia_live_trading=false`, `built_at=2026-12-25T05:07:34.660Z`, workflow `51729101334` |
| [health](https://xartists-access-api.onrender.com/health) | HTTP 200, `ok=true`, `source_sha=c362c79595636e36360c1577a65199949832acdb` |
| Paire Pages / API | **DRIFT**. Les deux SHA complets diffèrent. Le tip API est le tick data `[skip ci]` de 05:19Z, après le build Pages de 05:07Z. Ce n’est pas « le même SHA ». |
| `api.xartists.art` | NXDOMAIN |
| [Studio store](https://xartists-access-api.onrender.com/v1/ops/studio-store/status) | HTTP 503, `backend=postgres`, `table_ready=false`, `schema_ready=false`, `model_schema_ready=false` |
| `GET /v1/studio/media/config` | HTTP 200, `enabled=false`, `provider=disabled` |
| `GET /v1/xorus/coinbase-public` | HTTP 200, `status=adapter_present_read_disabled`, `quotes=[]`, `network_io_from_this_route=false`, `usable_as_fill=false`, `checked_at=2026-12-25T05:33:09.764Z` |
| `GET /v1/public/go` | HTTP 404. `assessGoLive` n’est toujours pas monté. |
| Musée, marketplace, studio, jeu | HTTP 200. Pages de découverte, pas des encaissements. |

## Flags financiers

`paybox_configured=true`, `paybox_mode=prod`, `paybox_checkout_enabled=false`. `stripe_live_checkout_enabled=false`. `moonpay_mode=off`. `auction_enabled=false`, `auction_settle=false`. `mint_dispatch_enabled=false`, `mint_live_enabled=false`, `mint_dry_run=true`, `mint_oidc_pull_enabled=true` (lecture, pas un mint public). `studio_media_upload=off`. `tro_solana_bridge=off`. `opensea_order_execution_enabled=false`. `require_siwx=true`. `walletless_account_session_enabled=false`. `xorus_private_analysis_enabled=false`. `artprice_records_enabled=false`. `lia_live_trading=0`.

## Code de cette tranche

`readReleaseIdentity` classe deux SHA complets : `CLOSED` s’ils sont égaux, `DRIFT` s’ils diffèrent, `UNMEASURED` si l’un manque ou s’il est abrégé. Un DRIFT n’ouvre pas le commerce et ne devient pas un incident de trading. Un appelant qui force `commerce_go` reste à `NO`. Aucune route HTTP. Aucun prix dans le module.

## Décision

Découverte **GO**. Identité de release **DRIFT**, pas une paire fermée. Terminal paper **LOCAL_ONLY**. Commerce, signature, exécution, on-ramp, mint live, rééquilibrage : **NO**.
