---
hidden: false
---

# Modèle commercial xArtists — marketplace NFT et offres distinctes

Cet état documentaire remplace les directives opérationnelles du 2 novembre 2026.
Les objectifs commerciaux ne constituent ni une autorisation de paiement, ni une
certification serveur, ni une preuve on-chain de livraison. LIA/Chorus reste
paper-only et non exécutable. Aucun changement de flag n'est demandé ici.

## Marketplace NFT MultiversX mainnet — produit distinct

La marketplace NFT est indépendante des packs Genesis, abonnements EUR et
du projet d'échange multichaîne xArtists Exchange (#875). Le contrôle public
du 26 décembre 2026 a vérifié le contrat marketplace payable et son codeHash
approuvé, ainsi que le build public qui active la vérification de ce contrat.
Le contrat a des transactions historiques réussies de listing, achat NFT et
dépôt d'enchère. Exemples vérifiés : [listing](https://explorer.multiversx.com/transactions/a934b55ec5fd3746ce70cf872c42ad2344bebb159fa5f4864ccf359d9e655cdb),
[achat avec transfert NFT](https://explorer.multiversx.com/transactions/e87a51092a673e5207c254a200ddc2f407b0c5130c6759bdae158d6870ac7268),
[dépôt d'enchère](https://explorer.multiversx.com/transactions/02b3497187f70d6435060216cbac18b4b34f7bde71b8f148e3dccd8a5f7cde89).
L'acceptation et le retrait d'enchère figurent dans le parcours de signature
utilisateur, mais leur règlement n'a pas été attesté dans l'échantillon
indexé. Vérifier la disponibilité, les données et le prix au moment de
l'opération, et laisser le détenteur signer lui-même. La salle
d'enchères physiques en EUR, le checkout fiat et le mint automatique restent
distincts et fermés ; ces verrous ne ferment pas la marketplace NFT.

## Deux familles d'offres en préparation

| Offre | Modèle | Droits | État |
|-------|--------|--------|------|
| Genesis Pulse / Yield / Sentinel | Édition NFT/SFT, paiement EGLD prévu après validation | Droits propres au pack, après preuve de livraison | Vente suspendue |
| Abonnements mainstream xArtists | Services mensuels en EUR TTC, sans wallet obligatoire après authentification | Services pendant l'abonnement, aucun NFT Genesis | Souscription fermée |

Les valeurs ci-dessous sont des **cibles de catalogue non exécutables**, reprises
de [commercialTargets.ts](../apps/frontend/src/config/commercialTargets.ts), et
ne constituent ni devis signé ni prix de contrat.

| Pack Genesis | Cible EGLD | Référence EUR historique (non payable) | Cap prévu |
|--------------|------------|--------------------------------------|-----------|
| Pulse | 33 | 110 | 111 |
| Yield | 22 | 75 | 333 |
| Sentinel | 11 | 50 | 777 |

Les références précédentes (22,5 / 15 EGLD, caps 333 / 500 / 777) ne doivent pas
remplacer les cibles de la source actuelle. Le prix réellement observé sur le
contrat et son caractère payable devront être revérifiés avant toute signature.
Le rail fiat destiné à acheter un NFT reste fermé ; un prix affiché en EUR ne
constitue jamais un prix payable par carte.

### Abonnements services

Cibles mensuelles TTC : 3,79 €, 5,79 €, 9,79 €. Elles restent des offres
préparatoires. Aucun paiement, abonnement ni rapprochement en production n'est
certifié par ce document. Un abonnement ne déclenche jamais un mint, un achat
ou un transfert de NFT/SFT Genesis.

Le document [historique Whop TCA](WHOP_TCA_MEMBERSHIP.md) décrit un ancien projet
distinct. Ses prix et ses étapes de création ne sont pas un ordre de création
ou d'activation de produit.

### Mint, paiements et trading

L'ancienne consigne du 2 novembre concernant le mint réel est retirée comme
directive opérationnelle. La présence d'un workflow de mint ou d'une variable
de configuration ne permet pas de lancer l'opération. Paiement, webhook,
rapprochement, livraison, droits, vérifications de contrat et décision
d'activation doivent être vérifiés indépendamment avant toute autorisation.
Le document ne fournit aucun ordre de signature ni de déploiement.

L'unique chaîne publique autorisée est MultiversX ; les autres réseaux ne sont
pas des parcours de signature actifs. LIA/Chorus reste paper-only, sans
exécution de trade. Les modules de démonstration de jeu doivent rester sans jeu d'argent,
achat de jetons, mise, retrait ni paiement.

Références : [catalogue](../apps/frontend/src/config/commercialTargets.ts),
[préparation Stripe sandbox](ops/STRIPE_BILLING_MULTIRAIL_SANDBOX_2026-11-10.md),
[blocage livraison #281](https://github.com/Neltud/xArtists/issues/281).
