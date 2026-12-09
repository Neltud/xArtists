# Sonde publique — 9 décembre 2026 (~05:40 UTC)

Lecture seule. Aucun drapeau de commerce, de mint ou de trading n'est levé par cette sonde.

| Surface | Observé |
| --- | --- |
| Pages | **0.141.0** · SHA **`2efbd13681ef1797351fbe31fe92eae9d5eb354c`** · 143 routes · `lia_live_trading=false` · construit `2026-12-08T12:44:02Z` · workflow [48062504154](https://github.com/Neltud/xArtists/actions/runs/48062504154) |
| API Render | HTTP 200 · SHA `52a8eb7ce242911ed9750f23ba96cd6edfcda35d` au moment de la sonde · `execution_authorized=false` |
| `api.xartists.art` | **NXDOMAIN** |
| PayBox | configuré, `paybox_mode=prod`, `paybox_checkout_enabled=false` |
| Stripe / MoonPay | live off / `moonpay_mode=off` |
| Mint | `mint_dry_run=true`, `mint_live_enabled=false`, `mint_dispatch_enabled=false` |
| Studio / enchères / $TRO | upload off, `auction_enabled=false`, pont Solana `off`, `directSaleLive=false` |
| LIA | `paper=true`, `LIA_LIVE_TRADING=0`, snapshot `2026-11-17` (pas un flux live) |
| Culture City | HTML **ALPHA 14**, joystick présent, 45 bâtiments. `game/assets/manifest.json` HTTP 200 (GLB originaux). Le HTML du jeu ne référence pas lui-même les GLB. |
| Commandes | Postgres `table_ready=true`. Ce n'est pas un encaissement. |

## Veille

- **MultiversX** : `GET https://api.multiversx.com/stats` HTTP 200, 3 shards, epoch **2318**, `roundsPassed` 77773, `roundsPerEpoch` 144000, `refreshRate` 600. Ce taux est le cache de stats, pas un temps de bloc. Supernova reste en blocs de 600 ms depuis le 10 septembre 2026. PulsAPI : opérationnel au 8 décembre 23:58 UTC, 9/9 composants, pas d'incident ouvert. Migration post-quantique : prototypes, premiers tests annoncés en décembre, étapes prévues au T1 2027, **aucune date d'activation**, aucun signer modifié ici.
- **Coinbase** : ticker public Advanced Trade HTTP 200 sans clé pour `BTC-USD` et `EGLD-USD`. Dernier print `EGLD-USD` observé à cette sonde : `1.8339` USD à `2026-12-09T05:19:53Z`. Il a plus de 15 secondes : le normaliseur doit le **rejeter** comme périmé. Ce n'est pas un fill et pas un transfert MultiversX. Onramp et Guest Checkout ne sont pas branchés. Headless Onramp existe côté Coinbase depuis juin 2026 ; ce n'est pas une autorisation de l'activer.
- **PR ouverte non fusionnée** : [#725](https://github.com/Neltud/xArtists/pull/725) reste un brouillon (préparation xOrus, pas un GO). [#711](https://github.com/Neltud/xArtists/pull/711) release 0.142.0 non fusionnée.

## Code de cette tranche

Phase 2 de [#707](https://github.com/Neltud/xArtists/issues/707). `GET /v1/xorus/coinbase-public` lit trois produits figés (`BTC-USD`, `ETH-USD`, `EGLD-USD`) et ne renvoie qu'un print frais, non exécutable. Un print périmé va dans `rejected`, jamais dans `quotes`. `COINBASE_PUBLIC_READ=0` restaure le manifeste fermé. Pas de clé, pas de route d'ordre, pas d'onramp.

Interdit : `LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST, annonce de commerce ouvert.
