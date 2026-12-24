// Actual authored free plots. The catalogue is a discovery map, not a land registry.
import {freeParcels,parcels,buildings} from './city-map.mjs';
const labels=Object.freeze({
 'parcel-free-1':['A01 · Atelier des arts','Atelier, galerie ou résidence'],
 'parcel-free-2':['C02 · Avenue des créateurs','Galerie marchande ou boutique'],
 'parcel-free-3':['C03 · Jardin culturel','Espace culturel communautaire'],
});
export const plotCatalogue=Object.freeze(freeParcels().map(p=>{
 const [x0,z0,x1,z1]=p.rect,[name,use]=labels[p.id];
 const door=Object.freeze({x:x0+.3,z:z1-.3});
 return Object.freeze({id:p.id,name,use,district:'Quartier communautaire',area:(x1-x0)*(z1-z0),rect:Object.freeze([...p.rect]),door,parcel:true,previewPath:'/game/studio.html?parcel='+encodeURIComponent(p.id),sale:'not_open'});
}));
export const plotById=id=>plotCatalogue.find(p=>p.id===id)||null;
// No configured amount, beneficiary, ownership registry or payment activation
// is implied by a free plot on the spatial map.
export function parcelSaleInfo(id){
 const p=plotById(id);return p?{id:p.id,status:'not_open',currency:'EGLD',amount:null,receiver:null,purchaseAvailable:false,previewAvailable:true,ownership:'not_verified'}:null;
}

// Design manifest only. Asset references are local cadastre keys, NOT issued token IDs.
export const cadastralTitles=Object.freeze(parcels.map(p=>Object.freeze({
 ref:'city:land:'+p.id,parcelId:p.id,kind:'virtual-land-title',districtId:p.districtId,rect:Object.freeze([...p.rect]),buildingId:p.buildingId,
 use:p.use,tokenId:null,collectionId:null,chain:'multiversx',status:'not_minted',saleEligible:!p.buildingId,rights:'in_game_use_only',owner:null
})));
export const architecturalTitles=Object.freeze(buildings.map(b=>Object.freeze({
 ref:'city:building:'+b.id,buildingId:b.id,parcelRef:'city:land:parcel-'+b.id,kind:'virtual-building-title',name:b.name,group:b.group,
 tokenId:null,collectionId:null,chain:'multiversx',status:'not_minted',saleEligible:false,rights:'in_game_use_only',owner:null
})));
