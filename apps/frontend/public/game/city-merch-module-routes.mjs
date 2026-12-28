// Canonical sourcing map, not a catalog of real supplier agreements or access gates.
// 45 service buildings + 3 community sites: physical purchasing is deliberately limited.
const plans={
 'world-rights':['support',[],'studio'],app:['discovery',[],'market'],maison:['discovery',[],'market'],
 daily:['content',[],'market'],museum:['sourcing',['fine-art-print','framing'],'studio'],
 auction:['separate-original-art',[],'rwa'],rwa:['separate-original-art',[],'history'],
 market:['showroom',['pod-textile','pod-accessories','fine-art-print'],'payments'],
 tours:['discovery',[],'guide'],analytics:['support',[],'market'],
 editions:['sourcing',['art-books','stationery','fine-art-print'],'market'],
 venues:['sourcing',['pod-textile','event-merchandise'],'market'],
 studio:['design',['pod-textile','embroidery','fine-art-print'],'world-rights'],
 'gallery-builder':['design',['framing','art-display'],'studio'],
 'nft-factory':['digital-only',[],'studio'],twin:['digital-only',[],'studio'],
 academy:['sourcing',['art-supplies','stationery'],'market'],ads:['support',[],'market'],
 lia:['support',[],'command'],agents:['support',[],'command'],command:['operations',[],'history'],
 lightning:['digital-only',[],'command'],lab:['support',[],'studio'],simulation:['digital-only',[],'analytics'],
 entities:['partner-register',[],'command'],trading:['finance-only',[],'guide'],tro:['finance-only',[],'guide'],
 'tro-crosschain':['finance-only',[],'guide'],staking:['finance-only',[],'guide'],liquidity:['finance-only',[],'guide'],
 hatom:['finance-only',[],'guide'],burnify:['finance-only',[],'guide'],dao:['governance',[],'guide'],
 sale:['separate-finance',[],'market'],tip:['separate-donations',[],'guide'],
 wallet:['finance-only',[],'guide'],portfolio:['finance-only',[],'guide'],packs:['digital-only',[],'agents'],
 account:['support',[],'history'],identity:['support',[],'account'],payments:['payment-gate',[],'history'],
 history:['delivery-and-support',[],'account'],status:['support',[],'history'],legal:['compliance',[],'world-rights'],
 guide:['discovery',[],'market'],'civic-hall':['discovery',[],'market'],
 'collective-gallery':['sourcing',['fine-art-print','framing'],'studio'],
 'makers-house':['sourcing',['art-supplies','pod-textile','embroidery'],'studio']
};
export const merchModuleRoutes=Object.freeze(Object.fromEntries(Object.entries(plans).map(([id,[role,families,nextModule]])=>
 [id,Object.freeze({id,role,supplierFamilies:Object.freeze(families),nextModule,partnerConfirmed:false,checkoutEnabled:false})])));
export const merchRouteFor=id=>typeof id==='string'&&Object.hasOwn(merchModuleRoutes,id)?merchModuleRoutes[id]:null;
