import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {cityCommerceTarget} from '../public/game/module-host.mjs';
import M from '../public/game/art/neltud-catalog-v1.mjs';import {parseNeltudManifest,loadNeltudExhibition,neltudExhibitPage,neltudQuoteMatches,lookupNeltudExhibit,NELTUD_CREATOR,NELTUD_EXHIBIT_PLACES,drawNeltudPanel} from '../public/game/city-neltud-exhibits.mjs';
const cat=parseNeltudManifest(M),row=id=>cat.rows.find(r=>r.identifier===id),all=place=>{const out=[];for(let i=0;i<neltudExhibitPage(cat,place).pages;i++){const p=neltudExhibitPage(cat,place,i);assert(p.rows.length<=4);out.push(...p.rows)}return out};
test('327 creator records, 16 exact collections, 324 NFT + 3 SFT, no static sale or burn claim',async()=>{
 assert.equal(cat.rows.length,327);assert.equal(cat.collections.length,16);assert.equal(M.wallet,NELTUD_CREATOR);assert.equal(M.username,'neltud.elrond');assert.equal(new Set(cat.rows.map(x=>x.identifier)).size,327);assert.equal(cat.rows.filter(r=>r.type==='NFT').length,324);assert.equal(cat.rows.filter(r=>r.type==='SFT').length,3);assert.equal(cat.rows.filter(x=>x.collection==='XAR-6047b2').length,1);assert.equal(row('XAR-6047b2-01').title,'Strong');assert(!row('XAR-cee2e0-01'));
 assert(cat.rows.every(r=>!('priceEgld' in r)&&!('listingId' in r)&&!('isBurned' in r)&&r.source.endsWith(r.identifier)));assert.deepEqual(await loadNeltudExhibition(),cat);
 const bad=structuredClone(M);bad.rows[1]=bad.rows[0];assert.throws(()=>parseNeltudManifest(bad));
});
test('all records distributed once across four rooms plus three utility passes; global market page covers all',()=>{
 const museum=all('museum'),house=all('maison'),studio=all('gallery-builder'),collective=all('collective-gallery'),market=all('market');
 assert.deepEqual([museum.length,house.length,studio.length,collective.length,market.length],[189,29,28,78,327]);
 assert.equal(new Set([...museum,...house,...studio,...collective,...market.filter(x=>x.place==='market')].map(r=>r.identifier)).size,327);
 assert.equal(museum.slice(0,5).filter(r=>r.localThumbnail).length,5);assert.equal(neltudExhibitPage(cat,'museum',9999).page,neltudExhibitPage(cat,'museum').pages-1);assert.equal(all('unknown').length,0);
});
test('media only authorized source-bound own works, third-party and ambiguous refs never request media, duplicate NFTs are separate',()=>{
 assert.equal(cat.rows.filter(r=>r.thumbnail).length,64);assert.equal(cat.rows.filter(r=>r.localThumbnail).length,5);assert.equal(cat.rows.filter(r=>r.artistEvidence==='third-party').length,78);
 assert(cat.rows.filter(r=>!['declared-nelson','catalogued-nelson'].includes(r.artistEvidence)).every(r=>!r.thumbnail&&!r.localThumbnail));assert.equal(row('BGG-2b627c-02').artist,'Boris Garanger · installation photographiée');assert.equal(row('NFTUDURI-2990b6-7f').artist,'Kims · attribution du titre');assert(!row('XTR-e5072b-01').thumbnail);assert.equal(row('XTR-e5072b-01').fileType,'video/mp4');assert.equal(row('TRO-652d6d-10').physicalStatus,'physical-destroyed');
 assert.deepEqual(cat.rows.filter(r=>r.sameMediaAs).map(r=>[r.identifier,r.sameMediaAs]),[['NFTUDURI-2990b6-13','NFTUDURI-2990b6-12'],['NFTUDURI-2990b6-35','NFTUDURI-2990b6-2d'],['NFTUDURI-2990b6-83','NFTUDURI-2990b6-82']]);
 for(const r of cat.rows.filter(r=>r.localThumbnail)){const bytes=readFileSync(new URL('../public/game/'+r.localThumbnail.slice(2),import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),r.localThumbnailSha256);assert(bytes.length<200000);}
});
const now=1234567890,q={identifier:'BGG-2b627c-02',listingId:3,priceAtomic:'10000000000000000000',priceEgld:'10',checkedAt:now,receiver:'erd1qqqqqqqqqqqqqpgqx0araa285cdepdsfe8s23mer30r3dh9lvhxqq8txmm',sellerHex:'deeea95087cc18a5ef64cf791b8ea6eab8a5e622c4645773738b28cd9f8c8604'};
test('selected token nonce, exact seller/receiver/atomic amount/freshness; dynamic listing only, no static quote',()=>{
 const r=row(q.identifier);assert(neltudQuoteMatches(r,q,now));for(const bad of [{identifier:'BGG-2b627c-03'},{sellerHex:'0'.repeat(64)},{receiver:'wrong'},{priceEgld:'9.99'},{checkedAt:now-60001},{checkedAt:now+1},{listingId:0}])assert(!neltudQuoteMatches(r,{...q,...bad},now));assert(!neltudQuoteMatches({...r,nonce:3},q,now));
});
test('live lookup paginates exact token and re-reads listing before buy route; stale, mismatch, partial fail closed',async()=>{
 const calls=[];const adapter={async readLiveMarketplaceListings({from}){calls.push(from);return from===0?{listings:[{...q,identifier:'BGG-2b627c-03'}],limited:true,nextFrom:20}:{listings:[q],limited:false,nextFrom:null}},async readVerifiedListing(id){calls.push('verify:'+id);return q}};
 const r=row(q.identifier),result=await lookupNeltudExhibit(r,{adapter,now:()=>now});assert.deepEqual(result.quotes,[q]);assert.deepEqual(calls,[0,20,'verify:3']);assert.equal(result.partial,true);
 const no=await lookupNeltudExhibit(r,{adapter:{...adapter,readVerifiedListing:async()=>({...q,identifier:'BGG-2b627c-03'})},now:()=>now});assert.deepEqual(no.quotes,[]);assert(no.partial);
 const partial=await lookupNeltudExhibit(r,{adapter,maxPages:1,now:()=>now});assert.deepEqual(partial.quotes,[]);assert(partial.partial);
});
test('world panel displays provenance, not fabricated price; static image can be omitted on CORS failure',()=>{
 const text=[],draw=[];const ctx={fillRect(){},strokeRect(){},fillText(s){text.push(s)},drawImage(...p){draw.push(p)}};drawNeltudPanel(ctx,row('BGG-2b627c-02'),null,'ready');assert(text.includes('Notice de provenance'));assert(text.includes('BGG-2b627c-02'));assert(!text.some(x=>x.includes('EGLD')));assert.equal(draw.length,0);
 drawNeltudPanel(ctx,row('NFTUDURI-2990b6-91'),{complete:true,naturalWidth:600,naturalHeight:800},'ready');assert.equal(draw.length,1);
});

test('canonical purchase handoff is an exact listing selection inside the existing module, not a transaction',()=>{
 const b=[{id:'market',path:'/marketplace',name:'Marché'}],r=row(q.identifier);assert(neltudQuoteMatches(r,q,now));const target=cityCommerceTarget(b,'buy',q,now);assert.equal(target.classic,'/marketplace/?view=page&network=multiversx&cityListing=3.BGG-2b627c-02#xa-market-live-shelf');assert.equal(target.immersive,'/marketplace/?view=immersive&network=multiversx&cityListing=3.BGG-2b627c-02#xa-market-live-shelf');assert.equal(cityCommerceTarget(b,'buy',q,now+60001),null);
});
