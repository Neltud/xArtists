import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isClassicSpatialRoute,isExplicitMarketplace3d} from '../src/experience/spatialMode.mjs';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
const langCodes=['fr','en','es','de','ru','uk','zh','ar'];
const queries=['','tab=rwa&place=market&sort=recent','world=page','view=page','world=3d','view=immersive','world=3d&view=immersive','world=page&view=immersive','world=3d&view=page','world=unknown','view=other'];
const classicExpected=[true,true,true,true,false,false,false,true,true,true,true];
const source=read('experience/modules.ts');
const registry=[...source.matchAll(/^\s*module\('([^']+)','([^']+)',\[([^\n]*?)\],/gm)].map(m=>({id:m[1],path:m[2],aliases:[...m[3].matchAll(/'([^']+)'/g)].map(a=>a[1])}));
const market=registry.find(m=>m.id==='market');
const normalizePublicPath=p=>p.replace(/\/+$/,'')||'/';
const findModule=p=>registry.find(m=>m.path===normalizePublicPath(p)||m.aliases.includes(normalizePublicPath(p)));
const helper=source.slice(source.indexOf('const SPATIAL_HUBS:')).replace(':Record<string,string>','').replace('path:string):Module|undefined','path)').replace('export function','function');
const resolve=new Function('modules','findModule','normalizePublicPath',helper+'\nreturn findSpatialModule')(registry,findModule,normalizePublicPath);
for(const lang of langCodes)test('marketplace aliases + explicit precedence, '+lang,()=>{
  for(const path of [market.path,...market.aliases])for(const trailing of ['','/'])for(const [i,query] of queries.entries()){
    const url=new URL(path+trailing+'?'+query+(query?'&':'')+'lang='+lang+'#xa-market-grid','https://xartists.art');
    const id=resolve(url.pathname).id;
    assert.equal(id,'market'); assert.equal(isClassicSpatialRoute(id,url.searchParams),classicExpected[i],url.href);
    assert.equal(isExplicitMarketplace3d(id,url.searchParams),!classicExpected[i],url.href);
    assert.equal(url.searchParams.get('lang'),lang);assert.equal(url.hash,'#xa-market-grid');
  }
});
test('all other spatial modules retain exactly previous classic and explicit mode decision',()=>{
  for(const m of registry.filter(m=>m.id!=='market'))for(const q of queries){
    const p=new URLSearchParams(q);
    assert.equal(isClassicSpatialRoute(m.id,p),p.get('view')==='page'||p.get('world')==='page',m.id+' '+q);
    assert.equal(isExplicitMarketplace3d(m.id,p),false);
  }
});
test('shell and module share the predicate before render; explicit mode controls remain',()=>{
  const shell=read('experience/Shell.tsx'),spatial=read('experience/SpatialModule.tsx'),app=read('App.tsx');
  assert.match(shell,/classic=!framed&&\(!spatial\|\|isClassicSpatialRoute\(spatial.id,params\)\)/);
  assert.match(spatial,/classic=isClassicSpatialRoute\(m.id,params\)/);
  assert.match(spatial,/show=!classic&&!gallerySimple&&\(enabled\|\|world==='3d'\|\|isExplicitMarketplace3d\(m.id,params\)\)/);
  assert.match(spatial,/show&&<iframe/);
  assert.match(spatial,/if\(page\)p.set\('world','page'\);else\{if\(p.get\('view'\)==='page'\)p.delete\('view'\);p.set\('world','3d'\)/);
  assert.match(spatial,/navigate\(\{pathname,search:p.toString\(\)\?'\?'\+p.toString\(\):'',hash\}/);
  assert.match(spatial,/chromeCopy\(lang,'enable3d'\)/);assert.match(spatial,/chromeCopy\(lang,'fullCity'\)/);
  assert.match(spatial,/src=\{'\/game\/\?place='\+encodeURIComponent\(place\)\+'&embed=page'\+\(fr&&!params.has\('lang'\)\?'':'&lang='\+lang\)\}/);
  assert.match(app,/const params=new URLSearchParams\(location.search\)/);
  assert.match(app,/pathname:to,search:params.toString\(\)\?'\?'\+params.toString\(\):'',hash:location.hash/);
  assert.match(app,/m.aliases.map\(alias=>.*?<Alias to=\{m.path\}/);
  // Do not weaken inherited quote boundary or framed module rules.
  assert.match(spatial,/<SpatialQuoteBoundary active=\{show\}>\{children\}/);
  assert.match(shell,/active=\{framed\|\|new URLSearchParams\(search\).get\('view'\)==='immersive'\}/);
  assert.match(shell,/!framed&&spatial\?<SpatialModule module=\{spatial\}/);
});

test('actual SpatialModule first-render markup: catalogue visible, iframe opt-in, all 8 locales',async()=>{
  const React=await import('react');
  const {renderToStaticMarkup}=await import('react-dom/server');
  const {transformSync}=await import('esbuild');
  const compile=(path,imports)=>{
    const code=transformSync(read(path),{loader:path.endsWith('.tsx')?'tsx':'ts',format:'cjs',jsx:'automatic'}).code;
    const mod={exports:{}};
    new Function('module','exports','require',code)(mod,mod.exports,id=>{
      assert.ok(Object.hasOwn(imports,id),'unexpected dependency: '+id);return imports[id];
    });
    return mod.exports;
  };
  const runtime=await import('react/jsx-runtime');
  const chrome=compile('experience/chromeCopy.ts',{'../i18n/types':{LANGS:langCodes.map(id=>({id}))}});
  let location,lang;
  const Spatial=compile('experience/SpatialModule.tsx',{
    './SpatialQuoteBoundary':{SpatialQuoteBoundary:({children})=>children},
    'react':React,'react/jsx-runtime':runtime,
    'react-router-dom':{useNavigate:()=>()=>{},useLocation:()=>location},
    './modules':{modules:registry},'./state':{useCopy:()=>k=>k},
    './spatialPlace':{spatialPlace:id=>id},'../i18n/I18nContext':{useI18n:()=>({lang})},
    './spatial-module.css':{},'./chromeCopy':chrome,
    './spatialMode.mjs':{isClassicSpatialRoute,isExplicitMarketplace3d},
  }).default;
  const oldWindow=globalThis.window;
  try {
    for(const viewport of ['desktop','mobile','reduced-motion']) {
      globalThis.window={matchMedia:q=>({matches:viewport==='mobile'?q.includes('max-width'):viewport==='reduced-motion'&&q.includes('reduced-motion')})};
      for(lang of langCodes)for(const [i,query] of queries.entries()){
        location={pathname:market.path,search:'?'+query+(query?'&':'')+'lang='+lang,hash:'#xa-market-grid'};
        const html=renderToStaticMarkup(React.createElement(Spatial,{module:{...market,label:'market'}},React.createElement('article',{id:'actual-catalogue'},'catalogue')));
        assert.equal(html.includes('<iframe'),!classicExpected[i],viewport+' '+lang+' '+query);
        assert.ok(html.includes('id="actual-catalogue"'));
        assert.ok(html.includes(chrome.chromeCopy(lang,classicExpected[i]?'enable3d':'classic')));
        assert.ok(html.includes(chrome.chromeCopy(lang,'fullCity')));
        if(!classicExpected[i])assert.ok(html.includes('/game/?place=market&amp;embed=page&amp;lang='+lang));
        else assert.ok(html.includes('xa-spatial-classic'));
      }
    }
  }finally{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow}
});
