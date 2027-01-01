import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {buildings} from '../public/game/city-map.mjs';
import {cityCommerceTarget,createModuleHost} from '../public/game/module-host.mjs';
import {artWallFrames} from '../public/game/city-art-wall.mjs';
import {mountGameLocale} from '../public/game/city-locale.mjs';
import {toolsOpen} from '../public/game/city-mobile-controls.mjs';
const now=12345678, row={listingId:42,identifier:'XAR-6047b2-01',checkedAt:now};
test('in-world commerce navigates only to canonical MultiversX modules, with no transaction payload',()=>{
 for(const [action,path,hash] of [['wallet','/workspace/wallet/',''],['buy','/explore/market/','#xa-market-live-shelf'],['sell','/explore/market/','#xa-market-sell']]){
  const t=cityCommerceTarget(buildings,action);
  for(const [view,url] of [['immersive',t.immersive],['page',t.classic]]){
   const u=new URL(url,'https://xartists.art');
   assert.equal(u.pathname,path);assert.equal(u.origin,'https://xartists.art');assert.equal(u.hash,hash);
   assert.deepEqual([...u.searchParams],[['view',view],['network','multiversx']]);
  }
 }
});
test('art wall selects only a fresh verified listing reference; rejects forged paths and other actions',()=>{
 assert.equal(new URL(cityCommerceTarget(buildings,'buy',row,now).immersive,'https://xartists.art').searchParams.get('cityListing'),'42.XAR-6047b2-01');
 for(const bad of [{...row,checkedAt:now-60001},{...row,checkedAt:now+1},{...row,identifier:'//evil.test'},{...row,listingId:-1},{...row,listingId:3.1},{...row,identifier:'XAR-6047b2-01&receiver=abc'}])assert.equal(cityCommerceTarget(buildings,'buy',bad,now),null);
 for(const action of ['sell','wallet','transfer','mint','https://evil.test'])assert.equal(cityCommerceTarget(buildings,action,row,now),null);
});
test('market actions pause the world and reopen canonical service while preserving original signing safeguards',()=>{
 const s=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'), h=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 for(const id of ['cityWallet','cityCommerce','cityBuy','citySell','commerceWallet','commerceClose','commerceDialog'])assert(h.includes('id="'+id+'"'));
 // Exercise the real pause predicate rather than relying on its first modal's text order.
 const source=s.match(/^function gameplayPaused\(\)\{[^\n]*\}$/m)?.[0];assert(source,'actual pause predicate');
 const active=new Set(),openTools=new Set();
 const legacyTools='.play-dock > details[open]:not([hidden])',immersiveTools='#cityHudTools[open]:not([hidden])';
 const ctx={toolsOpen,
  $:id=>({open:active.has(id),hidden:true}),film:null,intro:null,opened:false,moduleHost:{active:false},
  screenActive:false,inspection:null,parentPaused:false,document:{hidden:false,querySelector(selector){
   const selectors=selector.split(',').map(s=>s.trim());assert.deepEqual(selectors,[legacyTools,immersiveTools]);
   return selectors.some(s=>openTools.has(s))?{}:null;
  }},
 };
 const paused=()=>Boolean(runInNewContext(source+'\ngameplayPaused()',ctx));
 assert.equal(paused(),false);
 for(const tool of [legacyTools,immersiveTools]){openTools.add(tool);assert.equal(paused(),true,tool+' independently pauses the world');openTools.delete(tool);assert.equal(paused(),false)}
 for(const id of ['commerceDialog','mallUnitDialog','wardrobeDialog']){active.add(id);assert.equal(paused(),true,id+' independently pauses the world');active.delete(id)}
 assert.equal(paused(),false);
 const shelf=readFileSync(new URL('../src/components/market/MarketplaceLiveShelf.tsx',import.meta.url),'utf8');
 assert.match(shelf,/readVerifiedListing\(quote.listingId\)/);assert.match(shelf,/!canAttemptSign\|\|isLiaAddress/);
});

test('purchase recovery is navigation-only to the MultiversX receipt module',()=>{const t=cityCommerceTarget(buildings,'recover');const u=new URL(t.immersive,'https://xartists.art');assert.equal(u.origin,'https://xartists.art');assert.equal(u.searchParams.get('network'),'multiversx');assert.equal(u.hash,'#city-purchase');assert.equal(u.searchParams.get('cityListing'),null);assert.equal(cityCommerceTarget(buildings,'recover',{listingId:1,identifier:'XAR-6047b2-01',checkedAt:Date.now()}),null);});

