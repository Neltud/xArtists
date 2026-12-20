# xArtists — rapprochement des abonnements Stripe avec un compte (SANDBOX)

**13 novembre 2026 · préproduction uniquement, sans Checkout live ni livraison premium.**

## Livrables exacts

- `services/access-api/src/stripeBillingReconcile.mjs` : valide une signature Stripe **test**, une liaison compte/client/souscription/Price **provisionnée côté PostgreSQL**, la facture mensuelle EUR et ses dates. Une écriture transactionnelle stocke le reçu SHA-256 et le statut d'abonnement ; un événement dupliqué ne modifie rien.
- `services/access-api/migrations/20261113_xa_stripe_billing_reconcile_sandbox.sql` : migration **additive** sur la base contenant déjà `xa_user_accounts` et `xa_fiat_subscriptions`. Une table de liaison limite la tarification test aux trois objectifs 379/579/979 centimes EUR/mois. Une table de reçus immuables garde les identifiants d'événements et hash des octets, jamais le JSON des factures ou les données privées.
- `services/access-api/tests/stripeBillingReconcilePostgres.test.mjs` : vraies transactions PostgreSQL 16 sur base jetable, avec webhooks **entièrement synthétiques**, HMAC fixture locale, replay, mauvaise signature, mauvais Price, refus si période de service absente, facture échouée, livraison hors ordre et annulation terminale.
- `.github/workflows/stripe-billing-sandbox-ledger-ci.yml` : exécute la suite sur un conteneur `postgres:16` éphémère. Aucun appel à Stripe et aucun secret/projet Neon/Render.

## Limites explicites du périmètre

**Cette PR ne possède aucune route HTTP de paiement ni de webhook et ne traite aucune transaction réelle.** Même avec `enabled:true`, le réconciliateur vérifie que le DSN pointe explicitement vers un hôte **local** (`127.0.0.1` / `localhost`), puis demande à PostgreSQL son `current_database()` et refuse toute écriture si le nom n'est pas exactement `xartists_billing_probe` ; une connexion à Neon/Render, même avec une base portant ce nom, est refusée. Le service est désactivé par défaut : l'appelant doit passer explicitement `enabled: true` dans son propre **processus de test**, avec pool vers base jetable. Aucune configuration d'environnement de Render n'est ajoutée.

**Aucune création de client, aucun compte email OTP réel, aucun tarif Stripe récurrent, aucun Checkout ou prélèvement, aucune émission de droits, aucun rapport privé vendu, aucun NFT ou wallet et aucun trade.** Le service ne touche pas aux tables `xa_xorus_grants`, `xa_xorus_private_reports`, `mint_jobs` ni `paybox_orders`. Un statut `active` dans ce **registre de test** n'est pas un droit d'accès.

La table `xa_stripe_billing_bindings` doit être provisionnée plus tard par un service d'onboarding séparé et certifié, **jamais depuis une adresse email, un jeton de navigateur ou des métadonnées Stripe non corroborées**. Le code rejette les abonnements non liés à un compte existant et non désactivé.

**Annulations et mauvais paiement :** un événement signé `customer.subscription.deleted` rend le statut `canceled` terminal même si l'événement est arrivé en retard. Une facture signée `invoice.payment_failed` fait passer au statut `past_due`. Un événement `customer.subscription.updated` affichant seulement `active` ne crée aucun accès ni statut payé.

**Mise à jour du 13/11/2026 — #569 :** le rapprochement local **test-only** de `charge.refunded` et `charge.dispute.created` est maintenant ajouté par un module de liaison immuable PaymentIntent ↔ facture ↔ abonnement et par des reçus d'incidents. Un remboursement partiel et un litige entraînent un blocage terminal du registre test ; un événement tardif ne réactive pas l'abonnement. Voir [`XORUS_STRIPE_REFUND_DISPUTE_FAILCLOSED_2026-11-13.md`](./XORUS_STRIPE_REFUND_DISPUTE_FAILCLOSED_2026-11-13.md). **Le webhook HTTP réel, les contrôles Stripe API, les accès xOrus et leur révocation restent non développés et non certifiés : aucun usage commercial de ce module n'est autorisé.**

## Ordre de mise en service des abonnements réels

1. Identifier le `DATABASE_URL` réellement raccordé à l'API Render, sauvegarder et vérifier une restauration ; ne pas appliquer ces migrations sur une base inconnue.
2. Authentifier les comptes email OTP réels et obtenir l'identifiant interne du compte depuis la vérification JWT serveur.
3. Définir les prestations par niveau, les CGV, la TVA et l'annulation. Créer des produits/prix Stripe **en mode test** ; vérifier que le Price fait correspondre univoquement compte, plan et montant.
4. Ajouter le provisionnement serveur atomique de la liaison account/customer/subscription/Price, avec anti-double rattachement et contrôle de propriété.
5. Exposer un webhook signé **en mode test uniquement**, rejeter 4xx/5xx de façon cohérente, traiter `invoice.paid`, échecs, résiliations, remboursements, litiges et événements arrivant hors ordre.
6. Relier une souscription payée/valide et non remboursée aux droits xOrus sous quota atomique **seulement lorsque les licences des sources et le rapport dérivé privé sont certifiés**.
7. Réaliser un E2E réel en **test mode** : compte email → prix Stripe récurrent test → Checkout test → événement signé → ledger → rapport privé → résiliation/refund → accès révoqué. Vérifier l'isolation intercomptes et le rollback.
8. Seulement après autorisation commerciale explicite, ouvrir progressivement `livemode` et mettre en place une surveillance temps réel.

## Verdict

- SQL/PostgreSQL local, signature synthétique et contrôle de replay : **testable / indépendant de la production**.
- Paiement et abonnement xArtists facturables : **NO-GO**.
- Licence Binance/Artprice/CoinGecko et données indépendamment vérifiées : **NON ATTESTÉES**.
- xOrus : **paper, ABSTAIN, aucun droit premium créé**.

Issue de suivi : [#548](https://github.com/Neltud/xArtists/issues/548), [#465](https://github.com/Neltud/xArtists/issues/465).

## Pilote Pulse (20 décembre, test uniquement)

Périmètre du scénario : Pulse seul (analyse marchés), 379 centimes EUR par mois et aucun NFT. Les 3,79 € sont un paramètre de test, pas une offre ouverte. Le test PostgreSQL relie un reçu synthétique rapproché au lecteur privé via un adaptateur local au test : pas de droit sans facture payée, prix incomplet refusé, comptes et offres isolés, accès coupé après remboursement. L'adaptateur n'est pas chargé par l'API et n'écrit aucun droit de production.

- Stripe : le prochain jalon est un Checkout récurrent dans un compte sandbox vérifié et un webhook de test qui alimente réellement le droit. La preuve locale ne remplace ni Checkout ni la livraison commerciale.
- Paybox/Verifone : évaluer en tant que second prestataire d'abonnement EUR, sur un contrat récurrent et un environnement de test vérifiés. Son intégration carte existante ne doit pas servir de repli automatique pour Pulse. Les preuves attendues incluent renouvellement, annulation et remboursement.
- MoonPay : évaluer séparément pour l'achat d'EGLD et la livraison au portefeuille. L'achat de crypto n'est pas un abonnement Pulse ; aucun droit privé ne doit en découler. Le parcours d'achat EGLD de xArtists exige sa propre preuve de règlement et de rattachement au compte.
