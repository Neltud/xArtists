// Catalog only: never treats a client click or wallet balance as proof.
export const economicMissions=Object.freeze([
 Object.freeze({id:'collect-art',title:'Collectionneur',action:'purchase-artwork',proof:'confirmed-settled-purchase',freeAlternative:'curatorial-selection'}),
 Object.freeze({id:'sell-art',title:'Artiste',action:'sell-artwork',proof:'confirmed-settled-sale',freeAlternative:'curated-exhibition'}),
 Object.freeze({id:'provide-lp',title:'Liquidité',action:'deposit-liquidity',proof:'confirmed-lp-deposit',freeAlternative:'liquidity-education'})
]);
export const xartToken=Object.freeze({requestedTicker:'XART',previousDraftTicker:'ARTX',network:'MultiversX',tokenId:null,status:'identity-pending',transfersEnabled:false,rewardsEnabled:false});
export function missionCatalog(){return economicMissions.map(m=>({...m,status:'unverified'}))}
