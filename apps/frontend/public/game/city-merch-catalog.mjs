// Concept collection using original brand masters. No stock, checkout or price promise.
// One collection displayed inside the existing GH-03 showroom, not a new module.
export const MERCH_UNIT_ID='GH-03';
export const merchDesigns=Object.freeze({print:"/brands/merch/xartists-cross-print.svg",embroidery:"/brands/merch/xartists-cross-embroidery.svg",edition:"/brands/merch/xartists-atelier-edition.svg"});
const F=Object.freeze;
export const merchFamilies=F(['textile','art','accessoires']);
export const MERCH_SKU_COUNT=12;
export const merchCollection=F([
 F({sku:'XART-TEE',name:'T-shirt xArtists',technique:'Impression',targetCents:2990,shape:'shirt'}),
 F({sku:'XART-HOOD',name:'Sweat xArtists',technique:'Broderie',targetCents:5990,shape:'hoodie'}),
 F({sku:'XART-CAP',name:'Casquette xArtists',technique:'Broderie',targetCents:2990,shape:'cap'}),
 F({sku:'XART-BAG',name:'Sac xArtists',technique:'Impression',targetCents:null,shape:'bag'}),
 F({sku:'XART-PRINT',name:'Reproduction xArtists',technique:'Impression d’art',targetCents:2490,shape:'print'}),
 F({sku:'XART-NOTE',name:'Carnet xArtists',technique:'Couverture imprimée',targetCents:null,shape:'notebook'}),
 F({sku:'XART-POLO',name:'Polo xArtists',technique:'Broderie',targetCents:null,shape:'shirt'}),
 F({sku:'XART-JACKET',name:'Veste xArtists',technique:'Écusson cousu',targetCents:null,shape:'hoodie'}),
 F({sku:'XART-POSTER',name:'Affiche Atelier',technique:'Impression d’art',targetCents:null,shape:'print'}),
 F({sku:'XART-CANVAS',name:'Toile Atelier',technique:'Impression d’art',targetCents:null,shape:'print'}),
 F({sku:'XART-POUCH',name:'Pochette xArtists',technique:'Impression',targetCents:null,shape:'bag'}),
 F({sku:'XART-PATCH',name:'Écusson xArtists',technique:'Broderie',targetCents:null,shape:'cap'})
].map((p,i)=>F({...p,family:[0,1,6,7].includes(i)?'textile':[4,8,9].includes(i)?'art':'accessoires',displayedInRack:i<6,currency:'EUR',status:'concept',stock:null,checkoutEnabled:false,artworkApproved:false,designPath:p.shape==='print'?merchDesigns.edition:['Broderie','Écusson cousu'].includes(p.technique)?merchDesigns.embroidery:merchDesigns.print})));
export const MERCH_DISCLOSURE='Collection en préparation · concepts 3D, tarifs indicatifs TTC · aucun produit disponible à la commande.';
export function merchDossier(){
 return merchFamilies.map(f=>f+' : '+merchCollection.filter(p=>p.family===f).map(p=>p.name+' ('+(p.targetCents===null?'prix à confirmer':(p.targetCents/100).toFixed(2).replace('.',',')+' € indicatifs')+')').join(', ')).join(' | ');
}
// Original stylized display props, confined to existing rack; no new collision.
export function addMerchShelf(m,o,y,level,M,P){
 const side=Math.sign(o.x),x=o.x-side*.14,z=o.z;
 const ink=M([.09,.12,.17],'fabric'),cream=M([.88,.82,.68],'fabric'),gold=P.bronze;
 const B=(dx,dy,dz,w,h,d,c)=>m.box(x+side*dx,y+dy,z+dz,w,h,d,c);
 // Two diagonals form the original xArtists cross; face points into the public aisle.
 const LOGO=(offset,cy,cz,scale)=>{const a=scale/2,t=scale*.125;
  const P=(u,v)=>[x+side*offset,y+cy+v,z+cz+side*u];
  for(const sign of [-1,1]){const q=[[-a,-sign*a-t],[a,sign*a-t],[a,sign*a+t],[-a,-sign*a+t]];
   m.quad(...q.map(([u,v])=>P(u,v)),gold);}
 };
 for(let j=0;j<2;j++){
  const dz=j?1.09:-1.09,p=merchCollection.filter(item=>item.displayedInRack)[level*2+j];
  if(!p)continue;
  if(p.shape==='shirt'||p.shape==='hoodie'){
   const c=p.shape==='shirt'?cream:ink;
   B(0,.09,dz,.29,.45,.48,c);
   for(const a of [-1,1])B(0,.35,dz+a*.31,.28,.16,.17,c);
   LOGO(-.151,.30,dz-.11,.12);
   if(p.shape==='hoodie')B(.04,.48,dz,.35,.15,.22,ink);
  }else if(p.shape==='cap'){
   B(0,.09,dz,.43,.13,.42,ink);
   B(-.27,.09,dz,.23,.04,.32,ink);
   LOGO(-.225,.17,dz,.06);
  }else if(p.shape==='bag'){
   B(0,.09,dz,.28,.39,.42,cream);
   for(const a of [-1,1])B(0,.48,dz+a*.11,.08,.15,.04,cream);
   B(0,.60,dz,.08,.035,.25,cream);
   LOGO(-.145,.27,dz,.13);
  }else if(p.shape==='print'){
   B(0,.09,dz,.13,.54,.48,P.walnut);
   B(-.077,.13,dz,.025,.46,.40,P.white);
   B(-.094,.18,dz-.07,.014,.29,.13,gold);
   B(-.094,.33,dz+.09,.014,.17,.12,P.dark);
  }else{
   B(0,.09,dz,.20,.39,.32,ink);
   B(-.11,.12,dz,.015,.32,.26,gold);
   B(-.122,.18,dz,.01,.17,.14,ink);
  }
 }
}


// Two original low-poly torso mannequins on the existing GH-03 plinth.
// Their feet, shoulders and stands remain inside the original collision footprint.
export function addMerchMannequins(m,o,M,P){
 const {x,z,h}=o,side=Math.sign(x),ink=M([.09,.12,.17],'fabric'),cream=M([.88,.82,.68],'fabric');
 for(const [j,color] of [ink,cream].entries()){
  const zz=z+(j?1:-1)*.23;
  m.box(x,h,zz,.40,.045,.36,P.bronze);m.box(x,h+.045,zz,.055,.20,.055,P.dark);
  m.box(x,h+.24,zz,.24,.49,.30,color);
  m.box(x,h+.54,zz-.19,.20,.13,.08,color);m.box(x,h+.54,zz+.19,.20,.13,.08,color);
  m.prism(x,h+.73,zz,.075,.14,P.white,8,.055);
  const a=.055,t=.014,face=x-side*.122;
  for(const sign of [-1,1]){const q=[[-a,-sign*a-t],[a,sign*a-t],[a,sign*a+t],[-a,-sign*a+t]];
   m.quad(...q.map(([u,v])=>[face,h+.51+v,zz+side*u]),P.bronze);}
 }
}
export const MERCH_VENDOR_ROLE='Conseiller xArtists · collections et échantillons';
export const MERCH_VENDOR_GREETING='Découvre les trois collections. Les échantillons et les commandes sont encore soumis à validation.';
