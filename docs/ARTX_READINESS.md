# ARTX — registre de préparation et preuve du plafond

Statut : étude, aucune émission. Les contrôles suivants sont des exigences à vérifier, pas un certificat de sécurité.

## Économie exacte
Le cap de 1 milliard à 18 décimales représente 10^27 unités atomiques. Le prix indicatif de 0,000025 USDC correspond à 25 unités atomiques USDC à 6 décimales. Référence réseau : USDC-c76f1f, à revérifier avant une éventuelle ouverture. La tranche de 100 M représente 2 500 USDC bruts théoriques si totalement vendue. Les montants sont calculés avec BigInt dans le frontend, pas avec un oracle ni un solde fictif.

## Plafond réel et contrôle indépendant
Le plafond d'un ESDT n'est pas garanti par son ticker ni par sa fiche marketing. L'émission unique à supply fixe constitue le modèle étudié. Un auditeur doit établir l'impossibilité d'augmentation non prévue : propriétés de gestion, capacité de modification des propriétés, droits de mint, attribution future de rôles, éventuelle migration et pont. Ne pas confondre rôle de burn et droit de mint. Un bridge doit être examiné séparément pour éviter double comptage. Le contrôle doit être répété sur la preuve finale du réseau cible. Les droits de gestion de trésorerie et de distribution sont distincts des permissions du token.

## Registre bloquant par défaut
| Preuve | État actuel |
|---|---|
| Paramètres de conception et logo officiel | Validés par le demandeur |
| Vote DAO effectif et référence de décision | Manquant |
| Qualification juridique et conditions de l'offre | Manquant |
| Adresse de trésorerie et règles multisignature | Manquant |
| Audit indépendant du plafond et des permissions | Manquant |
| Preuve de validation sur devnet | Manquant |
| Identifiant ARTX sur mainnet et métadonnées vérifiées | Manquant |
| Inventaire des allocations et libérations | Modèle théorique uniquement |
| Séparation casino et actif transférable | Exigence de conception ; audit à produire |
| Autorisation de distribution et contrôles anti-abus | Manquant |

Le simulateur ne peut pas valider ces preuves. Aucun bouton d'achat, d'émission ou de versement n'est ajouté. Aucun événement de casino ne peut constituer une preuve de contribution culturelle.

## Politique de libération
Enveloppe culture et partenaires linéaire à titre d'étude, équipe zéro jusqu'au mois 12 puis linéaire sur 36 mois ; pas de déblocage à la date du cliff. Le budget réel, les bénéficiaires et les conditions sont soumis à une décision distincte. Trésorerie, liquidité et prévente ne bénéficient d'aucune libération automatique. L'échéance initiale n'est pas fixée.

Sources techniques : https://docs.multiversx.com/tokens/fungible-tokens/ ; https://docs.multiversx.com/sdk-and-tools/sdk-js/cookbook/tokens/fetch-token-metadata/ ; https://docs.multiversx.com/sdk-and-tools/sdk-js/cookbook/tokens/fetch-account-token-balances/ .
