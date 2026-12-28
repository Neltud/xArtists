# xArtists — branded merchandise pilot
Status: offline candidate only; NO-GO for real orders and checkout.
This is separate from original-art consignment / physical collectible auctions,
whose existing scope deliberately excludes dropshipping and POD.

## Pilot and shared systems
Use the existing studio artwork dossier, marketplace catalog, payment ledger,
operator roles and job queue rather than creating duplicate commerce systems.
Expose a merchandising desk inside the existing game shop/studio when the
underlying commerce gates pass. Do not add a paid integration platform.

* POD: Printful first candidate (printed/embroidered apparel, white-label
  fulfillment, direct API); Gelato and TPOP are comparison candidates.
* Wholesale: direct email/RFQ, confirm MOQ, branding technique, packaging,
  direct delivery availability and sample costs; never assume a wholesale
  distributor can ship single units under our brand.
* Keep artwork private until rights and provider transfer permission are documented.
  Version artwork by SHA-256; record exact variant/placement/thread colors and
  packaging. Use an approved physical sample before enabling its matching SKU.

## Agent workflow (planned)
1. Sourcing: collect written quotes or authenticated API offer and validity;
   verify variant, stock, decoration, unit/bulk MOQ, destination, delivery
   range (production + transport), shipping, packaging and nonrecoverable tax.
2. Finance: calculate ex-tax revenue minus all supplier costs, payment fees,
   returns reserve, acquisition, royalties and allocated overhead; no unknown
   cost is silently treated as zero. Treat figures as estimated contribution,
   not corporate after-tax profit. Example only: 29.90 EUR gross, 24.92 EUR
   ex-tax (illustrative 20% VAT), 17.50 EUR total cost, 7.42 EUR or 29.77%.
   Target 25% initially, adjustable by operator, not a promise.
3. Samples: generate costed candidates; explicit operator authorization with
   quote, exact design/variant, quantity, destination and cap required before
   any purchase. QC includes print placement, embroidery stitches, fabric,
   dimensions, wash durability, label/packaging and delivery performance.
4. Production: approved sample matching supplier/variant/design, verified paid
   order, confirmed offer and arrival dates, cap and margin threshold, operator
   approval. Future persistent unique order key + transactional outbox prevent
   duplicate dispatch and reconcile ambiguous supplier responses before retry.
5. Delivery: track provider events and reconcile invoice/tracking against source;
   exceptions routed to operator/customer support. No silent supplier fallback,
   tax or date changes. Seller retains responsibility for consumer delivery.

## Sprint 2 — supplier desk, no outbound calls
- `prepareMerchRfq` drafts a structured request for samples or customer fulfillment:
  exact product/material, base color, print, embroidery, woven label or sewn
  patch, placement, dimensions, colors and neutral/branded packaging. The draft
  does not send anything, transmit artwork or expose private customer details.
  Country alone is insufficient for a final carrier quote: authorized destination
  details are resolved separately by the future adapter and bound by reference.
- `compareMerchOffers` compares replies recorded by an operator or future authenticated
  adapter, not invented prices. It checks matching production and destination
  fingerprints, provenance, validity, availability, direct delivery, cost and
  arrival window. Ranking maximizes contribution on customer orders and minimizes
  landed cost for samples, with arrival date as tie-breaker. Missing approval or
  payment remains explicitly pending even for a sourcing-eligible offer.
  Conflicting snapshots under the same supplier/quote ID cannot be preferred.
- Quote v2 fingerprints cover amount components, total debit, source evidence,
  exact specs, destination, delivery and validity. Any change requires a new
  approval. QC must match the exact production specification. Money thresholds
  now compare the actual supplier cash debit (including recoverable VAT when
  charged) against the cap, not merely the accounting cost. Economic margin
  still excludes recoverable VAT. No hash authenticates the supplier by itself.
- Input scope: canonical EUR integer cents; sourceKind is supplier_api or
  written_supplier_reply; sourceEvidenceSha256 identifies a privately retained,
  operator-attested reply. An LLM's interpretation is not verified evidence.
  No real quotes, provider contacts, payments, stock reservations or orders
  are created by these modules. All send/dispatch flags remain false.

## Sprint 3 — Printful adapter, showroom and logistics task planner
- Public catalog adapter: Printful v1 GET products/variant/{id}; fixed HTTPS
  origin, no redirects, bounded response size and timeout, source fingerprint,
  provider currency preserved. A catalog price, stock flag or technique is an
  observation, not a quote or confirmed availability. Reference public variant
  4018 (Black/L) was inspected via web; no production credential was used.
- Authenticated shipping estimate: fixed POST shipping/rates, operator gate
  and server token; FR country only, no address or artwork sent. Dates and rate
  are partial estimates, no confirmed arrival or final quote. This endpoint
  remains uncalled with real credentials. Do not poll it as a catalog feed.
- Contact reconciliation: private canonical partner id and dated evidence,
  shared with Dot; wait after outreach, draft follow-up only after configurable
  interval, inspect replies and compare offers. Never log email threads or
  personal information in public Git and never send a duplicate automatically.
  Default seven-day waiting period is a proposed operator setting.
- DAppGame: reuse the existing GH-03 Salon des étoffes in Galerie des Horizons;
  six concept SKUs and stylized merchandise props inside the existing rack,
  accessible to a walking player via its original desk dossier. No new building,
  checkout, design-right claim or live inventory. Four proposed TTC targets;
  bags and notebooks unpriced. No auto route or rendered browser validation yet.
