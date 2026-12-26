---
hidden: false
---

# Modèle commercial xArtists — préparation, ventes suspendues

Cet état documentaire remplace les directives opérationnelles du 2 novembre 2026.
Les objectifs commerciaux ne constituent ni une autorisation de paiement, ni une
certification serveur, ni une preuve on-chain de livraison. LIA/Chorus reste
paper-only et non exécutable. Aucun changement de flag n'est demandé ici.

## Deux familles indépendantes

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
