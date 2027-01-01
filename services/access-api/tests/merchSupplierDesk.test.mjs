import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareMerchRfq, compareMerchOffers } from '../src/merchSupplierDesk.mjs';

const now = Date.UTC(2026, 11, 28);
const day = 86_400_000;
const spec = { productName: 'T-shirt xArtists', material: 'cotton', baseColor: 'black',
  technique: 'embroidery', placement: 'left chest', widthMm: 70, heightMm: 45,
  colors: ['white', 'gold'], packaging: 'neutral' };
function setup(kind = 'sample') {
  const request = { id: 'RFQ-001', kind, variant: 'shirt-black-M', country: 'FR',
    quantity: 1, artworkSha256: 'a'.repeat(64), destinationSha256: 'b'.repeat(64),
    latestArrival: now + 10 * day, privateEmail: 'not-for-supplier@example.test',
    artworkUrl: 'https://example.test/secret' };
  const rfq = prepareMerchRfq({ request, spec });
  const quote = { id: 'q1', supplier: 'vendor-a', currency: 'EUR',
    variant: request.variant, artworkSha256: request.artworkSha256,
    productionSpecSha256: rfq.request.productionSpecSha256, destinationSha256: request.destinationSha256,
    quantity: 1, country: 'FR', issuedAt: now - 1000, expiresAt: now + day,
    etaEarliest: now + 2 * day, etaLatest: now + 5 * day,
    availabilityConfirmed: true, directFulfillmentConfirmed: true, supplierCashCents: 1440,
    sourceKind: 'written_supplier_reply', sourceEvidenceSha256: 'd'.repeat(64),
    costs: { product: 500, decoration: 300, branding: 50, shipping: 300, packaging: 50,
      nonrecoverableTaxAndDuty: 0 } };
  const policy = { maxQuoteAgeMs: day, maxSampleCostCents: 2000, maxSampleQuantity: 2,
    maxOrderCostCents: 2000, minimumMarginBps: 2500 };
  return { rfq, request: rfq.request, quotes: [quote], evidence: { rightsApproved: true }, policy, now };
}
test('RFQ exposes precise production details but not private data, and cannot send', () => {
  const { rfq } = setup();
  assert.equal(rfq.supplierDraft.productionSpec.technique, 'embroidery');
  assert.equal(rfq.supplierDraft.questions.length, 6);
  assert.equal(rfq.sendAllowed, false);
  assert.equal(rfq.artworkTransferAllowed, false);
  assert.ok(!JSON.stringify(rfq).includes('example.test'));
  assert.ok(!JSON.stringify(rfq.supplierDraft).includes('b'.repeat(64)));
});
test('spec fingerprint stable for field ordering and changes when embroidery dimensions change', () => {
  const { request } = setup();
  const a = prepareMerchRfq({ request, spec });
  const b = prepareMerchRfq({ request, spec: { ...spec, widthMm: 71 } });
  assert.equal(a.request.productionSpecSha256, request.productionSpecSha256);
  assert.notEqual(a.request.productionSpecSha256, b.request.productionSpecSha256);
  assert.throws(() => prepareMerchRfq({ request, spec: { ...spec, technique: 'unknown' } }));
});
test('cheaper eligible sample is preferred, not automatically selected or dispatched', () => {
  const input = setup();
  const quote = input.quotes[0];
  const cheaper = { ...quote, supplier: 'vendor-b', costs: { ...quote.costs, product: 400 },
    supplierCashCents: 1320 };
  input.quotes.push(cheaper);
  const result = compareMerchOffers(input);
  assert.equal(result.rows[0].supplier, 'vendor-b');
  assert.equal(result.rows[0].sourcingEligible, true);
  assert.ok(result.rows[0].pendingAuthorization.includes('operator_approval_missing'));
  assert.equal(result.rows[0].candidateReady, false);
  assert.equal(result.dispatchAllowed, false);
  assert.equal(result.automaticallySelected, false);
});
test('cheaper but late, altered or source-less offers never win', () => {
  const input = setup();
  const quote = input.quotes[0];
  input.quotes.push({ ...quote, supplier: 'vendor-b', etaLatest: now + 20 * day },
    { ...quote, supplier: 'vendor-c', productionSpecSha256: 'e'.repeat(64) },
    { ...quote, supplier: 'vendor-d', sourceEvidenceSha256: undefined });
  const result = compareMerchOffers(input);
  assert.equal(result.rows[0].supplier, 'vendor-a');
  assert.equal(result.rows.filter(x => x.sourcingEligible).length, 1);
});
test('exact replay is deduplicated and conflicting same-ID snapshots are blocked', () => {
  const input = setup();
  const quote = input.quotes[0];
  input.quotes.push(structuredClone(quote));
  assert.equal(compareMerchOffers(input).rows.length, 1);
  input.quotes.push({ ...quote, etaLatest: quote.etaLatest + 1 });
  const result = compareMerchOffers(input);
  assert.equal(result.rows.length, 2);
  assert.equal(result.preferredQuoteFingerprint, null);
  assert.ok(result.rows.every(x => x.reasons.includes('conflicting_supplier_quote_id')));
});
test('customer offer cannot use another supplier sample approval, payment remains pending', () => {
  const input = setup('customer');
  Object.assign(input.request, { grossPaidCents: 2990, revenueExTaxCents: 2492,
    businessCosts: { paymentFee: 90, returnsReserve: 100, marketing: 100, royalty: 0, allocatedOverhead: 60 } });
  const quote = input.quotes[0];
  input.evidence.sampleQcs = [{ approved: true, supplier: 'vendor-b', variant: quote.variant,
    artworkSha256: quote.artworkSha256, productionSpecSha256: quote.productionSpecSha256 }];
  assert.equal(compareMerchOffers(input).preferredQuoteFingerprint, null);
  input.evidence.sampleQcs[0].supplier = quote.supplier;
  const result = compareMerchOffers(input);
  assert.equal(result.rows[0].sourcingEligible, true);
  assert.ok(result.rows[0].pendingAuthorization.includes('payment_unverified'));
  assert.equal(result.rows[0].candidateReady, false);
});
test('none eligible if cash budget exceeded or no quote', () => {
  const input = setup();
  input.policy.maxSampleCostCents = 1250;
  assert.equal(compareMerchOffers(input).preferredQuoteFingerprint, null);
  input.quotes = [];
  assert.equal(compareMerchOffers(input).preferredQuoteFingerprint, null);
});
