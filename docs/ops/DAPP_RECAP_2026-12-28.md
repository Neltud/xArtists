# Récapitulatif dApp — 28 décembre 2026

Le site de découverte est **live**. Le commerce ne l'est pas. Les deux phrases restent vraies en même temps. Pages sert maintenant `efa24825` (build `2026-12-28T04:39:25Z`). L'API sert encore `7607d77a`. Cet écart (**DRIFT**) ne se ferme pas en annonçant un go-live, et le fermer ne serait toujours pas un commerce.

## Ce qui est réellement servi

| Parcours | Adresse | État mesuré |
| --- | --- | --- |
| Découverte | [xartists.art](https://xartists.art/) | HTTP 200 · Pages **0.144.0** · 143 routes · trading live **fermé** |
| Musée | [/museum/](https://xartists.art/museum/) | HTTP 200 |
| Marketplace | [/marketplace/](https://xartists.art/marketplace/) | HTTP 200 · listing préparable · cycle signé **non prouvé** ([#428](https://github.com/Neltud/xArtists/issues/428)) |
| Studio | [/studio/](https://xartists.art/studio/) | Page 200 · store **503** · schéma absent · upload **off** · media `enabled=false` |
| Lab 3D | [/lab/](https://xartists.art/lab/) | HTTP 200 |
| Culture City / ART HUNTER | [/game/](https://xartists.art/game/) | HTTP 200 · pas un encaissement |
| xOrus | [/intelligence/xorus/](https://xartists.art/intelligence/xorus/) | HTTP 200 · paper · Coinbase public **fermé** (`quotes=[]`) |
| API | `xartists-access-api.onrender.com` | HTTP 200 · SHA `7607d77a` · rails financiers **fermés** |
| Nom `api.xartists.art` | — | **non résolu** |

## Matrice

| Question | Réponse du 28 déc. |
| --- | --- |
| Discovery publique | **GO** — Pages fermées au trading, santé `ok`, aucun rail mesuré ouvert |
| Même commit Pages / API | **NON** — identité **DRIFT** |
| Commerce, signature, exécution, on-ramp, mint live, rééquilibrage | **NO** |
| Go-live total | **NO**, y compris si la phrase est forcée et y compris si les SHA étaient égaux |
| Aligner l'API sur Pages | publication seulement · `sha_alignment_authorizes_commerce=false` |
| PayBox | configuré en prod, checkout **off**, marchand non vérifié. Configuré n'est pas encaissé |
| MoonPay / Stripe live / enchères / pont `$TRO` / OpenSea | **off** |
| OIDC mint pull | **true** et **pas** un mint public |
| Dispatch mint | **false** · dry-run **true** |
| Studio | page visible, persistance **non prête** |
| Commandes | table postgres **prête** · ce n'est pas un paiement |
| Boîte `hello@` | MX résolu · réception **non prouvée** ([#341](https://github.com/Neltud/xArtists/issues/341)) |

## Architecture encore en place

1. **LIA / xOrus** — intentions papier (`commandPlan`), bureau (`deskVerdict`) et réponse totale (`totalGoLive`). Plafond 5 USD inclus, sans conversion EUR inventée. EGLD observé n'est pas un transfert MultiversX. Exécution non montée.
2. **On-ramp** — adaptateurs présents (PayBox configuré non vérifié marchand, MoonPay off, Stripe sandbox). Aucun widget ouvert par cette tranche.
3. **Liquidité** — pas de rééquilibrage. Les TVL de la veille ne s'additionnent pas et ne sont pas un ordre.
4. **Relais souverain** — pas de transaction gasless lancée ici. SIWX reste requis.
5. **Gardien** — un flag mesuré ouvert fait HOLD de la discovery. Il ne devient jamais une autorisation. Le fournisseur Vellum.ai reste retiré.

## File d'attente, dans l'ordre

1. Preuve humaine [#428](https://github.com/Neltud/xArtists/issues/428) : deux wallets, listing signé, achat, deux hashes Explorer, possession acheteur. Toujours **ouvert**.
2. Preuve humaine [#341](https://github.com/Neltud/xArtists/issues/341) : réception réelle de `hello@xartists.art`. Toujours **ouvert**.
3. Ne pas annoncer le commerce, ne pas lever `paybox_checkout_enabled`, `mint_live_enabled`, ni `LIA_LIVE_TRADING`.
4. Redéployer l'API sur le SHA Pages est une **alignement de publication**, pas un GO. Ce dépôt ne le déclenche pas.
5. Release [0.145.0](https://github.com/Neltud/xArtists/pull/826) non mergée : le public est **0.144.0**.
6. Brouillons (image Render [#911](https://github.com/Neltud/xArtists/pull/911), PayBox [#902](https://github.com/Neltud/xArtists/pull/902), MoonPay [#897](https://github.com/Neltud/xArtists/pull/897), wallet SDK [#896](https://github.com/Neltud/xArtists/pull/896), Sentinel [#903](https://github.com/Neltud/xArtists/pull/903)) : hors chemin critique tant que les preuves humaines manquent. 46 pull requests ouvertes au relevé.

## Décision

**Pas de go-live total.** La discovery peut être dite GO. La fonction `totalGoLive` rend cette distinction non contournable par une phrase, par un forçage, par une table de commandes prête, ou par l'égalité future des SHA.
