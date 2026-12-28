/** Canonical EUR list prices for Genesis packs; no commercial activation. */
export const PACK_FIAT_CENTS = Object.freeze({
  pulse: 11000,
  yield: 7500,
  sentinel: 5000,
})

const names = Object.freeze({
  pulse: 'Pulse Pack (Gold)',
  yield: 'Yield Pack (Silver)',
  sentinel: 'Sentinel Pack (Platinum)',
})

export const PACK_CATALOG = Object.freeze(Object.fromEntries(
  Object.entries(PACK_FIAT_CENTS).map(([id, cents]) => [id, Object.freeze({
    id, name: names[id], price_eur: cents / 100, price_cents: cents,
  })]),
))

/** Normalize textual IDs only; inherited or coerced keys are not packs. */
export function getPack(packId) {
  const id = typeof packId === 'string' ? packId.trim().toLowerCase() : ''
  if (!Object.hasOwn(PACK_CATALOG, id)) {
    throw Object.assign(new Error('unknown_pack_id'), { statusCode: 400 })
  }
  return PACK_CATALOG[id]
}
