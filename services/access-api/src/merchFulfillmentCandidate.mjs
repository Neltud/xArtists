import { createHash } from 'node:crypto';

// Amounts are EUR cents, totals for one order, excluding recoverable VAT.
// A missing cost is not zero; callers must supply an explicit estimate.
const LIMIT = 100_000_000;
const CENTS = n => Number.isSafeInteger(n) && n >= 0 && n <= LIMIT;
const TIME = n => Number.isSafeInteger(n) && n > 0;
const ID = s => typeof s === 'string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(s);
const COUNTRY = s => typeof s === 'string' && /^[A-Z]{2}$/.test(s);
const SHA = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
export const SUPPLIER_COSTS = Object.freeze([
  'product', 'decoration', 'branding', 'shipping', 'packaging', 'nonrecoverableTaxAndDuty',
]);
export const BUSINESS_COSTS = Object.freeze([
  'paymentFee', 'returnsReserve', 'marketing', 'royalty', 'allocatedOverhead',
]);
function sumCosts(costs, keys) {
  if (!costs || !keys.every(key => CENTS(costs[key]))) {
    throw new TypeError('Every cost must be explicit, in EUR cents');
  }
  return keys.reduce((sum, key) => sum + costs[key], 0);
}
export function calculateMerchMargin({ revenueExTaxCents, supplierCosts, businessCosts, allowZeroRevenue = false }) {
  if (!CENTS(revenueExTaxCents) || (revenueExTaxCents === 0 && allowZeroRevenue !== true)) {
    throw new TypeError('Positive sales revenue excluding VAT required');
  }
  const supplierCostCents = sumCosts(supplierCosts, SUPPLIER_COSTS);
  const businessCostCents = sumCosts(businessCosts, BUSINESS_COSTS);
  const totalCostCents = supplierCostCents + businessCostCents;
  const contributionCents = revenueExTaxCents - totalCostCents;
  return { supplierCostCents, businessCostCents, totalCostCents, contributionCents,
    marginBps: revenueExTaxCents === 0 ? null : Math.floor(contributionCents * 10_000 / revenueExTaxCents) };
}

// The normalized quote is immutable by content, not merely by supplier quote ID.
// Hashes are binding identifiers, not authentication or digital signatures.
export function merchQuoteFingerprint(quote = {}) {
  const keys = ['id', 'supplier', 'currency', 'variant', 'artworkSha256',
    'productionSpecSha256', 'destinationSha256', 'quantity', 'country',
    'issuedAt', 'expiresAt', 'etaEarliest', 'etaLatest',
    'availabilityConfirmed', 'directFulfillmentConfirmed', 'supplierCashCents',
    'sourceKind', 'sourceEvidenceSha256'];
  return createHash('sha256').update(JSON.stringify([
    'merch-quote/v2', ...keys.map(key => quote[key] ?? null),
    ...SUPPLIER_COSTS.map(key => quote.costs?.[key] ?? null),
  ])).digest('hex');
}

