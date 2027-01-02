import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {Window} from 'happy-dom';
import {roomFor} from '../public/game/city-rooms.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {artWallFrames,ART_AGE_MS} from '../public/game/city-art-wall.mjs';
import {insideBlocked,nearbyStation,nearTerminal} from '../public/game/city-life.mjs';
import {nearbyRoomPortal,nearMuseumExit} from '../public/game/city-rooms.mjs';
import {nearbyTreasure} from '../public/game/city-treasure.mjs';
import {selectRenderedArtFrame,readableFrame,frameText,artRefreshAvailability} from '../public/game/city-art-frame.mjs';
const now=100000,room=id=>roomFor(buildings.find(b=>b.id===id),'hall'),market=room('market');
const rows=Array.from({length:4},(_,i)=>({title:'fixture '+i,identifier:'XAR-6047b2-0'+(i+1),listingId:i+1,checkedAt:now,priceAtomic:'1000000000000000000',priceEgld:'1',image:'https://media.multiversx.com/nfts/fixture'+i+'.jpg'}));
const render=(r,rows,kind)=>({room:r,at:now,frames:artWallFrames(r).map((rect,i)=>({rect,row:rows[i],kind}))});
const inv={room:market,yaw:0,rows,rendered:render(market,rows,'verified'),now};
function accessibleCandidates(r,f){const points=[];for(let dx=-1.05;dx<=1.05;dx+=.2)for(let dz=.9;dz<=2.4;dz+=.2){
 const p={x:f.x+dx,z:f.z+dz};if(!insideBlocked(r,p.x,p.z,.65)&&!nearbyStation(r,p)&&!nearTerminal(r,p)&&!nearbyRoomPortal(r,p)&&!nearMuseumExit(r,p)&&!nearbyTreasure(r,p))points.push(p);
 }return points}
