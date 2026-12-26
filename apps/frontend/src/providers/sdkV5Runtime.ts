/** Local migration candidate. NativeAuth exchange and WebView activation remain unwired. */
import type { Transaction } from '@multiversx/sdk-core'
import { sdkDappConfig } from '../config/sdkDapp'
import { mainnetLocationAllowed, MAINNET_ONLY } from '../lib/liveNetwork.mjs'
import { parseXPortalAccountNonce } from '../lib/xportalSignGuards.mjs'
import { sdkV5Signables, sdkV5ExpectedWire, sdkV5CheckSignedBatch } from '../lib/sdkV5Signable'
import type { DappProvider } from '@multiversx/sdk-dapp/out/providers/DappProvider/DappProvider'

type SdkType='extension'|'webview'
let initialization:Promise<void>|null=null
let active:{provider:DappProvider;address:string;type:SdkType}|null=null
let activationGeneration=0

/** Invoke only from a new, explicit wallet connect action, never on a guest visit. */
export async function activateV5Provider(type:SdkType,expectedAddress:string):Promise<void>{
 if(!mainnetLocationAllowed()||!/^erd1[a-z0-9]{58}$/i.test(expectedAddress))throw Error(MAINNET_ONLY)
 const generation=++activationGeneration
 active=null
 if(!initialization){
  initialization=(async()=>{
   const [{initApp},{EnvironmentsEnum},{InMemoryStorage}]=await Promise.all([
    import('@multiversx/sdk-dapp/out/methods/initApp/initApp.mjs'),
    import('@multiversx/sdk-dapp/out/types/enums.types.mjs'),
    import('@multiversx/sdk-dapp/out/store/storage/inMemoryStorage.mjs'),
   ])
   const storage=new InMemoryStorage()
   await initApp({storage:{getStorageCallback:()=>storage},dAppConfig:{environment:EnvironmentsEnum.mainnet,nativeAuth:false,providers:{walletConnect:{walletConnectV2ProjectId:sdkDappConfig.walletConnectV2ProjectId}}}})
  })()
 }
 await initialization
 const {ProviderFactory}=await import('@multiversx/sdk-dapp/out/providers/ProviderFactory.mjs')
 const provider=await ProviderFactory.create({type})
 if(!provider||!provider.isInitialized()||provider.getType()!==type)throw Error('sdk_provider_unavailable')
 const login=await provider.login()
 const address=await provider.getProvider().getAddress()
 if(generation!==activationGeneration||!login||login.address!==expectedAddress||address!==expectedAddress||!mainnetLocationAllowed())throw Error('sdk_account_unverified')
 active={provider,address,type}
}
export function sdkV5CurrentSession(){return active?{address:active.address,type:active.type}:null}
export function cancelV5Activation(){activationGeneration++}
export function clearV5Session(){activationGeneration++;const previous=active;active=null;void previous?.provider.logout().catch(()=>{})}
export async function trySdkV5Send(txs:unknown[],expectedAddress:string,displayInfo?:{processingMessage?:string;successMessage?:string;errorMessage?:string}):Promise<{sessionId:string;hashes:string[];trackingId:string|null}|null>{
 const session=active
 if(!session)return null // no call started, no signature possible
 if(!mainnetLocationAllowed()||session.address!==expectedAddress||await session.provider.getProvider().getAddress()!==expectedAddress)throw Error('sdk_account_unverified')
 const response=await fetch(`https://api.multiversx.com/accounts/${expectedAddress}`,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000)})
 if(!response.ok)throw Error('xportal_nonce_unavailable')
 const nonce=parseXPortalAccountNonce(await response.json())
 const signables=sdkV5Signables(txs,expectedAddress,nonce)
 const expected=sdkV5ExpectedWire(signables)
 const {TransactionManager}=await import('@multiversx/sdk-dapp/out/managers/TransactionManager/TransactionManager.mjs')
 if(active!==session||!mainnetLocationAllowed())throw Error('sdk_account_unverified')
 const signed:Transaction[]=await session.provider.signTransactions(signables)
 sdkV5CheckSignedBatch(signed,expected)
 if(active!==session||!mainnetLocationAllowed()||await session.provider.getProvider().getAddress()!==expectedAddress)throw Error('sdk_account_unverified')
 const manager=TransactionManager.getInstance()
 const sent=await manager.send(signed)
 if(!Array.isArray(sent)||sent.length!==signed.length||sent.some(t=>Array.isArray(t)||!(/^[0-9a-f]{64}$/i.test(t?.hash??''))))throw Error('sdk_submission_unconfirmed')
 const hashes=(sent as Array<{hash:string}>).map(t=>t.hash)
 // The public bridge historically returns a real transaction hash. The SDK's
 // tracking-session identifier is separate and must never turn into an Explorer URL.
 let trackingId:string|null=null
 try {trackingId=await manager.track(sent,{transactionsDisplayInfo:displayInfo})||null}catch{ /* broadcast hashes are still evidence; never retry send */ }
 return {sessionId:hashes[hashes.length-1],hashes,trackingId}
}
