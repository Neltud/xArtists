// Creator-indexed exhibition only. No ownership, mint, rights, price or burn
// is inferred from creating an ESDT. Actual sale is independently verified.
import {ART_AGE_MS,trustedArtImage} from './city-art-wall.mjs';
export const NELTUD_CREATOR='erd1mmh2j5y8esv2tmmyeau3hr4xa2u2te3zc3j9wumn3v5vm8uvsczqnucj5l';
export const NELTUD_PAGE_SIZE=4;
export const NELTUD_EXHIBIT_PLACES=Object.freeze(['museum','maison','gallery-builder','collective-gallery','market']);
const MARKET='erd1qqqqqqqqqqqqqpgqx0araa285cdepdsfe8s23mer30r3dh9lvhxqq8txmm';
const SELLER='deeea95087cc18a5ef64cf791b8ea6eab8a5e622c4645773738b28cd9f8c8604';
const evidence=new Set(['declared-nelson','catalogued-nelson','third-party','third-party-kims','artist-uncertain','document-review','utility']);
const visual=e=>e==='declared-nelson'||e==='catalogued-nelson';
const safeToken=/^[A-Z0-9]{3,20}-[a-f0-9]{6}$/;
const hex=n=>{const h=n.toString(16);return h.length%2?'0'+h:h};
const idFor=(c,n)=>c+'-'+hex(n);
let pendingCatalog;
export function loadNeltudExhibition(){return pendingCatalog??=(import('./art/neltud-catalog-v1.mjs').then(m=>parseNeltudManifest(m.default)).catch(e=>{pendingCatalog=undefined;throw e}))}
export function parseNeltudManifest(m){
 if(m?.schema!=='xartists-neltud-exhibits/v1'||m.wallet!==NELTUD_CREATOR||m.username!=='neltud.elrond'||m.count!==327||!Array.isArray(m.rows)||m.rows.length!==m.count||!Array.isArray(m.collections)||m.collections.length!==16||!Number.isFinite(Date.parse(m.checkedAt)))throw Error('catalogue source invalide');
 const collections=m.collections.map(q=>{if(!Array.isArray(q)||q.length!==4||!safeToken.test(q[0])||typeof q[1]!=='string'||!NELTUD_EXHIBIT_PLACES.includes(q[2])||typeof q[3]!=='string')throw Error('collection invalide');return Object.freeze({id:q[0],name:q[1],place:q[2],artist:q[3]})});
 const seen=new Set(),rows=m.rows.map(r=>{
  const [ci,nonce,title,sft,mintTimestamp,artistEvidence,thumb,local,sha,sameMediaAs,physicalStatus,metadataError,fileType]=r,c=collections[ci];
  if(!c||!Number.isSafeInteger(nonce)||nonce<=0||typeof title!=='string'||title.length>120||![0,1].includes(sft)||!Number.isSafeInteger(mintTimestamp)||!evidence.has(artistEvidence)||![0,1].includes(metadataError)||typeof fileType!=='string')throw Error('édition invalide');
  const identifier=idFor(c.id,nonce);if(seen.has(identifier))throw Error('édition dupliquée');seen.add(identifier);
  const artist=artistEvidence==='declared-nelson'?'Nelson Tuduri · métadonnées':artistEvidence==='catalogued-nelson'?'Nelson Tuduri · catalogue':artistEvidence==='third-party-kims'?'Kims · attribution du titre':artistEvidence==='third-party'?(c.artist||'Artiste tiers'):'Attribution non confirmée';
  const allow=visual(artistEvidence)&&/^image\/(?:jpeg|png)$/.test(fileType),thumbnail=allow?trustedArtImage(thumb):null;
  const localThumbnail=allow&&local==='./art/neltud/'+identifier+'.jpg'&&/^[a-f0-9]{64}$/.test(sha)?local:null;
  if((thumb&&!thumbnail)||(local&&!localThumbnail)||(!allow&&(thumbnail||localThumbnail)))throw Error('média hors périmètre');
  return Object.freeze({identifier,collection:c.id,collectionName:c.name,place:c.place,nonce,title,type:sft?'SFT':'NFT',mintTimestamp,artistEvidence,artist,thumbnail,localThumbnail,localThumbnailSha256:localThumbnail?sha:null,sameMediaAs:sameMediaAs||null,physicalStatus:physicalStatus||null,metadataError:!!metadataError,fileType,source:'https://explorer.multiversx.com/nfts/'+identifier});
 });
 if(new Set(collections.map(x=>x.id)).size!==16||rows.some(r=>r.sameMediaAs&&!seen.has(r.sameMediaAs)))throw Error('références invalides');
 return Object.freeze({checkedAt:m.checkedAt,rows:Object.freeze(rows),collections:Object.freeze(collections)});
}
export function neltudExhibitPage(catalog,place,index=0){
 const rows=catalog?.rows??[],all=place==='market'?rows:rows.filter(r=>r.place===place);
 const pool=[...all].sort((a,b)=>Number(!!b.localThumbnail)-Number(!!a.localThumbnail)||Number(!!b.thumbnail)-Number(!!a.thumbnail)||a.collection.localeCompare(b.collection)||a.nonce-b.nonce);
 const pages=Math.max(1,Math.ceil(pool.length/NELTUD_PAGE_SIZE)),page=Math.max(0,Math.min(pages-1,Number.isSafeInteger(index)?index:0));
 return {rows:pool.slice(page*NELTUD_PAGE_SIZE,(page+1)*NELTUD_PAGE_SIZE),page,pages,total:pool.length};
}
export function neltudQuoteMatches(row,q,now=Date.now()){
 if(!row||!q||q.identifier!==row.identifier||idFor(row.collection,row.nonce)!==row.identifier||q.receiver!==MARKET||q.sellerHex!==SELLER||!Number.isSafeInteger(q.listingId)||q.listingId<1||!Number.isFinite(q.checkedAt)||q.checkedAt>now||now-q.checkedAt>ART_AGE_MS||typeof q.priceAtomic!=='string'||!/^[1-9][0-9]{0,77}$/.test(q.priceAtomic)||typeof q.priceEgld!=='string'||!/^\d{1,78}(?:\.\d{1,18})?$/.test(q.priceEgld))return false;
 const [whole,fraction='']=q.priceEgld.split('.');return BigInt(whole)*10n**18n+BigInt(fraction.padEnd(18,'0'))===BigInt(q.priceAtomic);
}
// Discovery for one explicitly selected token. Existing verified adapter
// reads listing event index, contract view, code hash, payable, escrow and fee.
// A second exact ID read is required before entering the in-game buy module.
export async function lookupNeltudExhibit(row,{adapter,request,now=()=>Date.now(),maxPages=5}={}){
 if(!row||!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>10)throw Error('sélection invalide');
 const api=adapter??await import('./verified-marketplace.mjs'),opts=request?{request}:{};let from=0,partial=false,candidates=[];
 for(let page=0;page<maxPages&&from!==null;page++){
  const res=await api.readLiveMarketplaceListings({...opts,from});partial||=!!res.limited;
  for(const q of res.listings??[])if(neltudQuoteMatches(row,q,now()))candidates.push(q);
  from=res.nextFrom;
 }
 if(from!==null)partial=true;
 const unique=[...new Map(candidates.map(q=>[q.listingId,q])).values()],quotes=[];
 for(const q of unique){try{const fresh=await api.readVerifiedListing(q.listingId,opts);if(neltudQuoteMatches(row,fresh,now())&&fresh.listingId===q.listingId)quotes.push(fresh);else partial=true}catch{partial=true}}
 return {quotes,partial};
}
export function drawNeltudPanel(ctx,row,image,state){
 ctx.fillStyle='#191817';ctx.fillRect(0,0,512,512);ctx.strokeStyle='#c1a47c';ctx.lineWidth=4;ctx.strokeRect(4,4,504,504);
 ctx.textAlign='center';ctx.textBaseline='middle';const available=!!(row&&image?.complete&&image.naturalWidth>0&&image.naturalHeight>0);
 if(available){const k=Math.min(458/image.naturalWidth,352/image.naturalHeight),w=k*image.naturalWidth,h=k*image.naturalHeight;ctx.drawImage(image,(512-w)/2,14+(352-h)/2,w,h)}else{ctx.fillStyle='#292622';ctx.fillRect(16,16,480,350);ctx.fillStyle='#d9cbb8';ctx.font='24px system-ui';ctx.fillText(!row?(state==='loading'?'Chargement du catalogue…':'Œuvres · catalogue @neltud'):row.thumbnail?'Média dans la notice':'Notice de provenance',256,195,460);}
 ctx.fillStyle='#f0e5d5';ctx.font='600 23px system-ui';ctx.fillText(row?.title||'xArtists · Collection',256,396,460);ctx.font='17px system-ui';ctx.fillText(row?.identifier||'MultiversX',256,432,460);ctx.fillStyle='#c7aa83';ctx.fillText(row?.artist||'Consulter le carnet Œuvres',256,463,460);
}
// UI and page cache are confined to the five existing wall rooms. At most
// four current images, no asynchronous request for other artists or video.
export function createNeltudExhibition({documentRef=document,onBuy=()=>false,fetcher=fetch}={}){
 const doc=documentRef,$=id=>doc.getElementById(id);let catalog=null,place=null,viewPlace='market',pages=new Map(),page={rows:[],page:0,pages:1,total:0},images=new Map(),state='idle',selected=null,seq=0,ctl=null,offer=null,opened=false;
 function current(){return catalog?neltudExhibitPage(catalog,viewPlace,pages.get(viewPlace)??0):{rows:[],page:0,pages:1,total:0}}
 function setImages(){images.clear();page=current();if(typeof Image!=='function')return;for(const row of page.rows){const src=row.localThumbnail||row.thumbnail;if(!src)continue;const img=new Image();img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';img.src=src;images.set(row.identifier,img)}}
 async function ensure(){if(catalog||state==='loading')return;state='loading';render();try{catalog=await loadNeltudExhibition();state='ready';page=current();if(opened||place&&place!=='market')setImages()}catch{state='error'}render()}
 function cancel(){seq++;ctl?.abort();ctl=null;offer=null}
 function sync(next){if(!NELTUD_EXHIBIT_PLACES.includes(next))next=null;if(next===place)return;place=next;if(!opened){viewPlace=place||'market';selected=null;cancel();if(place&&place!=='market'){if(catalog)setImages();else void ensure()}else images.clear();}}
 function select(row){cancel();selected=row;renderDetail()}
 function renderDetail(){if(!opened)return;const d=$('neltudDetail');d.replaceChildren();if(!selected)return;const row=selected,h=doc.createElement('h3'),p=doc.createElement('p'),a=doc.createElement('a');h.textContent=row.title;p.textContent=row.identifier+' · '+row.collectionName+' · '+row.type+' · '+row.artist+' · frappe '+new Date(row.mintTimestamp*1000).toISOString().slice(0,10);a.href=row.source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Provenance MultiversX ↗';d.append(h,p,a);
  for(const note of [row.sameMediaAs?'Même URI média que '+row.sameMediaAs+' ; NFT distinct.':null,row.physicalStatus==='physical-destroyed'?'Support physique décrit comme détruit ; aucun burn NFT attesté.':row.physicalStatus==='physical-sold'?'Original physique décrit comme vendu ; aucun droit de possession déduit.':row.physicalStatus==='physical-excluded'?'Support physique exclu de la commercialisation selon les métadonnées.':null,row.metadataError?'Métadonnées IPFS indisponibles.':null])if(note){const s=doc.createElement('p');s.textContent=note;d.append(s)}
  const button=doc.createElement('button');button.type='button';button.textContent='Vérifier une annonce de @neltud';button.onclick=()=>void verify(row);d.append(button);
  if(offer?.identifier===row.identifier&&neltudQuoteMatches(row,offer)){const buy=doc.createElement('button');buy.type='button';buy.className='primary';buy.textContent='Acheter · '+offer.priceEgld+' EGLD · annonce #'+offer.listingId;buy.onclick=()=>{if(!neltudQuoteMatches(row,offer)){offer=null;renderDetail();return}onBuy(offer)};d.append(buy)}
 }
 async function verify(row){cancel();const ticket=seq;const local=new AbortController();ctl=local;const request=(url,opts)=>fetcher(url,{...opts,credentials:'omit',referrerPolicy:'no-referrer',signal:opts?.signal?AbortSignal.any([local.signal,opts.signal]):local.signal});$('neltudQuoteStatus').textContent='Vérification on-chain…';try{const r=await lookupNeltudExhibit(row,{request});if(ticket!==seq||!opened||selected!==row)return;if(r.quotes.length===1){offer=r.quotes[0];$('neltudQuoteStatus').textContent='Annonce vérifiée à cet instant · prix à revérifier avant signature.'}else $('neltudQuoteStatus').textContent=r.quotes.length>1?'Plusieurs annonces vérifiées ; sélection dans le marché.':r.partial?'Inventaire incomplet · aucune offre confirmée.':'Aucune annonce vérifiée pour cet NFT.';renderDetail()}catch{if(ticket===seq&&opened)$('neltudQuoteStatus').textContent='Marché non vérifiable ; aucun achat autorisé.'}}
 function render(){if(!opened)return;const list=$('neltudItems');list.replaceChildren();$('neltudStatus').textContent=state==='loading'?'Chargement…':state==='error'?'Catalogue temporairement indisponible.':page.total+' créations indexées · '+(page.page+1)+'/'+page.pages+' · relevé '+(catalog?.checkedAt.slice(0,10)||'');$('neltudPrev').disabled=page.page<=0;$('neltudNext').disabled=page.page>=page.pages-1;
  for(const r of page.rows){const article=doc.createElement('article'),b=doc.createElement('button');b.type='button';b.textContent=r.title+' · '+r.identifier;b.onclick=()=>{ $('neltudQuoteStatus').textContent='';select(r)};
   if(r.thumbnail){const img=doc.createElement('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.src=r.localThumbnail||r.thumbnail;img.onerror=()=>img.remove();article.append(img)}
   const credit=doc.createElement('small');credit.textContent=r.artist;article.append(b,credit);list.append(article)}renderDetail();
 }
 function move(delta){pages.set(viewPlace,page.page+delta);selected=null;cancel();$('neltudQuoteStatus').textContent='';setImages();render()}
 $('neltudPrev').onclick=()=>move(-1);$('neltudNext').onclick=()=>move(1);$('neltudScope').onchange=e=>{viewPlace=NELTUD_EXHIBIT_PLACES.includes(e.target.value)?e.target.value:'market';selected=null;cancel();$('neltudQuoteStatus').textContent='';setImages();render()};
 return {sync,open(next){opened=true;viewPlace=NELTUD_EXHIBIT_PLACES.includes(next)?next:'market';$('neltudScope').value=viewPlace;selected=null;cancel();$('neltudQuoteStatus').textContent='';if(catalog){setImages();render()}else void ensure()},close(){opened=false;selected=null;cancel();viewPlace=place||'market';if(catalog&&place&&place!=='market')setImages();else images.clear()},wallRows(){return place&&place!=='market'&&viewPlace===place?page.rows:[]},imageFor(row){return row?images.get(row.identifier):null},state(){return state}};
}
