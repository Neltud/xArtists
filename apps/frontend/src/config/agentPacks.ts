/**
 * Packs IA NFT — hiérarchie B2B :
 * - Pulse  = GOLD (full suite, HF signals)
 * - Yield  = SILVER (DeFi / LP / claim)
 * - Sentinel = PLATINUM (veille / RWA / zero-trust)
 *
 * MODÈLE COMMERCIAL (lock 2026-10-31 — GitBook #24) :
 * - Achat unique (crypto ou fiat) — PAS d'abonnement
 * - Plan Genesis V3 : 1 édition = 1 NFT unique (pas un SFT)
 *   (identité visuelle inspirée de l’univers artistique Nelson Tuduri)
 * - Droits d'accès liés au NFT : durables (aucune expiration annuelle)
 * - Whop xArtists = abonnement mensuel DISTINCT (voir docs/COMMERCIAL_MODEL.md)
 *
 * EUR list (Rule 1): 110 / 75 / 50
 * EGLD list (parité ref 100 € ≈ 30 EGLD): 33 / 22.5 / 15
 * Server-side source of truth at payment: services/access_pack/catalog.py + quote
 * Genesis planned caps: Pulse 111 · Yield 333 · Sentinel 777; no on-chain supply assertion
 */

import { PACK_PRICE_EGLD, PACK_PRICE_EUR } from './multichain'

export type PackId = 'pulse' | 'yield' | 'sentinel'

export type PackFeatures = {
  room: boolean
  commandHub: boolean
  commandRoom: boolean
  tca: boolean
  liaFull: boolean
  liveTapeFull: boolean
  tradingSignals: boolean
  defiSleeve: boolean
  riskAlerts: boolean
  agentStake: boolean
  signalIntensity: 1 | 2 | 3
  actionsPerWeek: string
}

const PULSE_FEATURES: PackFeatures = {
  room: true,
  commandHub: true,
  commandRoom: true,
  tca: true,
  liaFull: true,
  liveTapeFull: true,
  tradingSignals: true,
  defiSleeve: true,
  riskAlerts: true,
  agentStake: true,
  signalIntensity: 3,
  actionsPerWeek: 'plusieurs cycles / jour',
}

const YIELD_FEATURES: PackFeatures = {
  room: true,
  commandHub: true,
  commandRoom: true,
  tca: false,
  liaFull: false,
  liveTapeFull: false,
  tradingSignals: false,
  defiSleeve: true,
  riskAlerts: false,
  agentStake: true,
  signalIntensity: 2,
  actionsPerWeek: 'cycles DeFi réguliers',
}

const SENTINEL_FEATURES: PackFeatures = {
  room: true,
  commandHub: true,
  commandRoom: true,
  tca: false,
  liaFull: false,
  liveTapeFull: false,
  tradingSignals: false,
  defiSleeve: false,
  riskAlerts: true,
  agentStake: true,
  signalIntensity: 1,
  actionsPerWeek: 'alertes sparses',
}

export type PackVisual = {
  accent: string
  accentSoft: string
  border: string
  badge: string
  glow: string
  mediaMotif: string
}

export const PACK_VISUAL: Record<PackId, PackVisual> = {
  pulse: {
    accent: 'var(--xa-pack-pulse, #e8f5a8)',
    accentSoft: 'rgba(232, 245, 168, 0.12)',
    border: 'rgba(232, 245, 168, 0.35)',
    badge: 'GOLD',
    glow: '0 0 40px rgba(205, 245, 139, 0.15)',
    mediaMotif: 'Sfumato lumière · cristallin — série Tuduri',
  },
  yield: {
    accent: 'var(--xa-pack-yield, #c8ccc4)',
    accentSoft: 'rgba(200, 204, 196, 0.12)',
    border: 'rgba(200, 204, 196, 0.32)',
    badge: 'SILVER',
    glow: '0 0 32px rgba(200, 204, 196, 0.12)',
    mediaMotif: 'Lattice chrome · anneaux — série Tuduri',
  },
  sentinel: {
    accent: 'var(--xa-pack-sentinel, #a78bfa)',
    accentSoft: 'rgba(167, 139, 250, 0.12)',
    border: 'rgba(167, 139, 250, 0.32)',
    badge: 'PLATINUM',
    glow: '0 0 32px rgba(167, 139, 250, 0.14)',
    mediaMotif: 'Voile gardien · profondeur — série Tuduri',
  },
}

export const PACK_EDITION = {
  pulse: { maxSupply: 111, mintedMode: 'nft' as const, seriesName: 'Genesis Pulse', scarcity: 'rare' },
  yield: { maxSupply: 333, mintedMode: 'nft' as const, seriesName: 'Genesis Yield', scarcity: 'limited' },
  sentinel: { maxSupply: 777, mintedMode: 'nft' as const, seriesName: 'Genesis Sentinel', scarcity: 'open-limited' },
} as const

