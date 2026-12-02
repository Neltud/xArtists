# Recette publique par module — 2 décembre 2026

Périmètre : lecture sans wallet, sans achat, sans transaction. Build effectivement servi : 0.140.0, bb8ad108c27f8885e66131f83d2b91f2fbe7d4a6, 143 routes. Catalogue source : 45 modules canoniques. Une lecture de page ne prouve ni disponibilité durable, ni parcours transactionnel, ni conformité commerciale. Les timeouts de l'outil de sonde ne sont pas assimilés à des HTTP 404. Deux lectures via alias (market et studio) ont réussi après timeout canonique.

| Module | Constat | Suite de recette |
|---|---|---|
| world-rights | Brouillons de licence, ZIP premium fermé | Droits, entitlements et export vérifiés |
| app | Accès navigateur/xPortal/PWA décrit | Installation iOS/Android et pairing réel |
| maison | Hub culturel lisible | Liens et parcours visiteur |
| daily | Aucune édition vérifiée publiée | Première édition originale, sources et droits |
| museum | Timeout sonde ; #639 code 3D fusionné | WebGL mobile, navigation et sauvegarde |
| auction | Consultation, enchères fermées | Lots, escrow, adjudication, paiement et livraison |
| rwa | Erreur publique de préchargement CSS | Correctif CSS de cette PR, test navigateur direct |
| market | Alias lisible ; annonce Shopping #3 affichée à 10 EGLD | Relecture contrat, listing et achat explicites |
| tours | Carte Leaflet en repli avec erreur length | Correctif options de tuiles + échappement, test des 3 fonds |
| analytics | Timeout | Relecture et données fraîches |
| editions | Timeout | Catalogue et droits réels |
| venues | Timeout | Provenance, disponibilité et accès |
| studio | Alias lisible ; upload désactivé | Déploiement Neon code-only, Filebase et canary |
| gallery-builder | Timeout | Export galerie et relecture hors ligne |
| nft-factory | Timeout ; #676 export 100/10 000 préparé | Recette archive, publication, mint et journal |
| twin | Timeout | GLB et déclaration de limites |
| academy | Timeout | Accès et contenu |
| ads | Timeout | Parcours devis sans paiement implicite |
| lia (xOrus) | Cotations affichées ; rapport archive | PR #700, historique, provenance et licences |
| agents | Cotations et rôles visibles | Rapports réels, droits par rôle |
| command | Indicateurs paper | Supprimer confusion réel/paper |
| lightning | Documentation seule | Vérifier éventuel adaptateur séparé |
| lab | Rapport archive | Utiliser rapport récent sans fuite de données |
| simulation | Exercice fictif explicitement étiqueté | Rejouer scénario sans wallet |
| entities | Carte des modules, pas preuve de service | Liens et état courant |
| trading | Signaux simulés | Ne pas ouvrir sans preuve de risque et signature |
| tro | MultiversX identifié ; vente/bridge fermés | Vérifier token et disponibilité réelle |
| tro-crosschain | Solana non attestée | Vérifier mint et pont séparément |
| staking | Timeout | Contrat, codehash, états et signature |
| liquidity | Pools externes affichés, TRO à zéro arrondi | Vérifier unités, profondeur et valeurs manquantes |
| hatom | API indisponible, HF non mesuré | Ne pas confondre absence de mesure et zéro |
| burnify | Timeout | Route et capacités de contrat |
| dao | Vote fermé ; pas de proposition vérifiée | Règles, trésorerie et vote vérifiés |
| sale | Timeout | Vérifier produit, prix et état réel |
| tip | Adresses publiques, contenu répété | Dédupliquer, confirmer destination avant signature |
| wallet | Page sans session, soldes absents | xPortal réel et séparation Solana |
| portfolio | Page wallet visible | Vérifier actifs du titulaire après connexion |
| packs | Salles verrouillées sans pack | Preuve de détention/entitlements |
| account | Email/OTP fermé | Sandbox #624, isolation, reprise, livraison mail |
| identity | Inscription on-chain non ouverte | Registre et preuves authentiques |
| payments | Historique d'intents locaux paper | Réconciliation PSP et état serveur |
| history | Anciennes lignes LIA visibles | Vérifier chaque hash, dates et provenance |
| status | Timeout | Recette tableau de statut |
| legal | Mentions visibles | Revue juridique et contact réellement recevable |
| guide | Parcours public ; discours plus restrictif que vente historique | Aligner les capacités sans promesse non attestée |

32 modules ont fourni du contenu sur au moins une des lectures (dont RWA avec erreur explicite et Tours en repli). 13 restent non vérifiés par la sonde publique. Aucun test de compte connecté n'a été exécuté.

## Preuves indépendantes

- [Build public](https://xartists.art/build-info.json) : SHA ci-dessus, construit le 2 décembre à 18:08:20 UTC.
- [Achat BlackArtPass](https://api.multiversx.com/transactions/e87a51092a673e5207c254a200ddc2f407b0c5130c6759bdae158d6870ac7268) : status success, buyNft, 0,25 EGLD, transfert ASFT-a6273a-01. Ne prouve pas une nouvelle mise en vente aujourd'hui.
- [Filebase reconciliation](https://github.com/Neltud/xArtists/actions/runs/46583833101) : workflow réussi ; logs du 1er décembre 05:33:44 UTC, octets synthétiques vérifiés, pas de nouvel upload. Rétention et quota non attestés.
- [Studio health](https://br-sparkling-breeze-bh8gp2jl-studio.compute.c-10.eu-central-1.aws.neon.tech/health) : source 16176552f5c9d7b275d3139c535f9ff83f6d8e6b ; upload et commerce false. Neon : déploiement actif 2, aucune variable FILEBASE_IPFS_TOKEN recensée (noms des variables uniquement).
- [Studio config](https://br-sparkling-breeze-bh8gp2jl-studio.compute.c-10.eu-central-1.aws.neon.tech/v1/studio/media/config) : provider disabled, 2 MiB image, modèle désactivé.
- [Hub xOrus](https://br-steep-sun-bab7l93p-xorushub.compute.c-8.eu-central-1.aws.neon.tech/v1/xorus/network-status) : reçu 19:45 UTC, MultiversX 43213791, Solana 476690674, sandbox/read-only.
- [PR #700](https://github.com/Neltud/xArtists/pull/700) : dernière CI observée neuf réussites et deux en cours. Ne pas annoncer publication avant SHA public.
- Offres : abonnements Stripe fermés, devis exposition sur demande. api.xartists.art : sonde antérieure non concluante.

## Priorités de release

1. Fusionner #700 et ce correctif après tests ; confirmer SHA Pages exact et routes RWA/Tours sur navigateur.
2. Studio : lancer le workflow protégé existant en mode update, expected_deployment_id=2 après relecture de l'état Neon. Aucun secret ajouté au dépôt. Token Filebase distinct de GitHub, quota/retention à vérifier avant ouverture upload.
3. Recette wallet et listing Mainnet avec le propriétaire ; aucune signature automatique.
4. Mettre à jour comptes/PSP, historique et analyse persistante ; ne pas réactiver Render par défaut. Conserver les gates de lancement par capacité.
