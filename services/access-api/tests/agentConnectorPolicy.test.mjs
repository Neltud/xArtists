import test from 'node:test'
import assert from 'node:assert/strict'
import {agentConnectorAllowed} from '../src/agentConnectorPolicy.mjs'
test('only explicit read-only tools are eligible for a future gateway',()=>{
 assert.equal(agentConnectorAllowed('paybox','get_portfolio'),true)
 assert.equal(agentConnectorAllowed('moonpay','token_balance_list'),true)
 for(const tool of ['request_swap','request_transfer','request_payment','request_wallet_sign','request_secret','pay_x402','get_buy_link','list_credentials','get_request','use_plugin','discover_plugins','buy','unknown']) {
  assert.equal(agentConnectorAllowed('paybox',tool),false)
  assert.equal(agentConnectorAllowed('moonpay',tool),false)
 }
 assert.equal(agentConnectorAllowed('__proto__','get_portfolio'),false)
 assert.equal(agentConnectorAllowed('other','get_portfolio'),false)
})
