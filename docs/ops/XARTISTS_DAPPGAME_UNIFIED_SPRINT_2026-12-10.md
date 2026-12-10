# xArtists Unified — integration sprint

Owner direction: one public xArtists dAppGame, ART HUNTER as spatial engine, existing classic access preserved.

## Integration contract
Use apps/frontend/src/experience/modules.ts as canonical route registry; retain all canonical routes and aliases. Reuse Shell, SpatialModule and spatialEngine rather than creating a parallel application. Maintain one identity and wallet context; game progress must not authorize financial actions.

## Work order
- [ ] Compare #727, #724 and #717 against current main; port compatible changes without overwriting newer fixes.
- [ ] Verify all five module groups and deep links, including no-wallet and classic fallback.
- [ ] Validate shared navigation, persistent game state, mobile HUD, WebGL recovery, keyboard access and physical Android/iOS.
- [ ] Review #726, #725, #640, #704 and other compatible service changes; preserve paper-only and custody gates.
- [ ] Integrate #706 only after exact-head CI and review; no unapproved DAILY editions or social submissions.
- [ ] Run full exact-head CI, independent review, public hosting identification, deployment smoke and rollback plan before release.

## Release constraints
No force merge, protection bypass, spend, mint, signing, blockchain transaction or live financial activation. No claim of independent review or publication without evidence. RWA #430 remains gated by storage migration and legal/security review.

## Initial evidence
Main already contains the spatial module registry and spatial shell. Earlier checks reported #727 14 successful workflows and #706 7, but both non-mergeable at that time; #711 had action-required workflows. Recheck against current heads before relying on them. Vercel team query returned no projects; identify actual production host.

This document is a plan, not an implementation or release attestation.
