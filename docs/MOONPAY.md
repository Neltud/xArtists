---
hidden: true
noIndex: true
---

# MoonPay — on-ramp EGLD et CLI des agents

## Deux intégrations distinctes

- DApp : achat EGLD sur MultiversX via le checkout MoonPay signé, vers le wallet du client. Ce n'est pas le paiement d'une prestation NFT.
- Agents : MoonPay CLI (`mp`) / MCP, sur un poste ou serveur dédié. Ne pas supposer que le support EGLD du checkout implique le support de MultiversX par le wallet CLI.

## DApp : configuration

Frontend (build Pages) :

```dotenv
VITE_MOONPAY_API_KEY=pk_test_…
VITE_ACCESS_API_BASE=https://api.example.com
```

Access API (serveur uniquement) :

```dotenv
MOONPAY_PUBLIC_KEY=pk_test_…
MOONPAY_SECRET_KEY=sk_test_…
MOONPAY_RETURN_URL=https://xartists.art/
```

Les clés publiques frontend/backend doivent correspondre et le mode test/live doit être identique. Ne jamais placer la clé secrète dans Vite, dans Git, ou dans un prompt. Autoriser le domaine de production chez MoonPay et dans la configuration CORS de l'API.

`POST /moonpay/sign` reçoit `{"url":"https://buy-sandbox.moonpay.com/?..."}`. Le frontend attend le champ `url` contenant l'URL intégrale avec signature HMAC-SHA256 ajoutée à la fin. Aucun repli non signé. Voir [Access API](../services/access-api/README.md).

## CLI sur OVH / poste dédié

Utiliser un compte non-root et un préfixe npm accessible en écriture. Depuis la racine du dépôt :

```bash
bash scripts/moonpay-cli.sh --registry
# Examiner la version, les engines et l'intégrité retournés par npm.
# Remplacer X.Y.Z par la version exacte vérifiée.
bash scripts/moonpay-cli.sh --install X.Y.Z
bash scripts/moonpay-cli.sh --check
```

Le script ne connecte aucun compte, ne crée aucun wallet et ne lance aucune transaction. Un échec DNS ou npm bloque l'installation ; ne pas substituer un registre inconnu. Ne pas appeler `mp login` depuis une CI. La connexion personnelle se fait sur un poste de confiance en suivant la documentation officielle.

MCP local, uniquement dans un client isolé et supervisé :

```json
{
  "mcpServers": {
    "moonpay": {
      "command": "mp",
      "args": ["mcp"]
    }
  }
}
```

Cette configuration brute expose les outils financiers de la CLI : ce n'est pas une configuration de production xOrus. Avant de raccorder un agent autonome, imposer une passerelle avec allowlist de lecture seule et refus par défaut ; ne pas exposer les outils de signature, export de clés, achat, swap, bridge ou transfert. Ne pas importer le wallet principal xPortal dans cette CLI. Aucune opération financière sans décision et confirmation explicites du titulaire. La présente PR n'installe ni cette passerelle ni un compte MoonPay.

## Validation avant production

1. Vérifier la disponibilité EGLD et les pays/modes de paiement chez le prestataire.
2. Configurer les clés sandbox et l'URL de retour autorisée.
3. Vérifier les réponses de l'API et le parcours /wallet sans fonds réels.
4. Confirmer les frais, le destinataire et la livraison avant de considérer un achat comme réussi ; le retour navigateur ne prouve pas le règlement.
5. Activer les clés live uniquement après validation marchande et recette.
6. Pour les agents, vérifier les chaînes supportées par la version CLI installée avant tout raccordement.

MoonPay ne remplace ni xPortal, ni les smart contracts MultiversX, ni Stripe/PayBox pour les prestations en fiat.

Sources officielles :
- https://support.moonpay.com/en/articles/586583-moonpay-cli-for-ai-agents
- https://support.moonpay.com/en/articles/592667-connect-moonpay-to-any-mcp-compatible-ai
- https://www.moonpay.com/buy/egld
- https://www.amf-france.org/en/warnings/white-lists/daspcasp/moonpay-europe-bv
