# ARTX — registre interne de contributions, pilote

Statut : code interne non raccordé aux routes HTTP ; migration non appliquée. Aucun dossier réel ni récompense créée.

- Réutilise la vérification Neon Auth existante et le mapping vers un compte xArtists actif ; aucune création automatique de compte.
- Dépôt : catégorie culturelle autorisée, empreinte SHA-256 du dossier, empreinte des droits. Identité issue du compte vérifié et non de la requête.
- Unicité de l'empreinte en base, lecture privée des 100 dernières contributions, état initial pending.
- Revue : autorisation opérateur fournie par le serveur (refus par défaut), réviseur différent du déposant, décision unique et empreinte de la justification. Une revue positive ne confère jamais de récompense.
- Les documents, noms, emails et données personnelles ne sont pas stockés dans le registre ; conserver les preuves dans un dépôt privé autorisé. Une empreinte seule ne prouve ni provenance ni originalité, ni ne détecte les doublons de fichiers modifiés.
- L'appelant doit ajouter validation HTTP stricte, protection d'origine, quotas, journal de revue, stockage privé des preuves et politique de conservation avant exposition. Prévoir une procédure de contestation et de correction contrôlée.
- Exécuter la migration et tester les conflits concurrents, droits PostgreSQL et séparation des comptes sur une base jetable approuvée, pas en production.
- Aucun champ de montant, aucun solde, aucune action de signature, aucune intégration casino. Budget et émission font l'objet de décisions distinctes.
