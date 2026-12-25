import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {buildings} from '../public/game/city-map.mjs';
import {cityCommerceTarget} from '../public/game/module-host.mjs';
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
 const active=new Set();const ctx={
  $:id=>({open:active.has(id),hidden:true}),film:null,intro:null,opened:false,moduleHost:{active:false},
  screenActive:false,inspection:null,parentPaused:false,document:{hidden:false},
 };
 const paused=()=>Boolean(runInNewContext(source+'\ngameplayPaused()',ctx));
 assert.equal(paused(),false);
 for(const id of ['commerceDialog','mallUnitDialog']){active.add(id);assert.equal(paused(),true,id+' independently pauses the world');active.delete(id)}
 assert.equal(paused(),false);assert.match(s,/moduleHost.open\(\{\.\.\.destination,restore:\{trigger,drawer\}\}\)/);
 const shelf=readFileSync(new URL('../src/components/market/MarketplaceLiveShelf.tsx',import.meta.url),'utf8');
 assert.match(shelf,/readVerifiedListing\(quote.listingId\)/);assert.match(shelf,/!canAttemptSign\|\|isLiaAddress/);
});

test('purchase recovery is navigation-only to the MultiversX receipt module',()=>{const t=cityCommerceTarget(buildings,'recover');const u=new URL(t.immersive,'https://xartists.art');assert.equal(u.origin,'https://xartists.art');assert.equal(u.searchParams.get('network'),'multiversx');assert.equal(u.hash,'#city-purchase');assert.equal(u.searchParams.get('cityListing'),null);assert.equal(cityCommerceTarget(buildings,'recover',{listingId:1,identifier:'XAR-6047b2-01',checkedAt:Date.now()}),null);});
