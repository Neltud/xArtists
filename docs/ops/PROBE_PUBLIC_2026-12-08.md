# Sonde publique — 8 décembre 2026 (~05:35 UTC)

Lecture seule. Aucun drapeau commerce, mint ou trading n'a été levé par cette sonde.

| Surface | Observé |
| --- | --- |
| Pages | **0.141.0** · `source_sha=5dd001a174a390b8e9602746d40ced4491515ab3` · 143 routes · `lia_live_trading=false` · `built_at=2026-12-06T22:02:49.352Z` |
| Routes | `/`, `/museum/`, `/marketplace/`, `/studio/`, `/intelligence/xorus/`, `/game/`, `/lab/` HTTP **200** |
| Culture City | HTTP 200 · libellé servi **ALPHA 14** · joystick présent · 45 bâtiments · aucun `.glb` dans `apps/frontend/public/game/index.html` |
| API Render | HTTP **200** · `source_sha=43e780ae7be9dc37010ce267f5cde9d813f8d1c2` · `ok=true` |
| `api.xartists.art` | **non résolu** |
| Commerce | `paybox_checkout_enabled=false` · `paybox_configured=true` · `paybox_mode=prod` · `stripe_live_checkout_enabled=false` · `moonpay_mode=off` · `auction_enabled=false` · `mint_live_enabled=false` · `mint_dry_run=true` · `studio_media_upload=off` · `tro_solana_bridge=off` · `lia_live_trading=0` |
| Connecteurs | `market_data=source_review_required` · chaînes en `off` · `artprice_records_enabled=false` |

Le site de découverte est live. Le commerce ne l'est pas.

## Veille du 8 décembre 2026

- **Coinbase Advanced Trade public** (sans clé) : `GET /api/v3/brokerage/market/products`, ticker, book et bougies `ONE_MINUTE` répondent HTTP 200. Le produit `EGLD-USD` existe et son statut catalogue est `online`. C'est un imprimé spot USD. Ce n'est pas un transfert MultiversX et ce n'est pas une preuve de swap. Les phases Onramp et paiement de [#707](https://github.com/Neltud/xArtists/issues/707) ne sont pas ouvertes. Ne pas brancher le widget Guest Checkout.
- **MultiversX** : `GET https://api.multiversx.com/stats` HTTP 200, 3 shards, epoch 2317, `refreshRate` 600. Ce taux est celui du cache de stats, pas une mesure de temps de bloc. Aucun signer modifié.
- **Pages vs API** : Pages sert encore le tip produit du 6 décembre (`5dd001a1`, accueil #721). L'API sert le tip data du matin (`43e780ae`). Les commits data `[skip ci]` n'ont pas reconstruit Pages.

## Code ajouté avec cette sonde

`GET /v1/xorus/coinbase-public` renvoie un manifeste fermé (`quotes=[]`, `collection_enabled=false`). Le normaliseur et ses tests vivent dans `services/access-api`. La route ne appelle pas Coinbase. `readCoinbasePublicTicker` n'est pas monté.
