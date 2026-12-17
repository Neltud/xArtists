# Sonde publique — 17 décembre 2026

Lecture seule. Aucun drapeau de commerce n’est modifié par ce document.

## Pages

- `https://xartists.art/build-info.json`
- `release_version`: `0.141.0`
- `source_sha`: `00e26b62d91056fbdcee0f09b4663f24b27e76d9`
- `timestamp`: `2026-12-17T03:30:40.706Z`
- `lia_live_trading`: `false`
- Ce SHA est le merge de [#746](https://github.com/Neltud/xArtists/pull/746) (ART HUNTER 2056). Ce n’est pas un GO commerce.

## API

- `https://xartists-access-api.onrender.com/health` HTTP 200
- `source_sha`: `792a2f311bf7d4358890dc3421d5c72dbfcb3f28` (tick data `[skip ci]` postérieur au build Pages)
- `ok`: true, `require_siwx`: true
- `lia_live_trading`: `"0"`
- PayBox : `paybox_configured=true`, `paybox_mode=prod`, `paybox_checkout_enabled=false`
- MoonPay off, Stripe live off, mint live off, `mint_dry_run=true`, enchères off
- `studio_media_upload=off`, `tro_solana_bridge=off`, OpenSea execution off
- `api.xartists.art` : **NXDOMAIN** (inchangé)

L’écart Pages `00e26b62` / API `792a2f31` est un commit data, pas une divergence de produit.

## Code de cette tranche

`services/access-api/src/sovereignReadiness.mjs` lit un document de santé déjà mesuré.

- Un drapeau ouvert est une anomalie.
- `execution_authorized`, `signing_authorized`, `commerce_go` et `rebalance_authorized` restent `false`, même si l’appelant les force à `true`.
- Aucune route HTTP. Aucun prix. Aucun APY.

## Non fait, et volontairement

- Pas de `LIA_LIVE_TRADING`
- Pas de `paybox_checkout_enabled`
- Pas de mint public
- Pas d’annonce de commerce ouvert
- [#428](https://github.com/Neltud/xArtists/issues/428) et [#341](https://github.com/Neltud/xArtists/issues/341) restent des preuves humaines
- [#711](https://github.com/Neltud/xArtists/pull/711) (release 0.142.0) n’est pas mergée ici : le libellé public est encore 0.141.0
