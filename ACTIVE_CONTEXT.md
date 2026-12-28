# ACTIVE_CONTEXT — xArtists / xOrus

## Sonde — 28 décembre 2026 (~05:34 UTC)

- Lecture publique. Pages **0.144.0** sert `efa248258e008690e6e5cb80b0614f4565f1bea0` (`lia_live_trading=false`, `built_at` `2026-12-28T04:39:25.635Z`, 143 routes, workflow `52225448018`). L'API sert `7607d77a618db1fdb48349318f4f4da036c1f700`. Identité **DRIFT**. Pages a avancé depuis le 27 (`e28d5204`). L'API non. Discovery **GO**. Ce n'est pas un GO commerce et pas un go-live total.
- API Render HTTP **200**. `api.xartists.art` **non résolu**. `mail.xartists.art` résolu (`146.59.146.223`) ; réception de `hello@` non prouvée. CORS : origine officielle renvoyée, origine étrangère sans écho.
- Flags lus : PayBox configuré en prod, checkout **off**, marchand non vérifié ; MoonPay off ; Stripe live off ; enchères off ; mint live off ; dry-run on ; dispatch off ; `mint_oidc_pull_enabled=true` (lecture, pas un mint) ; upload Studio off ; media `enabled=false` ; pont $TRO off ; OpenSea execution off ; `lia_live_trading=0` ; SIWX requis. `GET /v1/xorus/coinbase-public` : `adapter_present_read_disabled`, `quotes=[]`, `checked_at` `2026-12-28T05:32:46.936Z`.
- Studio store `GET /v1/ops/studio-store/status` HTTP **503**, `table_ready=false`, `schema_ready=false`. Orders store HTTP 200, `table_ready=true` : une table n'est pas un paiement.
- Code de cette tranche, **pas un GO** : `services/access-api/src/totalGoLive.mjs`. La phrase « go live total » répond `NO`. Aligner les SHA n'autorise pas le commerce. Une table de commandes prête n'est pas un paiement. Un forçage est ignoré. Aucune route HTTP. Aucun APY. Aucun prix inventé.
- Bloquants humains inchangés et **ouverts** : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#826](https://github.com/Neltud/xArtists/pull/826) (0.145.0) n'est pas servi : le public est 0.144.0.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert, annonce de go-live total, dire « même SHA » sur cette sonde, traiter un redéploiement API comme un GO commerce.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-28.md`](docs/ops/PROBE_PUBLIC_2026-12-28.md). Récap : [`docs/ops/DAPP_RECAP_2026-12-28.md`](docs/ops/DAPP_RECAP_2026-12-28.md). Veille : [`docs/ops/VEILLE_2026-12-28.md`](docs/ops/VEILLE_2026-12-28.md).

## Sonde — 27 décembre 2026 (~05:34 UTC)

- Lecture publique. Pages **0.144.0** sert `e28d5204` (`lia_live_trading=false`, `built_at` `2026-12-26T22:36:58.505Z`, 143 routes, workflow `52018916735`). L'API sert `7607d77a`. Identité **DRIFT**, pas le même SHA. Discovery **GO**. Ce n'est pas un GO commerce et pas un go-live total.
- API Render HTTP **200**. `api.xartists.art` **non résolu**. `mail.xartists.art` résolu (`146.59.146.223`) ; réception de `hello@` non prouvée. CORS : origine officielle renvoyée, origine étrangère sans écho.
- Flags lus : PayBox configuré en prod, checkout **off** ; MoonPay off ; Stripe live off ; enchères off ; mint live off ; dry-run on ; dispatch off ; `mint_oidc_pull_enabled=true` (lecture, pas un mint) ; upload Studio off ; pont $TRO off ; OpenSea execution off ; `lia_live_trading=0` ; SIWX requis. `GET /v1/xorus/coinbase-public` : `adapter_present_read_disabled`, `quotes=[]`, `checked_at` `2026-12-27T05:34:45.743Z`.
- Studio store `GET /v1/ops/studio-store/status` HTTP **503**, `table_ready=false`, `schema_ready=false`. Media `enabled=false`. Orders store HTTP 200, `table_ready=true` : une table n'est pas un paiement.
- Code de cette tranche, **pas un GO** : `services/access-api/src/deskVerdict.mjs`. La phrase « go live total » (et ouvrir le commerce, activer le mint, lever le checkout) est un veto. `total_go_live` reste `NO` même forcé. Aucune route HTTP. Aucun APY. Aucun prix inventé.
- Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#826](https://github.com/Neltud/xArtists/pull/826) (0.145.0) n'est pas servi : le public est 0.144.0.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert, annonce de go-live total, dire « même SHA » sur cette sonde.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-27.md`](docs/ops/PROBE_PUBLIC_2026-12-27.md). Récap : [`docs/ops/DAPP_RECAP_2026-12-27.md`](docs/ops/DAPP_RECAP_2026-12-27.md). Veille : [`docs/ops/VEILLE_2026-12-27.md`](docs/ops/VEILLE_2026-12-27.md).

## Sonde — 25 décembre 2026 (~05:36 UTC)

