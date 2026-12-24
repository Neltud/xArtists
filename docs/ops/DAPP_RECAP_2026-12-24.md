# Récapitulatif dApp — 24 décembre 2026

xArtists est en ligne comme site public de découverte. Ce n’est pas une ouverture commerciale, ni un agent qui signe.

## Ce qui est réellement en production

| Surface | État lu | Décision |
| --- | --- | --- |
| Site [xartists.art](https://xartists.art/) | Pages `0.143.0`, SHA `6ef5b281`, 143 routes, construit le 24 déc. 05:26 UTC | **GO découverte** |
| API Render `/health` | HTTP 200, même SHA, `lia_live_trading=0` | **GO lecture** |
| ART HUNTER | Ville 3D locale, budget d’annonces vérifiées, index de marché sans fournisseur | **GO jeu local**, sans valeur |
| Distributeur NFT | Référence 2,50 EGLD, rails fermés, après déploiement de cette tranche | **DOSSIER**, pas un mint |
| Terminal xOrus | `quotes=[]`, exécution fermée | **LOCAL_ONLY** |
| PayBox | Configuré prod, `paybox_checkout_enabled=false` | **NO encaissement** |
| MoonPay / Stripe live | Off | **NO on-ramp** |
| Mint public / enchères / upload Studio / pont $TRO / OpenSea | Off. Studio **503** | **NO** |
| `api.xartists.art` | NXDOMAIN | **HOLD DNS** |
| Commerce, signature, rééquilibrage | Verrouillés. `GET /v1/public/go` reste 404 | **NO** |

## Carte produit

1. **Musée, marketplace, studio, Culture City / ART HUNTER** — parcours visiteur sans wallet. Le visiteur ne crée ni compte fiat ni claim.
2. **Mur d’œuvres** — jusqu’à quatre annonces MultiversX vérifiées, budget local en EGLD, prix à revérifier avant signature. Une annonce n’est pas un achat effectué.
3. **Distributeur catalogue** — 2,50 EGLD de référence (issue [#756](https://github.com/Neltud/xArtists/issues/756)). EGLD, ESDT et carte fermés. Mint live désactivé.
4. **xOrus** — abstention si les données manquent. La route Coinbase publique existe et l’hôte la tient fermée.
5. **Commande papier et liquidité papier** — plafond 5 USD, `rebalance_authorized=false`. Non montés en HTTP.
6. **Matrice `assessGoLive`** — discovery `GO` seulement si Pages et santé sont fermées ; tous les rails financiers restent `NO`, même forcés.

## Suites logiques, dans l’ordre

1. Preuves humaines encore ouvertes : [#428](https://github.com/Neltud/xArtists/issues/428) (listing / achat EGLD, signers, distributeur réel) et [#341](https://github.com/Neltud/xArtists/issues/341) (MX et réception de `hello@`). Sans ces deux preuves, pas de GO commerce.
2. [#756](https://github.com/Neltud/xArtists/issues/756) : le dossier est visible. Il manque encore une quote datée de moins de 15 s, une allowlist ESDT, un reçu wallet avant mint, et une autorisation explicite. Ne pas brancher PayBox ni MoonPay pour « finir » le distributeur.
3. [#707](https://github.com/Neltud/xArtists/issues/707) : ne pas retirer `COINBASE_PUBLIC_READ=0` depuis git. Un ticker EGLD-USD n’est pas un transfert MultiversX.
4. Studio : le 503 schéma absent bloque l’upload. Backup puis migration, pas un flag d’upload.
5. DNS `api.xartists.art` et boîte mail restent des opérations d’administration, hors de ce commit.

## Interdit par cette mise à jour

`LIA_LIVE_TRADING`, `paybox_checkout_enabled`, mint public, assisted POST qui signerait, annonce « commerce ouvert », yield affiché comme acquis, équivalent USDC inventé pour les 2,50 EGLD.
