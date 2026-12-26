import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mainnetQueryAllowed,walletNetworkForQuery,mainnetBatchAllowed} from '../src/lib/liveNetwork.mjs'
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
test('URL establishes scope synchronously; stale storage cannot select a blockchain',()=>{
 for(const q of ['', '?network=multiversx', '?tab=opensea'])assert.equal(walletNetworkForQuery(q),'multiversx')
 for(const q of ['?network=solana','?network=ethereum','?network=testnet','?network=','?network=multiversx&network=solana'])assert.equal(mainnetQueryAllowed(q),false)
 assert.doesNotMatch(read('context/NetworkContext.tsx'),/localStorage\.getItem/)
})
test('direct legacy wallet and marketplace URLs are closed, no standard wallet connection',()=>{
 for(const p of ['pages/WalletPage.tsx','pages/MarketplacePage.tsx','pages/DaoPage.tsx'])assert.match(read(p),/network==='solana'\?<NetworkClosed/)
 const source=read('context/SolanaWalletContext.tsx')
 assert.doesNotMatch(source,/feature\.connect|getWallets\(\)\.get|registry\.on/)
 assert.match(source,/const CLOSED:Value=/)
})
test('chain guard rejects foreign receiver, ambiguous chain and closed fallback before signing',()=>{
 const receiver='erd1'+'a'.repeat(58)
 for(const tx of [{receiver},{receiver,chainID:'1'},{receiver,chainId:'1'}])assert(mainnetBatchAllowed([tx]))
 for(const tx of [{receiver,chainID:'D'},{receiver,chainID:'1',chainId:'solana'},{receiver,chainID:'T'},{receiver,network:'solana'},{receiver:'SolanaAddress'}])assert(!mainnetBatchAllowed([tx]))
 assert(!mainnetBatchAllowed([]))
 const bridge=read('providers/bootstrapSendTx.ts')
 const gate=bridge.indexOf('if(!mainnetLocationAllowed()||!mainnetBatchAllowed(requested))')
 assert(gate>=0)
 for(const boundary of ['const transport=chooseSdkV5Transport','await ensureXPortalSession()','return await sdkV5SendOnce']){
  const at=bridge.indexOf(boundary,bridge.indexOf('w.__xartistsSendTx = async'))
  assert(at>gate,`mainnet guard must precede ${boundary}`)
 }
 assert.match(read('lib/xportalWc.ts'),/if\(!mainnetLocationAllowed\(\)\|\|!mainnetBatchAllowed\(plains\)\)/)
 assert.match(read('hooks/useSendTransaction.ts'),/!mainnetBatchAllowed\(transactions\)/)
})
