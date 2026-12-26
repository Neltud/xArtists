import type {VerifiedMarketplaceQuote,VerifiedMarketplaceBid,VerifiedMarketplaceBidSnapshot} from './verifiedMarketplaceBuy.mjs'
export type NativeBidWallet={connected?:boolean;address?:string;canAttemptSign?:boolean;isLiaAddress?:boolean;method?:string|null;xportalAddress?:string|null}
type Permissions={canPlace:boolean;canWithdraw:boolean;canAccept:false;reason:string|null}
export declare function sameNativeListing(a:VerifiedMarketplaceQuote|undefined,b:VerifiedMarketplaceQuote|undefined):boolean
export declare function sameNativeBid(a:VerifiedMarketplaceBid|undefined,b:VerifiedMarketplaceBid|undefined):boolean
export declare function nativeBidPermissions(options:{quote:VerifiedMarketplaceQuote;snapshot?:VerifiedMarketplaceBidSnapshot|null;wallet?:NativeBidWallet;gate?:boolean;now?:number}):Permissions
export declare function normalizeNativeBidAmount(text:string):{decimal:string;amountAtomic:string}|null
export declare function prepareNativeBidIntent(options:{action:'place'|'withdraw';quote:VerifiedMarketplaceQuote;shown:VerifiedMarketplaceBidSnapshot|null;freshSnapshot:VerifiedMarketplaceBidSnapshot;wallet:NativeBidWallet;gate:boolean;amountText?:string;now?:number}):{ok:false;reason:string}|{ok:true;action:'place';listingId:number;decimal:string;amountAtomic:string}|{ok:true;action:'withdraw';listingId:number}
