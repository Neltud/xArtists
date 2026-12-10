# Sonde publique — 10 décembre 2026 (~05:37 UTC)

Lecture seule. Aucun drapeau de commerce, de mint ou de trading n'est levé par cette sonde.

| Surface | Observé |
| --- | --- |
| Pages | **0.141.0** · SHA **`f7bbc392a0ca6eec6352f3a03a91fb76b95a985b`** · 143 routes · `lia_live_trading=false` · construit `2026-12-09T05:38:23Z` · workflow [48237413324](https://github.com/Neltud/xArtists/actions/runs/48237413324) |
| API Render | HTTP 200 · SHA `046353a0219ad431533aa7ed70f6b7016f54175b` · `lia_live_trading=0` |
| `api.xartists.art` | **NXDOMAIN** |
| PayBox | configuré, `paybox_mode=prod`, `paybox_checkout_enabled=false` |
| Stripe / MoonPay | live off / `moonpay_mode=off`, `moonpay_configured=false` |
| Mint | `mint_dry_run=true`, `mint_live_enabled=false` |
| Studio / enchères / $TRO | upload off, `auction_enabled=false`, pont Solana `off` |
| Artprice | `artprice_records_enabled=false` |
| Coinbase route | HTTP 200 · `status=adapter_present_read_disabled` · `quotes=[]` · `network_io_from_this_route=false` · `checked_at=2026-12-10T05:37:29.540Z` |

## Veille

- **MultiversX** : `GET https://api.multiversx.com/stats` HTTP 200, 3 shards, epoch **2319**, `roundsPassed` 78195, `roundsPerEpoch` 144000, `refreshRate` 600. Ce taux est le cache de stats, pas un temps de bloc. Supernova reste en blocs de 600 ms depuis le 10 septembre 2026. Migration post-quantique : prototypes, premiers tests annoncés en décembre, étapes prévues au T1 2027, **aucune date d'activation**, aucun signer modifié ici.
- **Coinbase** : le ticker public Advanced Trade répond sans clé. À `2026-12-10T05:37:28Z`, le dernier trade `BTC-USD` et `ETH-USD` avait moins d'une seconde. Le dernier trade `EGLD-USD` était `1.8974` à `2026-12-10T05:24:47.874Z`, donc **périmé** pour la fenêtre de 15 s. Ces lectures directes ne sont pas des quotes xOrus : la route publiée ne les a pas reprises. Onramp, Guest Checkout et paiements restent non branchés.
- **Kill switch hôte** : le code de `main` appelle le snapshot public sauf si `COINBASE_PUBLIC_READ=0`. Le manifeste fermé prouve que l'hôte est sur ce switch. Git ne doit pas le retirer.
- **PR ouvertes non fusionnées** : [#725](https://github.com/Neltud/xArtists/pull/725) brouillon. [#727](https://github.com/Neltud/xArtists/pull/727) Culture City, hors de cette tranche. [#711](https://github.com/Neltud/xArtists/pull/711) release 0.142.0 non fusionnée.

## Code de cette tranche

Planificateur papier `services/access-api/src/commandPlan.mjs`. Plafond pilote **5 USD** inclus. Espaces, NBSP, apostrophes et virgule décimale. Un groupe de trois chiffres après la virgule est ambigu et refusé. Pas de conversion EUR/EGLD vers USD. EGLD en achat est refusé ; EGLD en observation porte `coinbase_usd_print_is_not_a_multiversx_transfer` et `quote=null`. Veto : drain, signature immédiate, levier, pont, MoonPay / PayBox / Apple Pay / Google Pay. Secret ou adresse `erd1` non recopié. **Aucune route HTTP.** `execution_authorized=false`.

Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.
