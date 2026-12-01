/**
 * LIA paper command — FR/EN intent to a non-executable plan.
 * Caps are stated per currency. This module never converts FX and never
 * authorizes a signature, a payment, or a broadcast.
 */

export const PAPER_CAPS = Object.freeze({
  USD: '5.00',
  EUR: '5.00',
})

const CAP_MINOR = Object.freeze({
  USD: 500n,
  EUR: 500n,
})

const CURRENCY = Object.freeze({
  '€': 'EUR',
  eur: 'EUR',
  euro: 'EUR',
  euros: 'EUR',
  $: 'USD',
  usd: 'USD',
  dollar: 'USD',
  dollars: 'USD',
  egld: 'EGLD',
})

const PRE = String.raw`(?:^|[^\p{L}\p{N}_])`
const POST = String.raw`(?=$|[^\p{L}\p{N}_])`
const AMOUNT = String.raw`\d{1,3}(?: \d{3})+(?:[.,]\d{1,8})?|\d+(?:[.,]\d{1,8})?`
const UNIT = String.raw`€|\$|euros?|eur|usd|dollars?|egld`
const AMOUNT_RE = new RegExp(
  `${PRE}(${AMOUNT})\\s*(${UNIT})${POST}|${PRE}(${UNIT})\\s*(${AMOUNT})${POST}`,
  'giu',
)

const VETO_DRAIN = new RegExp(
  `${PRE}(?:drain|vider|videz|vide|empty the wallet|withdraw all|send all|tout retirer|tout transferer|tout transférer|envoyer tout|envoyez tout|envoie tout)${POST}`,
  'iu',
)
const VETO_SIGN = new RegExp(
  `${PRE}(?:signer|signez|signe|sign now|execute now|executer|executez|execute|exécuter|exécutez|exécute|broadcast|envoyer maintenant|envoyez maintenant|envoie maintenant)${POST}`,
  'iu',
)
const SWAP = new RegExp(
  `${PRE}(?:swap|swaps|échange|echange|échanger|echanger|convertis|convertir|convert)${POST}`,
  'iu',
)
const OBSERVE = new RegExp(
  `${PRE}(?:solde|balance|observer|observez|observe|statut|status|combien)${POST}`,
  'iu',
)

