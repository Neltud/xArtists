# Réconciliation #754 × #755 — ART HUNTER

**Base :** HEAD #755 (portes animées + entrée directe)
**Apport #754 :** carnet progressif, collisions, tactile, scène non masquée

## Correctif critique (géométrie CI)

Fichier : `apps/frontend/tests/culture-city.test.mjs`

1. Import depuis `city-map.mjs` — ajouter `entranceDoorNear`, `entranceDoorStep`, `crossedEntrance`
2. Chaque `ctx` de `new Function` (scenery) — injecter ces symboles + `entranceDoorOpening`
3. Test de régression : 8 familles de portes, proximité, franchissement direct sans portail, invariant 48

## Règles produit

- Entrée = `crossedEntrance` (pas de portail obligatoire)
- Carnet = services des lieux visités ; terminal in-game
- Scène 3D toujours visible (carnet ne cache pas le canvas)
- xOrus same-origin fail-closed ; aucun flag financier

## Checklist

- [ ] Suite frontend verte
- [ ] Chromium 48 seuils + dialogue + labo
- [ ] Tactile focus/restauration
- [ ] 48 buildings / 48 programs
- [ ] Pas de changement Paybox
