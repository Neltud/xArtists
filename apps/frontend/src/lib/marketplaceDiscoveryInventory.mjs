import {withMarketplaceAbort} from './verifiedMarketplaceBuy.mjs'
import {isMarketplaceArtwork} from './marketplaceArtwork.mjs'

const API='https://api.multiversx.com'
const NFT=/^[A-Za-z0-9]{3,12}-[a-f0-9]{6}-[a-f0-9]{2,16}$/i

/** Browse-only inventory. Neither ownership nor escrow presence authorizes a sale. */
export async function readDiscoveryInventory(address,{request=fetch,signal,timeoutMs=9000}={}){
  return withMarketplaceAbort(async active=>{
    const response=await request(API+'/accounts/'+encodeURIComponent(address)+'/nfts?size=60',
      {signal:active,cache:'no-store'})
    if(!response.ok)throw Error('nft_api_unavailable')
    const data=await response.json()
    if(!Array.isArray(data))throw Error('nft_api_invalid')
    return data.filter(item=>item&&typeof item==='object'&&isMarketplaceArtwork(item)&&
      NFT.test(String(item.identifier||''))&&
      (typeof item.balance==='string'||Number.isSafeInteger(item.balance))&&/^[1-9][0-9]*$/.test(String(item.balance))).slice(0,24)
  },{signals:[signal],timeoutMs})
}
