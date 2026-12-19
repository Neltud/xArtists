# Récapitulatif dApp — 19 décembre 2026

xArtists est en ligne comme site public de découverte. Ce n’est pas une ouverture commerciale, ni un agent qui signe.

## Ce qui est réellement en production

| Surface | État lu | Décision |
| --- | --- | --- |
| Site [xartists.art](https://xartists.art/) | Pages `0.141.0`, SHA `f8e04850`, 143 routes, construit le 18 déc. 20:57 UTC | **GO découverte** |
| ART HUNTER | Caméra ciel accessible (commit du 18 déc.) servie par ce SHA | **GO jeu local**, sans valeur |
| API Render `/health` | HTTP 200, `lia_live_trading=0`, checkout off, mint live off, dry-run on | **GO lecture** |
| Terminal xOrus | Simulation locale, pas d’exécution | **LOCAL_ONLY** |
| PayBox | Configuré prod, `paybox_checkout_enabled=false` | **NO encaissement** |
| MoonPay / Stripe live | Off | **NO on-ramp** |
| Mint public / enchères / upload Studio / pont $TRO / OpenSea | Off | **NO** |
| `api.xartists.art` | NXDOMAIN | **HOLD DNS** |
| Commerce, signature, rééquilibrage | Verrouillés dans le code, même si l’appelant force `true` | **NO** |

## Carte produit

1. **Musée, marketplace, studio, Culture City / ART HUNTER** — parcours visiteur sans wallet. Le visiteur ne crée ni compte fiat ni claim.
2. **xOrus** — définitions de signaux, abstention si les données manquent, aucune transaction autonome. Les routes `/lia` restent une compatibilité.
3. **Commande papier** — plafond 5 USD, veto drain / levier / pont / signature immédiate. Non monté en HTTP.
4. **Liquidité papier** — deux impressions fraîches, écart en points de base, `rebalance_authorized=false`. EGLD-USD n’est pas un transfert MultiversX.
5. **Matrice du 19 décembre** — `assessGoLive` : discovery `GO` uniquement quand Pages et santé sont fermées ; tous les rails financiers restent `NO`.

## Suites logiques, dans l’ordre

1. Preuves humaines encore ouvertes : [#428](https://github.com/Neltud/xArtists/issues/428) (listing / achat EGLD, signers, distributeur) et [#341](https://github.com/Neltud/xArtists/issues/341) (MX et réception de `hello@`). Sans ces deux preuves, pas de GO commerce.
2. Ne pas merger [#759](https://github.com/Neltud/xArtists/pull/759) tant que la base n’est pas à jour et qu’une CI unitaire plus une revue visuelle ne sont pas vertes. C’est le prochain incrément de jeu (monde élargi), pas une autorisation de paiement.
3. [#756](https://github.com/Neltud/xArtists/issues/756) (distributeur NFT 2,50 EGLD, ESDT et carte) reste un cadrage. Le prix n’est pas un checkout.
4. [#707](https://github.com/Neltud/xArtists/issues/707) : la lecture Coinbase publique existe ; l’on-ramp reste fermé. L’hôte peut encore tenir `COINBASE_PUBLIC_READ=0`.
5. [#711](https://github.com/Neltud/xArtists/pull/711) peut étiqueter 0.142.0. Un numéro de version n’ouvre pas le commerce.
6. DNS `api.xartists.art` et boîte mail restent des opérations d’administration, hors de ce commit.

## Interdit par cette mise à jour

`LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST qui signerait, annonce « commerce ouvert », yield affiché comme acquis.
