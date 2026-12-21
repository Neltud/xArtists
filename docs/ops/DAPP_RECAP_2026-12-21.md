# Récapitulatif dApp — 21 décembre 2026

xArtists est en ligne comme site public de découverte. Le GO total de commerce n'est pas ouvert, et cette mise à jour ne l'ouvre pas.

## Ce qui est réellement en production

| Surface | État lu | Décision |
| --- | --- | --- |
| Site [xartists.art](https://xartists.art/) | Pages `0.141.0`, SHA `c1f84d69`, 143 routes, construit le 20 déc. 22:44 UTC | **GO découverte** |
| ART HUNTER | Trafic densité + véhicule stationné ([#772](https://github.com/Neltud/xArtists/pull/772), [#773](https://github.com/Neltud/xArtists/pull/773)) | **GO jeu local**, sans valeur |
| API Render `/health` | HTTP 200, `lia_live_trading=0`, checkout off, mint live off, dry-run on | **GO lecture** |
| Terminal xOrus | Simulation locale, pas d'exécution | **LOCAL_ONLY** |
| PayBox | Configuré prod, `paybox_checkout_enabled=false` | **NO encaissement** |
| MoonPay / Stripe live / Apple Pay / Google Pay | Off. Un on-ramp Coinbase headless existe chez le fournisseur ; il n'est pas branché | **NO on-ramp** |
| Mint public / enchères / upload Studio / pont $TRO / OpenSea | Off | **NO** |
| `api.xartists.art` | NXDOMAIN | **HOLD DNS** |
| Commerce, signature, rééquilibrage | Verrouillés, même si l'appelant force `true` | **NO** |

## Carte produit

1. **Musée, marketplace, studio, Culture City / ART HUNTER** — parcours visiteur. Le visiteur ne crée ni compte fiat ni claim. Le monde jouable du 20 décembre est celui qui est servi.
2. **xOrus** — abstention si les données manquent. Les routes `/lia` restent une compatibilité. Pas de trading autonome.
3. **Commande papier** — plafond 5 USD, veto drain / levier / pont / signature immédiate / paiement. Non montée seule en HTTP.
4. **Liquidité papier** — deux impressions de moins de 15 s, écart en points de base, `rebalance_authorized=false`. EGLD-USD n'est pas un transfert MultiversX.
5. **Matrice du 19 décembre** — discovery `GO` seulement si Pages et santé sont fermées.
6. **Bureau Guardian du 21 décembre** — `reviewDesk` n'accepte la phrase et les impressions que si la matrice est `GO`. Sinon les deux sont jetées. Aucun rendement affiché.

## Suites logiques, dans l'ordre

1. Preuves humaines encore ouvertes : [#428](https://github.com/Neltud/xArtists/issues/428) (listing / achat EGLD, signers, distributeur) et [#341](https://github.com/Neltud/xArtists/issues/341) (MX et réception de `hello@`). Sans ces deux preuves, pas de GO commerce. Un ordre « go live total » ne les remplace pas.
2. Prochains incréments de jeu, pas des paiements : [#774](https://github.com/Neltud/xArtists/pull/774) puis [#775](https://github.com/Neltud/xArtists/pull/775), après CI et revue visuelle. [#759](https://github.com/Neltud/xArtists/pull/759) reste en attente de base à jour.
3. [#756](https://github.com/Neltud/xArtists/issues/756) (distributeur 2,50 EGLD) reste un cadrage. Le prix n'est pas un checkout.
4. [#707](https://github.com/Neltud/xArtists/issues/707) : lecture Coinbase possible dans le code ; l'hôte peut tenir `COINBASE_PUBLIC_READ=0`. L'on-ramp reste fermé. Apple Pay et Google Pay exigent un geste utilisateur chez le fournisseur ; ce n'est pas une raison de les coller ici.
5. [#711](https://github.com/Neltud/xArtists/pull/711) peut étiqueter 0.142.0. Un numéro n'ouvre pas le commerce.
6. Brouillons de paiement [#765](https://github.com/Neltud/xArtists/pull/765) et [#766](https://github.com/Neltud/xArtists/pull/766) : ne pas merger.
7. DNS `api.xartists.art` et boîte mail restent des opérations d'administration.

## Interdit par cette mise à jour

`LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST qui signerait, annonce « commerce ouvert », yield affiché comme acquis.
