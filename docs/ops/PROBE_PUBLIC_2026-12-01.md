# Sonde publique — 1 décembre 2026 (~05:40 UTC)

Lecture seule. Aucun drapeau commerce, mint ou trading n'a été levé par cette sonde.

| Surface | Observé |
| --- | --- |
| Pages | **0.139.0** · SHA **`a0317e7f`** · 143 routes · `lia_live_trading=false` · `built_at=2026-12-01T05:34:21.790Z` |
| Déploiement | [static.yml run 46583833110](https://github.com/Neltud/xArtists/actions/runs/46583833110) |
| Routes | `/` `/museum/` `/marketplace/` `/intelligence/xorus/` `/daily/` `/create/` HTTP 200 sur l'apex ; `www` sert le même `build-info.json` |
| API Render | HTTP 200 après cold start · SHA `8b6fae84e15084883d94e2121a7ab8f6219b7845` |
| PayBox | configuré · mode `prod` · checkout **false** · IPN RSA-SHA256 2048 |
| Mint | `mint_live_enabled=false` · `mint_dry_run=true` · `mint_oidc_pull_enabled=true` · `mint_dispatch_enabled=false` |
| Studio | upload `off` · `GET /v1/ops/studio-store/status` **503** · `table_ready=false` · `schema_ready=false` |
| Enchères / fiat | `auction_enabled=false` · Stripe live false · MoonPay `off` |
| xOrus privé | `xorus_private_analysis_enabled=false` · `GET /v1/xorus/paper` sur access-api **404** |
| DNS | `api.xartists.art` **NXDOMAIN** |
| Filebase | [#697](https://github.com/Neltud/xArtists/pull/697) sur `main`. Réconciliation [46583833101](https://github.com/Neltud/xArtists/actions/runs/46583833101) **success** : une seule image synthétique déjà épinglée, aucun nouvel upload |
| Wallet | [#506](https://github.com/Neltud/xArtists/issues/506) fermée le 29 nov. Cycle achat [#428](https://github.com/Neltud/xArtists/issues/428) toujours ouvert |
| Mail | [#341](https://github.com/Neltud/xArtists/issues/341) ouvert |

Le site public est le SHA `a0317e7f`. L'API de production n'est pas ce SHA. Le commerce n'est pas ouvert.

## Veille (sources datées, pas une instruction de trade)

- MultiversX Supernova : blocs 600 ms en mainnet depuis le 10 septembre 2026 (epoch 2233). Page builders consultée : config v2.0.9.0 / binaire v2.0.9 au 14 septembre 2026. Ne pas supposer un binaire plus récent sans release note.
- DefiLlama, 1 décembre 2026 : TVL MultiversX 10,8 M$ (+4 % / 24 h), frais chaîne 24 h 42 $, volume DEX 24 h 96 636 $ (7 j −65 %), EGLD 2,30 $, capitalisation 72,08 M$, stablecoins on-chain 0. Hatom ~9,99 M$ TVL, xExchange ~3,01 M$, XOXNO ~1,01 M$.
- Conséquence produit : pas de promesse de rendement, pas de stablecoin de règlement natif, pas de trading LIA. Le volume DEX hebdomadaire en baisse renforce le veto paper.
- WalletConnect dApp provider du frontend reste la série mergée ; [#459](https://github.com/Neltud/xArtists/pull/459) (6.1.5) n'est pas sur `main`.
- Release manifest : 0.139.0. [#591](https://github.com/Neltud/xArtists/pull/591) (0.140.0) reste ouverte.

## Ce qui n'est pas un GO

`paybox_configured` n'est pas un encaissement. Un reçu Filebase synthétique n'ouvre pas l'upload Studio. Une session xPortal (#506) ne prouve pas un achat marketplace (#428). Une planification papier n'est pas un fill.
