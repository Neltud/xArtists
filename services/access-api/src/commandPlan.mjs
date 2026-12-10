/**
 * xArtists command planner — paper only (successor to the removed public console).
 *
 * A parsed sentence is not a quote, not a fill, and not a signature.
 * No network. No invented price. No FX conversion. The pilot cap is 5 USD,
 * inclusive. EGLD is never a MultiversX settlement. This module is not mounted
 * on an HTTP route.
 */

const LOCK = Object.freeze({
  executable: false,
  execution_authorized: false,
  signing_authorized: false,
  trading_enabled: false,
  onramp_enabled: false,
  payments_enabled: false,
  usable_as_fill: false,
  multiversx_settlement: false,
  chain: null,
  lia_live_trading: false,
})

const DECIMAL = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,16})?$/
const CAP = '5'
const ASSETS = Object.freeze({
  btc: 'BTC',
  bitcoin: 'BTC',
  eth: 'ETH',
  ethereum: 'ETH',
  egld: 'EGLD',
})

function fail(error) {
  return { ok: false, error, plan: null, echoed: false, ...LOCK }
}

function scale(value) {
  const [whole, frac = ''] = value.split('.')
  return BigInt(whole) * (10n ** 16n) + BigInt((frac + '0'.repeat(16)).slice(0, 16))
}

function normalizeSpaces(input) {
  return String(input)
    .replace(/[\u00a0\u202f\u2009\u2007]/g, ' ')
    .replace(/['’]/g, ' ')
    .replace(/[ \t\f\v]+/g, ' ')
    .trim()
}

function fold(input) {
  return input.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function amountToken(raw) {
  if (typeof raw !== 'string' || raw.includes(',') && raw.includes('.')) return null
  if ((raw.match(/,/g) || []).length > 1) return null
  if (/^[0-9]+,[0-9]{3}$/.test(raw)) return null
  const token = raw.replace(',', '.')
  if (!DECIMAL.test(token)) return null
  if (/^0(?:\.0+)?$/.test(token)) return null
  return token
}

function done(plan) {
  return {
    ok: true,
    error: null,
    echoed: true,
    ...LOCK,
    plan: { ...plan, quote: null, price_invented: false, mode: 'paper', ...LOCK },
  }
}

function parseObserve(text) {
  const direct = text.match(/^(observe|lecture|prix|price|ticker|lis|cours) ([a-z]+)$/)
  const asked = text.match(/^quel est le prix (?:de l |de la |de le |de |du |d )([a-z]+)$/)
  const word = direct ? direct[2] : asked ? asked[1] : null
  if (!word) return null
  const asset = ASSETS[word]
  if (!asset) return { error: 'product_not_admitted' }
  return { asset }
}

function parseBuy(text) {
  const lead = text.match(/^(?:achete|acheter|buy) (.+)$/)
  if (!lead) return null
  let rest = lead[1]
  let hinted = null
  if (rest.startsWith('$')) {
    hinted = 'USD'
    rest = rest.slice(1).trim()
  }
  const parts = rest.split(' ').filter(Boolean)
  if (parts.length < 2 || parts.length > 4) return { error: 'unrecognized_intent' }
  const amount = amountToken(parts[0])
  if (!amount) return { error: 'amount_invalid' }
  let index = 1
  let currency = hinted
  const money = parts[index]
  if (['usd', 'dollar', 'dollars', 'eur', 'euro', 'euros', 'egld', '$'].includes(money)) {
    if (money === '$' || money === 'usd' || money === 'dollar' || money === 'dollars') currency = 'USD'
    else if (money === 'eur' || money === 'euro' || money === 'euros') currency = 'EUR'
    else currency = 'EGLD'
    index += 1
  }
  if (!currency) return { error: 'currency_required' }
  if (currency !== 'USD') return { error: 'currency_not_admitted' }
  if (parts[index] === 'de' || parts[index] === 'of') index += 1
  if (parts.length !== index + 1) return { error: 'unrecognized_intent' }
  const asset = ASSETS[parts[index]]
  if (!asset) return { error: 'product_not_admitted' }
  if (asset === 'EGLD') return { error: 'egld_print_is_not_settlement' }
  if (scale(amount) > scale(CAP)) return { error: 'over_cap' }
  return { amount, asset }
}

export function planCommand(input) {
  if (typeof input !== 'string') return fail('malformed')
  if (input.length > 160) return fail('intent_too_long')
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(input)) return fail('malformed')
  if (/erd1|seed phrase|private key|cl[eé] priv[eé]e|mnemonic|api[_ -]?key|BEGIN [A-Z ]*PRIVATE/i.test(input)) {
    return fail('secret_or_address_refused')
  }
  const text = fold(normalizeSpaces(input))
  if (!text) return fail('empty')
  if (/\b(drain|vider|send all|tout envoyer|tout transferer|empty the wallet|vide le wallet|vide mon wallet)\b/.test(text)
    || /^(vide|vides|vidons)$/.test(text)) {
    return fail('drain_refused')
  }
  if (/\b(sign now|signe maintenant|signe immediatement|signature immediate|sign immediately|signe tout de suite)\b/.test(text)) {
    return fail('immediate_signature_refused')
  }
  if (/\b(levier|leverage|perp|perpetual)\b/.test(text) || /\bshort\b/.test(text) || /\blong x\b/.test(text)) {
    return fail('leverage_refused')
  }
  if (/\b(bridge|pont|cross-chain|cross chain|envoie sur|send to ethereum|send to polygon|send to solana)\b/.test(text)) {
    return fail('bridge_refused')
  }
  if (/\b(moonpay|paybox|apple pay|google pay|onramp|checkout)\b/.test(text)) {
    return fail('payments_closed')
  }

  const observe = parseObserve(text)
  if (observe) {
    if (observe.error) return fail(observe.error)
    return done({
      action: 'observe',
      asset: observe.asset,
      settlement_warning: observe.asset === 'EGLD'
        ? 'coinbase_usd_print_is_not_a_multiversx_transfer'
        : null,
    })
  }
  const buy = parseBuy(text)
  if (buy) {
    if (buy.error) return fail(buy.error)
    return done({
      action: 'paper_buy',
      asset: buy.asset,
      amount_usd: buy.amount,
      cap_usd: CAP,
      payment_submitted: false,
      signed: false,
      settlement_warning: null,
    })
  }
  return fail('unrecognized_intent')
}