export const PACK_COMMERCIAL = {
  billing: 'one_time' as const,
  includesNft: true,
  rightsExpiry: 'none' as const,
  distinctFromWhop: true,
  artwork: 'unique_edition' as const, // 1 siège = 1 œuvre unique d’édition (visuel série Tuduri)
} as const

export type AgentPackProfile = {
  id: PackId
  name: string
  tagline: string
  tier: 'full' | 'limited_defi' | 'limited_guard'
  tierLabel: string
  icon: string
  signalIntensity: 1 | 2 | 3
  priceEgld: { min: number; max: number; list: number }
  priceEur: { min: number; max: number; list: number }
  entitlements: string[]
  features: PackFeatures
  maxSupply: number
  seriesName: string
  strategies: string[]
  activity: string
  color?: string
  borderClass?: string
  domain?: string
  risk?: string
  bps?: number
  /** Unset until merchant/DAO ratifies the commercial allocation; never infer it from bps. */
  shareOfPackPoolBps?: number
}

export const AGENT_PACKS: AgentPackProfile[] = [
  {
    id: 'pulse',
    name: 'Pulse',
    tagline: 'Pack GOLD — signaux HF · CC · TCA · LIA · multi-actifs',
    tier: 'full',
    tierLabel: 'GOLD',
    icon: '⚡',
    signalIntensity: 3,
    priceEgld: { min: 30, max: PACK_PRICE_EGLD.max, list: 33 },
    priceEur: { min: 50, max: PACK_PRICE_EUR.max, list: 110 },
    maxSupply: PACK_EDITION.pulse.maxSupply,
    seriesName: PACK_EDITION.pulse.seriesName,
    strategies: ['MICRO_ARB', 'MOMENTUM', 'MEAN_REVERSION', 'BOARD_TICK'],
    activity: 'Plusieurs cycles / jour — intensité max',
    entitlements: [
      'Achat unique prévu · œuvre NFT Genesis Pulse (édition limitée, droits durables)',
      'NFT pack Pulse + salle 3D Pulse',
      'Command Center complet (Hub + toutes salles)',
      'TCA Academy + LIA full',
      'Live tape + trading signals',
      'DeFi sleeve + risk alerts + agent stake',
    ],
    features: PULSE_FEATURES,
    color: 'text-[color:var(--xa-pack-pulse)]',
    borderClass: 'border-[color:var(--xa-pack-pulse)]/40',
    domain: 'trading',
    risk: 'active',
    bps: 10000,
  },
  {
    id: 'yield',
    name: 'Yield',
    tagline: 'Pack SILVER — DeFi / LP / claim · sleeve rendement',
    tier: 'limited_defi',
    tierLabel: 'SILVER',
    icon: '📈',
    signalIntensity: 2,
    priceEgld: { min: 20, max: 40, list: 22.5 },
    priceEur: { min: 30, max: 100, list: 75 },
    maxSupply: PACK_EDITION.yield.maxSupply,
    seriesName: PACK_EDITION.yield.seriesName,
    strategies: ['YIELD_OPT', 'LP_WATCH', 'COMPOUND_READ'],
    activity: 'Cycles DeFi réguliers — focus pool & staking',
    entitlements: [
      'Achat unique prévu · œuvre NFT Genesis Yield (édition limitée, droits durables)',
      'NFT pack Yield + salle 3D Yield',
      'Salle Command « Yield »',
      'DeFi sleeve + agent stake',
      'Accès hub limité (pas TCA / LIA full)',
    ],
    features: YIELD_FEATURES,
    color: 'text-[color:var(--xa-pack-yield)]',
    borderClass: 'border-[color:var(--xa-pack-yield)]/40',
    domain: 'defi',
    risk: 'moderate',
    bps: 5000,
  },
  {
    id: 'sentinel',
    name: 'Sentinel',
    tagline: 'Pack PLATINUM — veille · RWA · zero-trust · risk sleeve',
    tier: 'limited_guard',
    tierLabel: 'PLATINUM',
    icon: '🛡️',
    signalIntensity: 1,
    priceEgld: { min: 12, max: 30, list: 15 },
    priceEur: { min: 20, max: 90, list: 50 },
    maxSupply: PACK_EDITION.sentinel.maxSupply,
    seriesName: PACK_EDITION.sentinel.seriesName,
    strategies: ['GUARD', 'ALERT', 'DRAWDOWN_WATCH', 'BOARD_ALERT'],
    activity: 'Alertes sparses — focus protection & conformité',
    entitlements: [
      'Achat unique prévu · œuvre NFT Genesis Sentinel (édition limitée, droits durables)',
      'NFT pack Sentinel + salle 3D Sentinel',
      'Salle Command « Sentinel » uniquement',
      'Alertes risk / drawdown board',
      'Certification RWA / zero-trust gates',
    ],
    features: SENTINEL_FEATURES,
    color: 'text-[color:var(--xa-pack-sentinel)]',
    borderClass: 'border-[color:var(--xa-pack-sentinel)]/40',
    domain: 'security',
    risk: 'guard',
    bps: 2500,
  },
]

