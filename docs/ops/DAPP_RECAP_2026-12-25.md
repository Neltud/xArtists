# Récapitulatif dApp — 25 décembre 2026

xArtists est en ligne comme site public de découverte. Ce n’est pas une ouverture commerciale, ni un agent qui signe. Le commerce total demandé n’est pas levé : les preuves humaines manquent, et les flags lus restent fermés.

## Ce qui est réellement en production

| Surface | État lu | Décision |
| --- | --- | --- |
| Site [xartists.art](https://xartists.art/) | Pages `0.144.0`, SHA `0dde7cdbd78df2b4db30bc99660fcd8dd1da940e`, 143 routes, construit le 25 déc. 05:07 UTC | **GO découverte** |
| API Render `/health` | HTTP 200, SHA `c362c795`, `lia_live_trading=0` | **GO lecture**, identité **DRIFT** |
| ART HUNTER | Ville servie, index de marché sans fournisseur, distributeur 2,50 EGLD à rails fermés | **GO jeu local**, sans valeur |
| Terminal xOrus | `quotes=[]`, exécution fermée, kill switch hôte tenu | **LOCAL_ONLY** |
| PayBox | Configuré prod, `paybox_checkout_enabled=false` | **NO encaissement** |
| MoonPay / Stripe live | Off | **NO on-ramp** |
| Mint public / enchères / upload Studio / pont $TRO / OpenSea | Off. Store Studio **503** | **NO** |
| `api.xartists.art` | NXDOMAIN | **HOLD DNS** |
| Commerce, signature, rééquilibrage | Verrouillés. `GET /v1/public/go` reste 404 | **NO** |

## Carte produit

1. **Musée, marketplace, studio, Culture City / ART HUNTER** — parcours visiteur sans wallet. Le visiteur ne crée ni compte fiat ni claim. Les commits jeu du 25 décembre (galerie, missions, catalogue, radio, chemin) sont de la découverte, pas du settlement.
2. **Mur d’œuvres** — annonces MultiversX à revérifier avant signature personnelle. Une annonce n’est pas un achat effectué.
3. **Distributeur catalogue** — 2,50 EGLD de référence (issue [#756](https://github.com/Neltud/xArtists/issues/756)). EGLD, ESDT et carte fermés. Mint live désactivé.
4. **xOrus** — abstention si les données manquent. La route Coinbase publique existe et l’hôte la tient fermée. Un ticker externe frais n’entre pas dans `quotes`.
5. **Commande papier et liquidité papier** — plafond 5 USD, `rebalance_authorized=false`. Non montés en HTTP.
6. **Matrice `assessGoLive`** — discovery `GO` si Pages et santé sont fermées côté trading. `identity` vaut `CLOSED`, `DRIFT` ou `UNMEASURED`. Tous les rails financiers restent `NO`, même forcés. Pas de route HTTP.

## Suites logiques, dans l’ordre

1. Preuves humaines encore ouvertes : [#428](https://github.com/Neltud/xArtists/issues/428) (listing / achat EGLD, signers, distributeur réel) et [#341](https://github.com/Neltud/xArtists/issues/341) (MX et réception de `hello@`). Sans ces deux preuves, pas de GO commerce.
2. [#756](https://github.com/Neltud/xArtists/issues/756) : le dossier est visible. Il manque encore une quote datée de moins de 15 s **admise par la route**, une allowlist ESDT, un reçu wallet avant mint, et une autorisation explicite. Ne pas brancher PayBox ni MoonPay pour « finir » le distributeur.
3. [#707](https://github.com/Neltud/xArtists/issues/707) : ne pas retirer `COINBASE_PUBLIC_READ=0` depuis git. Un ticker EGLD-USD, même frais, n’est pas un transfert MultiversX.
4. Studio : le 503 schéma absent bloque l’upload. Backup puis migration, pas un flag d’upload.
5. DNS `api.xartists.art` et boîte mail restent des opérations d’administration, hors de ce commit.
6. Ne pas merger la release `0.145.0` ([#826](https://github.com/Neltud/xArtists/pull/826)) pour « faire vivre » un chiffre. Le public sert `0.144.0`. [#845](https://github.com/Neltud/xArtists/pull/845) est un travail d’éligibilité galerie, pas un rail de paiement.

## Interdit par cette mise à jour

`LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST qui signerait, annonce « commerce ouvert », yield affiché comme acquis, équivalent USDC inventé pour les 2,50 EGLD, phrase « même SHA » quand `identity` est `DRIFT`.
