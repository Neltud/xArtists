/** Draft for DAO review only; not a token issuance, offer or transaction. */
export const ARTX_DRAFT = Object.freeze({
  name: 'xArtists Experience Token',
  ticker: 'ARTX',
  logo: '/brands/xartists-dimension.svg',
  designApproved: true,
  daoApproved: false,
  network: 'MultiversX mainnet (cible)',
  tokenId: null,
  status: 'draft',
  maxSupply: 1_000_000_000,
  decimals: 18,
  indicativePrice: '0.000025',
  quoteAsset: 'USDC',
  quoteConfirmed: true,
  quoteTokenId: 'USDC-c76f1f',
  quoteDecimals: 6,
  priceQuoteAtomicPerToken: '25',
  saleEnabled: false,
  mintEnabled: false,
  rewardsEnabled: false,
  casinoIntegrationEnabled: false,
  allocations: [
    { id: 'culture', label: 'Contributions culturelles', bps: 3500, release: '48 mois, budget annuel soumis à la DAO' },
    { id: 'treasury', label: 'Trésorerie DAO', bps: 2500, release: 'Budget et échéancier à voter' },
    { id: 'presale', label: 'Prévente', bps: 1000, release: 'Conditions à voter ; aucune vente ouverte' },
    { id: 'liquidity', label: 'Réserve de liquidité', bps: 1500, release: 'Déblocage sur décision documentée' },
    { id: 'team', label: 'Équipe et développement', bps: 1000, release: '12 mois de cliff, puis 36 mois linéaires' },
    { id: 'partners', label: 'Partenaires culturels', bps: 500, release: '24 mois, selon livrables vérifiés' },
  ] as const,
} as const)

/** Exact arithmetic for research only. No signing, payment, mint or allocation execution. */
export const ARTX_UNIT = 10n ** BigInt(ARTX_DRAFT.decimals)
const BPS = 10_000n
const PRICE = BigInt(ARTX_DRAFT.priceQuoteAtomicPerToken)
const MAX = BigInt(ARTX_DRAFT.maxSupply) * ARTX_UNIT

export function artxEconomicSummary() {
  const allocations = ARTX_DRAFT.allocations.map(a => ({
    ...a,
    atomic: MAX * BigInt(a.bps) / BPS,
  }))
  if (allocations.reduce((n, a) => n + BigInt(a.bps), 0n) !== BPS ||
      allocations.reduce((n, a) => n + a.atomic, 0n) !== MAX) {
    throw new Error('ARTX allocation mismatch')
  }
  const presale = allocations.find(a => a.id === 'presale')!.atomic
  return {
    allocations, maxAtomic: MAX, presaleAtomic: presale,
    fullyDilutedQuoteAtomic: MAX * PRICE / ARTX_UNIT,
    presaleGrossQuoteAtomic: presale * PRICE / ARTX_UNIT,
  }
}

/** Percentage of the approved tranche sold, in basis points. A scenario, not a quote. */
export function artxSaleScenario(soldBps: number) {
  if (!Number.isInteger(soldBps) || soldBps < 0 || soldBps > 10_000) {
    throw new RangeError('Scenario must be 0–10000 basis points')
  }
  const soldAtomic = artxEconomicSummary().presaleAtomic * BigInt(soldBps) / BPS
  return { soldAtomic, grossQuoteAtomic: soldAtomic * PRICE / ARTX_UNIT }
}

/** Cumulative theoretical time envelope only; governance and evidence gates still apply. */
export function artxReleaseEnvelope(month: number) {
  if (!Number.isInteger(month) || month < 0 || month > 1200) {
    throw new RangeError('Invalid month')
  }
  const a = artxEconomicSummary().allocations
  const get = (id: 'culture' | 'team' | 'partners') => a.find(v => v.id === id)!.atomic
  const linear = (total: bigint, elapsed: number, duration: number) =>
    total * BigInt(Math.max(0, Math.min(duration, elapsed))) / BigInt(duration)
  return {
    culture: linear(get('culture'), month, 48),
    team: linear(get('team'), month - 12, 36),
    partners: linear(get('partners'), month, 24),
    // No calendar assumptions for DAO treasury, presale or liquidity.
  }
}

export function formatArtxResearchAmount(atomic: bigint, decimals: number) {
  if (atomic < 0n || !Number.isInteger(decimals) || decimals < 0 || decimals > 18) {
    throw new RangeError('Invalid amount')
  }
  const unit = 10n ** BigInt(decimals)
  const integer = (atomic / unit).toLocaleString('fr-FR')
  const fraction = (atomic % unit).toString().padStart(decimals, '0').replace(/0+$/, '')
  return integer + (fraction ? ',' + fraction : '')
}