function normalize(input) {
  return String(input ?? '')
    .normalize('NFKC')
    .replace(/[\u00A0\u202F\u2007\u2009]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function currencyOf(token) {
  return CURRENCY[String(token || '').toLowerCase()] || null
}

function minorOf(raw) {
  const compact = raw.replace(/ /g, '')
  if (/^\d{1,3}[.,]\d{3}$/.test(compact)) return null
  let decimal
  if (/^\d{1,3}(\.\d{3})+(,\d{1,8})?$/.test(compact)) {
    decimal = compact.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(,\d{3})+(\.\d{1,8})?$/.test(compact)) {
    decimal = compact.replace(/,/g, '')
  } else if (compact.includes('.') && compact.includes(',')) {
    return null
  } else if (compact.includes(',')) {
    decimal = compact.replace(',', '.')
  } else {
    decimal = compact
  }
  if (!/^\d+(\.\d{1,8})?$/.test(decimal)) return null
  const [whole, frac = ''] = decimal.split('.')
  const extra = frac.slice(2)
  if (/[1-9]/.test(extra)) return { precision: false }
  const minor = BigInt(whole) * 100n + BigInt((frac + '00').slice(0, 2) || '0')
  return { precision: true, minor, display: `${whole}.${(frac + '00').slice(0, 2)}` }
}

function amountsIn(text) {
  const found = []
  for (const match of text.matchAll(AMOUNT_RE)) {
    const rawAmount = match[1] || match[4]
    const rawUnit = match[2] || match[3]
    const currency = currencyOf(rawUnit)
    const parsed = minorOf(rawAmount)
    if (!currency || !parsed) return { ambiguous: true, found: [] }
    found.push({ currency, ...parsed, raw: rawAmount })
  }
  return { ambiguous: false, found }
}

function seal(partial) {
  return Object.freeze({
    ok: true,
    mode: 'paper',
    paper: true,
    executionAuthorized: false,
    signatureRequested: false,
    paymentSubmitted: false,
    broadcastAuthorized: false,
    stance: partial.stance,
    veto: partial.veto ?? null,
    currency: partial.currency ?? null,
    amount: partial.amount ?? null,
    cap: partial.cap ?? null,
    reason: partial.reason,
    normalized: partial.normalized,
  })
}

/**
 * @param {unknown} input
 * @returns {Readonly<{
 *   ok: true,
 *   mode: 'paper',
 *   paper: true,
 *   executionAuthorized: false,
 *   signatureRequested: false,
 *   paymentSubmitted: false,
 *   broadcastAuthorized: false,
 *   stance: 'PLAN' | 'OBSERVE' | 'ABSTAIN' | 'VETO',
 *   veto: string | null,
 *   currency: string | null,
 *   amount: string | null,
 *   cap: string | null,
 *   reason: string,
 *   normalized: string,
 * }>}
 */
export function parsePaperCommand(input) {
  const normalized = normalize(input)
  if (!normalized) {
    return seal({ stance: 'ABSTAIN', reason: 'empty', normalized })
  }
  if (VETO_DRAIN.test(normalized)) {
    return seal({ stance: 'VETO', veto: 'drain', reason: 'drain_or_full_withdrawal', normalized })
  }
  if (VETO_SIGN.test(normalized)) {
    return seal({ stance: 'VETO', veto: 'immediate_signature', reason: 'signature_or_broadcast_requested', normalized })
  }

  const { ambiguous, found } = amountsIn(normalized)
  if (ambiguous) {
    return seal({ stance: 'ABSTAIN', reason: 'amount_unreadable', normalized })
  }
  if (found.length > 1) {
    return seal({ stance: 'ABSTAIN', reason: 'ambiguous_amounts', normalized })
  }

  const swap = SWAP.test(normalized)
  const observe = OBSERVE.test(normalized)
  if (!swap && observe && found.length === 0) {
    return seal({ stance: 'OBSERVE', reason: 'read_only', normalized })
  }
  if (!swap) {
    return seal({ stance: 'ABSTAIN', reason: observe ? 'observe_with_amount' : 'unrecognized', normalized })
  }
  if (found.length !== 1) {
    return seal({ stance: 'ABSTAIN', reason: 'missing_amount', normalized })
  }

  const quote = found[0]
  if (!quote.precision) {
    return seal({
      stance: 'VETO',
      veto: 'amount_precision',
      currency: quote.currency,
      reason: 'sub_cent_precision',
      normalized,
    })
  }
  if (!(quote.currency in CAP_MINOR)) {
    return seal({
      stance: 'VETO',
      veto: 'currency_cap_undefined',
      currency: quote.currency,
      reason: 'no_fx_and_no_cap',
      normalized,
    })
  }
  if (quote.minor === 0n) {
    return seal({
      stance: 'VETO',
      veto: 'zero_amount',
      currency: quote.currency,
      amount: quote.display,
      cap: PAPER_CAPS[quote.currency],
      reason: 'zero_amount',
      normalized,
    })
  }
  if (quote.minor > CAP_MINOR[quote.currency]) {
    return seal({
      stance: 'VETO',
      veto: 'over_cap',
      currency: quote.currency,
      amount: quote.display,
      cap: PAPER_CAPS[quote.currency],
      reason: 'over_currency_cap',
      normalized,
    })
  }
  return seal({
    stance: 'PLAN',
    currency: quote.currency,
    amount: quote.display,
    cap: PAPER_CAPS[quote.currency],
    reason: 'paper_plan_under_cap',
    normalized,
  })
}