/**
 * Historical read-only mainnet snapshot, not a transaction quote.
 * From docs/ops/AGENTS_PACK_PRICE_MATRIX_2026-11-08.json.
 * The list prices above (33/22.5/15 EGLD) are catalog anchors only.
 * Never derive buyPack transaction value from those anchors or this staleable snapshot.
 */
export const AGENT_PACK_SC_SNAPSHOT = {
  observedAt: '2026-11-08T18:40:00Z',
  isPayable: false,
  pricesEgld: { pulse: 1, yield: 5, sentinel: 2.5 },
  commerceGo: false,
} as const

/**
 * Verified public MultiversX API readback, scoped to NFT MEDIA ONLY.
 * Observed 2026-11-09. Not a live subscription or a price quote.
 * https://api.multiversx.com/collections/<ticker>/nfts?size=20
 *
 * All six indexed pack NFTs return uris: [""]. The Pulse #005 token
 * is absent. This evidence must never turn on a commercial mint gate.
 */
export const AGENT_PACK_MEDIA_SNAPSHOT = {
  observedDate: '2026-11-09',
  source: 'MultiversX public mainnet collection NFT index',
  isLive: false,
  commerceGo: false,
  packs: {
    pulse: { indexed: 4, nonEmptyMediaUris: 0, nonce5Present: false },
    yield: { indexed: 1, nonEmptyMediaUris: 0 },
    sentinel: { indexed: 1, nonEmptyMediaUris: 0 },
  },
  indexedTotal: 6,
  mediaReadyTotal: 0,
} as const

export const AGENT_PACKS_EUR = {
  pulse: { id: 'pulse', name: 'Pulse Pack (Gold)', priceEur: 110, priceCents: 11000 },
  yield: { id: 'yield', name: 'Yield Pack (Silver)', priceEur: 75, priceCents: 7500 },
  sentinel: { id: 'sentinel', name: 'Sentinel Pack (Platinum)', priceEur: 50, priceCents: 5000 },
} as const

export function isFullPack(id: PackId | string): boolean {
  return id === 'pulse'
}

export function mergePackFeatures(packs: PackId[]): PackFeatures {
  const base: PackFeatures = {
    room: false,
    commandHub: false,
    commandRoom: false,
    tca: false,
    liaFull: false,
    liveTapeFull: false,
    tradingSignals: false,
    defiSleeve: false,
    riskAlerts: false,
    agentStake: false,
    signalIntensity: 1,
    actionsPerWeek: '—',
  }
  const order: PackId[] = ['sentinel', 'yield', 'pulse']
  for (const id of order) {
    if (!packs.includes(id)) continue
    const f =
      id === 'pulse' ? PULSE_FEATURES : id === 'yield' ? YIELD_FEATURES : SENTINEL_FEATURES
    base.room = base.room || f.room
    base.commandHub = base.commandHub || f.commandHub
    base.commandRoom = base.commandRoom || f.commandRoom
    base.tca = base.tca || f.tca
    base.liaFull = base.liaFull || f.liaFull
    base.liveTapeFull = base.liveTapeFull || f.liveTapeFull
    base.tradingSignals = base.tradingSignals || f.tradingSignals
    base.defiSleeve = base.defiSleeve || f.defiSleeve
    base.riskAlerts = base.riskAlerts || f.riskAlerts
    base.agentStake = base.agentStake || f.agentStake
    base.signalIntensity = Math.max(base.signalIntensity, f.signalIntensity) as 1 | 2 | 3
  }
  if (packs.includes('pulse')) base.actionsPerWeek = PULSE_FEATURES.actionsPerWeek
  else if (packs.includes('yield')) base.actionsPerWeek = YIELD_FEATURES.actionsPerWeek
  else if (packs.includes('sentinel')) base.actionsPerWeek = SENTINEL_FEATURES.actionsPerWeek
  return base
}

export function getPack(id: PackId | string): AgentPackProfile | undefined {
  return AGENT_PACKS.find(p => p.id === id)
}

export function packMaxSupply(id: PackId): number {
  return PACK_EDITION[id].maxSupply
}
