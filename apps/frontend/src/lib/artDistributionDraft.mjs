/** Local drafting only. No platform account, API call, listing, sale, wallet or payment. */
const ROLES=['artist','gallery','collector']
const KINDS=['original','edition','digital']
const STOCK=['unlisted','listed','reserved','sold','unknown']
const CHANNELS=['artmajeur','catawiki','artfinder','saatchi','artsy','etsy','ebay']
const MAX_FILE=16*1024*1024,MAX_TOTAL=32*1024*1024,MAX_IMAGES=5
const text=(value,n)=>{if(value==null||value==='')return '';if(typeof value!=='string'||value.trim().length>n||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))throw new Error('incomplete_dossier');return value.trim()}
const requireText=(value,n,min=1)=>{const s=text(value,n);if(s.length<min)throw new Error('incomplete_dossier');return s}
function eur(value){
 if(value===''||value==null)return null
 const s=typeof value==='string'?value.trim().replace(',','.'):''
 if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(s)||Number(s)<=0)throw new Error('invalid_price')
 const [whole,fraction='']=s.split('.');return (BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'))).toString()
}
export const artDistributionChannels=Object.freeze({
 artmajeur:{name:'ArtMajeur',workflow:'partner_review',url:'https://www.artmajeur.com/en/support/sellers/2/how-to-use-the-artmajeur-api/1264'},
 catawiki:{name:'Catawiki',workflow:'manual_review',url:'https://www.catawiki.com/en/stories/6436-inventory-discipline-how-top-sellers-avoid-costly-mistakes'},
 artfinder:{name:'Artfinder',workflow:'manual_review',url:'https://www.artfinder.com/sell/'},
 saatchi:{name:'Saatchi Art',workflow:'manual_review',url:'https://support.saatchiart.com/hc/en-us/articles/15608810313883-Can-I-sell-Artworks-if-I-am-not-the-artist'},
 artsy:{name:'Artsy',workflow:'partner_review',url:'https://developers.artsy.net/v2/docs/partners'},
 etsy:{name:'Etsy',workflow:'partner_review',url:'https://developers.etsy.com/documentation/tutorials/listings/'},
 ebay:{name:'eBay',workflow:'partner_review',url:'https://developer.ebay.com/api-docs/sell/static/inventory/inventory-item-to-offer.html'},
})
function channels(role,kind,stock,selected){
 return selected.map(id=>{
  const c=artDistributionChannels[id]
  let reason='seller_and_content_review'
  if(stock!=='unlisted')reason=kind==='digital'?'rights_or_availability_hold':'physical_stock_hold'
  else if(id==='artmajeur'&&role==='collector')reason='professional_seller_review'
  else if(id==='catawiki'&&kind==='digital')reason='digital_not_in_pilot'
  else if(id==='artfinder'&&(role==='collector'||kind==='digital'))reason='seller_or_medium_outside_pilot'
  else if(id==='saatchi'&&(role!=='artist'||kind==='digital'))reason='seller_or_medium_outside_pilot'
  else if(id==='artsy'&&role!=='gallery')reason='gallery_partnership_required'
  else if(id==='etsy'&&role!=='artist')reason='creativity_policy_review'
  else if(id==='ebay'&&kind==='digital')reason='digital_not_in_pilot'
  return {id,name:c.name,workflow:c.workflow,policyUrl:c.url,reason,requiresExclusiveReservation:id==='catawiki'&&kind!=='digital',eligible:null,publication:'not_submitted'}
 })
}
export function artDistributionManifest(input){
 if(!input||!ROLES.includes(input.role)||!KINDS.includes(input.kind)||!STOCK.includes(input.stock))throw new Error('incomplete_dossier')
 if(input.rightsConfirmed!==true)throw new Error('rights_not_confirmed')
 const ids=input.channels
 if(!Array.isArray(ids)||ids.length===0||ids.length>CHANNELS.length||new Set(ids).size!==ids.length||ids.some(id=>!CHANNELS.includes(id)))throw new Error('invalid_channels')
 const {role,kind,stock}=input
 const work={title:requireText(input.title,120),artist:requireText(input.artist,100),kind,medium:requireText(input.medium,100),year:text(input.year,32),
  dimensions:kind==='digital'?null:requireText(input.dimensions,120),condition:kind==='digital'?null:requireText(input.condition,500),
  provenance:requireText(input.provenance,1000),description:requireText(input.description,2000,12)}
 return {schema:'xartists-distribution-draft/v1',status:'private_draft',listingEnabled:false,transactionEnabled:false,role,work,
  rights:{sellerDeclaration:true,ownershipVerified:false,licenseGranted:false},
  stock:{declared:stock,physicalUnique:kind==='original',synchronized:false,hold:stock!=='unlisted'},
  price:{currency:'EUR',askingCents:eur(input.price),quote:false},
  channels:channels(role,kind,stock,ids),images:[]}
}
// Plain uncompressed ZIP (STORE) to make the private handoff openable without a custom app.
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0})
const crc32=bytes=>{let c=0xffffffff;for(const b of bytes)c=(c>>>8)^crcTable[(c^b)&255];return (c^0xffffffff)>>>0}
function zipStore(entries){
 const encoder=new TextEncoder(),locals=[],centrals=[];let offset=0,centralSize=0
 for(const [name,data] of entries){
  const n=encoder.encode(name),crc=crc32(data),local=new Uint8Array(30+n.length),v=new DataView(local.buffer)
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x21,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);local.set(n,30)
  const central=new Uint8Array(46+n.length),w=new DataView(central.buffer)
  w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,0x21,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);central.set(n,46)
  locals.push(local,data);centrals.push(central);offset+=local.length+data.length;centralSize+=central.length
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true)
 return new Blob([...locals,...centrals,end],{type:'application/zip'})
}
const magic=(bytes,mime)=>mime==='image/jpeg'&&bytes.length>4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpg':
 mime==='image/png'&&bytes.length>8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)?'png':
 mime==='image/webp'&&bytes.length>12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'webp':null
