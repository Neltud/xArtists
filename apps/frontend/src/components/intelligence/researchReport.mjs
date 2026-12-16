// Private, local-only import. Never a source of executable commands.
const MODES = ['breakout', 'fade', 'mom']
const STAGES = ['train', 'test', 'stress']
const finite = n => typeof n === 'number' && Number.isFinite(n)
const count = n => Number.isSafeInteger(n) && n >= 0
const validTime = n => Number.isSafeInteger(n) && n > 0 && n < 8640000000000000
export function parseResearchReport(text) {
  if (typeof text !== 'string' || text.length > 5000000) throw new Error('invalid_size')
  const r = JSON.parse(text)
  if (!r || r.source !== 'Binance Futures BTCUSDT' || r.decision !== 'ABSTAIN' ||
      r.executable !== false || r.live_trading !== false || r.funding_enabled !== false ||
      r.commercial_admission !== 'ABSTAIN' || r.license_status !== 'unverified' ||
      !count(r.bar_count) || r.bar_count < 100 || !count(r.funding_count) ||
      !validTime(r.first_ms) || !validTime(r.last_ms) || !validTime(r.split_ms) ||
      !(r.first_ms < r.split_ms && r.split_ms < r.last_ms) ||
      r.last_ms-r.first_ms !== (r.bar_count-1)*900000) throw new Error('invalid_report')
  const results = MODES.map(mode => {
    const stages = STAGES.map(stage => {
      const s = r.results?.[mode]?.[stage]
      if (!s || s.capital_initial !== 121 || !finite(s.capital_final) ||
          !finite(s.return_pct) || !finite(s.funding_pnl) || !finite(s.fees) || s.fees < 0 ||
          !finite(s.close_mark_drawdown_pct) || s.close_mark_drawdown_pct < 0 ||
          !count(s.trade_count) || !count(s.wins) || s.wins > s.trade_count ||
          !Array.isArray(s.journal) || s.journal.length !== s.trade_count ||
          Math.abs(s.return_pct - (s.capital_final/121-1)*100) > 0.00001 ||
          s.journal.some(t => !t || t.simulated !== true || !finite(t.net_pnl)) ||
          Math.abs(s.journal.reduce((a,t)=>a+t.net_pnl,0) - (s.capital_final-121)) > 0.00001) {
        throw new Error('invalid_metrics')
      }
      return { stage, capitalFinal:s.capital_final, returnPct:s.return_pct, trades:s.trade_count,
        wins:s.wins, fees:s.fees, funding:s.funding_pnl, drawdown:s.close_mark_drawdown_pct }
    })
    return { mode, stages }
  })
  return { barCount:r.bar_count, fundingCount:r.funding_count, firstMs:r.first_ms,
    lastMs:r.last_ms, splitMs:r.split_ms, results }
}