- Lecture publique. Pages **0.144.0** sert `0dde7cdb` (`lia_live_trading=false`, `built_at` `2026-12-25T05:07:34.660Z`, 143 routes, workflow `51729101334`). L’API sert `c362c795` (tick data `[skip ci]` de 05:19Z). Identité **DRIFT**, pas le même SHA. Ce n’est pas un GO commerce.
- API Render HTTP **200**. `api.xartists.art` **NXDOMAIN**. Studio store HTTP **503**, `table_ready=false`, `schema_ready=false`.
- Flags lus : PayBox configuré en prod, checkout **off** ; MoonPay off ; Stripe live off ; enchères off ; mint live off ; dry-run on ; upload Studio off ; pont $TRO off ; OpenSea execution off ; `lia_live_trading=0` ; SIWX requis. `GET /v1/xorus/coinbase-public` : `adapter_present_read_disabled`, `quotes=[]`, `network_io_from_this_route=false`.
- Code de cette tranche, **pas un GO** : `readReleaseIdentity` dans `services/access-api/src/publicGoLive.mjs`. `CLOSED` / `DRIFT` / `UNMEASURED`. Un SHA abrégé n’est pas une preuve. Le commerce reste `NO` même forcé. Aucune route HTTP. Aucun APY.
- Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#756](https://github.com/Neltud/xArtists/issues/756) n’est pas un checkout. [#707](https://github.com/Neltud/xArtists/issues/707) : lecture Coinbase toujours fermée par l’hôte.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert, dire « même SHA » sur cette sonde.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-25.md`](docs/ops/PROBE_PUBLIC_2026-12-25.md). Récap : [`docs/ops/DAPP_RECAP_2026-12-25.md`](docs/ops/DAPP_RECAP_2026-12-25.md). Veille : [`docs/ops/VEILLE_2026-12-25.md`](docs/ops/VEILLE_2026-12-25.md).

## Sonde — 24 décembre 2026 (~05:40 UTC)

- Lecture publique. Pages **0.143.0** sert `6ef5b281` (`lia_live_trading=false`, `built_at` `2026-12-24T05:26:51.731Z`, 143 routes, workflow `51517535796`). Ce SHA est aussi le SHA `/health`. Ce n'est pas un GO commerce.
- API Render HTTP **200**. `api.xartists.art` **NXDOMAIN**. Studio store HTTP **503**, `table_ready=false`.
- Flags lus : PayBox configuré en prod, checkout **off** ; MoonPay off ; Stripe live off ; enchères off ; mint live off ; dry-run on ; upload Studio off ; pont $TRO off ; OpenSea execution off ; `lia_live_trading=0` ; SIWX requis. `GET /v1/xorus/coinbase-public` : `adapter_present_read_disabled`, `quotes=[]`, `network_io_from_this_route=false`.
- Code de cette tranche, **pas un GO** : dossier distributeur NFT dans ART HUNTER (`city-vending-paper.mjs`). Référence catalogue 2,50 EGLD / `2500000000000000000` atomique. EGLD, ESDT et carte restent `CLOSED`. Aucune cotation, aucune signature, aucun I/O. Les écrans d'index restent sans appel fournisseur.
- Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#756](https://github.com/Neltud/xArtists/issues/756) n'est pas un checkout. [#707](https://github.com/Neltud/xArtists/issues/707) : lecture Coinbase toujours fermée par l'hôte.
- Publication vérifiée : Pages et `/health.source_sha` = `e166333`, `built_at` `2026-12-24T05:40:22.720Z`. Flags financiers inchangés. Module distributeur HTTP 200.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-24.md`](docs/ops/PROBE_PUBLIC_2026-12-24.md). Récap : [`docs/ops/DAPP_RECAP_2026-12-24.md`](docs/ops/DAPP_RECAP_2026-12-24.md). Veille : [`docs/ops/VEILLE_2026-12-24.md`](docs/ops/VEILLE_2026-12-24.md).


## Sonde — 19 décembre 2026 (~05:40 UTC)

- Lecture publique. Pages **0.141.0** sert `f8e04850` (`lia_live_trading=false`, `built_at` `2026-12-18T20:57:19.784Z`, 143 routes). Ce SHA est la caméra ciel ART HUNTER. Discovery **GO**. Ce n'est pas un GO commerce.
- API Render HTTP **200**, SHA `7ec97990` (tick data `[skip ci]` après le build Pages). `api.xartists.art` **NXDOMAIN**.
- Flags lus : PayBox configuré en prod, checkout **off** ; MoonPay off ; Stripe live off ; enchères off ; mint live off ; dry-run on ; upload Studio off ; pont $TRO off ; OpenSea execution off ; `lia_live_trading=0` ; SIWX requis.
- Correctif : `readPagesRelease` lit `built_at` (le JSON public n'a pas `timestamp`). `services/access-api/src/publicGoLive.mjs` : discovery `GO` seulement si Pages et santé sont fermées. `commerce`, exécution, signature, rééquilibrage, on-ramp et mint live restent `NO`, même forcés. Aucune route HTTP. Aucun APY.
- MultiversX : epoch **2328**, 3 shards, `roundsPassed` 77843, `roundsPerEpoch` 144000, `refreshRate` 600. PulsAPI 19 déc. ~01:58 UTC : 9/9. TVL chaîne DefiLlama ~10,43 MUSD. DEX 24 h 591 651 USD. EGLD imprimé 2,56 USD. Hatom Lending ~6,03 MUSD, xExchange ~3,07 MUSD — ne pas additionner.
- Non mergé : [#759](https://github.com/Neltud/xArtists/pull/759) (base en retard, CI unitaire absente), [#711](https://github.com/Neltud/xArtists/pull/711) libellé 0.142.0. Bloquants humains : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341).
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-19.md`](docs/ops/PROBE_PUBLIC_2026-12-19.md). Récap : [`docs/ops/DAPP_RECAP_2026-12-19.md`](docs/ops/DAPP_RECAP_2026-12-19.md). Veille : [`docs/ops/VEILLE_2026-12-19.md`](docs/ops/VEILLE_2026-12-19.md).