export async function exportArtDistribution(input,files){
 const manifest=artDistributionManifest(input)
 if(!Array.isArray(files)||files.length<1||files.length>MAX_IMAGES||files.some(f=>!(f instanceof Blob)||f.size<=0||f.size>MAX_FILE)||files.reduce((sum,f)=>sum+f.size,0)>MAX_TOTAL)throw new Error('invalid_images')
 const entries=[];let i=0
 for(const f of files){
  const bytes=new Uint8Array(await f.arrayBuffer()),ext=magic(bytes,f.type)
  if(!ext)throw new Error('invalid_image_format')
  const path='images/'+String(++i).padStart(2,'0')+'.'+ext
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  manifest.images.push({path,bytes:bytes.length,mime:f.type,sha256:hash})
  entries.push([path,bytes])
 }
 const encoder=new TextEncoder()
 const readme='xArtists · dossier privé / private draft\n\nAucune annonce soumise. Aucun paiement, NFT ou licence transféré. / No listing submitted. No payment, NFT or licence transferred.\n\nVérifier l’admissibilité, les droits, frais, exclusivités, stock, transport, retours et conditions de chaque plateforme avant toute annonce. Les empreintes vérifient les octets, pas l’authenticité. / Check each platform’s eligibility, rights, fees, exclusivity, stock, shipping, returns and terms before listing. Hashes verify bytes, not authenticity.\n\nLes photos peuvent contenir des métadonnées personnelles : vérifier et nettoyer avant diffusion externe. / Photos may contain private metadata: review and remove it before external publication.\n'
 return {manifest,blob:zipStore([['dossier.json',encoder.encode(JSON.stringify(manifest,null,2))],['README.txt',encoder.encode(readme)],...entries])}
}