test('all four ACTUAL Marketplace frames have physically allowed, station-free interaction positions and exact visible fixture identity',()=>{
 for(const f of artWallFrames(market)){const candidates=accessibleCandidates(market,f).filter(player=>selectRenderedArtFrame({...inv,player})?.rect.slot===f.slot);assert(candidates.length>0,'unreachable frame '+f.slot);const hit=selectRenderedArtFrame({...inv,player:candidates[0]});assert.equal(hit.row,rows[f.slot]);assert.equal(hit.kind,'verified');console.log('slot',f.slot,'reachable sample points',candidates.length);}
});
test('reject stale draw, stale listing, new room, moved rail, replaced row, wrong facing, out of range, blocked position and ambiguous frame',()=>{
 const f=artWallFrames(market)[0],p={x:f.x,z:f.z+1.05};assert(selectRenderedArtFrame({...inv,player:p}));
 for(const opt of [{yaw:Math.PI},{player:{x:f.x,z:f.z+3}},{room:room('market')},{now:now+1501},{rows:[{...rows[0]},...rows.slice(1)]},{player:{x:market.objects[2].x,z:market.objects[2].z}},{rendered:{...inv.rendered,frames:[{...inv.rendered.frames[0],rect:{...f,x:f.x+.1}}]}},{rendered:{...inv.rendered,frames:[inv.rendered.frames[0],inv.rendered.frames[0]]}}])assert.equal(selectRenderedArtFrame({...inv,player:p,...opt}),null);
 const stale=rows.map(x=>({...x,checkedAt:now-ART_AGE_MS-1}));assert.equal(selectRenderedArtFrame({...inv,player:p,rows:stale,rendered:render(market,stale,'verified')}),null);
 const bad=rows.map(x=>({...x,priceAtomic:'5'}));assert.equal(selectRenderedArtFrame({...inv,player:p,rows:bad,rendered:render(market,bad,'verified')}),null);
});
test('actual archive room frames preserve catalogue identity, provenanced local images only; third-party withheld and physical status explicit',()=>{
 const r=room('maison');const archive=rows.map((x,i)=>({title:'collection record '+i,identifier:x.identifier,source:'https://explorer.multiversx.com/nfts/'+x.identifier,artist:'Nelson Tuduri',artistEvidence:'declared-nelson',fileType:'image/jpeg',localThumbnail:'./art/neltud/'+x.identifier+'.jpg',localThumbnailSha256:'a'.repeat(64),physicalStatus:i===0?'physical-sold':'physical-excluded'}));
 const frames=artWallFrames(r),snap=render(r,archive,'archive');for(const f of frames){const p=accessibleCandidates(r,f).find(player=>selectRenderedArtFrame({room:r,player,yaw:0,rows:archive,rendered:snap,now})?.rect.slot===f.slot);assert(p,'archive actual frame '+f.slot);const s=selectRenderedArtFrame({room:r,player:p,yaw:0,rows:archive,rendered:snap,now});const v=readableFrame(s,now);assert.equal(v.status,'archive');assert.equal(v.image,archive[f.slot].localThumbnail);assert.equal(v.listingId,null);assert.equal(v.physical,archive[f.slot].physicalStatus);}
 const noMedia=readableFrame({kind:'archive',row:{...archive[0],artistEvidence:'third-party'}},now);assert.equal(noMedia.image,null);
 assert.equal(readableFrame({kind:'archive',row:{...archive[0],source:'https://evil.example/'}},now),null);
});
test('read-only view rejects forged atomic price and untrusted image; never emits purchase URL or current price; 8 locale statuses',()=>{
 const selection={kind:'verified',row:rows[0]};let v=readableFrame(selection,now);assert.equal(v.status,'verified');assert.equal(v.listingId,1);assert.equal(v.source,'https://explorer.multiversx.com/nfts/'+rows[0].identifier);assert.equal(v.priceEgld,undefined);
 assert.equal(readableFrame(selection,now+ART_AGE_MS+1).status,'expired');
 assert.equal(readableFrame({kind:'verified',row:{...rows[0],priceAtomic:'42'}},now),null);
 assert.equal(readableFrame({kind:'verified',row:{...rows[0],image:'https://evil.example/'}},now).image,null);
 for(const l of ['fr','en','es','de','ru','uk','zh','ar'])for(const k of ['cue','action','verified','expired','archive','source','sold','excluded','destroyed'])assert(frameText(l,k));
});
test('actual read-only subpanel uses existing dialog and native E action, full image aspect, exact frame row, no purchase or wallet call',async()=>{
 const code=fs.readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=fs.readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../public/game/city-art-frame.css',import.meta.url),'utf8');
 assert(code.includes('onDraw:panel=>{\n  if(inside&&panel.row&&(!marketGallery||!rail.transition)'));assert(code.includes("if(artFrame)openArtDialog('enter',artFrame)"));assert(code.includes("artFrameSelection=null;renderReadOnlyFrame();clearTimeout(artRefreshTimer);artRefreshTimer=0;neltudExhibits.close()"));assert(css.includes('object-fit:contain')&&css.includes('height:auto'));
 const w=new Window({url:'https://xartists.art/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}});const d=w.document;const parsed=new w.DOMParser().parseFromString(html,'text/html');d.body.append(d.importNode(parsed.getElementById('artFrameSelected'),true));
 const a=code.indexOf('function renderReadOnlyFrame(){'),b=code.indexOf('function updateArtDialog(){',a),src=code.slice(a,b);
 assert(!/openCityCommerce|fetch\(|sendTransaction|purchase|wallet|mint/.test(src));
 let timestamp=now,selection={kind:'verified',row:rows[2]},ctx=vm.createContext({$:id=>d.getElementById(id),gameLocale:{lang:'ar'},readableFrame:s=>readableFrame(s,timestamp),frameText,Date:{now:()=>timestamp},artFrameSelection:selection,artFrameTimer:0,clearTimeout(){},setTimeout(){return 1}});
 try{vm.runInContext(src+'\nrenderReadOnlyFrame()',ctx);const el=id=>d.getElementById(id);assert.equal(el('artFrameSelected').hidden,false);assert.equal(el('artFrameSelected').dir,'rtl');assert.equal(el('artFrameTitle').textContent,rows[2].title);assert(el('artFrameIdentity').textContent.includes(rows[2].identifier));assert.equal(el('artFrameProvenance').href,'https://explorer.multiversx.com/nfts/'+rows[2].identifier);assert.equal(el('artFrameImage').getAttribute('src'),rows[2].image);timestamp=now+ART_AGE_MS+1;vm.runInContext('renderReadOnlyFrame()',ctx);assert.equal(el('artFrameState').textContent,frameText('ar','expired'));vm.runInContext('artFrameSelection=null;renderReadOnlyFrame()',ctx);assert(el('artFrameSelected').hidden&&el('artFrameImage').hidden);assert.equal(el('artFrameImage').getAttribute('src'),null);assert.equal(el('artFrameProvenance').getAttribute('href'),null);
 }finally{await w.happyDOM.close()}
});

test('actual refresh control uses original request-start throttle, not extra completion cooldown; no quote TTL modification',()=>{
 const t=100000;
 assert.deepEqual(artRefreshAvailability(true,t,t+70000),{disabled:true,remaining:0,seconds:0});
 assert.deepEqual(artRefreshAvailability(false,t,t+70000),{disabled:false,remaining:0,seconds:0});
 assert.deepEqual(artRefreshAvailability(false,t,t+10000),{disabled:true,remaining:20000,seconds:20});
 assert.deepEqual(artRefreshAvailability(false,t,t+30000),{disabled:false,remaining:0,seconds:0});
 assert.equal(ART_AGE_MS,60000);
 const code=fs.readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=fs.readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 const start=code.indexOf('async function refreshArtWall(){'),end=code.indexOf('function openArtDialog(',start),refresh=code.slice(start,end);
 assert(refresh.includes("artRefreshAvailability(artWallState==='loading',lastArtRead).disabled"));assert(refresh.includes('lastArtRead=Date.now()'));assert(refresh.includes('selectArtRows(result.listings,Date.now(),20)'));assert(!refresh.includes("setTimeout(()=>{$('artWallRefresh').disabled=false},30000)"));assert(refresh.includes('finally{updateArtDialog()}'));
 assert.equal((html.match(/id="artWallRefresh"/g)||[]).length,1);const at=html.indexOf('id="artWallStatus"'),button=html.indexOf('id="artWallRefresh"');assert(at<button&&button-at<200);assert(html.includes('aria-describedby="artWallStatus"'));
 for(const l of ['fr','en','es','de','ru','uk','zh','ar']){assert(frameText(l,'refresh'));assert(frameText(l,'refreshing'));assert(frameText(l,'refreshWait',{n:20}).includes('20'));}
});