// Execute the actual city commerce function AND the real city host callbacks
// against the real module-host implementation. The fixture records DOM focus
// and URL changes only; there is no wallet, fetch, or transaction transport.
function commerceFixture({place=null,drawer=false,art=false,wardrobe=false,wardrobeTrigger='wardrobeOpen',pageEmbed=false,flightMode='ground',lang='fr',explicitLocale=false}={}){
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 const start=source.indexOf('const moduleHost=createModuleHost({'),openStart=source.indexOf('function openCityCommerce('),end=source.indexOf("\n$('cityWallet').onclick",openStart);
 assert(start>=0&&openStart>start&&end>openStart,'actual commerce and host implementations');
 const actual=source.slice(start,end),focus=[],focusTrace=[],drawerChanges=[],opens=[],events=[],nodes=new Map();
 function $(id){
  if(!nodes.has(id)){
   const listeners=new Map();
   nodes.set(id,{id,hidden:false,open:false,textContent:'',src:null,href:null,
    addEventListener(type,fn){listeners.set(type,fn)},
    focus(){focus.push(id);focusTrace.push('focus:'+id)},showModal(){this.open=true},close(){this.open=false;listeners.get('close')?.()},
    removeAttribute(attr){this[attr]=null}
   });
  }
  return nodes.get(id);
 }
 $('city-directory').hidden=!drawer;$('commerceDialog').open=place==='market'&&!wardrobe;$('artWallDialog').open=art;$('wardrobeDialog').open=wardrobe;
 const gameLocale=mountGameLocale({document:{querySelectorAll:()=>[],documentElement:{dataset:{}}},location:new URL('https://xartists.art/game/'+(explicitLocale?'?lang='+lang:'')),storage:()=>null,history:null});
 let api;const ctx={$,gameLocale,createModuleHost,mobileControls:{syncInputState(){assert.equal(api.host.active,false,'actual host must clear active before synchronizing input');focusTrace.push('sync:inactive')}},cityCommerceTarget,artWallFrames,buildings,screenActive:false,inspection:null,opened:null,parentPaused:false,inside:place?{b:{id:place},room:{id:place}}:null,driving:false,
  flight:{mode:flightMode},flying:f=>f.mode!=='ground',recovery:null,artTrigger:'cityMarket',wardrobeDialog:$('wardrobeDialog'),wardrobeTrigger,wardrobeReturnFocus:true,pageEmbed,
  clear:()=>events.push('clear'),saveCheckpoint:()=>events.push('checkpoint'),last:1,syncLocalDraft:()=>events.push('draft'),open:()=>events.push('place'),
  setDrawer:value=>{$('city-directory').hidden=!value;drawerChanges.push(value)},window:{open:(...args)=>opens.push(args)}};
 api=runInNewContext(actual+'\n({host:moduleHost,open:openCityCommerce})',ctx);
 return {api,ctx,$,focus,focusTrace,drawerChanges,opens,events,close:()=>$('serviceDialog').close()};
}
test('real commerce opens only canonical market and wallet routes, pauses, and restores original control on close',()=>{
 for(const [action,path,hash,trigger] of [['buy','/explore/market/','#xa-market-live-shelf','cityCommerce'],['sell','/explore/market/','#xa-market-sell','cityCommerce'],['wallet','/workspace/wallet/','','cityWallet']]){
  const f=commerceFixture({place:action==='wallet'?null:'market'});
  assert.equal(f.api.open(action,trigger),true);
  assert(f.api.host.active);assert(f.$('serviceDialog').open);assert(!f.$('commerceDialog').open);
  assert.deepEqual(f.events,['clear','checkpoint']);assert.equal(f.focus.at(-1),'serviceClose');
  const url=new URL(f.$('serviceFrame').src,'https://xartists.art');
  assert.equal(url.pathname,path);assert.equal(url.hash,hash);assert.deepEqual([...url.searchParams],[['view','immersive'],['network','multiversx']]);
  const full=new URL(f.$('serviceClassic').href,'https://xartists.art');assert.equal(full.pathname,path);assert.equal(full.hash,hash);assert.equal(full.searchParams.get('view'),'page');
  f.close();assert(!f.api.host.active);assert.equal(f.$('serviceFrame').src,null);assert.equal(f.focus.at(-1),trigger);assert.deepEqual(f.focusTrace.slice(-2),['sync:inactive','focus:'+trigger]);assert.deepEqual(f.drawerChanges,[]);
 }
});
test('equipment catalogue grants only general verified NFT browse and restores the actual wardrobe opener',()=>{
 for(const [place,trigger] of [[null,'wardrobeOpen'],['market','cityCommerce']]){
  const f=commerceFixture({place,wardrobe:true,wardrobeTrigger:trigger});
  assert.equal(f.api.open('buy','equipmentBrowse',null),true);assert(!f.$('wardrobeDialog').open);assert.equal(f.ctx.wardrobeReturnFocus,false);
  const u=new URL(f.$('serviceFrame').src,'https://xartists.art');
  assert.equal(u.pathname,'/explore/market/');assert.equal(u.hash,'#xa-market-live-shelf');assert.deepEqual([...u.searchParams],[['view','immersive'],['network','multiversx']]);
  assert.equal(u.searchParams.get('cityListing'),null);assert(f.api.host.active);
  f.close();assert.equal(f.focus.at(-1),trigger);assert.deepEqual(f.focusTrace.slice(-2),['sync:inactive','focus:'+trigger]);assert.deepEqual(f.drawerChanges,[]);
 }
 for(const [action,trigger,reference] of [['buy','equipmentBrowse',{...row,checkedAt:Date.now()}],['sell','equipmentBrowse',null],['recover','equipmentBrowse',null],['buy','cityWallet',null],['transfer','equipmentBrowse',null]]){
  const f=commerceFixture({wardrobe:true});assert.equal(f.api.open(action,trigger,reference),false);assert(!f.api.host.active);assert(f.$('wardrobeDialog').open);assert.deepEqual(f.events,[]);assert.deepEqual(f.opens,[]);
 }
 const airborne=commerceFixture({wardrobe:true,flightMode:'climb'});assert.equal(airborne.api.open('buy','equipmentBrowse'),false);assert(!airborne.api.host.active);
});
test('art wall preserves the fresh reference and actual drawer focus on return; embedded gear only opens canonical page',()=>{
 const f=commerceFixture({drawer:true,art:true}),fresh={...row,checkedAt:Date.now()};
 assert.equal(f.api.open('buy','cityMarket',fresh),true);
 const u=new URL(f.$('serviceFrame').src,'https://xartists.art');
 assert.equal(u.searchParams.get('cityListing'),'42.XAR-6047b2-01');assert.deepEqual(f.drawerChanges,[false]);assert(!f.$('artWallDialog').open);
 f.close();assert.deepEqual(f.drawerChanges,[false,true]);assert.equal(f.focus.at(-1),'cityMarket');assert.deepEqual(f.focusTrace.slice(-2),['sync:inactive','focus:cityMarket']);assert.equal(f.$('serviceFrame').src,null);
 const embed=commerceFixture({wardrobe:true,pageEmbed:true});assert.equal(embed.api.open('buy','equipmentBrowse'),true);assert(!embed.api.host.active);assert(embed.$('wardrobeDialog').open);
 assert.deepEqual(embed.opens,[['/explore/market/?view=page&network=multiversx#xa-market-live-shelf','_blank','noopener']]);assert.deepEqual(embed.events,[]);
});

