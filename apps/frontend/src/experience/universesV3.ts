// Presentation taxonomy only: no route, role, access or transaction changes.
export type Universe='gallery'|'editorial'|'atelier'|'factory'|'terminal'|'genesis'|'wallet'|'finance'|'governance'|'support'
const explicit:Record<string,Universe>={
 market:'gallery',museum:'gallery',auction:'gallery',rwa:'gallery',editions:'gallery',venues:'gallery',tours:'gallery',maison:'editorial',daily:'editorial',
 studio:'atelier','gallery-builder':'atelier','nft-factory':'factory',twin:'atelier','world-rights':'atelier',academy:'atelier',ads:'atelier',
 lia:'terminal',analytics:'terminal',command:'terminal',lightning:'terminal',lab:'terminal',simulation:'terminal',entities:'terminal',history:'terminal',
 agents:'genesis',packs:'wallet',wallet:'wallet',portfolio:'wallet',account:'wallet',identity:'wallet',payments:'wallet',
 dao:'governance',tro:'finance','tro-crosschain':'finance',staking:'finance',liquidity:'finance',trading:'finance',hatom:'finance',burnify:'finance',sale:'finance',tip:'finance',
 app:'support',status:'support',legal:'support',guide:'support',
}
export function universeFor(id:string,group:string):Universe {
 return explicit[id]??({explore:'gallery',create:'atelier',intelligence:'terminal',finance:'finance',workspace:'wallet'} as Record<string,Universe>)[group]??'support'
}
type Action={to:string;fr:string;en:string}
const action=(to:string,fr:string,en:string):Action=>({to,fr,en})
const wallet=action('/wallet','Mon wallet','My wallet'),studio=action('/studio','Creator Studio','Creator Studio'),market=action('/marketplace','Marketplace','Marketplace'),factory=action('/nft-factory','NFT Factory','NFT Factory'),dao=action('/dao','Gouvernance','Governance'),tro=action('/tro','Token TRO','TRO token'),liquidity=action('/lp','Pools de liquidité','Liquidity pools'),packs=action('/my-packs','My Packs','My Packs'),agents=action('/agents','Collections Genesis','Genesis collections')
const related:Record<string,Action[]>={
 market:[studio,action('/museum','Art World','Art World')],museum:[market,action('/create/gallery','Créer une exposition','Create an exhibition')],
 studio:[factory,market], 'nft-factory':[studio,action('/create/gallery','Expositions','Exhibitions')],
 wallet:[packs,tro,liquidity], packs:[wallet,agents],agents:[packs,action('/offres','Offres et informations','Offers and information')],
 dao:[tro,liquidity,wallet],tro:[dao,liquidity,wallet],liquidity:[tro,dao,wallet],staking:[tro,dao,wallet],
 daily:[action('/museum','Art World','Art World'),market],
}
export function universeLinks(id:string):readonly Action[]{return related[id]??[]}
