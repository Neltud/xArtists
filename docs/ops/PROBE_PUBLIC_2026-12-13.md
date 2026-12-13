# Sonde publique — 13 décembre 2026 (~05:34 UTC)

Lecture seule. Aucun drapeau de commerce, de mint ou de trading n'est levé par cette sonde.

| Surface | Observé |
| --- | --- |
| Pages | **0.141.0** · SHA **`1d1c297516ae7eb222c132a976db590dfefe2008`** · 143 routes · `lia_live_trading=false` · construit `2026-12-10T21:29:57.599Z` · workflow [48651773299](https://github.com/Neltud/xArtists/actions/runs/48651773299) · présentation `8a607c8831234fe738a091a5a4caf325811c1b5b` |
| API Render | HTTP 200 · SHA `e94b46e60357304b91b81a37d71bc9a5ca402862` (tip `main`, commits data inclus) · `lia_live_trading=0` · `ok=true` |
| `api.xartists.art` | **NXDOMAIN** |
| PayBox | configuré, `paybox_mode=prod`, `paybox_checkout_enabled=false` |
| Stripe / MoonPay | `stripe_configured=false`, live off / `moonpay_mode=off`, `moonpay_configured=false` |
| Mint | `mint_dry_run=true`, `mint_live_enabled=false`, `mint_dispatch_enabled=false`, `mint_oidc_pull_enabled=true` (lecture, pas une exécution) |
| Studio / enchères / $TRO / OpenSea | upload `off`, `auction_enabled=false`, pont Solana `off`, `opensea_order_execution_enabled=false` |
| Comptes / xOrus privé / Artprice | `require_siwx=true`, comptes sans wallet `false`, analyse privée `false`, `artprice_records_enabled=false`, licence `false` |
| Coinbase route | HTTP 200 · `status=adapter_present_read_disabled` · `quotes=[]` · `network_io_from_this_route=false` · `checked_at=2026-12-13T05:33:45.573Z` |

## Veille

- **MultiversX** : `GET https://api.multiversx.com/stats` HTTP 200, 3 shards, epoch **2322**, `roundsPassed` 77819, `roundsPerEpoch` 144000, `refreshRate` 600. Ce taux est le cache de stats, pas un temps de bloc. Supernova reste en blocs de 600 ms. Aucun signer modifié ici.
- **DefiLlama**, relevé du même créneau : TVL chaîne environ **8,41 MUSD**. Hatom `currentChainTvls.MultiversX` environ **5,30 MUSD** de dépôts, emprunté environ **2,30 MUSD** tenu à part. xExchange TVL environ **2,59 MUSD**. Ce sont des instantanés, pas des ordres. L'émission MEX d'xExchange est passée le 12 décembre de 160 000 à 120 000 MEX par 6 secondes ; sept fermes illiquides sont arrêtées. Cela ne change aucun contrat xArtists.
- **Coinbase** : le ticker public Advanced Trade répond sans clé. À la sonde, `BTC-USD` `48459.73` à `2026-12-13T05:33:45.629Z` et `ETH-USD` `1486.71` à `2026-12-13T05:34:08.016Z` étaient frais pour une fenêtre de 15 s. `EGLD-USD` `1.912` à `2026-12-13T03:32:55.488Z` est **périmé**. Ces lectures directes ne sont pas des quotes xOrus : la route publiée ne les a pas reprises. EGLD-USD ne règle rien sur MultiversX. Onramp, Guest Checkout et paiements restent non branchés.
- **Kill switch hôte** : `COINBASE_PUBLIC_READ=0` reste en place. Git ne doit pas le retirer.

## Code de cette tranche

`services/access-api/src/liquidityPaper.mjs`. Deux impressions déjà normalisées, prix en chaîne, fraîches de 15 s, peuvent être comparées en points de base. Un nombre JavaScript est refusé. EGLD-USD n'est pas assimilé à EGLD. `rebalance_authorized=false`, `action=observe_only`. **Aucune route HTTP.** Le planificateur d'intention du 10 décembre reste non monté sur `server.mjs`.

Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert. Bloquants humains inchangés : [#428](https://github.com/Neltud/xArtists/issues/428), [#341](https://github.com/Neltud/xArtists/issues/341), [#506](https://github.com/Neltud/xArtists/issues/506). [#707](https://github.com/Neltud/xArtists/issues/707) phase 2 est dans le binaire ; la lecture publique reste fermée par l'hôte.
