import test from 'node:test'
import assert from 'node:assert/strict'
import {connectorCapabilities} from '../src/connectorCapabilities.mjs'
test('defaults fail closed and distinguish independent payment rails',()=>{
 const c=connectorCapabilities()
 assert.equal(c.moonpay.status,'adapter_present')
 assert.equal(c.paybox_wallet.status,'connection_required')
 assert.equal(c.paybox_verifone.checkoutConfigured,false)
 assert.equal(c.stripe.mode,'sandbox')
 assert.equal(c.bridge.status,'adapter_required')
})
test('key presence is not merchant verification and no credentials leak',()=>{
 const c=connectorCapabilities({moonpay:{ready:true,mode:'live',secretKey:'SECRET-ONE'},paybox:{ready:true,mode:'prod',devise:'978',hmacKey:'SECRET-TWO'},payboxCheckout:true,postgresConfigured:true})
 assert.equal(c.moonpay.merchantVerified,false)
 assert.equal(c.paybox_verifone.merchantVerified,false)
 assert.equal(c.paybox_verifone.checkoutConfigured,true)
 assert.doesNotMatch(JSON.stringify(c),/SECRET-ONE|SECRET-TWO/)
})
test('mismatched currency, mode or missing store keeps checkout configuration false',()=>{
 for(const paybox of [{ready:true,mode:'prod',devise:'840'},{ready:true,mode:'unexpected',devise:'978'}]){
  assert.equal(connectorCapabilities({paybox,payboxCheckout:true,postgresConfigured:true}).paybox_verifone.checkoutConfigured,false)
 }
 assert.equal(connectorCapabilities({paybox:{ready:true,mode:'prod',devise:'978'},payboxCheckout:true}).paybox_verifone.checkoutConfigured,false)
})
