---
hidden: true
noIndex: true
---

# Suite logique — 2 décembre 2026

La mesure qui compte est [`docs/ops/PROBE_PUBLIC_2026-12-02.md`](ops/PROBE_PUBLIC_2026-12-02.md). Pages `0.139.0` / `a0317e7f`. API Render `8b6fae84`. `api.xartists.art` non résolu. Studio access-api 503, Neon upload off. xOrus ABSTAIN. Commerce NO-GO.

## Ordre

1. **Ce correctif** — le panneau « Preuves publiques » interroge l’hôte Render déjà dans la CSP quand `api.xartists.art` ne répond pas. La ligne de bascule DNS reste bloquée. Aucune vente.
2. **API** — redéployer Render sur le tip `main` **sans** changer `PAYBOX_*`, `MINT_*`, `LIA_*` ni l’upload. Un commit ne le fait pas. But : `health.source_sha` quitte `8b6fae84`.
3. **Wallet #506** — allowlist Reown `https://xartists.art` et `https://www.xartists.art`, QR xPortal, aucune signature d’achat.
4. **Studio** — backup de la base liée à Render, puis schéma, un CID relu. L’upload public reste off tant que cette preuve n’existe pas.
5. **#428** — deux hashes Explorer, après le wallet réel. Pas avant.
6. **#341** — preuve de réception `hello@xartists.art`.

## Interdits

* Appeler go-live total l’ouverture du mint, de PayBox ou du trading.
* Confondre `paybox_mode=prod` avec un encaissement.
* Confondre `mint_oidc_pull_enabled` ou `table_ready` sur les jobs avec un mint public.
* Traiter le hub Neon ou le service Studio Neon comme l’access-api de production.
* Merger #459 (WalletConnect provider 6.x) avant le smoke #506.

## Veille (2 déc. 2026, 05:37 UTC)

* EGLD cité **2,34 $** le 1er déc. à 14:15 UTC (Flicker : +8,4 % / 24 h, −61 % / 7 j, indice peur/avidité **42**). Ce n’est pas une cotation xArtists et pas un signal d’entrée. xOrus s’abstient (`thin_tape`, 0/120).
* MultiversX : PulsAPI, 1er déc. 22:18 UTC, 9/9 composants opérationnels, pas d’incident actif. Supernova mainnet : rounds **600 ms** depuis le 10 sept. 2026. Pas un motif d’exécution autonome.
* Upbit : un article du 20 nov. prolonge l’avertissement EGLD jusqu’à la troisième semaine de décembre 2026. La notice primaire n’a pas été relue ici. On ne publie pas une phrase de sûreté des dépôts.
* Reown AppKit **2.0.0** (npm, ligne observée) ne remplace pas #506. Le provider MultiversX du frontend reste la série ouverte par [#459](https://github.com/Neltud/xArtists/pull/459) (5.0.2 → 6.1.5), non mergée.
* Filebase : le service Studio servi répond `provider=disabled`. Le pilote du 30 nov. n’est pas une publication publique.

Les suites du 22 et du 28 novembre restent dans l’historique git. Elles ne décident plus.
