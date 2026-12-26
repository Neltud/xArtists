/**
 * Legacy paper quote compatibility boundary.
 * The former reference book used synthetic ratios and liquidity assumptions,
 * not observed executable venue quotes. Until a separately admitted adapter
 * proves exact asset identity, amount, source, age, fees and route, report
 * unavailable. Do not fetch a market feed or label a reference as a DEX quote.
 */
import type { PoolSnapshot } from './liquidityService'
import type { SwapQuotePreview } from '../types/intent'

export type DexId = 'xExchange' | 'OneDex' | 'reference'

export interface RouteCandidate {
  dex: DexId
  route: string[]
  rate: number
  priceImpactBps: number
  amountOutHuman: number
  score: number
}

/** Preserve existing callers; a missing verified route is not a zero quote. */
export async function findBestRoute(
  _assetFrom: string,
  _assetTo: string,
  _amountInHuman: number
): Promise<{ best: RouteCandidate | null; candidates: RouteCandidate[]; pools: PoolSnapshot[] }> {
  return { best: null, candidates: [], pools: [] }
}

export async function quoteSwapPreview(
  _assetFrom: string,
  _assetTo: string,
  _amountInHuman: string
): Promise<SwapQuotePreview | null> {
  return null
}

export const aggregatorService = {
  findBestRoute,
  quoteSwapPreview,
}