## Sonde — 17 décembre 2026 (~05:35 UTC)

- Lecture publique. Pages **0.141.0** sert `00e26b62` (`lia_live_trading=false`, construit `2026-12-17T03:30:40Z`). Ce SHA est le merge [#746](https://github.com/Neltud/xArtists/pull/746) ART HUNTER 2056. Ce n'est pas un GO commerce.
- API Render HTTP **200**, SHA `792a2f31` (tick data `[skip ci]` après le build Pages). `api.xartists.art` **NXDOMAIN**.
- Flags lus : PayBox configuré en prod, checkout **off** ; MoonPay off ; Stripe live off ; enchères off ; mint live off ; dry-run on ; upload Studio off ; pont $TRO off ; OpenSea execution off ; `lia_live_trading=0` ; SIWX requis.
- Code de cette tranche, **pas un GO** : `services/access-api/src/sovereignReadiness.mjs`. Un health ouvert devient une anomalie. `execution_authorized`, `signing_authorized`, `commerce_go` et `rebalance_authorized` restent false même si l'appelant les force. Aucune route HTTP. Aucun APY.
- Le planificateur du 10 décembre (`commandPlan.mjs`) n'est pas monté. Plafond 5 USD. EGLD observé n'est pas un règlement MultiversX.
- Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#506](https://github.com/Neltud/xArtists/issues/506) reste clos sans nouveau smoke appareil. [#711](https://github.com/Neltud/xArtists/pull/711) release 0.142.0 n'est pas mergée : le libellé public est 0.141.0.
- Veille : MultiversX opérationnel au 16 déc. (PulsAPI 9/9). Supernova 600 ms inchangée. DefiLlama 17 déc. : TVL chaîne ~8,29 MUSD, Hatom ~6,65 MUSD (−25 % / 30 j), xExchange ~2,49 MUSD, XOXNO ~0,74 MUSD. Ces TVL ne s'additionnent pas. Volume DEX 24 h ~96 kUSD. EGLD imprimé 1,78 USD. Émission MEX abaissée le 12 décembre (160 k → 120 k / 6 s). Pas un ordre.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-17.md`](docs/ops/PROBE_PUBLIC_2026-12-17.md). Récap : [`docs/ops/DAPP_RECAP_2026-12-17.md`](docs/ops/DAPP_RECAP_2026-12-17.md). Veille : [`docs/ops/VEILLE_2026-12-17.md`](docs/ops/VEILLE_2026-12-17.md).

## Sonde et orchestrateur papier — 13 décembre 2026 (~05:34 UTC)

- Lecture publique. Pages **0.141.0** sert `1d1c2975` (143 routes, `lia_live_trading=false`, construit `2026-12-10T21:29:57Z`, workflow `48651773299`). Présentation `8a607c88`.
- API Render HTTP **200**, SHA `e94b46e6` (tip `main`, y compris les commits data). `api.xartists.art` **NXDOMAIN**.
- Flags lus : checkout PayBox off (mode prod, configuré), Stripe live off, MoonPay off, enchères off, mint live off, dry-run on, upload Studio off, pont $TRO off, `lia_live_trading=0`, Artprice records off, exécution OpenSea off, analyse privée xOrus off, SIWX requis, comptes sans wallet off.
- `GET /v1/xorus/coinbase-public` HTTP 200, `status=adapter_present_read_disabled`, `quotes=[]`, `network_io_from_this_route=false`. Le kill switch hôte tient. Ce n'est pas une régression du normaliseur.
- Code de cette tranche, **pas un GO commerce** : admission papier de liquidité (`services/access-api/src/liquidityPaper.mjs`). Deux impressions fraîches de 15 s, prix en chaîne, écart en points de base, `rebalance_authorized=false`. EGLD-USD n'est pas un règlement MultiversX. **Aucune route HTTP.** Le planificateur du 10 décembre reste non monté.
- Points à vérifier séparément : dépôt vendeur [#428](https://github.com/Neltud/xArtists/issues/428) et réception/réponse de la boîte mail [#341](https://github.com/Neltud/xArtists/issues/341). Le contrôle Reown [#506](https://github.com/Neltud/xArtists/issues/506) a été clôturé le 29 novembre ; il ne valide pas un nouveau test sur appareil. [#707](https://github.com/Neltud/xArtists/issues/707) phase 2 est dans le binaire ; la lecture publique reste fermée par l'hôte.
- Veille : MultiversX opérationnel, epoch **2322**, 3 shards, `roundsPassed` 77819, `roundsPerEpoch` 144000, `refreshRate` 600 (cache de stats, pas un temps de bloc). TVL chaîne DefiLlama ~8,41 MUSD. Hatom dépôts MultiversX ~5,30 MUSD, emprunté ~2,30 MUSD non additionné. xExchange ~2,59 MUSD. Émission MEX abaissée le 12 décembre (160k → 120k / 6 s). La sonde Coinbase a écarté EGLD-USD pour ancienneté, sans reproduire de cotations.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-13.md`](docs/ops/PROBE_PUBLIC_2026-12-13.md).


## Sonde et plan papier — 10 décembre 2026 (~05:37 UTC)

- Lecture publique. Pages **0.141.0** sert `f7bbc392` (143 routes, `lia_live_trading=false`, construit `2026-12-09T05:38:23Z`, workflow `48237413324`).
- API Render HTTP **200**, SHA `046353a0` (pointe `main`, y compris les commits data). `api.xartists.art` **NXDOMAIN**.
- Flags lus : checkout PayBox off (mode prod, configuré), Stripe live off, MoonPay off, enchères off, mint live off, dry-run on, upload Studio off, pont $TRO off, `lia_live_trading=0`, Artprice records off.
- `GET /v1/xorus/coinbase-public` HTTP 200, `status=adapter_present_read_disabled`, `quotes=[]`, `network_io_from_this_route=false`. Le code de `main` lit trois tickers publics **sauf** si `COINBASE_PUBLIC_READ=0`. L'hôte est donc sur le kill switch. Ce n'est pas une régression du normaliseur. La sonde a constaté qu’EGLD-USD dépassait la fenêtre de 15 s ; aucun prix n’est reproduit.
- Code de cette tranche, **pas un GO commerce** : planificateur d'intention papier (`services/access-api/src/commandPlan.mjs`). Plafond 5 USD inclus, virgule et NBSP, veto drain / signature immédiate / levier / pont / paiement. Aucune route HTTP, aucun prix inventé, aucune conversion EUR. EGLD observé n'est pas un règlement MultiversX. Onramp et paiements non branchés.
- Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#506](https://github.com/Neltud/xArtists/issues/506) tant que le smoke xPortal n'est pas collé. [#707](https://github.com/Neltud/xArtists/issues/707) phase 2 est dans le binaire ; la lecture publique reste fermée par l'hôte. [#725](https://github.com/Neltud/xArtists/pull/725) reste un brouillon.
- Veille : MultiversX opérationnel, epoch **2319**, 3 shards, `roundsPerEpoch` 144000, `refreshRate` 600 (cache de stats, pas un temps de bloc). Supernova 600 ms inchangée. Post-quantique : tests annoncés en décembre, migration par étapes au T1 2027, pas de changement de signer.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert. Ne pas retirer `COINBASE_PUBLIC_READ=0` depuis git.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-10.md`](docs/ops/PROBE_PUBLIC_2026-12-10.md).



## Sonde et lecture publique Coinbase — 9 décembre 2026 (~05:40 UTC)

- Lecture publique. Pages **0.141.0** sert `2efbd136` (143 routes, `lia_live_trading=false`, construit `2026-12-08T12:44:02Z`, workflow `48062504154`). Culture City : **ALPHA 14**, joystick présent. Le manifeste GLB répond HTTP 200 ; le HTML du jeu ne contient pas les modèles.
- API Render HTTP **200**, SHA `52a8eb7ce242911ed9750f23ba96cd6edfcda35d` avant ce correctif, `execution_authorized=false`. `api.xartists.art` **NXDOMAIN**.
- Flags lus : checkout PayBox off (mode prod, configuré), Stripe live off, MoonPay off, enchères off, mint live off, dry-run on, upload Studio off, pont $TRO off, `lia_live_trading=0`, Artprice records off.
- Code de cette tranche, **pas un GO commerce** : phase 2 de [#707](https://github.com/Neltud/xArtists/issues/707). `GET /v1/xorus/coinbase-public` peut maintenant lire trois tickers publics figés. Un prix n'est publié que s'il a moins de 15 secondes, reste `usable_as_fill=false`, et `EGLD-USD` ne règle rien sur MultiversX. `COINBASE_PUBLIC_READ=0` referme le manifeste. Onramp, Guest Checkout et paiements non branchés.
- Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#506](https://github.com/Neltud/xArtists/issues/506) tant que le smoke xPortal n'est pas collé. [#725](https://github.com/Neltud/xArtists/pull/725) reste un brouillon.
- Veille : MultiversX opérationnel, epoch 2318, Supernova 600 ms inchangée. Post-quantique : tests annoncés en décembre, migration par étapes au T1 2027, pas de changement de signer. La sonde Coinbase a écarté EGLD-USD pour ancienneté, sans reproduire de cotations.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-09.md`](docs/ops/PROBE_PUBLIC_2026-12-09.md).


## Sonde — 8 décembre 2026 (~05:35 UTC)

- Lecture publique. Pages **0.141.0** sert `5dd001a1` (143 routes, `lia_live_trading=false`, construit `2026-12-06T22:02:49Z`). Culture City servi : **ALPHA 14**, joystick présent, 45 bâtiments. Le HTML public du jeu ne contient pas de GLB.
- API Render HTTP **200**, SHA `43e780ae` (tip data du matin, y compris les commits `[skip ci]`). `api.xartists.art` **non résolu**.
- Flags lus : checkout PayBox off (mode prod, configuré), Stripe live off, MoonPay off, enchères off, mint live off, dry-run on, upload Studio off, pont $TRO off, `lia_live_trading=0`, Artprice records off.
- Code de cette tranche, **pas un GO** : normaliseur Coinbase public ([#707](https://github.com/Neltud/xArtists/issues/707) phase 1). `GET /v1/xorus/coinbase-public` reste fermé (`quotes=[]`, aucun appel réseau). EGLD-USD n'est qu'un imprimé spot USD, jamais un règlement MultiversX. Onramp et paiements non branchés.
- Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341). [#506](https://github.com/Neltud/xArtists/issues/506) si le smoke xPortal n'est pas déjà collé. Ne pas activer le widget Guest Checkout.
- Veille : produits publics Coinbase (ticker, book, bougies) répondent sans clé ; stats MultiversX HTTP 200, 3 shards, epoch 2317, `refreshRate` 600 (cache de stats, pas un temps de bloc). Aucun signer changé.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-08.md`](docs/ops/PROBE_PUBLIC_2026-12-08.md).

## Sonde et Alpha 11 — 6 décembre 2026 (~05:34 UTC)

- Lecture publique. Pages **0.141.0** sert `93da9ac9` (143 routes, `lia_live_trading=false`, construit `2026-12-04T13:48:04Z`). Culture City visible : **ALPHA 04**.
- API Render HTTP **200**, SHA `66c82b01` (tip data du matin, plus le gel du 14 novembre). Un 503 de cold start a précédé le 200. `api.xartists.art` **NXDOMAIN**.
- Flags lus : checkout PayBox off, Stripe live off, MoonPay off, enchères off, mint live off, dry-run on, upload Studio off, pont $TRO off, `lia_live_trading=0`.
- Code livré et **publié** : [#712](https://github.com/Neltud/xArtists/pull/712) mergée, Pages sert `b4a98abc` (`built_at` `2026-12-06T05:35:34Z`, workflow `47613724250` vert). Culture City **ALPHA 11**. Libellé release encore **0.141.0**. Ce n'est pas un GO commerce.
- Suite logique suivante, toujours fermée : [#428](https://github.com/Neltud/xArtists/issues/428) puis [#341](https://github.com/Neltud/xArtists/issues/341). [#707](https://github.com/Neltud/xArtists/issues/707) reste lecture de marché avant tout Onramp. Ne pas brancher le widget Guest Checkout (dépréciation annoncée 30 juin 2026).
- Veille : MultiversX opérationnel au relevé PulsAPI du 5 déc. Migration crypto post-quantique annoncée le 4 déc (tests décembre, étapes Q1 2027) — aucun signer changé ici. [PR #459](https://github.com/Neltud/xArtists/pull/459) WalletConnect 6.1.5 toujours ouverte.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-12-06.md`](docs/ops/PROBE_PUBLIC_2026-12-06.md).

## Arrêt définitif du fournisseur Vellum.ai — 28 novembre 2026

Décision propriétaire : abandon du fournisseur, sans remplaçant fictif. Le moteur d'intentions et le proxy dédiés sont retirés; le journal 8008 ne transmet plus rien, les tâches RAG restent locales et les lectures de secours obsolètes sont supprimées. Les contrats, données historiques, services xOrus et Studio sont indépendants. Les anciens documents ci-dessous ne sont pas des consignes opérationnelles. Ne pas réintroduire ce fournisseur. Révocation des clés externes et vérification des éventuels services hébergés restent des opérations d'administration distinctes.

## Retrait de la console publique Vellum — 28 novembre 2026

- Retrait de la console statique `/vellum/` : page d’état uniquement, aucun formulaire, journal local, calcul de plafond ou moteur public. Suppression du fichier public `engine.mjs`. Les packages et pipelines internes restent intacts.
- Réintroduction uniquement après validation d’un parser FR/EN (espaces, NBSP, virgules), seuils par devise sans conversion USD inventée et couverture navigateur verte. Signature et exécution restent interdites.
- Le retrait ne constitue ni une activation de commerce ni une preuve de correction du parser interne. La preuve de publication Pages sera vérifiée séparément.
- Reproduction du retrait décrit par l’opérateur : le commit local `94a67e87` n’est pas accessible sur GitHub au moment de ce correctif. Les notes historiques ci-dessous ne décrivent pas l’état courant de la console.

## Vellum command — 28 novembre 2026 (~05:40 UTC)

- Sonde lecture seule. Pages **0.139.0** sert `2d4138cb` (140 routes, `lia_live_trading=false`, construit `2026-11-27T20:08:27Z`). Hub xOrus HTTP 200, source `293417d9`, stance **ABSTAIN**, exécution / signature / custody / paiement **fermés**, 0 wallet. `api.xartists.art` **NXDOMAIN**.
- Tranche de code, **pas un GO** : `packages/vellum-command` traduit une intention en plan papier. Plafond pilote 5 USD. Vidage, signature immédiate et dépassement sont des vetos. `executionAuthorized=false`. Page statique `/vellum/` après le prochain déploiement Pages. Aucun quote, aucun rendement affiché.
- Veille : MultiversX opérationnel au 27 nov. xPortal route ses swaps via Pegaroute (26 nov) — adaptateur externe, pas le nôtre. WalletConnect provider dApp toujours en série 5 ; le correctif amont 6.2.0 n’est pas mergé.
- Bloquants humains inchangés : [#506](https://github.com/Neltud/xArtists/issues/506), [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341).
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/VELLUM_COMMAND_2026-11-28.md`](docs/ops/VELLUM_COMMAND_2026-11-28.md).


## Sonde et suite — 25 novembre 2026 (~05:40 UTC)

- Lecture publique seulement. Pages **0.139.0** sert `c051d986` (workspaces MultiversX/Solana, build `2026-11-24T16:26:50Z`, `lia_live_trading=false`, 140 routes). Le tip `main` a ensuite reçu des commits data ; ils ne sont pas le SHA Pages.
- API Render `8b6fae84` : HTTP 200. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**. Studio store **503**, `table_ready=false`. `api.xartists.art` **NXDOMAIN**.
- Hub Neon inchangé : `e580388b`, exécution fermée, budget live implicite 0, 0 wallet, stance **ABSTAIN**. `GET /v1/xorus/reference-quotes` répond **404**. Le schéma est dans le code, pas dans le bundle servi. Aucun reçu de remplacement n’est écrit par ce correctif.
- Correctif public, **pas un GO** : le bureau xOrus affiche l’univers d’admission en local (`quotes=[]`, aucun appel réseau). Une ligne d’univers n’est pas un swap. Le pairing xPortal ferme le relais abandonné avant le relais suivant ; cela ne prouve pas l’allowlist [#506](https://github.com/Neltud/xArtists/issues/506).
- Bloquants humains inchangés : [#506](https://github.com/Neltud/xArtists/issues/506), puis [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341), migrations Studio après backup.
- Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert. Le provider WalletConnect reste en 5.0.2 ; le correctif upstream 6.2.0 n’est pas mergé ici.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-11-25.md`](docs/ops/PROBE_PUBLIC_2026-11-25.md).

## Sonde et suite quotes — 24 novembre 2026 (05:33 UTC)

- Lecture publique seulement. Pages **0.139.0** sert `5271cefe` (cockpit V2, build `2026-11-23T17:19:23Z`, `lia_live_trading=false`). API Render reste `8b6fae84` : checkout, mint live, enchères, upload et pont $TRO **off**. PayBox est configuré en prod et le checkout est **désactivé**. Studio store **503**, schéma absent. `api.xartists.art` non résolu.
- Hub Neon inchangé à l'exécution : source `e580388b53d65da6f10f86bab37527215f5072f3`, `execution_authorized=false`, `live_budget_cents=0`, stance **ABSTAIN**, 0 wallet, valorisation paper **manuelle**. Les commandes paper sans token répondent 401. Aucun registre de risque live.
- Prochaine tranche de code, **pas un GO** : schéma `GET /v1/xorus/reference-quotes` (univers + règles d'admission, `quotes=[]`, aucun I/O, POST 405). Il ne remplace pas le bundle Neon tant qu'un reçu de déploiement n'est pas écrit. Une quote n'est pas un fill ; le catalogue n'est pas une preuve de swap.
- Bloquants humains inchangés : [#506](https://github.com/Neltud/xArtists/issues/506) allowlist xPortal, puis [#428](https://github.com/Neltud/xArtists/issues/428) deux hashes Explorer, [#341](https://github.com/Neltud/xArtists/issues/341) réception mail, migrations Studio après backup. PR UX [#634](https://github.com/Neltud/xArtists/pull/634) reste un brouillon, hors de ce correctif.
- Interdit par cette mise à jour : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.

Preuve : [`docs/ops/PROBE_PUBLIC_2026-11-24.md`](docs/ops/PROBE_PUBLIC_2026-11-24.md).

## Terminal paper publié — 22 novembre 2026 (18:35 UTC)

- [PR #630](https://github.com/Neltud/xArtists/pull/630) fusionnée après **16 contrôles CI verts**, dont le nouveau parcours mobile complet. **41 tests service**, **525 tests frontend**, TypeScript, build et audit des 140 routes réussis.
- [Bêta xOrus](https://xartists.art/intelligence/xorus/?lang=fr) publiée par Pages au commit `57ab0ebc1786603b12e0e9e74d59e6592c05e688` ; terminal **en simulation locale**, 100 USD virtuels, entrée / valeur manuelle / clôture / journal conservé sur l'appareil. Ouverture de 5 USD puis clôture à valeur identique et rechargement vérifiés sur le site public ; résultat **fictif** -0,02 USD de frais, aucun argent engagé.
- Fonction Neon `xorushub` déploiement **4**, runtime source `e580388b53d65da6f10f86bab37527215f5072f3`. Nouveau journal PostgreSQL **opérateur virtuel**, séparé des journaux anonymes locaux : transaction, verrou de ligne, garde de révision, idempotence, limites de positions, pertes/frais et haltes. Aucun registre de risque live implémenté.
- Nouvelle table sandbox `xorus_paper_pilots` uniquement. Vérification SQL nominative : deux écritures concurrentes → une acceptée, une refusée ; clôture persistée à révision 2 ; états avec exécution active ou flag absent refusés. Cette ligne `verification-paper-e580388b53d6` est une preuve de simulation et ne finance pas le pilote opérateur. Aucun compte, wallet, Studio ou commerce existant modifié.
- Manifeste public `/v1/xorus/paper` : 200. Compte et commandes sans token : 401. Token serveur existant conservé ; auth HTTP positive non répétée sur ce déploiement. Interfaces testées positivement en tests isolés, SQL et contraintes vérifiés via Neon. Ordres réels toujours 503, budget live zéro, aucune signature ni inférence IA.
- Planificateur existant conservé à quinze minutes. La prochaine tranche d'exécution requiert les vrais quotes/valuations, un registre live et un adaptateur de signature autorisé ; la simulation n'est pas une preuve de trading réel ni de profit.

Preuve complète : [`deploy/neon/xorus-hub/paper-terminal-receipt-20261122.json`](deploy/neon/xorus-hub/paper-terminal-receipt-20261122.json). Désactivation : restaurer le bundle `af8e5674db20e06fce476b1b08b7dc1eae3a8e04` sans remplacer les variables ; garder le journal pour l'audit.

## Politique de risque préparée — 22 novembre 2026

- [PR #628](https://github.com/Neltud/xArtists/pull/628) fusionnée après six contrôles verts ; **31 tests** réussis. Fonction `xorushub` mise à jour, déploiement **3**, source runtime `af8e5674db20e06fce476b1b08b7dc1eae3a8e04`, Neon Free inchangé.
- [Politique HTTPS](https://br-steep-sun-bab7l93p-xorushub.compute.c-8.eu-central-1.aws.neon.tech/v1/xorus/risk-policy) : **200**. Profil de référence plafonné à **100 USD** : **40 MultiversX / 40 Solana / 20 en réserve**, autres réseaux PayBox à zéro au démarrage. Réduction proportionnelle si le capital dédié est plus faible ; cette référence n'est pas un solde ou une instruction de dépôt.
- Ordre plafond **5 USD**, une position par réseau, spot sans levier, slippage 50 bps. Arrêts pertes/frais sur 24 h glissantes : **1 USD par réseau / 2 USD ensemble** ; cumul pilote **2,50 USD par réseau / 5 USD ensemble**, sans recharge automatique par les profits. Un seuil d'arrêt n'est pas une garantie de perte maximale absolue.
- Univers demandé : tokens réellement compatibles PayBox + MultiversX ; identité exacte chaîne/contrat/mint, liquidité/route de sortie, quote fraîche et simulation restent requises. La présence dans le catalogue PayBox n'est pas une preuve qu'un swap est supporté. MultiversX conserve son signer utilisateur distinct.
- **Allocation réelle = 0 ; budget live = 0.** Capital dédié, soldes et grants non vérifiés ; aucun registre atomique de risque live implémenté. Aucune permission PayBox modifiée ni transaction demandée. Routes financières toujours 503, rapports opérateur toujours 401 sans token ; cadence native de quinze minutes conservée.

Reçu : [`deploy/neon/xorus-hub/risk-policy-receipt-20261122.json`](deploy/neon/xorus-hub/risk-policy-receipt-20261122.json). La politique définit les plafonds à brancher aux futurs adaptateurs ; elle n'active aucun flag finance et ne remplace pas les limites plus strictes d'un ancien adaptateur.

## Agents et exposition publiés — 22 novembre 2026 (11:04 UTC)

- **Deux agents d'observation mainnet réellement exécutés**, sur la fonction Neon Free `xorushub`, déploiement 2, source runtime `5f4dda14a9e18b517d89991224752fd71fc5538a`. [PR #627](https://github.com/Neltud/xArtists/pull/627) fusionnée, six contrôles CI verts, 25 tests du service réussis.
- Reçu du premier cycle natif persisté à **11:04:03 UTC** : MultiversX metachain `41725895`, identité `1`, âge du bloc 1,08 s, collecte 262 ms ; Solana slot **finalisé** `472517319`, identité genesis mainnet vérifiée, âge du bloc 0,61 s, collecte 2 794 ms. Les deux statuts sont `observed`. Ces mesures datées ne préjugent pas des prochains cycles.
- Trigger existant réutilisé et renommé `xorus-hub-cycle`, actif, cron final **`*/15 * * * *` UTC**. Vérification initiale à la minute puis cadence finale restaurée. Le minimum de 14 minutes peut ignorer le premier créneau de 11:15 après la vérification de 11:04 ; ensuite cadence au quart d'heure. Aucun second ordonnanceur ni abonnement payant créé.
- Manifeste public `/v1/xorus/agents` : 200, sans accès DB. Rapports `/v1/xorus/agents/reports` : authentification opérateur, 401 sans token ; preuve persistée relue via SQL sur la seule base sandbox autorisée. Réponses périmées explicites ; aucun ancien résultat réutilisé lors d'une panne.
- **Observation déterministe, pas d'inférence IA**. Zéro wallet lié par ce service ; aucune signature, ordre, swap, pari ou transfert. Les routes d'exécution répondent toujours 503. Aucun flag finance levé et aucune modification du connecteur xPortal existant.
- [PR #626](https://github.com/Neltud/xArtists/pull/626) fusionnée après 17 contrôles verts ; Pages `58d30cce` vérifié en HTTPS. [Éditeur](https://xartists.art/create/gallery), [exemple HTML autonome](https://xartists.art/examples/exposition-autonome.html) (200, image embarquée) et [service sur devis](https://xartists.art/offres) publiés. Aucun tarif, encaissement ou revenu réalisé annoncé.

Preuve complète et limites : [`deploy/neon/xorus-hub/deployment-receipt-20261122.json`](deploy/neon/xorus-hub/deployment-receipt-20261122.json). Désactivation / retour arrière : [`deploy/neon/xorus-hub/README.md`](deploy/neon/xorus-hub/README.md#désactivation-et-retour-arrière).

## Mesure publique — 22 novembre 2026 (05:33 UTC)

Sonde lecture seule. **Aucun** drapeau commerce, mint ou trading n'a été levé. Détail : [`docs/ops/PROBE_PUBLIC_2026-11-22.md`](docs/ops/PROBE_PUBLIC_2026-11-22.md).

| Surface | Observé |
| --- | --- |
| Pages | **0.139.0** · SHA **`d5f1140e`** servi avant ce correctif de titre · construit `2026-11-21T16:39:57Z` · 140 routes · `lia_live_trading=false` |
| API Render | HTTP 200 · SHA `8b6fae84` · checkout / mint live / upload / enchères **off** · PayBox prod **sans** checkout |
| `api.xartists.art` | **NXDOMAIN** |
| Studio | HTTP **503** · schéma absent |
| xOrus | `paper_only` · **ABSTAIN** `thin_tape` · 6/120 · `2026-11-22T05:33:03Z` |
| Hub Neon | sandbox lecture seule · 0 wallet · pas l'API de prod |
| Code | Titre public xOrus novice sur `main` (`8140bae9`) et sur [PR #626](https://github.com/Neltud/xArtists/pull/626). Exposition HTML après `ux-local` vert. Aucun gate finance. |

Le site public était `d5f1140e` au moment de la sonde. Le commerce ne l'est pas. Le titre xOrus part avec le prochain build Pages.

## Passerelle plateformes — 21 novembre 2026 (16:34 UTC)

`xorushub` est déployé sur **Neon Free**, dans `xartists-access-sandbox` uniquement. Une seule organisation logique `xartists` ; aucun compte fournisseur ni wallet fusionné. Source runtime `825292a7ef2e397d98d9cfdf34065dc99f11ac72` ; [PR #625](https://github.com/Neltud/xArtists/pull/625).

- [Health HTTPS](https://br-steep-sun-bab7l93p-xorushub.compute.c-8.eu-central-1.aws.neon.tech/health) et registre `/v1/xorus/platforms` répondent 200. Cette fonction n'est pas `access-api`.
- Livraison native Neon prouvée à **16:34:00 UTC** ; reçu persistant à 16:34:01 UTC. Quatre endpoints **techniques** atteints : Bitcoin, Solana, Polymarket, Kraken. Aucun prix ou signal de marché collecté.
- Trigger `xorus-hub-hourly` actif, cron final `17 * * * *` UTC.
- **Zéro wallet lié**, signatures externes non implémentées, exécution fermée, stance ABSTAIN.

Preuve : [`deploy/neon/xorus-hub/deployment-receipt-20261121.json`](deploy/neon/xorus-hub/deployment-receipt-20261121.json).

## Mesure publique — 20 novembre 2026 (~18:54 UTC)

Historique. Pages `9610b56`, API `8b6fae84`, studio 503, commerce fermé. Détail : [`docs/ops/PROBE_PUBLIC_2026-11-20.md`](docs/ops/PROBE_PUBLIC_2026-11-20.md).

## Garde-fous

Aucun paiement, mint, trading live, transfert ou migration prod n'est activé par le correctif de titre. `LIA_LIVE_TRADING` reste interdit. PayBox configuré n'est pas un encaissement.
