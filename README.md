# xArtists · Art, NFTs, xOrus & MultiversX

**Site officiel : [xartists.art](https://xartists.art/)** · [Musée](https://xartists.art/museum/) · [Marketplace](https://xartists.art/marketplace/) · [Studio](https://xartists.art/studio/) · [Culture City](https://xartists.art/game/) · [GitBook](https://xartists.gitbook.io/xartists/) · [GitHub Actions](https://github.com/Neltud/xArtists/actions)

xArtists est une dApp d'art et de création : découverte sans wallet, œuvres physiques et numériques, NFT signés par leur propriétaire, outils 3D et intelligence **xOrus** (paper). Les contrats et services ont des autorisations séparées ; une interface visible ne garantit pas qu'une opération commerciale est activée.

## Les quatre parcours

| Votre objectif | Lien | Ce qui est réellement fait |
| --- | --- | --- |
| **Vendre un NFT que je possède** | [Vendre mon NFT](https://xartists.art/marketplace/#xa-market-sell) | Choisir dans le wallet, fixer un prix EGLD, vérifier les royalties et l'escrow, puis **signer personnellement** le listing ; preuve finale sur Explorer nécessaire |
| **Créer le NFT de ma sculpture** | [Studio sculpture](https://xartists.art/studio/?mode=sculpture) | Photo/vidéo ou GLB + droits + collection et rôle NFTCreate + URI IPFS/HTTPS valide + signature du minter |
| **Tourner / examiner ma sculpture** | [Lab 3D](https://xartists.art/lab/?view=3d) | Rotation locale de 4–36 photos/MP4 ; import d'un GLB existant jusqu'à 32 Mio et aperçu 3D ; pas de maillage inventé ni de certificat métrique |
| **Explorer l'intelligence paper** | [xOrus](https://xartists.art/intelligence/xorus/) | 120 **définitions** de signaux, sources datées, abstention si données insuffisantes, aucune transaction autonome |

Les identifiants historiques `/lia` et `lia/` restent en compatibilité pendant la migration vers **xOrus**. L'archive Vellum/Chorus n'est plus un moteur autorisé à lancer des transactions. Le vote externe ChatGPT est au plus de 15 % ; Sentinel garde son veto.

## État confirmé au 28 décembre 2026

Sonde `2026-12-28T05:34Z`. Pages **0.144.0** sert `efa248258e008690e6e5cb80b0614f4565f1bea0` (143 routes, `lia_live_trading=false`, construit `2026-12-28T04:39:25Z`, workflow [52225448018](https://github.com/Neltud/xArtists/actions/runs/52225448018)). API Render **HTTP 200**, SHA **`7607d77a618db1fdb48349318f4f4da036c1f700`**. Ce n'est pas le même commit. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**. Studio store **503**. Media **disabled**. `api.xartists.art` **non résolu**. `GET /v1/xorus/coinbase-public` reste `adapter_present_read_disabled`, `quotes=[]`.

Le site de découverte est **live**. L'identité Pages/API est en **DRIFT**. Le commerce ne l'est pas. La réponse papier `totalGoLive` est **NO**, même si l'on demande un go-live total et même si les SHA devenaient égaux. Détail : [sonde du 28 déc](docs/ops/DAPP_RECAP_2026-12-28.md).

## État confirmé au 25 décembre 2026

Sonde `2026-12-25T05:33Z`. Pages **0.144.0** sert `0dde7cdb` (143 routes, `lia_live_trading=false`, construit `2026-12-25T05:07:34Z`, workflow [51729101334](https://github.com/Neltud/xArtists/actions/runs/51729101334)). API Render **HTTP 200**, SHA **`c362c795`**. Ce n’est pas le même commit : tick data après le build Pages. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**. Studio store **503**. `api.xartists.art` **NXDOMAIN**. `GET /v1/xorus/coinbase-public` reste `adapter_present_read_disabled`, `quotes=[]`.

[ART HUNTER](https://xartists.art/game/) est en ligne. Les écrans d’index ne contactent aucun fournisseur de prix. Le distributeur NFT du jeu montre la référence catalogue **2,50 EGLD** et laisse EGLD, ESDT et carte **fermés**. Ce n’est pas un mint.

Le site de découverte est **live**. L’identité Pages/API est en **DRIFT**. Le commerce ne l’est pas. Détail : [sonde du 25 déc](docs/ops/DAPP_RECAP_2026-12-25.md).

## État confirmé au 24 décembre 2026

Sonde `2026-12-24T05:33Z`. Pages **0.143.0** sert `6ef5b281` (143 routes, `lia_live_trading=false`, construit `2026-12-24T05:26:51Z`, workflow [51517535796](https://github.com/Neltud/xArtists/actions/runs/51517535796)). API Render **HTTP 200**, **même SHA**. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**. Studio store **503**. `api.xartists.art` **NXDOMAIN**. `GET /v1/xorus/coinbase-public` reste `adapter_present_read_disabled`, `quotes=[]`.

[ART HUNTER](https://xartists.art/game/) est en ligne. Les écrans d’index ne contactent aucun fournisseur de prix : un symbole affiché « indisponible » est ce gel, pas une panne de xExchange. Le distributeur NFT du jeu montre la référence catalogue **2,50 EGLD** et laisse EGLD, ESDT et carte **fermés**. Ce n’est pas un mint.

Le site de découverte est **live**. Le commerce ne l’est pas. Détail : [sonde du 24 déc](docs/ops/PROBE_PUBLIC_2026-12-24.md).

Publication suivante : Pages et l’API lisent `e166333` (construit `2026-12-24T05:40:22Z`). Les flags d’encaissement et de mint n’ont pas bougé. Le dossier distributeur est servi.

## État confirmé au 10 décembre 2026

Sonde `2026-12-10T05:37Z`. Pages **0.141.0** / **`f7bbc392`** / 143 routes / `lia_live_trading=false`, construit `2026-12-09T05:38:23Z`. API Render **HTTP 200**, SHA **`046353a0`**. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**.

`GET /v1/xorus/coinbase-public` répond le manifeste fermé (`quotes=[]`). Le code lit les tickers publics tant que `COINBASE_PUBLIC_READ` n'est pas `0` ; l'hôte est sur ce kill switch. Un `EGLD-USD` de `05:24:47Z` serait de toute façon rejeté (fenêtre 15 s). Ce n'est pas un transfert MultiversX.

Tranche de code, pas un GO commerce : planificateur papier, plafond 5 USD, sans route HTTP et sans prix. Détail : [sonde du 10 déc](docs/ops/PROBE_PUBLIC_2026-12-10.md).

Le site de découverte est **live**. La lecture de marché publique est **déployée et fermée par l'hôte**. Le commerce ne l'est pas.

## État confirmé au 9 décembre 2026

Sonde `2026-12-09T05:40Z`. Pages **0.141.0** / **`2efbd136`** / 143 routes / `lia_live_trading=false`, construit `2026-12-08T12:44:02Z`. [Culture City](https://xartists.art/game/) sert **ALPHA 14** (joystick, 45 bâtiments, manifeste GLB présent). API Render **HTTP 200**, SHA **`52a8eb7`** avant cette tranche. `api.xartists.art` non résolu. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**.

Tranche de code, pas un GO commerce : lecture publique Coinbase, phase 2 de [#707](https://github.com/Neltud/xArtists/issues/707). `GET /v1/xorus/coinbase-public` ne renvoie qu'un print frais et non exécutable. Un `EGLD-USD` périmé est rejeté. Ce n'est pas un transfert MultiversX. `COINBASE_PUBLIC_READ=0` referme la route. Détail : [sonde du 9 déc](docs/ops/PROBE_PUBLIC_2026-12-09.md).

Le site de découverte est **live**. La lecture de marché publique est **live** après déploiement de l'API. Le commerce ne l'est pas.

## État confirmé au 8 décembre 2026

Sonde `2026-12-08T05:35Z`. Pages **0.141.0** / **`5dd001a1`** / 143 routes / `lia_live_trading=false`, construit `2026-12-06T22:02:49Z`. [Culture City](https://xartists.art/game/) sert **ALPHA 14** (joystick, 45 bâtiments). API Render **HTTP 200**, SHA **`43e780ae`**. `api.xartists.art` non résolu. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**.

Tranche de code, pas un GO : normaliseur marché public Coinbase, phase 1 de [#707](https://github.com/Neltud/xArtists/issues/707). La route `GET /v1/xorus/coinbase-public` ne collecte pas et ne renvoie aucun prix. Un imprimé `EGLD-USD` n'est pas un transfert MultiversX. Détail : [sonde du 8 déc](docs/ops/PROBE_PUBLIC_2026-12-08.md).

Le site de découverte est **live**. Le commerce ne l'est pas.

## État confirmé au 6 décembre 2026

Sonde `2026-12-06T05:32Z`. Pages **0.141.0** / **`93da9ac9`** / 143 routes / `lia_live_trading=false`, Culture City **ALPHA 04** encore servie. API Render **HTTP 200**, SHA **`66c82b01`** (le runtime n'est plus bloqué au 14 novembre). `api.xartists.art` **NXDOMAIN**. Checkout, mint live, enchères, upload et pont $TRO **off**. PayBox configuré en prod, checkout **désactivé**.

[PR #712](https://github.com/Neltud/xArtists/pull/712) est fusionnée (`b4a98abc`). Pages **sert ce SHA** (workflow [47613724250](https://github.com/Neltud/xArtists/actions/runs/47613724250) vert, `built_at` `2026-12-06T05:35:34Z`). [Culture City](https://xartists.art/game/) affiche **ALPHA 11**. Le libellé de release reste **0.141.0** tant que le manifeste n'est pas bumpé. `lia_live_trading=false`. Détail : [sonde du 6 déc](docs/ops/PROBE_PUBLIC_2026-12-06.md). Aucun gate commerce n'est levé. Le site de découverte est **live**. Le commerce ne l'est pas.

## État confirmé au 25 novembre 2026

Sonde `2026-11-25T05:40Z`. Pages **0.139.0** / **`c051d986`** / `lia_live_trading=false`. API Render `8b6fae84`, commerce fermé, PayBox configuré sans checkout. Studio **503**. Hub xOrus `e580388b`, exécution fermée, stance **ABSTAIN**. `GET /v1/xorus/reference-quotes` sur ce hub : **404**. `api.xartists.art` non résolu. Détail : [sonde du 25 nov](docs/ops/PROBE_PUBLIC_2026-11-25.md). Aucun gate commerce n’est levé.

## État confirmé au 24 novembre 2026

Sonde `2026-11-24T05:33Z`. Pages **0.139.0** / **`5271cefe`** / `lia_live_trading=false`, construit après le cockpit V2. API Render toujours `8b6fae84` (un push git ne la redéploie pas). Studio store **503** (`table_ready=false`) alors que la page Studio sert le shell. Hub xOrus sandbox `e580388b`, exécution **fermée**, budget live **0**, stance **ABSTAIN**, valorisation paper encore manuelle. `api.xartists.art` non résolu. Détail : [sonde du 24 nov](docs/ops/PROBE_PUBLIC_2026-11-24.md). Aucun gate commerce n'est levé.

## État confirmé au 22 novembre 2026

Sonde `2026-11-22T05:33Z`. Pages **0.139.0** / `d5f1140e` / `lia_live_trading=false` au moment de la lecture. Le correctif de titre xOrus (outils avancés repliés) est sur `main` et suit le prochain build Pages. API Render toujours `8b6fae84`. Studio **503**. xOrus **ABSTAIN** (`thin_tape`). Hub Neon en lecture sandbox, pas une autorisation d'exécution. Détail : [sonde du 22 nov](docs/ops/PROBE_PUBLIC_2026-11-22.md). Aucun gate commerce n'est levé.

## État confirmé au 20 novembre 2026

Sonde `2026-11-20T18:58Z`. GitHub Pages servait le SHA **`9610b56`**. Détail : [sonde du 20 nov](docs/ops/PROBE_PUBLIC_2026-11-20.md). Aucun gate commerce n'avait été levé.

## État confirmé au 19 novembre 2026

Sonde `2026-11-19T12:25Z`. La lecture fraîche de [build-info.json](https://xartists.art/build-info.json) et de [health](https://xartists-access-api.onrender.com/health) prime sur les versions imprimées plus bas. Détail : [sonde du 19 nov](docs/ops/PROBE_PUBLIC_2026-11-19.md).

- **API Render** : `ok=true`, SHA **`8b6fae84e15084883d94e2121a7ab8f6219b7845`** (runtime du 14 novembre, toujours en retard au 22 nov). Un push git ne redéploie pas Render. `api.xartists.art` est **NXDOMAIN**.
- **Marketplace** : préparation du listing. Cycle signé non prouvé ([issue #428](https://github.com/Neltud/xArtists/issues/428)). Enchères fermées.
- **Creator Studio** : HTTP **503**, schéma absent. Upload off. Mint dry-run. `mint_oidc_pull_enabled=true` est une lecture, pas un mint public.
- **Paiements** : Stripe et MoonPay off. PayBox configuré (`paybox_mode=prod`) et checkout **désactivé**.
- **Comptes / wallet** : exploration sans wallet ≠ compte email ≠ signataire. Preuve QR xPortal ouverte ([issue #506](https://github.com/Neltud/xArtists/issues/506)).
- **xOrus** : paper, **ABSTAIN** (`thin_tape`). Analyse privée off ([issue #548](https://github.com/Neltud/xArtists/issues/548)).

Le site public est **live**. Le commerce ne l'est pas. Les deux phrases sont vraies en même temps.

## Google Drive et originaux de collection

Inventaire privé du **11 novembre 2026** : **291 PNG** et **4 MP4**. Ce n'est pas un catalogue de 295 NFT. Pas d'URL de partage publique. Parcours : droits, empreinte, IPFS consenti, CID relu, signature artiste, Explorer.

Voir [staging Drive privé](docs/ops/DRIVE_NFT_PRIVATE_STAGING_2026-11-11.md).

## Plugins et services

- [**xRights**](https://xartists.art/create/world-rights/) : licences locales. ZIP premium non publié.
- [**NFT Factory**](https://xartists.art/create/nft-factory/) : plans paper. Aucune génération ni vente automatique.
- **xOrus Agent** : connecteur en préparation, pas un plugin de trading.
- [**GitBook**](https://xartists.gitbook.io/xartists/) lié à `docs/`.

## Développement

```bash
cd apps/frontend
npm ci --legacy-peer-deps
npm run test:release
npm run check:routes
npm run verify:site
npm run typecheck
npm run build
```

Frontend React/Vite. API : `services/access-api`. Pages : [`.github/workflows/static.yml`](.github/workflows/static.yml). Statut : [ACTIVE_CONTEXT.md](ACTIVE_CONTEXT.md). Un build vert ne prouve ni déploiement ni paiement.

**Sécurité :** jamais de seed, PEM, JWT ou secret PSP dans un commit. Toute vente ou mint exige une signature personnelle. [Issues](https://github.com/Neltud/xArtists/issues) · [Gates](docs/security/launch-gates.md).
