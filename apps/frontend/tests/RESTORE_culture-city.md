# Emergency restore for culture-city.test.mjs

**Broken tip commits:** `378f961` / `c849156` replaced the suite with placeholders.

**Known-good SHA:** `af16d972fe8c486559e84432967c4b63b0f22d34`

## Restore (local)

```bash
git fetch origin
git checkout fix/art-hunter-direct-building-entry
git show af16d972:apps/frontend/tests/culture-city.test.mjs > apps/frontend/tests/culture-city.test.mjs
# then apply door ctx injection from artifacts/RECONCILE_754_755_culture-city.test.patch
git add apps/frontend/tests/culture-city.test.mjs
git commit -m 'fix(test): restore culture-city suite + door geometry ctx'
git push
```

Standalone regression still present: `apps/frontend/tests/city-doors-geometry.test.mjs`
