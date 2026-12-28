import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMerchMargin, reviewMerchCandidate, merchQuoteFingerprint } from '../src/merchFulfillmentCandidate.mjs';

const now = Date.UTC(2026, 11, 28);
const day = 86_400_000;
const art = 'a'.repeat(64);
function fixture(kind = 'customer') {
  const request = { id: 'order-1', kind, variant: 'shirt-black-M', artworkSha256: art,
    productionSpecSha256: 'c'.repeat(64), destinationSha256: 'd'.repeat(64),
    country: 'FR', quantity: 1, latestArrival: now + 10 * day, grossPaidCents: 2990,
    revenueExTaxCents: 2492, businessCosts: { paymentFee: 90, returnsReserve: 100,
      marketing: 100, royalty: 0, allocatedOverhead: 60 } };
  const quote = { id: 'quote-1', supplier: 'printful', currency: 'EUR', variant: request.variant,
    artworkSha256: art, productionSpecSha256: request.productionSpecSha256,
    destinationSha256: request.destinationSha256, sourceKind: 'written_supplier_reply',
    sourceEvidenceSha256: 'e'.repeat(64), supplierCashCents: 1680, quantity: 1, country: 'FR', issuedAt: now - 1000, expiresAt: now + day,
    availabilityConfirmed: true, directFulfillmentConfirmed: true,
    etaEarliest: now + 3 * day, etaLatest: now + 8 * day,
    costs: { product: 800, decoration: 200, branding: 0, shipping: 350,
      packaging: 50, nonrecoverableTaxAndDuty: 0 } };
  const evidence = { rightsApproved: true,
    payment: { verified: true, orderId: request.id, currency: 'EUR', amountCents: 2990 },
    sampleQc: { approved: true, supplier: quote.supplier, variant: request.variant, artworkSha256: art, productionSpecSha256: request.productionSpecSha256 },
    approval: { approved: true, requestId: request.id, quoteId: quote.id, quoteFingerprint: merchQuoteFingerprint(quote), supplier: quote.supplier,
      variant: request.variant, artworkSha256: art, quantity: 1, country: 'FR',
      maxSupplierCostCents: 2000, expiresAt: now + day } };
  const policy = { maxQuoteAgeMs: day, maxSampleCostCents: 2000,
    maxOrderCostCents: 2000, maxSampleQuantity: 2, minimumMarginBps: 2500 };
  return { request, quote, evidence, policy, now };
}
test('fully loaded margin is computed in cents, not on gross customer payment', () => {
  const { request, quote } = fixture();
  assert.deepEqual(calculateMerchMargin({ revenueExTaxCents: 2492, supplierCosts: quote.costs,
    businessCosts: request.businessCosts }), { supplierCostCents: 1400, businessCostCents: 350,
    totalCostCents: 1750, contributionCents: 742, marginBps: 2977 });
});
test('ready customer remains strictly non-dispatchable', () => {
  const result = reviewMerchCandidate(fixture());
  assert.equal(result.candidateReady, true);
  assert.equal(result.dispatchAllowed, false);
  assert.deepEqual(result.reasons, []);
});
test('missing or fractional costs are blocked, never assumed zero', () => {
  const input = fixture();
  delete input.quote.costs.branding;
  assert.ok(reviewMerchCandidate(input).reasons.includes('missing_supplier_costs'));
  input.quote.costs.branding = 0.1;
  assert.equal(reviewMerchCandidate(input).candidateReady, false);
});
test('stale quotes and late deliveries are blocked', () => {
  const input = fixture();
  input.quote.expiresAt = now;
  input.quote.etaLatest = now + 11 * day;
  const result = reviewMerchCandidate(input);
  assert.ok(result.reasons.includes('quote_stale'));
  assert.ok(result.reasons.includes('delivery_unconfirmed_or_late'));
});
test('changed artwork, missing supplier confirmation and wrong payment are blocked', () => {
  const input = fixture();
  input.quote.artworkSha256 = 'b'.repeat(64);
  input.quote.availabilityConfirmed = false;
  input.evidence.payment.amountCents--;
  const result = reviewMerchCandidate(input);
  for (const reason of ['quote_mismatch', 'fulfillment_unconfirmed', 'payment_unverified'])
    assert.ok(result.reasons.includes(reason));
});
test('low margin, increased supplier cost, missing QC and operator approval block', () => {
  const input = fixture();
  input.quote.costs.product += 900;
  input.quote.supplierCashCents += 900;
  input.evidence.sampleQc.approved = false;
  input.evidence.approval.approved = false;
  const result = reviewMerchCandidate(input);
  for (const reason of ['margin_below_target', 'budget_exceeded_or_unknown', 'sample_not_approved', 'operator_approval_missing'])
    assert.ok(result.reasons.includes(reason));
});
test('sample can be prepared without payment or prior QC, only within approved budget', () => {
  const input = fixture('sample');
  delete input.evidence.payment;
  delete input.evidence.sampleQc;
  assert.equal(reviewMerchCandidate(input).candidateReady, true);
  input.policy.maxSampleCostCents = 1000;
  assert.equal(reviewMerchCandidate(input).candidateReady, false);
});
test('idempotency identifier is stable on refresh and separated by order kind', () => {
  const input = fixture();
  const first = reviewMerchCandidate(input).idempotencyKey;
  input.quote.id = 'quote-2';
  assert.equal(reviewMerchCandidate(input).idempotencyKey, first);
  input.request.kind = 'sample';
  assert.notEqual(reviewMerchCandidate(input).idempotencyKey, first);
});
test('missing evidence, invalid quantity, and expired approval fail closed', () => {
  const input = fixture();
  input.request.quantity = 0;
  input.evidence.rightsApproved = false;
  input.evidence.approval.expiresAt = now;
  const result = reviewMerchCandidate(input);
  for (const reason of ['invalid_request', 'design_rights_unapproved', 'operator_approval_missing'])
    assert.ok(result.reasons.includes(reason));
  assert.equal(result.dispatchAllowed, false);
});

test('the gross supplier debit cannot exceed the authorization even with sufficient ex-tax margin', () => {
  const input = fixture();
  input.policy.maxOrderCostCents = 1500;
  assert.ok(reviewMerchCandidate(input).reasons.includes('budget_exceeded_or_unknown'));
  input.quote.supplierCashCents = undefined;
  assert.ok(reviewMerchCandidate(input).reasons.includes('supplier_cash_unknown'));
});
test('a same-ID quote change invalidates approval, even when it stays below the budget', () => {
  const input = fixture();
  input.quote.etaLatest += 1;
  assert.ok(reviewMerchCandidate(input).reasons.includes('operator_approval_missing'));
});
test('destination, source and physical production specification must be bound', () => {
  const input = fixture();
  input.quote.destinationSha256 = 'f'.repeat(64);
  input.quote.sourceEvidenceSha256 = '';
  input.evidence.sampleQc.productionSpecSha256 = 'b'.repeat(64);
  const result = reviewMerchCandidate(input);
  for (const reason of ['quote_mismatch', 'missing_supplier_source', 'sample_not_approved'])
    assert.ok(result.reasons.includes(reason));
});
