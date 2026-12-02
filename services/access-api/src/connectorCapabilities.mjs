/**
 * Public capability inventory, not a transaction router or remote health probe.
 * Never infer a live account from key presence, or expose keys or wallet addresses.
 */
const item = (role, status, mode = 'off') => ({role, status, mode})
export function connectorCapabilities({moonpay={},paybox={},payboxCheckout=false,postgresConfigured=false}={}) {
  const validMode=(mode, allowed)=>allowed.includes(mode)?mode:'off'
  const moonMode=moonpay.ready===true?validMode(moonpay.mode,['test','live']):'off'
  const payMode=paybox.ready===true?validMode(paybox.mode,['preprod','prod']):'off'
  return {
    moonpay:{...item('fiat_onramp',moonMode!=='off'?'configured_unverified':'adapter_present',moonMode),assets:['egld'],merchantVerified:false},
    paybox_verifone:{...item('fiat_merchant',payMode!=='off'?'configured_unverified':'adapter_present',payMode),checkoutConfigured:payboxCheckout===true&&payMode!=='off'&&paybox.devise==='978'&&postgresConfigured===true,merchantVerified:false},
    stripe:item('fiat_merchant','sandbox_adapter_present','sandbox'),
    paybox_wallet:item('agent_wallet','connection_required'),
    multiversx:item('chain_read_and_user_sign','adapter_present'),
    solana:item('chain_read_and_user_sign','network_review_required'),
    evm:item('chain_read_and_user_sign','adapter_required'),
    bitcoin:item('chain_read','adapter_required'),
    dex_aggregator:item('crypto_quote','route_review_required'),
    bridge:item('crosschain_settlement','adapter_required'),
    postgres:item('order_ledger',postgresConfigured===true?'configured_unverified':'configuration_required'),
    filebase:item('media_storage','adapter_present'),
    market_data:item('market_observations','source_review_required'),
  }
}