// Server-side preview ONLY. Evidence MUST subsequently come from authenticated
// payment records, supplier replies/adapters and operator decisions, never a browser.
// Does not persist, contact a supplier, reserve stock, charge or dispatch.
export function reviewMerchCandidate({ request = {}, quote = {}, evidence = {}, policy = {}, now }) {
  const reasons = [];
  const need = (condition, reason) => { if (!condition) reasons.push(reason); };
  const sample = request.kind === 'sample';
  need(sample || request.kind === 'customer', 'invalid_kind');
  need(ID(request.id) && ID(request.variant) && SHA(request.artworkSha256)
    && SHA(request.productionSpecSha256) && SHA(request.destinationSha256)
    && COUNTRY(request.country) && Number.isInteger(request.quantity)
    && request.quantity >= 1 && request.quantity <= 100, 'invalid_request');
  need(ID(quote.id) && ID(quote.supplier) && quote.currency === 'EUR'
    && quote.variant === request.variant && quote.artworkSha256 === request.artworkSha256
    && quote.productionSpecSha256 === request.productionSpecSha256
    && quote.destinationSha256 === request.destinationSha256
    && quote.quantity === request.quantity && quote.country === request.country,
    'quote_mismatch');
  need(TIME(now) && TIME(quote.issuedAt) && TIME(quote.expiresAt)
    && Number.isSafeInteger(policy.maxQuoteAgeMs) && policy.maxQuoteAgeMs > 0
    && quote.issuedAt <= now && quote.expiresAt > now && quote.expiresAt > quote.issuedAt
    && now - quote.issuedAt <= policy.maxQuoteAgeMs, 'quote_stale');
  need(['supplier_api', 'written_supplier_reply'].includes(quote.sourceKind)
    && SHA(quote.sourceEvidenceSha256), 'missing_supplier_source');
  need(quote.availabilityConfirmed === true && quote.directFulfillmentConfirmed === true,
    'fulfillment_unconfirmed');
  need(TIME(quote.etaEarliest) && TIME(quote.etaLatest) && TIME(request.latestArrival)
    && quote.etaEarliest >= now && quote.etaEarliest <= quote.etaLatest
    && quote.etaLatest <= request.latestArrival, 'delivery_unconfirmed_or_late');
  need(evidence.rightsApproved === true, 'design_rights_unapproved');
  let supplierCostCents = null;
  let margin = null;
  try { supplierCostCents = sumCosts(quote.costs, SUPPLIER_COSTS); }
  catch { reasons.push('missing_supplier_costs'); }
  // Cash cap includes recoverable VAT and any other actual supplier debit.
  const supplierCashCents = CENTS(quote.supplierCashCents) ? quote.supplierCashCents : null;
  need(supplierCashCents !== null && supplierCostCents !== null
    && supplierCashCents >= supplierCostCents, 'supplier_cash_unknown');
  const cap = sample ? policy.maxSampleCostCents : policy.maxOrderCostCents;
  need(CENTS(cap) && supplierCashCents !== null && supplierCashCents <= cap, 'budget_exceeded_or_unknown');
  if (sample) {
    need(Number.isInteger(policy.maxSampleQuantity) && policy.maxSampleQuantity >= 1
      && request.quantity <= policy.maxSampleQuantity, 'sample_quantity_exceeded');
  } else {
    const qc = evidence.sampleQc;
    need(qc?.approved === true && qc.supplier === quote.supplier
      && qc.variant === request.variant && qc.artworkSha256 === request.artworkSha256
      && qc.productionSpecSha256 === request.productionSpecSha256,
      'sample_not_approved');
    const payment = evidence.payment;
    need(payment?.verified === true && payment.orderId === request.id
      && payment.currency === 'EUR' && CENTS(request.grossPaidCents)
      && request.grossPaidCents > 0 && payment.amountCents === request.grossPaidCents
      && CENTS(request.revenueExTaxCents) && request.grossPaidCents >= request.revenueExTaxCents,
      'payment_unverified');
    try {
      margin = calculateMerchMargin({ revenueExTaxCents: request.revenueExTaxCents,
        supplierCosts: quote.costs, businessCosts: request.businessCosts });
    } catch { reasons.push('incomplete_margin'); }
    need(Number.isInteger(policy.minimumMarginBps) && policy.minimumMarginBps >= 0
      && policy.minimumMarginBps <= 10_000 && margin !== null
      && margin.marginBps >= policy.minimumMarginBps, 'margin_below_target');
  }
  // Approval must cover the exact quoted scope and maximum supplier spend.
  const approval = evidence.approval;
  const quoteFingerprint = merchQuoteFingerprint(quote);
  need(approval?.approved === true && approval.requestId === request.id
    && approval.quoteId === quote.id && approval.quoteFingerprint === quoteFingerprint
    && approval.supplier === quote.supplier
    && approval.variant === request.variant && approval.artworkSha256 === request.artworkSha256
    && approval.quantity === request.quantity && approval.country === request.country
    && CENTS(approval.maxSupplierCostCents) && supplierCashCents !== null
    && supplierCashCents <= approval.maxSupplierCostCents
    && TIME(approval.expiresAt) && approval.expiresAt > now, 'operator_approval_missing');
  return {
    candidateReady: reasons.length === 0,
    dispatchAllowed: false,
    reasons, supplierCostCents, supplierCashCents, quoteFingerprint, margin,
    etaLatest: TIME(quote.etaLatest) ? quote.etaLatest : null,
    // Stable across quote refreshes. Future database must enforce uniqueness.
    idempotencyKey: ID(request.id) && (sample || request.kind === 'customer')
      ? createHash('sha256').update(JSON.stringify(['merch', request.kind, request.id])).digest('hex') : null,
  };
}
