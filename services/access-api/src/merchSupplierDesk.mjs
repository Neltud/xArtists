import { createHash } from 'node:crypto';
import { merchQuoteFingerprint, reviewMerchCandidate } from './merchFulfillmentCandidate.mjs';

const id = value => typeof value === 'string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(value);
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const text = (value, max = 120) => typeof value === 'string' && value.trim().length > 0
  && value.length <= max && !/[\x00-\x1f\x7f]/.test(value);
const millimeters = value => Number.isInteger(value) && value > 0 && value <= 2000;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Prepare an internal RFQ draft. Never send emails, attach art, or disclose an address. */
export function prepareMerchRfq({ request, spec } = {}) {
  if (!id(request?.id) || !id(request.variant) || !sha(request.artworkSha256)
    || !sha(request.destinationSha256) || !['sample', 'customer'].includes(request.kind)
    || typeof request.country !== 'string' || !/^[A-Z]{2}$/.test(request.country) || !Number.isInteger(request.quantity)
    || request.quantity < 1 || request.quantity > 100
    || !Number.isSafeInteger(request.latestArrival) || request.latestArrival <= 0) {
    throw new TypeError('invalid_rfq_request');
  }
  if (!text(spec?.productName) || !text(spec.material) || !text(spec.baseColor)
    || !['print', 'embroidery', 'woven_label', 'sewn_patch'].includes(spec.technique)
    || !text(spec.placement) || !millimeters(spec.widthMm) || !millimeters(spec.heightMm)
    || !Array.isArray(spec.colors) || spec.colors.length < 1 || spec.colors.length > 16
    || !spec.colors.every(color => text(color, 40))
    || !['neutral', 'branded'].includes(spec.packaging)) {
    throw new TypeError('invalid_production_spec');
  }
  const productionSpec = { productName: spec.productName.trim(), material: spec.material.trim(),
    baseColor: spec.baseColor.trim(), technique: spec.technique, placement: spec.placement.trim(),
    widthMm: spec.widthMm, heightMm: spec.heightMm,
    colors: spec.colors.map(color => color.trim()), packaging: spec.packaging };
  const productionSpecSha256 = hash(['merch-production/v1', productionSpec]);
  // Explicit field allowlist: don't pass through addresses, customer data or art URLs.
  const scopedRequest = { id: request.id, variant: request.variant, kind: request.kind,
    artworkSha256: request.artworkSha256, destinationSha256: request.destinationSha256,
    quantity: request.quantity, country: request.country, latestArrival: request.latestArrival,
    productionSpecSha256 };
  return {
    request: scopedRequest, productionSpec,
    supplierDraft: {
      reference: request.id, variant: request.variant, quantity: request.quantity,
      deliveryCountry: request.country, latestArrival: request.latestArrival,
      productionSpec,
      questions: [
        'Confirm MOQ, stock, sample availability and production capacity for this exact variant.',
        'Confirm technique, placement, colors, material, logo setup and branding/packaging costs.',
        'Confirm direct customer delivery under our brand, sender identity and tracking.',
        'Itemize all EUR costs, nonrecoverable duty/tax and the total cash debit including VAT.',
        'Confirm earliest and latest arrival (production + transit), quote issue and expiry dates.',
        'Confirm returns, defects, remake policy and product compliance documentation.',
      ],
    },
    artworkTransferAllowed: false, sendAllowed: false, dispatchAllowed: false,
  };
}

/**
 * Compare audited replies already obtained by an operator or future authenticated adapter.
 * Does not authenticate reply evidence; unavailable/estimated replies cannot be invented.
 * Selection is advisory, never an authorization, and holds all approval/payment blockers.
 */
export function compareMerchOffers({ request, quotes, evidence = {}, policy, now } = {}) {
  if (!request || !Array.isArray(quotes) || quotes.length > 100 || !Number.isSafeInteger(now)) {
    throw new TypeError('invalid_offer_comparison');
  }
  const groups = new Map();
  for (const quote of quotes) {
    if (!quote || !id(quote.supplier) || !id(quote.id)) throw new TypeError('invalid_supplier_quote');
    const key = JSON.stringify([quote.supplier, quote.id]);
    const fingerprint = merchQuoteFingerprint(quote);
    if (!groups.has(key)) groups.set(key, new Map());
    groups.get(key).set(fingerprint, quote);
  }
  const rows = [];
  for (const variants of groups.values()) {
    for (const quote of variants.values()) {
      // Operator approval and payment are never synthesized to rank an offer.
      // QC may be supplied by a trusted server, matched to this exact offering.
      const qc = Array.isArray(evidence.sampleQcs) ? evidence.sampleQcs.find(x =>
        x?.approved === true && x.supplier === quote.supplier && x.variant === quote.variant
        && x.artworkSha256 === quote.artworkSha256 && x.productionSpecSha256 === quote.productionSpecSha256)
        : evidence.sampleQc;
      const decision = reviewMerchCandidate({ request, quote, evidence: { ...evidence, sampleQc: qc }, policy, now });
      const reasons = [...decision.reasons];
      if (variants.size > 1) reasons.push('conflicting_supplier_quote_id');
      const pendingAuthorization = reasons.filter(reason =>
        ['operator_approval_missing', 'payment_unverified'].includes(reason));
      const sourcingBlockers = reasons.filter(reason => !pendingAuthorization.includes(reason));
      rows.push({ supplier: quote.supplier, quoteId: quote.id,
        quoteFingerprint: decision.quoteFingerprint, sourcingEligible: sourcingBlockers.length === 0,
        reasons, sourcingBlockers, pendingAuthorization, supplierCostCents: decision.supplierCostCents,
        supplierCashCents: decision.supplierCashCents, margin: decision.margin,
        etaLatest: decision.etaLatest, candidateReady: reasons.length === 0,
        dispatchAllowed: false });
    }
  }
  // Prefer contribution (or landed sample cost), then latest arrival, then stable keys.
  const order = (a, b) => Number(b.sourcingEligible) - Number(a.sourcingEligible)
    || (request.kind === 'sample'
      ? (a.supplierCostCents ?? Infinity) - (b.supplierCostCents ?? Infinity)
      : (b.margin?.contributionCents ?? -Infinity) - (a.margin?.contributionCents ?? -Infinity))
    || (a.etaLatest ?? Infinity) - (b.etaLatest ?? Infinity)
    || a.supplier.localeCompare(b.supplier) || a.quoteId.localeCompare(b.quoteId)
    || a.quoteFingerprint.localeCompare(b.quoteFingerprint);
  rows.sort(order);
  const preferred = rows.find(row => row.sourcingEligible);
  return { rows, preferredQuoteFingerprint: preferred?.quoteFingerprint ?? null,
    automaticallySelected: false, dispatchAllowed: false };
}
