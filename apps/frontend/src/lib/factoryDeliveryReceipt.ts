/** Read-only NFT creation and current possession receipt; never signs or sends. */
import {isValidCollectionId,matchesStudioMint,walletAddressToHex} from './studioOnChainMint'
import type {StudioExpectedMint} from './studioOnChainMint'

const API='https://api.multiversx.com'
type Receipt = {status:'invalid'|'unavailable'|'pending'|'mismatch'|'failed'|'creation_unverified'|'created'|'owned';identifier?:string;hash?:string;checkedAt?:string}
type Json=Record<string,any>
const base64=/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/
function decode(value:unknown){
 if(typeof value!=='string'||value.length>256||!base64.test(value))throw Error('invalid topic')
 return atob(value)
}
function unsigned(value:unknown){
 const bytes=decode(value)
 if(!bytes.length||bytes.length>8)throw Error('invalid nonce')
 let n=0n;for(const byte of bytes)n=(n<<8n)+BigInt(byte.charCodeAt(0))
 return n
}
async function read(request:typeof fetch,path:string,signal?:AbortSignal):Promise<Json|null>{
 try{
  const timeout=AbortSignal.timeout(8000)
  const response=await request(API+path,{method:'GET',cache:'no-store',credentials:'omit',redirect:'error',signal:signal?AbortSignal.any([signal,timeout]):timeout})
  if(!response.ok)return null
  const data=await response.json()
  return data&&typeof data==='object'&&!Array.isArray(data)?data:null
 }catch{return null}
}
export async function verifyFactoryDelivery({hash,wallet,collection,expected,request=fetch,signal}:{
 hash:string;wallet:string;collection:string;expected:StudioExpectedMint;request?:typeof fetch;signal?:AbortSignal
}):Promise<Receipt>{
 if(!/^[a-f0-9]{64}$/i.test(hash)||!isValidCollectionId(collection)||!Number.isSafeInteger(expected?.at)||expected.at<=0||typeof expected.data!=='string')return {status:'invalid'}
 try{walletAddressToHex(wallet)}catch{return {status:'invalid'}}
 const encoded=Array.from(new TextEncoder().encode(collection),x=>x.toString(16).padStart(2,'0')).join('')
 if(!expected.data.startsWith('ESDTNFTCreate@'+encoded+'@01@'))return {status:'invalid'}
 const normalized=hash.toLowerCase(),tx=await read(request,'/transactions/'+normalized+'?withLogs=true&withResults=true',signal)
 if(!tx||signal?.aborted)return {status:'unavailable',hash:normalized}
 if(tx.txHash!==normalized||!matchesStudioMint(tx,wallet,expected)||(tx.chainID!==undefined&&String(tx.chainID)!=='1'))return {status:'mismatch',hash:normalized}
 if(tx.status!=='success')return {status:['fail','failed','invalid'].includes(tx.status)?'failed':'pending',hash:normalized}
 const events=Array.isArray(tx.logs?.events)?tx.logs.events.filter((e:Json)=>e?.identifier==='ESDTNFTCreate'):[]
 if(events.length!==1)return {status:'creation_unverified',hash:normalized}
 let identifier:string,nonce:bigint
 try{
  const event=events[0]
  if(event.address!==wallet||!Array.isArray(event.topics)||event.topics.length!==4||decode(event.topics[0])!==collection||unsigned(event.topics[2])!==1n)throw Error('invalid event')
  nonce=unsigned(event.topics[1])
  if(nonce===0n)throw Error('invalid nonce')
  const h=nonce.toString(16)
  identifier=collection+'-'+(h.length%2?'0'+h:h)
 }catch{return {status:'creation_unverified',hash:normalized}}
 const asset=await read(request,'/accounts/'+encodeURIComponent(wallet)+'/nfts/'+encodeURIComponent(identifier),signal)
 if(signal?.aborted)return {status:'unavailable',hash:normalized}
 const checkedAt=new Date().toISOString()
 // Creation survives a later transfer; current possession requires a separate positive observation.
 const held=asset&&asset.identifier===identifier&&asset.collection===collection&&asset.creator===wallet&&asset.type==='NonFungibleESDT'&&String(asset.balance)==='1'&&Number.isSafeInteger(asset.nonce)&&BigInt(asset.nonce)===nonce
 return {status:held?'owned':'created',identifier,hash:normalized,checkedAt}
}
