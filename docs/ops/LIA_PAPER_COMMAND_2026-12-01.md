# LIA — parser de commande papier (1 décembre 2026)

Module : `packages/lia-intent/src/commandPaper.mjs`.  
Tests : `packages/lia-intent/test/commandPaper.test.mjs`.  
CI : `.github/workflows/lia-paper-command-ci.yml`.

## Contrat

- Français et anglais. Espaces, NBSP (`U+00A0`) et espaces fines (`U+202F`) sont normalisés.
- Décimales par virgule ou point. Un groupe de trois chiffres isolé (`4,501` ou `4.501`) est ambigu et refuse le plan.
- Plafonds **indépendants** : 5,00 USD et 5,00 EUR. Aucune conversion. EGLD, ou toute devise sans plafond explicite, est un veto `currency_cap_undefined`.
- Veto prioritaire : vidage / retrait total, demande de signature ou de broadcast.
- Lecture (`solde`, `balance`, `statut`) = `OBSERVE`. Le reste non reconnu = `ABSTAIN`.
- `executionAuthorized`, `signatureRequested`, `paymentSubmitted` et `broadcastAuthorized` sont figés à `false`.

## Hors périmètre

Pas de page publique. Pas de branchement au checkout, au mint, à xPortal ni au hub xOrus. Pas de quote de marché. Un plan sous plafond n'est pas un ordre.

La réintroduction d'une console publique reste interdite tant que ce parser n'est pas celui servi par le bundle, et tant que les gates [#428](https://github.com/Neltud/xArtists/issues/428) et commerce ne sont pas prouvés séparément. Ce document ne lève aucun des deux.
