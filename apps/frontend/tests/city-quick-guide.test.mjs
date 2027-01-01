import {shops,mountShopRoutes} from '../public/game/city-shop-routes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {compactCityGuidance,quickGuideLabels,quickGuideLocales} from '../public/game/city-quick-guide.mjs';
import {HUD_LOCALES,hudText} from '../public/game/city-hud-locale.mjs';
test('all eight supported locales get explicit map and control labels',()=>{
 assert.deepEqual(quickGuideLocales,HUD_LOCALES);
 for(const lang of HUD_LOCALES){const labels=quickGuideLabels(lang,true),desktop=quickGuideLabels(lang,false);assert(labels.map&&labels.book&&labels.bookAction&&labels.controls&&desktop.controls);assert.notEqual(labels.controls,desktop.controls);}
});
test('canonical narrative destination leads, followed by real relative direction and distance',()=>{
 const state={target:{id:'guide'},name:'Office d’accueil',mission:{id:'guide',index:1},cue:{direction:'↗',distance:17}};
 assert.deepEqual(compactCityGuidance(state,'fr'),{title:'Mission 1/48 · Office d’accueil',action:'↗ '+hudText('fr','northEast')+' · prochain passage 17 m'});
 for(const lang of HUD_LOCALES){const q=compactCityGuidance(state,lang);assert(q.title.includes('1/48'));assert(q.title.endsWith(state.name));assert(q.action.includes('17'));assert(q.action.startsWith('↗'));}
});
test('exploration and independently chosen destination never become narrative mission',()=>{
 const route={target:{id:'book-hall'},name:'Librairie',mission:{id:'guide',index:1}};
 assert.deepEqual(compactCityGuidance(route,'fr'),{title:'Objectif · Librairie Horizon',action:'Ouvre le plan'});
 assert.equal(compactCityGuidance({...route,routeReady:true},'fr').action,'Suis les flèches vertes');
 assert.equal(compactCityGuidance({...route,arrived:true},'fr').action,'Avance face à l’entrée');
 assert.equal(compactCityGuidance({},'fr').title,'Exploration libre');
});
test('interior only displays actual terminal or exit cue, invalid direction never fabricated',()=>{
 const state={target:{id:'guide'},name:'Office',mission:{id:'guide',index:1}};
 assert.equal(compactCityGuidance({...state,insideId:'guide',terminalCue:'↑ 3 m'},'fr').action,'↑ 3 m');
 assert.equal(compactCityGuidance({...state,insideId:'market',exitCue:'← 4 m'},'fr').action,'← 4 m');
 assert.equal(compactCityGuidance({...state,cue:{direction:'?',distance:10}},'fr').action,'Ouvre le plan');
 assert.equal(compactCityGuidance({...state,cue:{direction:'↑',distance:NaN}},'fr').action,'Ouvre le plan');
});

test('Explorer quick route chooses the canonical Horizon entrance only in real walking mode',()=>{
 let mode='accessible',locale='fr';const calls=[],nodes={};const mock=()=>({children:[],value:'',append(q){this.children.push(q);if(!this.value&&q.value)this.value=q.value;},addEventListener(){}});
 for(const id of ['cityShops','shopChoice','shopGuide','shopHint','mallStopGroup','mallStopChoice','cityQuickBookshop'])nodes[id]=mock();
 const doc=globalThis.document,option=globalThis.Option;globalThis.document={getElementById:id=>nodes[id],createElement:mock};globalThis.Option=function(text,value){Object.assign(this,{text,value})};
 try{
  const quick=nodes.cityQuickBookshop,book=shops.find(s=>s.id==='book-hall'),refresh=mountShopRoutes({position:()=>({x:0,z:0}),mode:()=>mode,locale:()=>locale,guide:(shop,stop)=>calls.push([shop,stop])});
  assert(book?.indoor);assert(quick.hidden);quick.onclick();assert.equal(calls.length,0);
  mode='car';refresh();assert(quick.disabled);quick.onclick();assert.equal(calls.length,0);
  mode='foot';for(const lang of HUD_LOCALES){locale=lang;refresh();assert(!quick.hidden&&!quick.disabled);assert.equal(quick.textContent,quickGuideLabels(lang).bookAction);assert.equal(quick.dir,lang==='ar'?'rtl':'ltr');}
  quick.onclick();assert.deepEqual(calls,[[book,null]]);assert.equal(shops.length,16);
 }finally{globalThis.document=doc;globalThis.Option=option}
});
