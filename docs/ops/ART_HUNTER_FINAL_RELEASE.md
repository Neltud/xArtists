# ART HUNTER / xArtists — final release checklist
Review: 2026-12-09. Status: NO-GO for commerce and real trading. This is a working release checklist, not a certificate.

## Product rule
One city, one location per module, one primary action per screen. Help collapsed by default; keep accessible classic routes, keyboard, reduced motion and compatible museum rendering. No purchase, signature or permission on entry to a building. User identity and permissions must remain those of the native services.

## Evidence
Public build-info read on 9 December: 0.141.0, SHA f7bbc392a0ca6eec6352f3a03a91fb76b95a985b, built 2026-12-09T05:38:23.583Z, 143 routes, lia_live_trading=false. Game HTML accessible; this does not prove rendered pixels. Access API /health returned HTTP 503 on this check. Earlier 200 observations are historical only.
- PR 727: previous head e67e7dfe had 7/12 green including browser game and strict TypeScript; five failures. Artifact fixtures missing both new market files caused two test failures repeated across workflows. Fixed in e179604, rerun exact head required.
- PR 726: checked head 6aebc0b had 26/28 green, failed shared-image role integration (HTTP 404) and responsive no-wallet assertions. Do not bypass these checks.

## Finalization by district
| District | Existing capability / review scope | Remaining acceptance |
|---|---|---|
| Art | Museum, gallery, market, editions, tours, events | Artwork visibility Android; loading/fallback; provenance and owner-signed listing; actual catalogue; tour data verification |
| Creator | Studio, NFT Factory, gallery builder, rights, academy, twins, media | Backend availability, private upload/rights, GLB quality, consent, mint micro-proof; no fake campaigns |
| Intelligence | xOrus, agents, lab, simulations, command | Evidence provenance/licences, freshness, private account isolation, reliable backend, observed vs simulated separation |
| Finance | Market reference screens, DAO, staking, liquidity, Hatom, TRO | Quote verification, no automatic orders, review real protocol routes; no executable quote implied by charts; TRO price unavailable if source returns zero |
| Civic | Wallet, account, portfolio, payments, history, legal | Authenticated account and wallet proof, safe payment gates, real status and privacy |
| Shared game | 45 procedural interiors, 5 districts, compact controls, 11 market panels in PR 727 | Native object interactions, persistent city across services, custom art direction per location, higher-quality models, character/animation, physical Android test and performance profiling |

## Release sequence
1. Exact-head green CI for each PR (including full release tests, local UX, browser game and build artifact verification). Fix failures, not test bypasses.
2. Verify public service status and restore backend through the existing authorized server route. No new paid hosting without approval. Validate account isolation and database target in disposable sandbox.
3. Review Android 320/390/430 widths, gallery with no movement overlay, touch cancellation, frame navigation, fallback and legal routes. Verify actual market textures, CORS, provider timestamps and expiry; test missing market data.
4. Review deployment and compare build-info SHA, public game label and smoke results after merge. Keep live execution and commercial gates unchanged.
5. Legal approval and separate real-operation proofs before enabling any paid service.

## Legal release register (France / EU)
Existing publisher identity is declared in frontend config. Do not infer private addresses or assume registration, tax status, a regulated provider relationship or a licence. Required owner confirmation: complete professional address, publication director as applicable, contact email/phone, registry status and VAT information as applicable, actual hosting entities with address/phone and backend operators. Public GitHub issues are not a confidential rights-request channel.
- Privacy: inventory all cookies/localStorage, authentication, public APIs, IPs, blockchain data, external embeds, processors, cross-border transfers, retention, lawful bases, data subject rights and private contact. Verify consent before non-exempt trackers; document actual storage and deletion behavior. Do not claim GDPR compliance solely from text.
- Commercial: before activation, validated prices/taxes, order information, delivery, refunds, guarantees, withdrawal/exception rules, mediation, support and payment-provider responsibilities; seller/platform roles and applicable marketplace obligations.
- IP: artworks, GLB, fonts, music, brand, user murals, AI inputs/outputs and data display rights. Do not assert third-party licences or trademark registration without proof.
- Financial: keep LIA in paper mode; no custody, real mandate, execution, personalized regulated advice or claim of guaranteed yield. Assess MiCA scope and authorization before offering a regulated service; a non-custodial label does not settle regulatory classification.

Official references checked 9 Dec 2026:
- https://entreprendre.service-public.gouv.fr/vosdroits/F37351
- https://entreprendre.service-public.gouv.fr/vosdroits/F23455
- https://www.cnil.fr/fr/informer-les-personnes
- https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi
- https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/crypto-actifs-bitcoin-etc/investir-en-crypto-monnaies-quel-professionnel-choisir

No migration, credential change, deployment, transaction, or legal certification is performed by this document.
