import {test} from 'node:test'
import assert from 'node:assert/strict'
import {currentDisplayQuote,DISPLAY_QUOTE_AGE_MS} from '../src/lib/marketplaceDisplayQuotes.mjs'
const now=1_000_000,id='ART-abcdef-01'
const row={listingId:3,identifier:id,priceEgld:'10',priceAtomic:'10000000000000000000',checkedAt:now-1000}
test('exact recent contract quote is available for display only',()=>{
 assert.equal(currentDisplayQuote([row],id,now),row)
 assert.equal(currentDisplayQuote([row],id+'2',now),null)
})
test('unavailable, stale, future, malformed or ambiguous quotes fail closed',()=>{
 for(const rows of [[],null,[{...row,checkedAt:now-DISPLAY_QUOTE_AGE_MS-1}],[{...row,checkedAt:now+1}],[{...row,priceEgld:'NaN'}],[{...row,priceAtomic:'0'}],[row,{...row,listingId:4}]])assert.equal(currentDisplayQuote(rows,id,now),null)
})
