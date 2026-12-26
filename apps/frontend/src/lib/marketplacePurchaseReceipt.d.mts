export type MarketplaceReceiptStatus =
  | 'invalid' | 'unavailable' | 'pending' | 'failed'
  | 'mismatch' | 'delivery_unverified' | 'verified'
export type MarketplaceReceiptResult = Readonly<{
  status: MarketplaceReceiptStatus
  hash?: string
}>
export declare function verifyMarketplacePurchaseReceipt(args?: {
  hash?: string
  address?: string
  request?: typeof fetch
}): Promise<MarketplaceReceiptResult>

export declare function verifyLiveListingReceipt(options:{hash:string;address:string;quote:import('./verifiedMarketplaceBuy.mjs').VerifiedMarketplaceQuote;request?:typeof fetch}):Promise<{status:MarketplaceReceiptStatus;hash?:string}>

export declare function verifySellerListingReceipt(options:{hash:string;address:string;identifier:string;priceAtomic:string;request?:typeof fetch}):Promise<MarketplaceReceiptResult & {listingId?:number}>

export declare function recoverCityPurchase(options:{hash:string;address:string;request?:typeof fetch}):Promise<MarketplaceReceiptResult & {identifier?:string;listingId?:number}>

/** A valid-looking hash is only a lookup URL, never evidence of settlement. */
export declare function marketplaceReceiptExplorerUrl(hash:unknown):string|null
export declare function marketplaceReceiptMessage(status:MarketplaceReceiptStatus,fr:boolean):string
