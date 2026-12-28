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

## Implementation boundary
The new pure preflight module in access-api and nine node tests cover candidate
evaluation and arithmetic. It does NOT authenticate evidence, persist records,
make any provider call, charge, place an order or enable catalog sales. Always
returns dispatchAllowed=false. The stable request key is not a deployed
idempotency guarantee. Server integration must source evidence from trusted
stores, not client JSON; quote details must be immutable and approval bound
to the exact quote snapshot.
Next: reconcile existing Dot proposals and contacts before creating more.
Approve supplier accounts/credentials and data processing terms, connect read-only
quote adapter; persist RFQs/sample QC and consent; integrate checkout and inventory
only after end-to-end sandbox and legal review. Confirm tax/returns, product
safety, branding and fulfillment contract for each market. No purchase yet.

Reference sites (commercial pricing and availability must be confirmed per SKU):
- https://www.printful.com/
- https://developers.printful.com/docs/
- https://www.tpop.com/
- https://www.gelato.com/
- https://www.economie.gouv.fr/dgccrf