test('localized commerce host keeps canonical routes, exact query fields, verified refs and original close focus',()=>{
 const f=commerceFixture({drawer:true,art:true,lang:'ar',explicitLocale:true}),fresh={...row,checkedAt:Date.now()};
 assert(f.api.open('buy','cityMarket',fresh));const u=new URL(f.$('serviceFrame').src,'https://xartists.art');assert.equal(u.origin,'https://xartists.art');assert.equal(u.pathname,'/explore/market/');assert.equal(u.hash,'#xa-market-live-shelf');assert.equal(u.searchParams.get('view'),'immersive');assert.equal(u.searchParams.get('network'),'multiversx');assert.equal(u.searchParams.get('cityListing'),'42.XAR-6047b2-01');assert.equal(u.searchParams.get('lang'),'ar');assert.deepEqual([...u.searchParams.keys()].sort(),['cityListing','lang','network','view']);
 const full=new URL(f.$('serviceClassic').href,'https://xartists.art');assert.equal(full.pathname,u.pathname);assert.equal(full.searchParams.get('view'),'page');assert.equal(full.searchParams.get('lang'),'ar');assert.equal(full.hash,u.hash);assert.deepEqual(f.events,['clear','checkpoint']);f.close();assert.equal(f.focus.at(-1),'cityMarket');assert.deepEqual(f.drawerChanges,[false,true]);assert.equal(f.$('serviceFrame').src,null);
});
