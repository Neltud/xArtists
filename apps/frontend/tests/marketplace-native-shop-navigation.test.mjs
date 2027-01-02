import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Window} from 'happy-dom';
import {atlasFeatures,mountCityAtlas} from '../public/game/city-atlas.mjs';
import {shops,shopRouteTarget,mountShopRoutes,atShop} from '../public/game/city-shop-routes.mjs';
import {shopName,shopText} from '../public/game/city-shop-copy.mjs';
import {shoppingSites} from '../public/game/city-shopping.mjs';
import {buildings,gardenShops,bounds} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
const features=(opt={})=>atlasFeatures({buildings,shoppingSites,gardenShops,shopRouteFor:shopRouteTarget,...opt});
test('all 16 actual shop atlas markers route to exact canonical shop endpoints, not their facades; same 48 buildings',()=>{
 const f=features();assert.equal(f.filter(x=>x.kind==='building').length,48);assert.equal(f.filter(x=>x.kind==='shop').length,16);
 for(const s of shops){const q=f.find(x=>x.id===s.id);assert.equal(q.source,s);assert.equal(q.route,true);assert.deepEqual(q.door,s.door);assert(atShop(s,s.door));const p=findRoute({x:0,z:0},q.door);assert.deepEqual(p.at(-1),s.door);for(let i=1;i<p.length;i++)assert(segmentClear(p[i-1],p[i],.75));}
 assert.equal(f.find(x=>x.id==='market').source,buildings.find(b=>b.id==='market'));
});
test('reject mismatched canonical service/door/indoor values; driving disables route without losing labels',()=>{
 for(const bad of [{service:'fake'},{door:{x:0,z:0}},{indoor:false},{shop:false}]){
  const f=features({shopRouteFor:id=>id==='book-hall'?{...shopRouteTarget(id),...bad}:shopRouteTarget(id)}).find(x=>x.id==='book-hall');assert.equal(f.route,false);
 }
 const f=features({shopRoutingEnabled:false,shopLabel:s=>shopName(s,'ar')});assert(f.filter(x=>x.kind==='shop').every(x=>!x.route));assert.equal(f.find(x=>x.id==='book-hall').name,shopName(shopRouteTarget('book-hall'),'ar'));
});
test('native shop atlas route callback supplies exact canonical shop object; selection motion route only; unavailable route disabled',()=>{
 const element=()=>({hidden:false,value:'',checked:false,disabled:false,textContent:'',style:{},children:[],dataset:{},replaceChildren(...a){this.children=a},setAttribute(){},addEventListener(){},focus(){},click(){this.onclick?.()},getBoundingClientRect(){return {left:0,top:0,width:390,height:150}}});
 const previous=globalThis.document;globalThis.document={createElement:()=>element()};
 try{const panel=element();panel.hidden=true;const trigger=element(),close=element(),canvas=element();canvas.clientWidth=390;canvas.clientHeight=150;canvas.width=390;canvas.height=150;const ctx=new Proxy({canvas,measureText:t=>({width:t.length*6})},{get(o,k){return k in o?o[k]:(...a)=>{}},set(o,k,v){o[k]=v;return true}});canvas.getContext=()=>ctx;
  const place=element(),routeButton=element();let chosen=[];
  const atlas=mountCityAtlas({panel,trigger,close,canvas,place,resident:element(),follow:element(),people:element(),zoomIn:element(),zoomOut:element(),recenter:element(),panButtons:[],routeButton,summary:element(),status:element(),detail:element(),legend:element(),onRoute:b=>chosen.push(b)});
  const model={scope:'street',title:'Culture City',extent:[bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ],features:features(),residents:[],player:{x:1,z:2},heading:0,live:true,routeEnabled:true};
  trigger.click();atlas.update(model,0,true);place.value='art-bookshop';place.onchange();assert.equal(routeButton.disabled,false);routeButton.click();assert.deepEqual(chosen,[shopRouteTarget('art-bookshop')]);assert(panel.hidden);
  trigger.click();atlas.update({...model,features:features({shopRoutingEnabled:false})},1,true);place.value='art-bookshop';place.onchange();assert(routeButton.disabled);routeButton.click();assert.equal(chosen.length,1);
 }finally{globalThis.document=previous}
});
test('all eight languages on actual DOM shop panel, preserves selection and mall stop, market separate from catalog and disabled in car',async()=>{
 const w=new Window({url:'https://xartists.art/game/',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableIframePageLoading:true}});const d=w.document;const html=fs.readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');const markup=new w.DOMParser().parseFromString(html,'text/html').getElementById('cityShops');d.body.append(d.importNode(markup,true));
 const prevDoc=globalThis.document,prevOption=globalThis.Option;globalThis.document=d;globalThis.Option=function(text,value){const q=d.createElement('option');q.textContent=text;q.value=value;return q};
 let lang='fr',mode='foot',calls=[],markets=0;
 try{const refresh=mountShopRoutes({position:()=>shopRouteTarget('stage-hall').door,mode:()=>mode,guide:(s,stop)=>calls.push([s,stop]),guideMarket:()=>markets++,locale:()=>lang});
  const el=id=>d.getElementById(id);el('shopChoice').value='stage-hall';el('mallStopChoice').value='forum';
  for(const l of ['fr','en','es','de','ru','uk','zh','ar']){lang=l;refresh();assert.equal(el('cityShops').lang,l);assert.equal(el('cityShops').dir,l==='ar'?'rtl':'ltr');assert.equal(el('shopChoice').value,'stage-hall');assert.equal(el('mallStopChoice').value,'forum');assert.equal(el('cityMarketRoute').textContent,shopText(l,'marketRoute'));assert.equal(el('cityMarket').textContent,shopText(l,'marketCatalog'));assert.equal(el('cityShowroomDemo').textContent,shopText(l,'showroomDemo'));assert.equal(new URL(el('cityShowroomDemo').href).searchParams.get('lang'),l);assert.equal(el('cityShopsSummary').textContent,shopText(l,'summary'));assert.equal(el('shopGuide').textContent,shopText(l,'galleryRoute'));assert.equal(el('shopChoice').options.length,16);assert.equal(el('shopChoice').selectedOptions[0].text,shopName(shopRouteTarget('stage-hall'),l));assert.equal(el('mallStopChoice').selectedOptions[0].text,shopText(l,'forum'));}
  el('shopGuide').onclick();assert.deepEqual(calls,[[shopRouteTarget('stage-hall'),'forum']]);el('cityMarketRoute').onclick();assert.equal(markets,1);
  mode='accessible';refresh();assert.equal(el('cityMarketRoute').textContent,shopText(lang,'marketAccess'));assert.equal(el('cityShowroomDemo').textContent,shopText(lang,'showroomAccess'));assert.equal(new URL(el('cityShowroomDemo').href).searchParams.get('view'),'accessible');mode='car';refresh();assert(el('cityMarketRoute').disabled);el('cityMarketRoute').onclick();assert.equal(markets,1);
 }finally{globalThis.document=prevDoc;globalThis.Option=prevOption;await w.happyDOM.close()}
});
test('integration shares existing route guide, releases manual GPS, no new real payment or wallet action',()=>{
 const s=fs.readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');assert(s.includes('else if(shopRouteTarget(b?.id)===b)guideShop(b,null)'));assert(s.includes('guide:guideShop'));assert(s.includes('shopRoutingEnabled:!driving'));
 const f=s.slice(s.indexOf('function guideShop('),s.indexOf("if(!pageEmbed&&['#cityRelics'",s.indexOf('function guideShop(')));assert(f.includes('releaseManualWaypoint(cityGPS)'));assert(!/openCityCommerce|fetch\(|sendTransaction|payment|mint/.test(f));
});
