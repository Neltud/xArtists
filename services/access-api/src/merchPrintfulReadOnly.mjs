import { createHash } from 'node:crypto';

// Printful v1: https://developers.printful.com/docs/
// Deliberately no order endpoint, file uploads, arbitrary URL or implicit FX.
const ORIGIN = 'https://api.printful.com';
const MAX_BYTES = 1_000_000;
const positiveId = n => Number.isSafeInteger(n) && n > 0;
const hash = raw => createHash('sha256').update(raw).digest('hex');
const str = (v, max = 180) => typeof v === 'string' && v.length <= max ? v : null;
const amount = value => {
  if (typeof value !== 'string' || !/^\d{1,7}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
};
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(value + 'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value ? value : null;
}
async function request(path, { method = 'GET', headers = {}, body, fetchImpl, timeoutMs }) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) throw new TypeError('invalid_timeout');
  let res;
  try {
    res = await fetchImpl(ORIGIN + path, { method, headers: { accept: 'application/json', ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
  } catch { throw new Error('printful_transport_failure'); }
  if (!res.ok) throw new Error('printful_http_failure_' + res.status);
  if (!res.body || Number(res.headers.get('content-length')) > MAX_BYTES) throw new Error('printful_bad_body');
  const reader = res.body.getReader();
  let length = 0;
  const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BYTES) { await reader.cancel(); throw new Error('too_large'); }
      chunks.push(Buffer.from(value));
    }
  } catch { throw new Error('printful_bad_body'); }
  const bytes = Buffer.concat(chunks);
  let json;
  try { json = JSON.parse(bytes.toString('utf8')); }
  catch { throw new Error('printful_bad_json'); }
  if (json?.code !== 200 || json.result == null) throw new Error('printful_bad_response');
  return { result: json.result, sourceEvidenceSha256: hash(bytes) };
}


const READ_SCOPES = new Set(['orders/read','sync_products/read','file_library/read','webhooks/read','product_templates/read']);

/** Verify a server-configured private token's actual permissions. No order data is read. */
export async function inspectPrintfulReadOnlyToken({token, operatorAuthorized,
  fetchImpl=globalThis.fetch,timeoutMs=8000,now=Date.now}={}) {
  if(operatorAuthorized!==true||typeof token!=='string'||!/^[\x21-\x7e]{1,2048}$/.test(token))
    throw new TypeError('printful_token_preflight_required');
  const {result,sourceEvidenceSha256}=await request('/oauth/scopes',{
    headers:{authorization:'Bearer '+token},fetchImpl,timeoutMs});
  if(!Array.isArray(result.scopes)||result.scopes.length>50||
    result.scopes.some(x=>typeof x?.scope!=='string'||x.scope.length>80))throw new Error('printful_bad_scopes');
  const scopes=[...new Set(result.scopes.map(x=>x.scope))].sort();
  const readOnly=scopes.length>0&&scopes.every(x=>READ_SCOPES.has(x));
  return {provider:'printful',observedAt:now(),tokenAuthenticated:true,
    readOnly,scopeCount:scopes.length,readScopes:scopes.filter(x=>READ_SCOPES.has(x)),
    sourceEvidenceSha256,checkoutAllowed:false,dispatchAllowed:false};
}

/** Public GET, no account needed; price/stock are observations, never a sales quote. */
export async function fetchPrintfulVariant(variantId, { fetchImpl = globalThis.fetch, timeoutMs = 8000, now = Date.now } = {}) {
  if (!positiveId(variantId)) throw new TypeError('invalid_variant');
  const { result, sourceEvidenceSha256 } = await request('/products/variant/' + variantId, { fetchImpl, timeoutMs });
  const { variant: v, product: p } = result;
  if (v?.id !== variantId || !positiveId(v.product_id) || p?.id !== v.product_id) throw new Error('printful_variant_mismatch');
  const currency = ['EUR', 'USD', 'GBP'].includes(p.currency) ? p.currency : null;
  return { provider: 'printful', source: 'catalog_observation', sourceEvidenceSha256,
    observedAt: now(), variantId, productId: p.id, name: str(v.name), size: str(v.size, 40),
    color: str(v.color, 80), currency, catalogPriceMinor: currency ? amount(v.price) : null,
    reportedInStock: typeof v.in_stock === 'boolean' ? v.in_stock : null,
    euStockStatus: str(v.availability_status?.find?.(r => r?.region === 'EU')?.status, 40),
    techniques: Array.isArray(p.techniques) ? p.techniques.slice(0, 20).map(t => str(t?.key, 40)).filter(Boolean) : [],
    quoteConfirmed: false, availabilityConfirmed: false, deliveryConfirmed: false, dispatchAllowed: false };
}

/** Estimates only, immediately before an operator's planned order review.
 * France country-only pilot: no personal destination fields or artwork sent.
 * OAuth token must be supplied by an authorized server operator, never from browser.
 */
export async function estimatePrintfulShipping({ variantId, quantity, country, token, storeId, operatorAuthorized,
  fetchImpl = globalThis.fetch, timeoutMs = 8000, now = Date.now } = {}) {
  if (operatorAuthorized !== true || typeof token !== 'string' || !/^[\x21-\x7e]{1,2048}$/.test(token)
    || !positiveId(variantId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 100 || country !== 'FR'
    || (storeId !== undefined && !positiveId(storeId))) throw new TypeError('shipping_preflight_required');
  const permissions=await inspectPrintfulReadOnlyToken({token,operatorAuthorized,fetchImpl,timeoutMs,now});
  if(!permissions.readOnly)throw new Error('printful_read_only_token_required');
  const { result, sourceEvidenceSha256 } = await request('/shipping/rates', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json',
      ...(storeId === undefined ? {} : { 'X-PF-Store-Id': String(storeId) }) },
    body: { recipient: { country_code: 'FR' }, items: [{ variant_id: variantId, quantity }], currency: 'EUR' },
    fetchImpl, timeoutMs,
  });
  if (!Array.isArray(result) || result.length > 100) throw new Error('printful_bad_shipping');
  const rates = result.map(r => {
    const minDeliveryDate = date(r?.minDeliveryDate), maxDeliveryDate = date(r?.maxDeliveryDate);
    if (!r || r.currency !== 'EUR' || amount(r.rate) === null || !str(r.id, 100)) throw new Error('printful_bad_shipping_rate');
    return { id: r.id, rateCents: amount(r.rate), currency: 'EUR', minDeliveryDate,
      maxDeliveryDate: minDeliveryDate && maxDeliveryDate && minDeliveryDate <= maxDeliveryDate ? maxDeliveryDate : null };
  });
  return { provider: 'printful', source: 'country_only_shipping_estimate', observedAt: now(),
    sourceEvidenceSha256, country, variantId, quantity, rates,
    quoteConfirmed: false, deliveryConfirmed: false, dispatchAllowed: false };
}
