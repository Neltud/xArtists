// Market discovery only: never an executable quote, signal, or permission to trade.
export const MARKET_FIELDS = 'identifier,ticker,type,decimals,isPaused,price,marketCap,totalLiquidity,totalVolume24h'
export const MARKET_URL = 'https://api.multiversx.com/tokens?size=100&sort=marketCap&order=desc&fields=' + MARKET_FIELDS
const metric = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null
export function normalizeMarkets(raw) {
  if (!Array.isArray(raw)) throw new Error('Invalid market payload')
  const seen = new Set(), rows = []
  for (const t of raw) {
    if (!t || t.type !== 'FungibleESDT' || typeof t.identifier !== 'string' || !/^[A-Z0-9]{3,10}-[a-f0-9]{6}$/.test(t.identifier) || seen.has(t.identifier)) continue
    seen.add(t.identifier)
    rows.push({id:t.identifier,ticker:t.identifier.split('-')[0],price:metric(t.price),marketCap:metric(t.marketCap),liquidity:metric(t.totalLiquidity),volume:metric(t.totalVolume24h),paused: t.isPaused === false ? false : t.isPaused === true ? true : null})
  }
  if (!rows.length) throw new Error('No valid fungible ESDT data')
  return rows
}
export function rankMarkets(rows,key) {
  if (!['marketCap','liquidity','volume'].includes(key)) throw new Error('Invalid ranking')
  return [...rows].sort((a,b)=>(b[key]??-1)-(a[key]??-1)||a.id.localeCompare(b.id))
}
export function dataStatus(row) {
  if(row.paused!==false) return 'pause-unknown'
  if(row.price===null||row.price<=0||row.liquidity===null||row.volume===null) return 'incomplete'
  if(row.liquidity===0||row.volume===0) return 'no-activity'
  return 'observed'
}
