# Connecteurs — architecture et état

Registre V3 proposé dans la PR [#705](https://github.com/Neltud/xArtists/pull/705). La section connectors de /health décrit le code et la configuration, sans requête externe et sans attester une disponibilité marchande. Elle n'active aucun service.

| Connecteur | Fonction | État |
| --- | --- | --- |
| MoonPay | On-ramp vers wallet utilisateur | Adaptateur EGLD existant ; comptes et autres actifs à vérifier |
| Paybox System / Verifone | PSP EUR | Adaptateur existant ; IPN signé et stockage durable requis |
| Stripe | PSP services | Sandbox ; production fermée |
| PayBox.sh | Wallet agent | OAuth MCP à connecter ; distinct de Verifone |
| MultiversX / xPortal | NFT, ESDT et signature utilisateur | Intégration existante |
| Solana | Lectures et signature utilisateur | Recette réseau requise |
| EVM | Ethereum, Base et autres réseaux | Adaptateurs à certifier ; Alchemy / Blockscout candidats |
| Bitcoin | Lecture et financement utilisateur | Adaptateur de règlement à réaliser |
| DEX / bridge | Cotations et règlement interchaînes | Routes à vérifier par actif et réseau |
| PostgreSQL / Neon | Commandes, réconciliation et récompenses | Configuration et persistance à vérifier |
| Filebase | Médias et métadonnées IPFS | Adaptateur existant ; preuve de disponibilité requise |
| CoinGecko / CoinMarketCap / Binance | Observations xOrus | Vérifier droits, qualité et fraîcheur ; jamais preuve de règlement |

Les connecteurs GitHub et GitBook servent à la maintenance documentaire et logicielle, non au checkout. Les applications ChatGPT ne sont pas automatiquement installées dans la dApp.

## PayBox.sh / agents

Endpoint officiel : https://api.paybox.sh/mcp ; authentification OAuth obligatoire. Le propriétaire autorise lui-même le client dans PayBox. Créer un client distinct de la trésorerie et de la marketplace. Le module agentConnectorPolicy.mjs fournit une allowlist candidate de lecture uniquement ; il n'est pas encore raccordé à un proxy MCP. Interdire par défaut toute signature, transfert, swap, achat, accès aux secrets et outil non reconnu. L'autorisation du wallet doit également être vérifiée par le futur proxy. Aucun fonds ne doit être envoyé à une adresse historique non revalidée.

## MoonPay

Utiliser le tableau de bord partenaire pour autoriser xartists.art, sélectionner les actifs/réseaux disponibles, vérifier la région et configurer les clés sandbox séparées. Voir https://support.moonpay.com/en/articles/388689-how-to-go-live-with-moonpay-as-a-partner et https://support.moonpay.com/en/articles/694414-managing-your-api-keys-domains-and-webhooks. Le support de balances dans une application externe n'atteste pas l'activation d'un actif dans notre compte marchand. Ne jamais confondre achat de crypto et paiement NFT. Les événements fournisseur doivent être authentifiés et réconciliés avant tout changement d'état.

## Critères d'admission

Identifiant réseau et token canonique, destination du client explicitement choisie, source de cotation vérifiée et datée, frais et expiration, consentement, finalité indépendante, idempotence, séparation sandbox/production, absence de secrets côté frontend. Toute route inconnue est indisponible. Les modules de lecture financière ne déclenchent jamais des transactions.
