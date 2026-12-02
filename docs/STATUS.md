---
hidden: true
noIndex: true
---

# Status — probe live 2026-12-02T05:37Z

| Item | State |
| --- | --- |
| Verdict site | **GO découverte** (accueil, musée, marché en lecture, xOrus paper) |
| Verdict commerce | **NO-GO**. Mint live, fiat, enchères, upload Studio et trading autonome restent fermés. Un go-live total commercial est refusé |
| Release Pages | **0.139.0** · SHA `a0317e7f` · built `2026-12-01T05:34:21Z` · 143 routes · `lia_live_trading=false` |
| API Render | HTTP 200 · SHA `8b6fae84` · redémarré `2026-12-02T05:32:45Z` sans changer de commit · **en retard** sur Pages · `execution_authorized=false` |
| Cutover `api.xartists.art` | **non résolu** — pas un GO |
| Demo | https://xartists.art/ |
| LIA / xOrus | paper · **ABSTAIN** `thin_tape` · 0/120 · `2026-12-02T05:34:10Z` · hub sandbox, 0 wallet |
| Studio | access-api **503** schéma absent · Neon séparé upload **off** (`16176552`) |
| Mint | `mint_live_enabled=false` · `mint_dry_run=true` · tables jobs **prêtes** ≠ NFT livré |
| Stripe / MoonPay | off |
| PayBox | configuré · `paybox_mode=prod` · checkout **disabled** |
| Marketplace | lecture publique · cycle listing/achat **non prouvé** (#428) |
| xPortal | **NO-GO preuve** (#506) |
| Mail | `mail.xartists.art` résout · réception `hello@` **non prouvée** (#341) · MX non relu aujourd’hui |
| Code de cette sonde | Le panneau de preuves lit Render si le nom canonique échoue, et marque la bascule DNS **bloquée**. Aucun drapeau finance. |
| Recap | [`ops/PROBE_PUBLIC_2026-12-02.md`](ops/PROBE_PUBLIC_2026-12-02.md) · [`ANALYSE_DAPP_COMPLETE.md`](ANALYSE_DAPP_COMPLETE.md) · [`SUITE_LOGIQUE_NOW.md`](SUITE_LOGIQUE_NOW.md) |

Hard refresh: Ctrl+Shift+R. Relire [build-info.json](https://xartists.art/build-info.json) et [API health](https://xartists-access-api.onrender.com/health) avant toute activation. Ce fichier ne lève aucun gate.

Les tableaux du 19 novembre et d’avant restent dans l’historique git. Ils ne décident plus.
