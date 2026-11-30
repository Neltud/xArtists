// Presentation only: a quote never authorizes a transaction.
export const DISPLAY_QUOTE_AGE_MS=60000
export function currentDisplayQuote(rows,identifier,now=Date.now()){
 if(!Array.isArray(rows)||typeof identifier!=='string'||!Number.isFinite(now))return null
 const matches=rows.filter(q=>q?.identifier===identifier&&Number.isSafeInteger(q.listingId)&&q.listingId>0&&
  typeof q.priceEgld==='string'&&/^[0-9]+(?:\.[0-9]+)?$/.test(q.priceEgld)&&
  typeof q.priceAtomic==='string'&&/^[1-9][0-9]*$/.test(q.priceAtomic)&&
  Number.isFinite(q.checkedAt)&&q.checkedAt<=now&&now-q.checkedAt<=DISPLAY_QUOTE_AGE_MS)
 return matches.length===1?matches[0]:null
}
