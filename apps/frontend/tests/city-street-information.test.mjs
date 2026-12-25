import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STREET_PRICE_MAX_AGE,parseStreetEgld,parseStreetDaily,parseStreetCulture,parseStreetArchive,createStreetInformation,streetInformationPanels,addStreetInformationMounts,streetInformationContent,streetInformationText,drawStreetInformationPanel} from '../public/game/city-street-information.mjs'
import {validateArchive} from '../src/lib/dailyArchive.mjs'
const now=Date.parse('2026-12-24T11:58:00Z'),at=Date.parse('2026-12-24T09:52:25Z')
const quote={id:'egld-'+at,timestamp:'09:52',source:'EGLD',title:'Cotation publique · $2.41 (API MultiversX economics)',link:'https://explorer.multiversx.com/'}
const news={version:2,updatedAt:new Date(at+100).toISOString(),items:[quote]}
const journal='<header><span>xORUS DAILY / xARTISTS PRESS</span><time datetime="2026-12-22T15:00:53Z">Édition</time></header><h1>Bitcoin seul en hausse, EGLD réduit son retard</h1>'
const met={generatedAt:'2026-12-23T12:52:05.913Z',source:'collectionapi.metmuseum.org',works:[{id:'met-436532',metId:436532,title:'Self-Portrait with a Straw Hat',artist:'Vincent van Gogh',year:'1887',license:'Met Open Access / Public Domain',source:'met-api'}]}
test('only the exact attributable MultiversX economics observation passes; seeds, RSS and other providers never vote',()=>{
 assert.deepEqual(parseStreetEgld(news,now),{at,price:2.41})
 for(const bad of [{...quote,source:'Coinbase'},{...quote,id:'news-egld'},{...quote,timestamp:'10:00'},{...quote,link:'https://example.com/'},{...quote,title:'Cotation publique · $0.00 (API MultiversX economics)'},{...quote,title:'Cotation publique · $-2.41 (API MultiversX economics)'},{...quote,id:'egld-'+(now+1000)}])assert.equal(parseStreetEgld({...news,items:[bad]},now),null)
 assert.equal(parseStreetEgld({...news,items:[quote,{...quote,title:'Cotation publique · $2.42 (API MultiversX economics)'}]},now),null)
 assert.equal(parseStreetEgld({...news,updatedAt:new Date(now+1000).toISOString()},now),null)
 assert.equal(parseStreetEgld({assets:[{symbol:'EGLD',price:100}]},now),null)
})
test('prices are dated snapshots, not live or current after expiry; all unlicensed token values remain unavailable',()=>{
 const row=parseStreetEgld(news,now),fresh=streetInformationText(streetInformationContent('prices',{egld:row},now));
 assert.match(fresh,/EGLD · 2,41 USD/);assert.match(fresh,/2026-12-24 09:52 UTC/);assert.match(fresh,/TRO \/ MEX \/ HTM · indisponibles/);assert.match(fresh,/pas en temps réel/);
 const expired=streetInformationText(streetInformationContent('prices',{egld:row},at+STREET_PRICE_MAX_AGE+1));
 assert.match(expired,/EGLD · indisponible/);assert.match(expired,/Relevé expiré/);assert(!expired.includes('2,41 USD'));
 assert(!streetInformationText(streetInformationContent('prices',{},now)).match(/\$\d|\d+ USD/))
})
test('journal headlines are original dated editions, not fabricated current news; input is strictly plain text',()=>{
 const row=parseStreetDaily(journal,now);assert.equal(row.title,'Bitcoin seul en hausse, EGLD réduit son retard');
 const archive=streetInformationText(streetInformationContent('journal',{daily:row},now));assert.match(archive,/Édition archivée · 2026-12-22 15:00 UTC/);
 assert.equal(parseStreetDaily(journal.replace('xORUS DAILY / xARTISTS PRESS','RSS feed'),now),null);
 assert.equal(parseStreetDaily(journal.replace('<h1>','<h1><img>'),now),null);
 assert.equal(parseStreetDaily(journal.replace('2026-12-22','2026-12-25'),now),null);
 assert.equal(parseStreetDaily(journal+'<h1>Another title</h1>',now),null)
})
test('cultural panels admit only catalogued public-domain metadata, never a new art publication',()=>{
 const row=parseStreetCulture(met,now);assert.equal(row.artist,'Vincent van Gogh');
 assert.match(streetInformationText(streetInformationContent('culture',{culture:row},now)),/The Metropolitan Museum of Art · domaine public/);
 assert.equal(parseStreetCulture({...met,works:[{...met.works[0],license:'Copyright'}]},now),null);
 assert.equal(parseStreetCulture({...met,works:[{...met.works[0],artist:'<script>'}]},now),null)
})
test('two opposing street faces fit on the designated buildings, not in the roadway',()=>{
 const b={id:'daily',x:10,z:20,w:12,depth:10,height:12};
 const panels=streetInformationPanels([b,{...b,id:'venues'}],{x:10,z:32});assert.equal(panels.length,2);
 for(const p of panels){const r=p.rect;assert.equal(p.street,'editorial');assert(r.y>=2.7&&r.y+r.h<b.height&&r.w<b.w);assert(Math.abs(r.x-b.x)-r.w/2>=1.5&&Math.abs(r.x-b.x)+r.w/2<=b.w/2);assert.equal(r.z,b.z+r.facing*(b.depth/2+(r.facing===1?2.05:.42)));}
 assert.deepEqual(streetInformationPanels([b],{x:-200,z:32}),[])
 const mounts=[];addStreetInformationMounts({box(...args){mounts.push(args)}},b,c=>c);assert.equal(mounts.length,6);assert(mounts.every(a=>a[1]>2.6));
})
test('fetcher uses only bounded same-origin artifact GETs and throttles, network failures remove values',async()=>{
 let time=now;let offline=false;const calls=[];const docs={'../data/live_news.json':JSON.stringify(news),'./journal/index.html':journal,'../data/daily/editions.json':'[]','../data/museum_catalog_daily.json':JSON.stringify(met),'../data/tca/module_01_sfumato.json':readFileSync(new URL('../public/data/tca/module_01_sfumato.json',import.meta.url),'utf8')};
 const feed=createStreetInformation({now:()=>time,archiveValidator:async()=>validateArchive,request:async(url,opts)=>{calls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');if(offline)throw Error('offline');return{ok:true,text:async()=>docs[url]}}});
 await feed.refresh();assert.deepEqual(calls,Object.keys(docs));assert.equal(feed.state.egld.price,2.41);assert.equal(feed.state.academy.minutes,25);await feed.refresh();assert.equal(calls.length,5);
 offline=true;time+=60001;await feed.refresh();assert.equal(calls.length,10);assert.deepEqual(feed.state,{egld:null,daily:null,archive:null,culture:null,academy:null,library:null});
})
test('panel canvas shows the source and dated price, not fake USD price, when the data is absent',()=>{
 const drawn=[];const ctx={save(){},restore(){},fillRect(){},strokeRect(){},measureText(s){return {width:s.length*10}},fillText(s){drawn.push(s)}};
 drawStreetInformationPanel(ctx,streetInformationContent('prices',{},now));
 assert(drawn.includes('EGLD · indisponible'));assert(!drawn.some(s=>/\d+ USD/.test(s)));assert(drawn.some(s=>s.includes('MultiversX economics')));
})

test('artistic xArtists DAILY uses the canonical publication gate, not sketches or the separate xOrus journal',()=>{
 const source=(i)=>({url:'https://example.test/primary-'+i,publisher:'Primary '+i,license:'CC0',rightsEvidence:'https://example.test/legal',primaryId:'id-'+i,independenceGroup:'group-'+i,rightsVerified:true,publishedAt:'2026-12-24T08:00:00Z',collectedAt:'2026-12-24T08:05:00Z'});
 const edition={date:'2026-12-24',publishedAt:'2026-12-24T09:00:00Z',title:'Reviewed edition',titleFr:'Édition revue',analysis:'Original analysis',manifestoFr:'Texte original',manifestoEn:'Original text',provenance:'Evidence',reviewStatus:'approved',contradictionsResolved:true,edition:'1/1',sources:[source(1),source(2)],image:null,imageGenerated:false,artPrompt:'Prompt reviewed'};
 assert.deepEqual(parseStreetArchive([],now,validateArchive),{empty:true});
 assert.match(streetInformationText(streetInformationContent('editorial',{archive:{empty:true}},now)),/xARTISTS DAILY.*Aucune édition vérifiée publiée/);
 const row=parseStreetArchive([edition],now,validateArchive);assert.equal(row.title,'Édition revue');
 assert.match(streetInformationText(streetInformationContent('editorial',{archive:row},now)),/Édition revue.*2026-12-24 09:00 UTC/);
 for(const bad of [{...edition,reviewStatus:'draft'},{...edition,contradictionsResolved:false},{...edition,sources:[source(1)]},{...edition,image:'https://example.test/art.jpg',imageGenerated:true,imageRightsVerified:false},{...edition,publishedAt:'2026-12-24T13:00:00Z'}])assert.equal(parseStreetArchive([bad],now,validateArchive),null);
 assert.equal(parseStreetArchive([{titleFr:'Décor seulement'}],now,validateArchive),null);
})
