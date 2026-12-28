# Sonde publique — 28 décembre 2026 (~05:34 UTC)

Lecture seule. Aucun drapeau commerce, mint ou trading n'a été modifié. Cette sonde précède le commit qui l'enregistre : pousser le dépôt ne redéploie pas Render et ne ferme pas l'écart de SHA. Un tick data `[skip ci]` (`5c4c22f`, 05:35Z) n'a touché que des JSON shadow.

| Surface | Mesure |
| --- | --- |
| Pages | **0.144.0** · `efa248258e008690e6e5cb80b0614f4565f1bea0` · `lia_live_trading=false` · `built_at` `2026-12-28T04:39:25.635Z` · 143 routes · workflow [52225448018](https://github.com/Neltud/xArtists/actions/runs/52225448018) |
| API `/health` | HTTP **200** · `source_sha` **`7607d77a618db1fdb48349318f4f4da036c1f700`** · `ok=true` · `service=access-api` |
| Identité | **DRIFT**. Deux SHA complets, pas le même commit. Pages a avancé depuis le 27 décembre (`e28d5204` → `efa24825`). L'API n'a pas bougé. Ce n'est pas un incident de commerce et ce n'est pas une autorisation. |
| `api.xartists.art` | **non résolu** |
| `mail.xartists.art` | **146.59.146.223**. La résolution n'est pas une preuve de réception de `hello@`. |
| CORS | Origine `https://xartists.art` renvoyée. Origine étrangère : pas d'écho. |
| Coinbase public | HTTP 200 · `adapter_present_read_disabled` · `quotes=[]` · `network_io_from_this_route=false` · `checked_at` `2026-12-28T05:32:46.936Z` |
| Studio store | `GET /v1/ops/studio-store/status` HTTP **503** · postgres · `table_ready=false` · `schema_ready=false` · `model_schema_ready=false` |
| Studio media | `GET /v1/studio/media/config` HTTP 200 · `enabled=false` · `modelEnabled=false` |
| Orders store | `GET /v1/ops/orders-store/status` HTTP 200 · postgres · `table_ready=true`. Une table prête n'est pas un encaissement. |

## Flags lus sur `/health`

| Rail | Valeur |
| --- | --- |
| `lia_live_trading` | `0` |
| PayBox | configuré · `mode=prod` · `paybox_checkout_enabled=false` · marchand non vérifié |
| MoonPay | `moonpay_configured=false` · `mode=off` |
| Stripe live | `stripe_live_checkout_enabled=false` · sandbox `live_enabled=false` |
| Mint | `mint_live_enabled=false` · `mint_dry_run=true` · `mint_dispatch_enabled=false` · `mint_oidc_pull_enabled=true` |
| Enchères | `auction_enabled=false` · `auction_settle=false` · `auction_demo_writes_enabled=false` |
| Studio upload | `off` |
| Pont `$TRO` | `off` |
| OpenSea | `opensea_order_execution_enabled=false` · preview non configuré |
| Artprice | licence non vérifiée · records `false` |
| SIWX | `require_siwx=true` |
| Analyse privée xOrus | `false` |
| Session sans wallet | `false` |
| Œuvres physiques | `physical_works=off` |

`mint_oidc_pull_enabled=true` est une lecture. Ce n'est pas un mint public.

## Parcours publics

HTTP 200 : `/`, `/museum/`, `/marketplace/`, `/studio/`, `/game/`, `/intelligence/xorus/`, `/lab/`.

## Code de cette tranche

`services/access-api/src/totalGoLive.mjs`. La phrase « go live total » reçoit une réponse structurée `NO`. Aligner le SHA API sur le SHA Pages n'autorise pas le commerce. `table_ready=true` sur les commandes n'est pas un paiement. Un schéma Studio prêt ne serait pas un mint. Un objet `forced` est ignoré. `total_go_live` reste `NO`. Aucune route HTTP. Aucun prix inventé. Aucun APY.

## Ce que cette sonde n'est pas

- Pas un GO commerce.
- Pas un go-live total.
- Pas la preuve du cycle [#428](https://github.com/Neltud/xArtists/issues/428), toujours ouvert.
- Pas la preuve de réception [#341](https://github.com/Neltud/xArtists/issues/341), toujours ouvert.
- Pas un redéploiement Render. L'API sert encore `7607d77a`.
- L'imprimé EGLD de cette veille n'est pas un règlement MultiversX.
- La release [0.145.0](https://github.com/Neltud/xArtists/pull/826) n'est pas servie. Le public est **0.144.0**.
