# Vérification publique d'une collection NFT Factory

Le CAR et son manifeste sont des livrables locaux, pas une preuve de pinning. Conserver le manifeste original de la Factory et son CID racine. Après un import CAR et un pin récursif autorisés sur le Kubo persistant de l'opérateur, exécuter depuis **un réseau indépendant du serveur**, sans jeton ni cookies :

```sh
cd apps/frontend
npm ci
node scripts/verify-public-collection.mjs --manifest /chemin/collection.json --gateway https://VOTRE-PASSERELLE --concurrency 4 > preuve.json
```

Utiliser une origine HTTPS effectivement publique, autorisée par l'opérateur, compatible avec `/ipfs/CID?format=raw` pour la racine DAG-CBOR et `/ipfs/CID` pour les fichiers UnixFS. Les redirections sont refusées. Ce script ne transmet ni identifiant wallet ni contenu local; ses GET demandent les CID du manifeste. Un lot de 10 000 éditions nécessite jusqu'à 20 001 lectures et la bande passante correspondante. Adapter la concurrence (1–8) aux limites du service et aux coûts éventuels; ne pas lancer un lot non autorisé sur une passerelle tierce.

Le contrôle compare la racine à son CID, les liens ordonnés du DAG, les SHA-256, tailles, références des métadonnées et les CID UnixFS recalculés. Un échec entraîne un code de sortie non nul. Il ne modifie pas le manifeste ni l'IPFS, ne publie rien et ne signe aucune transaction. Le résultat `public_read_verified` atteste seulement des lectures réussies à l'instant indiqué, via l'origine choisie. Une preuve locale ou une passerelle privée ne constitue pas une preuve de disponibilité publique. `persistence_verified` et `mint_verified` restent faux.

Avant ouverture commerciale : vérifier la persistance du volume après redémarrage, la sauvegarde et restauration sur un autre hôte, la politique de conservation et réplication, le quota, puis renouveler le contrôle de lecture public. Ne jamais exposer le RPC Kubo 5001. Le pilote Neon et les gates de paiement/mint ne sont pas modifiés ici. La signature xPortal reste à l'artiste; une lecture réussie ne dispense pas de la vérification des rôles et des frais réseau.
