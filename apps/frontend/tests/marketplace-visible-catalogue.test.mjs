import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {transformSync} from 'esbuild';
import {Window} from 'happy-dom';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
const source=read('pages/MarketplacePage.tsx');
const window=new Window({url:'https://xartists.art/explore/market?lang=fr',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}});
for(const key of ['window','document','navigator','HTMLElement','Node'])Object.defineProperty(globalThis,key,{value:key==='window'?window:window[key],configurable:true});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');
const {createRoot}=await import('react-dom/client');
const require=createRequire(import.meta.url);
const h=React.createElement;
const scrolled=[];
const originalScroll=window.HTMLElement.prototype.scrollIntoView;
window.HTMLElement.prototype.scrollIntoView=function(){scrolled.push(this.id)};
const locales=['fr','en','es','de','ru','uk','zh','ar'];
const localeSource=read('experience/locale.ts');
const localeRow=key=>{
  const line=localeSource.split('\n').find(x=>x.trim().startsWith(key+': '));
  assert.ok(line,key);return JSON.parse(line.trim().slice(key.length+2).replace(/,\s*$/,''));
};
let params=new URLSearchParams('lang=fr'),lang='fr',network='multiversx';
const mark=id=>()=>h('div',{id});
const defaultMock=fn=>({__esModule:true,default:fn});
const mocks={
  'react':React,
  '../i18n/I18nContext':{useI18n:()=>({lang})},
  '../experience/artMarketCopy':{artMarketCopy:(_lang,k)=>k},
  'react-router-dom':{Link:({to,children,...rest})=>h('a',{href:to,...rest},children),Navigate:({to})=>h('div',{'data-navigate':to.pathname}),useSearchParams:()=>[params,()=>{}]},
  '../components/market/RwaPhysicalPanel':defaultMock(mark('real-rwa-panel')),
  '../components/market/OpenSeaCollectionPanel':defaultMock(mark('real-opensea-panel')),
  '../components/market/ArtpriceOfficialPanel':defaultMock(mark('real-artprice-panel')),
  '../components/market/ExistingNftReadiness':defaultMock(mark('real-nft-readiness')),
  '../components/market/LiaAndEscrowNfts':defaultMock(mark('real-escrow-info')),
  '../components/market/MarketplaceDiscoveryGrid':defaultMock(props=>h('section',{id:'xa-market-grid','data-query':props.query,'data-sort':props.sort,'data-ready':String(props.sourceReady)},h('h2',{},localeRow('marketGridTitle')[locales.indexOf(lang)]))),
  '../components/market/MarketplaceVerifiedBuy':defaultMock(()=>h('div',{id:'city-purchase'})),
  '../components/market/MarketplaceLiveShelf':defaultMock(({onList})=>h('section',{id:'xa-market-live-shelf'},h('button',{id:'seller-direct',onClick:onList},'Seller'))),
  '../components/market/FeaturedArtGallery':defaultMock(({children})=>h('section',{id:'real-featured-gallery'},children)),
  '../components/NetworkSelector':defaultMock(mark('real-network')),
  '../components/NetworkClosed':defaultMock(mark('real-network-closed')),
  '../context/NetworkContext':{useWalletNetwork:()=>({network})},
  '../components/MainnetJourney':defaultMock(mark('real-mainnet')),
  '../components/MyOwnedNftsPanel':defaultMock(mark('real-owned-panel')),
  '../hooks/useMarketplaceReadiness':{useMarketplaceReadiness:()=>false},
  '../experience/state':{useCopy:()=>key=>['simpleMarketSellTitle','simpleMarketSellDesc','marketGridTitle'].includes(key)?localeRow(key)[locales.indexOf(lang)]:key},
};
const module={exports:{}};
new Function('require','module','exports',transformSync(source,{loader:'tsx',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'}}).code)(id=>Object.hasOwn(mocks,id)?mocks[id]:require(id),module,module.exports);
const Page=module.exports.default;
async function ui(search='',hash=''){
  params=new URLSearchParams(search);lang=params.get('lang')||'fr';
  window.history.replaceState({},'', '/explore/market'+(search?'?'+search:'')+hash);
  const el=document.createElement('div');document.body.append(el);const root=createRoot(el);
  scrolled.length=0;await React.act(async()=>root.render(h(Page)));
  return {el,close:async()=>{await React.act(async()=>root.unmount());el.remove()}};
}
test('real page mounted in DOM: catalogue is visible by default in all eight locales; seller and technical details closed',async()=>{
  for(const code of locales){
    const x=await ui('lang='+code);
    try{
      const grid=x.el.querySelector('#xa-market-grid'),seller=x.el.querySelector('#xa-market-sell'),details=seller.closest('details');
      assert.ok(grid);assert.equal(grid.closest('details'),null);
      assert.equal(details.open,false);assert.equal(details.querySelector('summary strong').textContent,localeRow('simpleMarketSellTitle')[locales.indexOf(code)]);
      assert.ok(grid.textContent.includes(localeRow('marketGridTitle')[locales.indexOf(code)]));
      assert.ok([...x.el.querySelectorAll('.xa-market-tech')].every(d=>!d.open));
      assert.ok(x.el.querySelector('#real-featured-gallery #xa-market-live-shelf'));assert.ok(x.el.querySelector('#real-owned-panel'));
      assert.equal(x.el.querySelector('.xa-marketplace').classList.contains('animate-fade-in'),false);
      assert.ok(x.el.querySelector('[role=note]').textContent.includes('marketStatusOwnership'));
      assert.equal(scrolled.length,0);
    }finally{await x.close()}
  }
});
test('explicit seller button, hash and list deep link open then focus seller, without other details or wallet actions',async()=>{
  for(const [search,hash,click] of [['lang=fr','',true],['lang=fr','#xa-market-sell',false],['lang=fr&list=ART-abcdef-01','',false]]){
    const x=await ui(search,hash);
    try{
      if(click)await React.act(async()=>x.el.querySelector('#seller-direct').click());
      const seller=x.el.querySelector('#xa-market-sell');
      assert.equal(seller.closest('details').open,true);assert.equal(document.activeElement,seller);
      assert.ok(scrolled.includes('xa-market-sell'));assert.equal(x.el.querySelector('#xa-market-grid').closest('details'),null);
      assert.ok([...x.el.querySelectorAll('.xa-market-tech')].every(d=>!d.open));
    }finally{await x.close()}
  }
});
test('buyer, grid, recovery, RWA and OpenSea routes leave seller closed and retain separate targets',async()=>{
  for(const [search,hash,target] of [['lang=fr&buy=2','',''],['lang=fr','#xa-market-grid','xa-market-grid'],['lang=fr','#xa-market-live-shelf','xa-market-live-shelf'],['lang=fr','#city-purchase','city-purchase'],['lang=fr&tab=rwa','','real-rwa-panel'],['lang=fr&tab=opensea','','real-opensea-panel']]){
    const x=await ui(search,hash);
    try{
      const seller=x.el.querySelector('#xa-market-sell');
      if(seller)assert.equal(seller.closest('details').open,false);
      else assert.equal(x.el.querySelector('#xa-market-grid'),null);
      if(target){assert.ok(x.el.querySelector('#'+target));if(hash)assert.ok(scrolled.includes(target))}
      if(search.includes('buy=2'))assert.equal(x.el.querySelector('.xa-historical-sale').open,true);
    }finally{await x.close()}
  }
});
test('source preserves real child props, transaction notice, and native deep-link geometry; fade removal is local',()=>{
  assert.match(source,/<MarketplaceDiscoveryGrid\s+verifiedQuotes=\{verifiedQuotes\} listings=\{items\} sourceReady=\{sourceReady\} loading=\{loading\} query=\{query\} sort=\{sort\} verifiedSaleStatus=\{verifiedSaleStatus\}\s+onQuery=\{setQuery\} onSort=\{setSort\} onRefresh=\{\(\)=>void refresh\(\)\}/);
  assert.match(source,/<MarketplaceLiveShelf onList=\{openSeller\} onQuotes=\{setVerifiedQuotes\}/);
  assert.match(source,/params.get\('buy'\)==='2'\|\|undefined/);
  assert.match(source,/marketStatusOwnership/);assert.match(source,/marketWalletContractNotice/);
  assert.match(source,/seller\?\.focus\(\{preventScroll:true\}\)/);
  assert.doesNotMatch(source,/animate-fade-in/);
  const css=read('index.css');assert.match(css,/\.animate-fade-in\s*\{\s*animation:xartists-fade-in|\.animate-fade-in\s*\{\s*animation: xartists-fade-in 0.35s/);
  assert.match(css,/@keyframes xartists-fade-in\s*\{\s*from\s*\{\s*opacity:\s*0;/);
});
test.after(()=>{window.HTMLElement.prototype.scrollIntoView=originalScroll;window.close()});
