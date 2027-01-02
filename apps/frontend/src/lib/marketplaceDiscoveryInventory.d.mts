export type DiscoveryNft={identifier?:string;name?:string;collection?:string;balance?:number|string;url?:string;media?:Array<{url?:string;thumbnailUrl?:string}>}
export declare function readDiscoveryInventory(address:string,options?:{request?:typeof fetch;signal?:AbortSignal;timeoutMs?:number}):Promise<DiscoveryNft[]>
