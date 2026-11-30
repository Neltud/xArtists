import test from 'node:test'
import assert from 'node:assert/strict'
import {loadSource} from './load-source.mjs'
const {verifyFactoryDelivery}=loadSource('src/lib/factoryDeliveryReceipt.ts')
const wallet='erd1mmh2j5y8esv2tmmyeau3hr4xa2u2te3zc3j9wumn3v5vm8uvsczqnucj5l',collection='ATELIER-abcdef',hash='a'.repeat(64)
const expected={data:'ESDTNFTCreate@'+Buffer.from(collection).toString('hex')+'@01@4e4654',at:1700000000000}
const identifier=collection+'-0100'
const fixture=()=>({txHash:hash,sender:wallet,receiver:wallet,value:'0',status:'success',timestamp:1700000000,data:btoa(expected.data),logs:{events:[{identifier:'ESDTNFTCreate',address:wallet,topics:[btoa(collection),btoa(String.fromCharCode(1,0)),btoa(String.fromCharCode(1)),'AA==']}]}})
const nft={identifier,collection,creator:wallet,type:'NonFungibleESDT',balance:'1',nonce:256}
async function check(tx,asset=nft){
 let reads=0
 const result=await verifyFactoryDelivery({hash,wallet,collection,expected,request:async(url,init)=>{
  assert.equal(init.method,'GET');assert.equal(init.credentials,'omit')
  reads++
  if(url.includes('/transactions/'))return Response.json(tx)
  assert.ok(url.endsWith('/nfts/'+identifier))
  return asset?Response.json(asset):new Response(null,{status:404})
 }})
 return {result,reads}
}
test('exact mint event derives NFT nonce and verifies current possession',async()=>{
 const {result,reads}=await check(fixture())
 assert.equal(result.status,'owned');assert.equal(result.identifier,identifier);assert.equal(reads,2)
})
test('creation remains distinct from current possession',async()=>{
 for(const a of [null,{...nft,balance:'0'},{...nft,creator:'other'},{...nft,nonce:257}]){
  const {result}=await check(fixture(),a);assert.equal(result.status,'created');assert.equal(result.identifier,identifier)
 }
})
test('wrong payload, hash, sender, missing or ambiguous creation event cannot prove NFT',async()=>{
 for(const tx of [{...fixture(),txHash:'b'.repeat(64)},{...fixture(),sender:'other'},{...fixture(),data:btoa('other')}]){
  const {result,reads}=await check(tx);assert.equal(result.status,'mismatch');assert.equal(reads,1)
 }
 for(const events of [[],[...fixture().logs.events,...fixture().logs.events],[{...fixture().logs.events[0],topics:[btoa(collection),'AA==','AQ==','AA==']}]]){
  const {result,reads}=await check({...fixture(),logs:{events}});assert.equal(result.status,'creation_unverified');assert.equal(reads,1)
 }
})
