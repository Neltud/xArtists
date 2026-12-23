# DAILY distribution — reviewed release only

Keep editorial artwork independent from Studio wallet upload, mint and paid storage. Proposed first-party storage: `apps/frontend/public/data/daily/artworks/YYYY-MM-DD.jpg`, deployed through the existing reviewed Pages pipeline. The original PNG and its SHA-256 should be retained separately; the reviewed JPEG derivative has its own SHA-256. Do not commit any unapproved media to the public tree.

1. Collect primary facts with exact publication and collection timestamps and item-specific commercial rights evidence. Record independent groups and mirror lineage. Exclude unknown rights and unresolved contradictions.
2. Obtain independent editorial review, artwork rights attestation and approval of the exact media digest. Artistic approval alone does not establish documentary rights.
3. Re-read main, check the date and open PRs, and prepare one editorial PR per date including the approved JPEG and archive entry. The absolute image URL must be https://xartists.art/data/daily/artworks/YYYY-MM-DD.jpg. Use the existing publish-daily importer; never replace existing editions. The archive validator checks structure, not truth. Keep normal required CI and human review.
4. After merge and actual Pages deployment, verify the live route /explore/daily and the exact edition in the public archive. Run from apps/frontend:
   `node scripts/prepare-daily-social.mjs YYYY-MM-DD REVIEWED_JPEG_SHA256`
   The command makes only bounded GETs to the fixed first-party URLs, validates the public archive, checks the JPEG byte digest and generates a draft-only handoff. No token, publication or write is performed.
5. The operator checks approval evidence, connected authorized accounts, planner duplicates (including previous published posts), image rendering, caption, and explicit scheduling authorization. Use one publication per date/network; record provider IDs and verify actual published state. Do not retry an ambiguous submission without reconciliation.
6. If any step fails, ABSTAIN on distribution, report the exact blocker. No automatic catch-up using false publication times. Historical artistic concepts may be kept privately, not admitted as current news.

The first-party media path is a proposal pending review and deployment. It does not imply an IPFS pin, guaranteed retention, platform quota or independently verified rights. No financial or blockchain action is authorized by this workflow.

## Catalogue des concepts du 1 au 23 décembre 2026

Le carnet artistique est une collection distincte publiable en tant que concepts, à partir des titres et intentions du journal quotidien xArtists DAILY. Il ne contient pas les données documentaires dont les droits/horodatages sont non vérifiés, ni image prétendument finale, prix, CID, mint ou statut NFT. Les cartes ont une date de conception (pas une date de publication éditoriale). Les visuels des cartels typographiques ne sont pas des œuvres finales. L'archive `editions.json` et le script de préflight social restent inchangés : une carte de concept n'est jamais admissible à leur place.
