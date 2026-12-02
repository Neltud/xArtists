/**
 * Genesis V3 product plan. The legacy contract observations are NOT the
 * pricing authority for this new collection plan. No executable checkout.
 */
import {PACK_FIAT_CENTS} from './quote.mjs'
const plan=Object.freeze({
 pulse:Object.freeze({cap:111,collection_candidate:'XAIPLS-2cf72b'}),
 yield:Object.freeze({cap:333,collection_candidate:'XAIYLD-987e24'}),
 sentinel:Object.freeze({cap:777,collection_candidate:'XAISNT-3d8a6b'}),
})
const networks=Object.freeze({
 multiversx:Object.freeze(['EGLD','TRO','USDC','USDT','WBTC','WETH','MEX']),
 solana:Object.freeze(['SOL','USDC','USDT']),
 ethereum:Object.freeze(['ETH','USDC','USDT','WBTC']),
 base:Object.freeze(['ETH','USDC']),
 bitcoin:Object.freeze(['BTC']),
 bnb:Object.freeze(['BNB','USDC','USDT']),
})
const TTL=180000
const flags=()=>({preview_only:true,checkout_enabled:false,mint_enabled:false,reservation_enabled:false,settlement_verified:false})
export function genesisPlan(id){
 if(typeof id!=='string'||!Object.hasOwn(plan,id))return null
 return {id,...plan[id],target_cents:PACK_FIAT_CENTS[id],currency:'EUR',edition_type:'unique_nft',remaining:null,collection_verified:false,contract_address:null,...flags()}
}
export function genesisCatalog(){
 return {schema:'xartists.genesis_catalog.v1',...flags(),collections:Object.keys(plan).map(genesisPlan),
 networks:Object.entries(networks).map(([id,assets])=>({id,assets:assets.map(symbol=>({symbol,token_identifier:id==='multiversx'&&symbol==='TRO'?'TRO-94c925':id==='multiversx'&&symbol==='EGLD'?'EGLD':null,route_certified:false}))})),
 fiat_onramp:{provider:'moonpay',purpose:'wallet_funding_only'},card_payment:{provider:'paybox_verifone',purpose:'separate_merchant_services'},agent_wallet:{provider:'paybox_sh',purpose:'separate_wallet_connection'}}
}
function rateReference(env,now){
 // No caller-supplied rate and no stale or undated default. This is a
 // manually admitted reference, not a live provider feed or executable quote.
 if(env.GENESIS_EGLD_RATE_APPROVED!=='1')return null
 const raw=String(env.GENESIS_EGLD_EUR_RATE||'')
 if(!/^\d{1,8}(?:\.\d{1,6})?$/.test(raw))return null
 const [whole,fraction='']=raw.split('.')
 const micro=BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0'))
 if(micro<=0n)return null
 const observed=Date.parse(env.GENESIS_EGLD_RATE_OBSERVED_AT||'')
 if(!Number.isFinite(observed)||observed>now||now-observed>=TTL)return null
 const source=String(env.GENESIS_EGLD_RATE_SOURCE||'')
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,63}$/.test(source))return null
 return {micro,observed,source}
}
export function genesisPreview({pack,network,asset},{env=process.env,now=Date.now()}={}){
 const p=genesisPlan(pack)
 if(!p||typeof network!=='string'||!Object.hasOwn(networks,network)||!networks[network].includes(asset))
  return {ok:false,error:'unsupported_genesis_selection',...flags()}
 const common={ok:true,schema:'xartists.genesis_preview.v1',...flags(),pack_id:p.id,network,asset,target_cents:p.target_cents,currency:'EUR',amount_atomic:null,amount_display:null,expires_at:null,source:null,observed_at:null,route_certified:false,recipient:null}
 if(network!=='multiversx'||asset!=='EGLD')return {...common,status:'route_not_certified'}
 const reference=rateReference(env,now)
 if(!reference)return {...common,status:'reference_rate_unavailable'}
 const numerator=BigInt(p.target_cents)*10000n*10n**18n
 const amount=(numerator+reference.micro-1n)/reference.micro
 const units=amount/10n**18n, decimals=(amount%10n**18n).toString().padStart(18,'0').replace(/0+$/,'')
 return {...common,status:'indicative_only',amount_atomic:amount.toString(),amount_display:units.toString()+(decimals?'.'+decimals:''),expires_at:new Date(reference.observed+TTL).toISOString(),observed_at:new Date(reference.observed).toISOString(),source:reference.source}
}
