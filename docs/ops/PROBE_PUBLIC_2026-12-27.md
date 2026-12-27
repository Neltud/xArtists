# Sonde publique — 27 décembre 2026 (~05:34 UTC)

Lecture seule. Aucun drapeau commerce, mint ou trading n'a été modifié.

| Surface | Mesure |
| --- | --- |
| Pages | **0.144.0** · `e28d5204b94f093d81059dc891be5de24677dd85` · `lia_live_trading=false` · `built_at` `2026-12-26T22:36:58.505Z` · 143 routes · workflow [52018916735](https://github.com/Neltud/xArtists/actions/runs/52018916735) |
| API `/health` | HTTP **200** après attente · `source_sha` **`7607d77a618db1fdb48349318f4f4da036c1f700`** · `ok=true` · `service=access-api` |
| Identité | **DRIFT**. Deux SHA complets, pas le même commit. Ce n'est pas un incident de commerce et ce n'est pas une autorisation. |
| `api.xartists.art` | **non résolu** |
| `mail.xartists.art` | **146.59.146.223**. La résolution n'est pas une preuve de réception de `hello@`. |
| CORS | Origine `https://xartists.art` renvoyée. Origine étrangère : pas d'écho. |
| Coinbase public | HTTP 200 · `adapter_present_read_disabled` · `quotes=[]` · `network_io_from_this_route=false` · `checked_at` `2026-12-27T05:34:45.743Z` |
| Studio store | `GET /v1/ops/studio-store/status` HTTP **503** · postgres · `table_ready=false` · `schema_ready=false` |
| Studio media | `GET /v1/studio/media/config` HTTP 200 · `enabled=false` |
| Orders store | `GET /v1/ops/orders-store/status` HTTP 200 · postgres · `table_ready=true`. Une table prête n'est pas un encaissement. |

## Flags lus sur `/health`

| Rail | Valeur |
| --- | --- |
| `lia_live_trading` | `0` |
| PayBox | configuré · `mode=prod` · `paybox_checkout_enabled=false` |
| MoonPay | `moonpay_configured=false` · `mode=off` |
| Stripe live | `stripe_live_checkout_enabled=false` · sandbox `live_enabled=false` |
| Mint | `mint_live_enabled=false` · `mint_dry_run=true` · `mint_dispatch_enabled=false` · `mint_oidc_pull_enabled=true` |
| Enchères | `auction_enabled=false` · `auction_settle=false` |
| Studio upload | `off` |
| Pont `$TRO` | `off` |
| OpenSea | `opensea_order_execution_enabled=false` |
| SIWX | `require_siwx=true` |
| Analyse privée xOrus | `false` |
| Session sans wallet | `false` |

`mint_oidc_pull_enabled=true` est une lecture. Ce n'est pas un mint public. Le bureau papier le note (`oidc_pull_is_not_a_public_mint`) et ne l'élève pas en autorisation.

## Parcours publics

HTTP 200 : `/`, `/museum/`, `/marketplace/`, `/studio/`, `/game/`, `/intelligence/xorus/`, `/lab/`.

## Code de cette tranche

`services/access-api/src/deskVerdict.mjs`. Une phrase rejoint la matrice `assessGoLive`. « go live total », « ouvre le commerce », « activer le mint » et « lève le checkout » sont un veto `total_go_live_refused`. `total_go_live` reste `NO` même si l'appelant force `commerce_go` ou `execution_authorized` dans le document. Aucune route HTTP. Aucun prix inventé. Aucun APY.

## Ce que cette sonde n'est pas

- Pas un GO commerce.
- Pas un go-live total.
- Pas la preuve du cycle [#428](https://github.com/Neltud/xArtists/issues/428).
- Pas la preuve de réception [#341](https://github.com/Neltud/xArtists/issues/341).
- L'imprimé EGLD de la veille n'est pas un règlement MultiversX.
