# V3 — univers et paiements multichaînes

État : préparation, pas une annonce de mise en service. Les changements sont proposés dans [PR #705](https://github.com/Neltud/xArtists/pull/705).

## Une identité, plusieurs univers

Accueil éditorial, Art World Immersive (sept espaces), Creator Studio Pro, NFT Factory, xOrus Intelligence, marketplace, wallet, TRO, DAO et DAILY. La navigation reste accessible sans wallet. Les œuvres, balances, données de marché et états de publication doivent provenir de sources réelles ; aucun visuel de conception n'atteste une fonctionnalité.

## Trois rails distincts

| Rail | Usage | État |
| --- | --- | --- |
| MoonPay | Achat de crypto vers le wallet du client | Code EGLD signé ; disponibilité marchande et actifs/réseaux à vérifier |
| Paybox System / Verifone | Encaissement carte EUR pour offres autorisées | IPN signé, stockage durable et approbation requis |
| Paiement crypto | Achat NFT via contrat et wallet utilisateur | Routes ESDT et cross-chain à certifier |

PayBox.sh est un autre service, non assimilable au PSP Verifone. Aucun connecteur d'exécution ou accès wallet n'est présumé.

MoonPay : ne jamais mettre la clé privée API côté navigateur. Aligner les clés publiques et le mode test/live, configurer le domaine et l'URL de retour autorisés. Le code actuel ne signe que des URL EGLD ; ne pas annoncer d'autres réseaux avant validation du catalogue fournisseur et des adresses de destination. [Documentation MoonPay](https://moonpay.readme.io/docs/quickstart).

Paybox System : devise ISO 978, montant serveur, IPN RSA signé, contrôle de référence et unicité. Une redirection ne prouve pas un paiement. Ne pas traiter une prestation fiat comme un mint Genesis. [Documentation Verifone](https://www.paybox.com/espace-integrateur-documentation/la-solution-paybox-system/gestion-de-la-reponse/).

## Objectifs Genesis (non exécutables)

| Collection | Éditions cibles | Prix EUR cible |
| --- | ---: | ---: |
| Pulse | 111 | 110 |
| Yield | 333 | 75 |
| Sentinel | 777 | 50 |

Ces décisions produit remplacent les anciens objectifs comme cahier des charges, mais les catalogues historiques et les contrats ne sont pas encore migrés. Aucun stock ni tarif de règlement crypto n'est certifié. La marketplace existante reste distincte. Un distributeur dédié doit garantir l'unicité, le plafond et le tirage auditable. Les tokens EGLD/ESDT admissibles nécessitent un identifiant exact, une cotation et une liquidité vérifiées. Les routes externes nécessitent des preuves de règlement et de finalité.

Objectif créateurs : 1 TRO par NFT créé et confirmé, sans double récompense, sous réserve d'un registre durable et d'une réserve vérifiée. DAO : modèle de vote TRO staké à certifier avant ouverture.

## Conditions de publication

CI verte, rendu mobile/desktop et accessibilité, vérification du commit public. L'ouverture financière exige une recette distincte, des comptes marchands autorisés, des preuves de livraison et la validation du propriétaire. Ne jamais activer le trading, un bridge, un mint ou un paiement pour tester le design.