- Logistics: pure next-action planner, authenticated evidence required from future
  private store. Reconcile stage progression, duplicate/conflicting events,
  delivery deadline and costed verified invoices with closed finance ledger.
  For actual reconciliation, use realized costs (including incurred return costs
  rather than forecasts) and revenue after refunds excluding VAT; full refund
  yields a loss and undefined percentage. No webhook or persistent order writes.
- Tests: supplier and logistics tests use mocked responses. All local tests
  specific to the three merch sprints pass; no end-to-end live dispatch test.

## Sprint 4 — private operator dashboard, token scope probe and brand masters
- Printful token verification calls official v1 GET /oauth/scopes only. Reject
  unknown/write scopes for shipping estimate; no orders/file access. Run in
  the private server environment after injecting a store-level read-only token:
  `MERCH_PRINTFUL_READ_ONLY=1 node services/access-api/scripts/probe-merch-printful.mjs`.
  PRINTFUL_PRIVATE_TOKEN must be injected by the operator's secret store; never
  paste a token into Git, chat, shell history, URLs, frontend env or a report.
  Live credential test is pending.
- The private operator/Dot reconciliation merges evidence-linked canonical
  partner IDs, picks newer nonregressing records, quarantines discrepancies,
  and proposes next actions without sending emails. An authorized private
  register export is still needed. No private records in Git.
- Local dashboard generator:
  `node services/access-api/scripts/render-merch-dashboard.mjs /private/merch-register.json > /private/merch-dashboard.html`.
  Input schema: xartists_merch_private_import/v1, operatorContacts, dotContacts
  and deliveries. Contacts use partnerId, verified, stage, lastAt,
  evidenceSha256; deliveries use the logistics desk contract. Only explicitly
  verified/accounted order subsets contribute to displayed margin. Never expose
  the private HTML from public hosting; unknown values are not zero.
- Three local original artwork masters based on the existing project-owned
  xartists-dimension.svg: transparent print cross, monochrome cross for supplier
  digitization, and geometric Atelier art edition. Artwork vectors are not
  stitch machine data; supplier must confirm actual file/placement and sample.
  The six concept SKUs map to these assets; artworkApproved remains false.
- The original GH-03 rack receives geometric logo details without moving fixtures.
  The existing public Marketplace page reads the same canonical game catalog
  and links to the showroom; no new module or checkout. Mobile browser tests
  added to the existing responsive workflow. Local 38 targeted Node tests
  passed; local Chromium unavailable (executable missing), browser CI pending.

## Sprint 5 — consolidation, collection and customer support
- Merge main snapshot 9be2fd4 into PR #930 without rewriting history or undoing
  other agents' work. Both mobile locale and merch browser test changes are
  retained. The heritage/joystick PR #931 stays separate.
- Expand the existing catalog to 12 concept SKUs (4 textile, 3 art, 5 accessories).
  Keep original six rack items and add two bounded torso mannequins to GH-03's
  existing plinth; specialize the existing guide role and greeting. The guide
  is stationary; this does not add a new NPC system. Filters on Marketplace
  reuse the canonical collection. New product concepts remain unpriced.
- Explicit classification of all 48 canonical building ids in
  city-merch-module-routes.mjs. Only relevant cultural/design/retail sites
  receive supplier-family hints, with no confirmed partner or sale; other
  modules have support/digital/finance roles and no invented supplier.
  The existing information card adds a qualification hint in French/English,
  leaving the other languages and original fact/source untouched.
- Private support cases reference the exact order and case; reject invalid or
  inconsistent evidence sequences. Return, remake, refund and communication
  remain locked. Open cases or closed cases without subsequent dated finance
  closure suppress the realized contribution on the private dashboard.
- Dot handoff: same repo and same commercial PR, operator imports canonical
  partner IDs + dated verified evidence from private exports. Do not copy
  personal correspondence into Git or repeat existing outreach. Gmail/Drive
  review did not identify a current Dot export. Printful token not configured;
  no live authentication attempted. Keep the read-only CLI and spend gates.
- 43 targeted local tests pass; the refreshed CI (including browser) must
  validate the merge candidate before any publication.

## Implementation boundary
The pure preflight and supplier desk cover candidate evaluation, arithmetic, RFQ drafting,
exact quote binding and supplier comparison. The separate read-only Printful
adapter can retrieve public observations and gated shipping estimates; it does
NOT authenticate operator evidence, persist records, charge, place an order or enable catalog sales. Always
returns dispatchAllowed=false. The stable request key is not a deployed
idempotency guarantee. Server integration must source evidence from trusted
stores, not client JSON; quote details must be immutable and approval bound
to the exact quote snapshot.
Next: reconcile existing Dot proposals and contacts before creating more.
Approve supplier accounts/credentials and data processing terms, connect read-only
quote adapter; persist RFQs/sample QC and consent in the existing operator workflow; integrate checkout and inventory
only after end-to-end sandbox and legal review. Confirm tax/returns, product
safety, branding and fulfillment contract for each market. No purchase yet.

Reference sites (commercial pricing and availability must be confirmed per SKU):
- https://www.printful.com/
- https://developers.printful.com/docs/
- https://www.tpop.com/
- https://www.gelato.com/
- https://www.economie.gouv.fr/dgccrf

