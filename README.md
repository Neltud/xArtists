# xArtists — ART HUNTER 2056

**Une ville. L'art, la création et les services numériques dans un même univers.**

[Explorer xArtists](https://xartists.art/) · [Entrer dans ART HUNTER](https://xartists.art/game/) · [Documentation](https://xartists.gitbook.io/xartists/)

## Explorer

| Lieu | Service |
|---|---|
| Art District | [Musée](https://xartists.art/museum/) · [Marketplace](https://xartists.art/marketplace/) · enchères et visites |
| Creator District | [Studio](https://xartists.art/studio/) · galeries · NFT Factory · droits |
| Intelligence District | [xOrus](https://xartists.art/intelligence/xorus/) · agents IA · laboratoire |
| Finance District | [Marchés](https://xartists.art/finance/trading/) · DAO · staking · liquidités |
| Civic District | [Compte](https://xartists.art/workspace/account/) · wallet · portfolio · services |

45 bâtiments et cinq quartiers dans la ville existante. Visite sans wallet ; connexion uniquement pour les actions qui la nécessitent. Le mode classique reste accessible.

## État de livraison

- **Alpha 15 :** [PR #727](https://github.com/Neltud/xArtists/pull/727). Salle du musée dégagée sur mobile, navigation 3D continue, architecture des salles et accès classique préservé. Les écrans du jeu ne collectent ni n’affichent de cotations.
- **Production :** [sonde du 10 décembre](docs/ops/PROBE_PUBLIC_2026-12-10.md). Le flux public Coinbase reste désactivé sur l’hôte ; le planificateur papier ne dispose d’aucune route HTTP ni de prix.
- **LIA personal paper :** [PR #726](https://github.com/Neltud/xArtists/pull/726), recherche et portefeuille simulé ; service privé et planificateur non certifiés.
- Commerce, mint réel, enchères, upload et pont TRO désactivés lors de la dernière sonde. Aucun trading autonome réel. Une interface visible ne prouve pas une autorisation ou une transaction.

Le [build public](https://xartists.art/build-info.json) et les [contrôles CI](https://github.com/Neltud/xArtists/actions) priment sur cette photographie datée. [Historique conservé](docs/ops/README_STATUS_ARCHIVE_2026-12-09.md).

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

React/Vite · WebGL · API Node `services/access-api` · moteur de recherche Python `lia/`. Publication Pages par workflow `.github/workflows/static.yml`.

## Confiance et droits

[Mentions légales](https://xartists.art/legal/) · [Confidentialité](https://xartists.art/legal/?tab=privacy) · [Conditions](https://xartists.art/legal/?tab=terms) · [Risques](https://xartists.art/legal/?tab=risk)

Les prix sont indicatifs ; les données et performances simulées ne sont pas des gains réalisés. Aucun rendement garanti. Pas de transmission de seed, PEM, JWT ou clé privée. Les actions blockchain exigent leurs autorisations propres. Droits sur les œuvres et licences des données à vérifier avant publication ou commercialisation.

[Feuille de finalisation](docs/ops/ART_HUNTER_FINAL_RELEASE.md) · [Sécurité](docs/security/launch-gates.md) · [Issues](https://github.com/Neltud/xArtists/issues).
