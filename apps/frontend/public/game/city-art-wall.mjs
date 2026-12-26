// Display-only selection of current, on-chain verified Marketplace listings.
// A listing or its image never authorizes payment or creates a sale.
export const ART_AGE_MS=60000;
export const ART_WALL_PLACES=Object.freeze(['market','museum','maison','gallery-builder','collective-gallery']);
export function artWallFrames(room){
 if(!ART_WALL_PLACES.includes(room?.id))return [];
 // The Marketplace hall has a real splayed rear perimeter. Four narrower
 // aligned mounts fit its straight rear bay; slot numbering/data stays exact.
 if(room.id==='market'&&room.zone==='hall'&&!room.retail&&room.form?.family==='splayed'){
  const w=Math.min(2.4,room.width*.15),h=Math.min(2.3,room.height-1.6);
  return [-.27,-.09,.09,.27].map((x,i)=>({slot:i,x:x*room.width,y:1.04,z:-room.depth/2+.30,w,h}));
 }
 const w=Math.min(2.65,room.width/5.4),h=Math.min(2.3,room.height-1.6);
 return [-.36,-.12,.12,.36].map((x,i)=>({slot:i,x:x*room.width,y:1.04,z:-room.depth/2+.64,w,h}));
}
export function trustedArtImage(raw){
 try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='media.multiversx.com'&&!u.port&&!u.username&&!u.password&&u.pathname.startsWith('/nfts/')&&u.href.length<=2048?u.href:null}catch{return null}
}
export function activeArtRow(row,now=Date.now()){
 return !!row&&Number.isFinite(now)&&Number.isFinite(row.checkedAt)&&row.checkedAt<=now&&now-row.checkedAt<=ART_AGE_MS;
}
export function selectArtRows(rows,now=Date.now()){
 const seen=new Set(),out=[];
 for(const q of Array.isArray(rows)?rows:[]){
  if(!activeArtRow(q,now)||!Number.isSafeInteger(q.listingId)||q.listingId<=0||typeof q.identifier!=='string'||!/^[A-Za-z0-9]{3,20}-[a-f0-9]{6}-[a-f0-9]+$/.test(q.identifier)||seen.has(q.listingId)||typeof q.priceAtomic!=='string'||!/^[1-9][0-9]{0,77}$/.test(q.priceAtomic)||typeof q.priceEgld!=='string'||!/^[0-9]+(?:\.[0-9]{1,18})?$/.test(q.priceEgld))continue;
  const [whole,fraction='']=q.priceEgld.split('.');
  if(whole.length>78||BigInt(whole)*10n**18n+BigInt(fraction.padEnd(18,'0'))!==BigInt(q.priceAtomic))continue;
  seen.add(q.listingId);out.push({listingId:q.listingId,identifier:q.identifier,title:typeof q.title==='string'?q.title.slice(0,100):q.identifier,priceEgld:q.priceEgld,priceAtomic:q.priceAtomic,checkedAt:q.checkedAt,image:trustedArtImage(q.image)});
  if(out.length===4)break;
 }
 return out;
}
export function drawArtPanel(ctx,row,image,state,now=Date.now()){
 ctx.fillStyle='#14121a';ctx.fillRect(0,0,512,512);
 ctx.strokeStyle='#b9a17c';ctx.lineWidth=4;ctx.strokeRect(4,4,504,504);
 ctx.textAlign='center';ctx.textBaseline='middle';
 const active=activeArtRow(row,now);
 if(active&&image?.complete&&image.naturalWidth>0&&image.naturalHeight>0){
  const k=Math.min(458/image.naturalWidth,370/image.naturalHeight),w=image.naturalWidth*k,h=image.naturalHeight*k;
  ctx.drawImage(image,(512-w)/2,16+(370-h)/2,w,h);
 }else{
  ctx.fillStyle='#25232d';ctx.fillRect(16,16,480,370);
  ctx.fillStyle='#d5ccbd';ctx.font='22px system-ui';ctx.fillText(active?'Média indisponible':state==='loading'?'Vérification…':row?'Annonce à revérifier':state==='ready'?'Aucune annonce dans ce cadre':state==='partial'?'Inventaire partiel':'Catalogue indisponible',256,195,460);
 }
 ctx.fillStyle='#e7e0d5';ctx.font='600 25px system-ui';ctx.fillText(active?row.title:'xArtists · Galerie marchande',256,420,460);
 ctx.fillStyle='#c9ad84';ctx.font='22px system-ui';ctx.fillText(active?row.priceEgld+' EGLD · annonce vérifiée':'MultiversX · consultation',256,462,460);
}

// Exact EGLD budget comparisons; input is local, never a quote or payment.
function atomicBudget(value){
 if(typeof value!=='string'||!/^\d{1,78}(?:[.,]\d{1,18})?$/.test(value))return null;
 const [whole,fraction='']=value.split(/[.,]/);return BigInt(whole)*10n**18n+BigInt(fraction.padEnd(18,'0'));
}
export function budgetRows(rows,input,now=Date.now()){
 if(typeof input!=='string')return null;
 const raw=input.trim(),cap=raw?atomicBudget(raw):null;
 if(raw&&cap===null)return null;
 return (Array.isArray(rows)?rows:[]).filter(row=>{
  if(!activeArtRow(row,now)||typeof row.priceAtomic!=='string'||!/^[1-9][0-9]{0,77}$/.test(row.priceAtomic)||typeof row.priceEgld!=='string'||!/^\d{1,78}(?:\.\d{1,18})?$/.test(row.priceEgld))return false;
  const price=atomicBudget(row.priceEgld);
  return price!==null&&price===BigInt(row.priceAtomic)&&(cap===null||price<=cap);
 }).sort((a,b)=>{const aPrice=BigInt(a.priceAtomic),bPrice=BigInt(b.priceAtomic);return aPrice<bPrice?-1:aPrice>bPrice?1:a.listingId-b.listingId});
}
