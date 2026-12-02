export const MAX_CRYPTO_AGE_MS:number
export const MAX_BLOCK_AGE_MS:number
export function summarizeCrypto(rows:{group:string;symbol:string;usd:number|null;at?:number;change24h?:number|null}[],now?:number):{count:number;up:number;down:number;flat:number;oldestAt:number}|null
export function parseLatestMvxBlock(raw:unknown,now?:number):{nonce:number;hash:string;at:number}|null
