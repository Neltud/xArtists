import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPrintfulVariant, estimatePrintfulShipping, inspectPrintfulReadOnlyToken } from '../src/merchPrintfulReadOnly.mjs';
const catalog = { code: 200, result: { variant: { id: 4018, product_id: 71, name:'Blank shirt',
  size:'L', color:'Black', price:'11.95', in_stock:true, availability_status:[{region:'EU',status:'in_stock'}] },
  product: { id:71, currency:'EUR', techniques:[{key:'DTG'}] } } };
const response = value => new Response(JSON.stringify(value), { status: 200 });
test('catalog GET reads documented endpoint with no credentials, does not certify quote', async () => {
  const x = await fetchPrintfulVariant(4018, {fetchImpl: async (url, opts) => {
    assert.equal(url, 'https://api.printful.com/products/variant/4018');
    assert.equal(opts.method,'GET'); assert.equal(opts.redirect,'error');
    assert.equal(opts.headers.authorization,undefined); return response(catalog);
  }, now:()=>123});
  assert.equal(x.catalogPriceMinor,1195); assert.equal(x.euStockStatus,'in_stock');
  assert.equal(x.availabilityConfirmed,false); assert.equal(x.quoteConfirmed,false);
  assert.match(x.sourceEvidenceSha256,/^[a-f0-9]{64}$/);
});
test('rejects injection, wrong variant and malformed price', async () => {
  await assert.rejects(fetchPrintfulVariant('4018/../../orders'), /invalid_variant/);
  await assert.rejects(fetchPrintfulVariant(999, {fetchImpl:async()=>response(catalog)}), /mismatch/);
  const x=structuredClone(catalog);x.result.variant.price='1e2';
  assert.equal((await fetchPrintfulVariant(4018,{fetchImpl:async()=>response(x)})).catalogPriceMinor,null);
});
test('no shipping request without explicit authorization, token, correct country', async () => {
  let calls=0; const f=async()=>{calls++;return response({code:200,result:[]})};
  const base={variantId:4018,quantity:1,country:'FR',token:'test-token',fetchImpl:f};
  await assert.rejects(estimatePrintfulShipping(base),/preflight/);
  await assert.rejects(estimatePrintfulShipping({...base,operatorAuthorized:true,country:'US'}),/preflight/);
  assert.equal(calls,0);
});
test('shipping endpoint sends only country and variant, never order or address; estimates remain blocked', async () => {
  const x = await estimatePrintfulShipping({variantId:4018,quantity:1,country:'FR',token:'secret',
    operatorAuthorized:true, address:'private address', fetchImpl:async(url, opts)=>{
      if(url.endsWith('/oauth/scopes'))return response({code:200,result:{scopes:[{scope:'orders/read'}]}});
      assert.equal(url,'https://api.printful.com/shipping/rates');
      assert.equal(opts.method,'POST');assert.equal(opts.headers.authorization,'Bearer secret');
      assert.deepEqual(JSON.parse(opts.body),{recipient:{country_code:'FR'},items:[{variant_id:4018,quantity:1}],currency:'EUR'});
      return response({code:200,result:[{id:'STANDARD',rate:'4.50',currency:'EUR',
        minDeliveryDate:'2027-01-03',maxDeliveryDate:'2027-01-06'}]});
    }});
  assert.equal(x.rates[0].rateCents,450);assert.equal(x.deliveryConfirmed,false);
  assert.equal(x.dispatchAllowed,false);assert.ok(!JSON.stringify(x).includes('secret'));
});
test('API failures, non-EUR shipping and oversized payload are not silently accepted', async () => {
  await assert.rejects(fetchPrintfulVariant(4018,{fetchImpl:async()=>new Response('',{status:429})}),/429/);
  await assert.rejects(fetchPrintfulVariant(4018,{fetchImpl:async()=>new Response('x'.repeat(1000001))}),/bad_body/);
  await assert.rejects(estimatePrintfulShipping({variantId:4018,quantity:1,country:'FR',token:'test',operatorAuthorized:true,
    fetchImpl:async(url)=>url.endsWith('/oauth/scopes')?response({code:200,result:{scopes:[{scope:'orders/read'}]}}):response({code:200,result:[{id:'STANDARD',rate:'1.00',currency:'USD'}]})}),/bad_shipping_rate/);
});

test('authenticated token probe rejects unknown or write permissions without exposing token',async()=>{
 const fetchImpl=async(url,opts)=>{
  assert.equal(url,'https://api.printful.com/oauth/scopes');assert.equal(opts.method,'GET');
  return response({code:200,result:{scopes:[{scope:'orders/read'},{scope:'orders'}]}});
 };
 const r=await inspectPrintfulReadOnlyToken({token:'secret',operatorAuthorized:true,fetchImpl});
 assert.equal(r.tokenAuthenticated,true);assert.equal(r.readOnly,false);
 assert.ok(!JSON.stringify(r).includes('secret'));
 await assert.rejects(estimatePrintfulShipping({variantId:4018,quantity:1,country:'FR',token:'secret',
 operatorAuthorized:true,fetchImpl}),/read_only_token_required/);
});
