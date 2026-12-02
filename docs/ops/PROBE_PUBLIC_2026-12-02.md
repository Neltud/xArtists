---
hidden: true
noIndex: true
---

# Sonde publique — 2 décembre 2026, 05:37 UTC

Lecture seule. Aucun drapeau commerce, mint ou trading modifié. Aucun secret lu.

| Surface | Observé |
| --- | --- |
| Pages | **0.139.0** · SHA **`a0317e7f0b4f52e5849b0a13d7b46a9645dc2586`** · construit `2026-12-01T05:34:21.790Z` · **143** routes · `lia_live_trading=false` · run [46583833110](https://github.com/Neltud/xArtists/actions/runs/46583833110) |
| Routes | `/`, `/museum/`, `/marketplace/`, `/studio/`, `/auction/`, `/offres/`, `/create/gallery/`, `/intelligence/xorus/` HTTP **200** |
| API Render | HTTP **200** · SHA **`8b6fae84e15084883d94e2121a7ab8f6219b7845`** · process `started_at=2026-12-02T05:32:45Z` · **en retard** sur Pages · `execution_authorized=false` |
| `api.xartists.art` | **non résolu** |
| Health | `paybox_configured=true` · `paybox_mode=prod` · `paybox_checkout_enabled=false` · `mint_live_enabled=false` · `mint_dry_run=true` · `mint_dispatch_enabled=false` · `mint_oidc_pull_enabled=true` · `lia_live_trading=0` · `auction_enabled=false` · `studio_media_upload=off` · `moonpay_configured=false` · `stripe_configured=false` · `tro_solana_bridge=off` · `opensea_order_execution_enabled=false` |
| Orders / mint jobs | HTTP 200 · `table_ready=true` · **pas une livraison NFT** |
| Studio access-api | `/v1/ops/studio-store/status` HTTP **503** · `table_ready=false` · `schema_ready=false` |
| Studio Neon | HTTP 200 · SHA `16176552f5c9d7b275d3139c535f9ff83f6d8e6b` · `studio_upload_enabled=false` · `provider=disabled` · `commerce_enabled=false` |
| xOrus hub | HTTP 200 · SHA `293417d9` · sandbox · `execution_authorized=false` · `stance=ABSTAIN` · 0 wallet · `production_access_api=false` |
| Réseaux xOrus | Reçu `2026-12-02T05:30:04Z` · MultiversX hauteur `43129157` · Solana hauteur `476451404` · les deux `observed` · 0 signal de marché attesté |
| Analyse xOrus | HTTP 200 · schéma `xorus_analysis/v2` · `paper_only` · **ABSTAIN** `thin_tape` · 0/120 · `2026-12-02T05:34:10Z` |
| DAILY | `data/daily/editions.json` = `[]` |
| DNS | apex et `www` → GitHub Pages. `mail.xartists.art` → `146.59.146.223`. MX **non relu** sur cette sonde. |
| CSP | `connect-src` autorise Render, pas encore `api.xartists.art` sur le site publié. Le correctif de cette branche l’ajoute pour la sonde canonique seulement. |

Le site public est en ligne. Le commerce ne l’est pas. Les deux phrases sont vraies en même temps.
