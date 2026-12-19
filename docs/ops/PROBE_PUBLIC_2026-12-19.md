# Sonde publique — 19 décembre 2026

Lecture seule. Aucun drapeau de commerce n’est modifié par ce document.

## Pages

- `https://xartists.art/build-info.json` HTTP 200
- `release_version`: `0.141.0`
- `source_sha`: `f8e0485012a2336e003abdde4c8fcc6449a44014`
- `built_at`: `2026-12-18T20:57:19.784Z` (le champ public est `built_at`, pas `timestamp`)
- `lia_live_trading`: `false`
- `public_route_count`: 143
- Workflow: `https://github.com/Neltud/xArtists/actions/runs/50386627845`
- Ce SHA est le correctif caméra ciel ART HUNTER (`f8e04850`). Discovery publique **GO**. Ce n’est pas un GO commerce.

## API

- `https://xartists-access-api.onrender.com/health` HTTP 200
- `source_sha`: `7ec97990c5b097f7fb65b32cf658f0a664a30cde` (tick data `[skip ci]` postérieur au build Pages)
- `ok`: true, `require_siwx`: true, `walletless_account_session_enabled`: false
- `lia_live_trading`: `"0"`
- PayBox : `paybox_configured=true`, `paybox_mode=prod`, `paybox_checkout_enabled=false`
- MoonPay off, Stripe live off, mint live off, `mint_dry_run=true`, enchères off
- `studio_media_upload=off`, `tro_solana_bridge=off`, OpenSea execution off
- `xorus_private_analysis_enabled`: false
- `api.xartists.art` : **NXDOMAIN** (inchangé). `xartists.art` résout vers GitHub Pages.

L’écart Pages `f8e04850` / API `7ec97990` est un commit data, pas une divergence de produit.

## Code de cette tranche

- `readPagesRelease` lit `built_at`, et garde `timestamp` pour les documents plus anciens. Avant ce correctif, le build public du 18 décembre était lu comme une date absente.
- `services/access-api/src/publicGoLive.mjs` compose Pages + santé : `discovery_public=GO` seulement si les deux lectures sont fermées. `commerce`, `execution`, `signing`, `rebalance`, `onramp` et `mint_live` restent `NO`. Forcer `commerce_go` ou `execution_authorized` dans l’entrée ne les ouvre pas.
- Aucune route HTTP. Aucun prix. Aucun APY.

## Non fait, et volontairement

- Pas de `LIA_LIVE_TRADING`
- Pas de `paybox_checkout_enabled`
- Pas de mint public
- Pas d’annonce de commerce ouvert
- [#428](https://github.com/Neltud/xArtists/issues/428) et [#341](https://github.com/Neltud/xArtists/issues/341) restent des preuves humaines
- [#711](https://github.com/Neltud/xArtists/pull/711) (release 0.142.0) n’est pas mergée : le libellé public est encore 0.141.0
- [#759](https://github.com/Neltud/xArtists/pull/759) Living World n’est pas mergée : base en retard sur `main`, pas de CI unitaire, revue visuelle encore demandée par l’auteur
