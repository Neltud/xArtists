/** Wallet activation policy: only MultiversX mainnet is supported. */
export function mainnetQueryAllowed(search=''){
 const values=new URLSearchParams(search).getAll('network');
 return values.length===0||values.every(value=>value==='multiversx');
}
/** A stale saved selection cannot select a wallet or override an explicit URL. */
export function walletNetworkForQuery(search=''){
 return mainnetQueryAllowed(search)?'multiversx':'solana';
}
export function mainnetLocationAllowed(){
 return typeof window==='undefined'||mainnetQueryAllowed(window.location.search);
}
/** Validate before any SDK, wallet hook, xPortal or fallback. Legacy plain
 * MX drafts omit chainID; their receiver must still be a MultiversX address. */
export function mainnetBatchAllowed(list){
 return Array.isArray(list)&&list.length>0&&list.every(tx=>{
  if(!tx||typeof tx!=='object'||Array.isArray(tx))return false;
  if(typeof tx.receiver!=='string'||!/^erd1[a-z0-9]{58}$/i.test(tx.receiver))return false;
  return (tx.chainID===undefined||tx.chainID==='1')&&(tx.chainId===undefined||tx.chainId==='1')&&
   (tx.network===undefined||tx.network==='multiversx'||tx.network==='mainnet');
 });
}
export const MAINNET_ONLY='MultiversX mainnet uniquement — aucune signature sur ce réseau.';
