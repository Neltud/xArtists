import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('new Genesis public plan aligns with server and keeps old reference archival',()=>{
 const cfg=read('src/config/commercialTargets.ts'),server=read('../../services/access-api/src/genesisPreview.mjs')
 for(const [id,eur,cap] of [['pulse',110,111],['yield',75,333],['sentinel',50,777]]){
 assert.match(cfg,new RegExp("id: '"+id+"'[^\\n]*targetEur: "+eur+", cap: "+cap))
 assert.ok(server.includes(id+':Object.freeze({cap:'+cap+','))
 }
 assert.match(cfg,/PUBLIC_PURCHASE_ENABLED = false/)
})
test('selection panel uses read-only endpoint and rejects any active response',()=>{
 const s=read('src/components/packs/GenesisPaymentPreview.tsx')
 assert.match(s,/method:'GET'/);assert.match(s,/checkout_enabled!==false/);assert.match(s,/reservation_enabled!==false/);assert.match(s,/route_certified!==false/);assert.match(s,/recipient!==null/)
 assert.doesNotMatch(s,/sendTransaction|signTransaction|localStorage|window.location.assign/)
 assert.ok(read('src/pages/PackLandingPage.tsx').includes('<GenesisPaymentPreview pack={id}'))
})
