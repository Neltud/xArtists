export const MARKET_URL: string
export const MARKET_FIELDS: string
export type RankKey = 'marketCap' | 'liquidity' | 'volume'
export interface MarketRow { id:string; ticker:string; price:number|null; marketCap:number|null; liquidity:number|null; volume:number|null; paused:boolean|null }
export function normalizeMarkets(raw:unknown):MarketRow[]
export function rankMarkets(rows:MarketRow[],key:RankKey):MarketRow[]
export function dataStatus(row:MarketRow):'pause-unknown'|'incomplete'|'no-activity'|'observed'
