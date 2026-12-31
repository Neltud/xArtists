# ARTX — proposition économique DAO (brouillon, 17 décembre 2026)

Aucun token ARTX émis par ce chantier. Aucun identifiant ESDT attribué, aucune offre ouverte, aucun paiement, aucun mint public et aucune promesse de rendement. Paramètres de conception validés par le demandeur le 17 décembre 2026 ; cette validation ne constitue pas un vote DAO, une autorisation réglementaire ou une émission.

## Identité visuelle
Déclinaison ARTX validée : `apps/frontend/public/brands/artx-dimension.svg`. Les trois tracés et le viewBox du monogramme X Dimension officiel sont repris à l’identique ; seuls les dégradés changent (violet intense et or orangé, inversion des accents au croisement). Le logo maître `xartists-dimension.svg` reste inchangé. Voir `apps/frontend/BRAND_V3.md`.

## Séparation des rôles
- TRO : conserver la règle du pouvoir de vote TRO staké dans DaoGovernance.tsx. Le plafond produit existant de 500 000 TRO n'est pas modifié.
- ARTX : actif utilitaire envisagé pour contributions artistiques vérifiées, services, accès et frais de création NFT non liés au hasard. Pas de droit automatique aux revenus ni de rendement garanti.
- Casino : simulation gratuite uniquement, sans lien avec ARTX ou TRO, sans achat, mise, conversion, gain échangeable, retrait ou NFT monétisable. Aucune récompense ARTX liée au résultat aléatoire, au nombre de parties ou à la fréquentation du casino.

## Paramètres de conception retenus et répartition
ESDT fongible, réseau cible MultiversX mainnet, 18 décimales, plafond 1 000 000 000 ARTX. Prévente indicative à 0,000025 USDC par ARTX. Répartition retenue pour examen DAO :
| Poste | % | ARTX | Libération indicative |
|---|---:|---:|---|
| Contributions culturelles | 35 | 350 000 000 | 48 mois, budget annuel voté |
| Trésorerie DAO | 25 | 250 000 000 | Budget et échéancier votés |
| Prévente | 10 | 100 000 000 | Conditions à voter |
| Réserve de liquidité | 15 | 150 000 000 | Déblocage documenté |
| Équipe et développement | 10 | 100 000 000 | Cliff 12 mois puis 36 mois linéaires |
| Partenaires culturels | 5 | 50 000 000 | 24 mois selon livrables |
| Total | 100 | 1 000 000 000 | |

À 0,000025 USDC, la valorisation théorique entièrement diluée est de 25 000 USDC. Le produit brut maximal théorique de la tranche de 100 M est 2 500 USDC avant frais, si elle est intégralement vendue. Ni prévision ni valorisation de marché. Aucune liquidité ou levée garantie.

## Analyse économique
- Une émission fixe rend le budget de récompenses fini. À répartition uniforme, 350 M sur 48 mois = 7,29 M ARTX/mois en moyenne, pas un droit individuel. Les allocations inutilisées restent en réserve.
- Récompenses pour livrables vérifiés, pas pour simple volume d'interactions. Plafonds, contrôle anti-abus, registre et contestation à définir.
- Demande utilitaire à démontrer par les services effectivement utilisables ; le prix d'offre n'est pas un oracle. Mesurer utilisateurs actifs, coûts des services, dépenses réelles, concentration, liquidité et libérations.
- Avec 10 % vendus, 90 % restent hors tranche de prévente : risque de concentration, pression vendeuse et contrôle de la trésorerie. La circulation initiale doit être documentée avant toute offre.
- Ne pas présenter ARTX comme une part de casino, une part du fonds LIA, ou une source de rendement garanti.

## Sécurité et conditions de décision
1. DAO : valider devise, plafond, allocation, libérations, gouvernance, utilité, budget et risques ; vote effectif distinct du vote local de démonstration.
2. Qualification juridique et conditions MiCA applicables (livre blanc et notification si requis), examen de la réglementation des jeux ; aucune vente publique avant validation.
3. Définir un plafond techniquement vérifiable, gestion des rôles ESDT et impossibilité d'inflation non prévue ; trésorerie multisignature, audit indépendant et preuve sur devnet avant mainnet.
4. Le mint NFT n'est pas l'émission d'ARTX. Une distribution de tokens déjà émis est distincte d'un droit d'émission public. Ne pas ouvrir de mint illimité.
5. Affichage public éventuel du prix et de l'identifiant uniquement après vérification ; aucune action de signature, vente ou mint activée dans cette proposition.

Sources : code xArtists apps/frontend/src/config/troTokenomics.ts et apps/frontend/src/components/DaoGovernance.tsx ; documentation https://docs.multiversx.com/tokens/fungible-tokens/ ; AMF https://www.amf-france.org/fr/actualites-publications/dossiers-thematiques/mica ; ANJ https://www.anj.fr/jeux-objets-numeriques-monetisables-jonum et https://www.anj.fr/la-dangerosite-de-loffre-illegale-de-jeux-dargent-et-de-hasard .
