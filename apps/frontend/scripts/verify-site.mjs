import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {build} from 'esbuild';
const catalogue={};let sourceRows=0;const placeholders=s=>[...s.matchAll(/\{([\w]+)\}/g)].map(x=>x[1]).sort();
for(const f of fs.readdirSync('src/i18n/phrases').sort().filter(f=>f.endsWith('.json'))){const pack=JSON.parse(fs.readFileSync('src/i18n/phrases/'+f,'utf8'));for(const [key,values] of Object.entries(pack)){assert(Array.isArray(values)&&values.length===8,`${f}: ${key}`);for(const value of values){assert(typeof value==='string'&&value.trim().length,`${f}: empty translation`);assert.deepEqual(placeholders(value),placeholders(key),`${f}: changed parameters for ${key}`)}catalogue[key]=values;sourceRows++}}
// Completeness is checked against extracted source phrases, including dynamic labels.
if(fs.existsSync('translation-input'))for(const f of fs.readdirSync('translation-input').filter(f=>f.endsWith('.json')))for(const raw of JSON.parse(fs.readFileSync('translation-input/'+f,'utf8')))assert(catalogue[raw],`${f}: missing ${raw}`)
await build({entryPoints:['src/experience/locale.ts','src/i18n/dictionaries.ts'],bundle:true,platform:'node',format:'esm',outdir:'.sites-runtime/verify',logLevel:'silent'});
const {copy,order,text}=await import('../.sites-runtime/verify/experience/locale.js?'+Date.now());for(const [key,values] of Object.entries(copy)){assert(values.length===8,key);assert(values.every(x=>typeof x==='string'&&x.length),key)}
const {DICTS}=await import('../.sites-runtime/verify/i18n/dictionaries.js?'+Date.now());for(const lang of order){assert(DICTS[lang],`missing locale ${lang}`);for(const [key,raw] of Object.entries(DICTS[lang]))assert(catalogue[raw.replace(/\s+/g,' ').trim()],`untranslated dictionary ${lang} ${key}: ${raw}`)}
assert.notEqual(catalogue['Connecter ton wallet MultiversX'][1],catalogue['Connecter ton wallet MultiversX'][0]);assert(/[\u0600-\u06ff]/.test(text('ar','heroTop')),'missing Arabic');assert(/[\u4e00-\u9fff]/.test(text('zh','heroTop')),'missing Chinese');
const publicBase='/';
function assertIconAsset(bytes, icon){
  const isSvg = icon.type === 'image/svg+xml' || String(icon.src).endsWith('.svg');
  if(isSvg){
    assert.equal(icon.sizes, 'any', `SVG icon ${icon.src} must declare sizes any`);
    assert.match(bytes.toString('utf8'), /^\s*<svg[\s>]/i, `SVG icon ${icon.src} must start with <svg`);
    assert.ok(bytes.length > 40, `SVG icon ${icon.src} looks empty`);
    return;
  }
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a', `PNG signature for ${icon.src}`);
  assert.equal(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, icon.sizes, `PNG dimensions for ${icon.src}`);
}
if(fs.existsSync('dist/index.html')){const html=fs.readFileSync('dist/index.html','utf8');for(const match of html.matchAll(/(?:src|href)="(\/(?!\/)[^"#]+)"/g))assert(fs.existsSync(path.join('dist',match[1].split('?')[0].replace(new RegExp('^'+publicBase),''))),`missing static entry ${match[1]}`);assert(html.includes(publicBase+'assets/'),'missing GitHub Pages deployment base');const manifest=JSON.parse(fs.readFileSync('dist/manifest.webmanifest','utf8'));assert(manifest.start_url===publicBase);assert(manifest.scope===publicBase)}
console.log(`Verified ${Object.keys(catalogue).length} distinct phrases (${sourceRows} rows), ${Object.keys(copy).length} interface keys, 8 complete locales, placeholders and static assets.`)
if(fs.existsSync('dist/dapp-release.json')){
 const release=JSON.parse(fs.readFileSync('dist/dapp-release.json','utf8'));
 for(const route of release.routes){const entry=path.join('dist',route.slice(1),'index.html');assert(fs.existsSync(entry),`missing public route entry ${route}`);assert(fs.readFileSync(entry,'utf8').includes('sites-v3-release'),`wrong renderer on ${route}`)}
 assert(fs.readFileSync('dist/404.html','utf8').includes('_xa_route'),'missing Pages route recovery');
 const manifest=JSON.parse(fs.readFileSync('dist/manifest.webmanifest','utf8'));
 for(const icon of manifest.icons){const bytes=fs.readFileSync(path.join('dist',new URL(icon.src,'https://xartists.art').pathname.slice(publicBase.length)));assertIconAsset(bytes, icon)}
 assert(fs.existsSync('dist/og-image.png'),'missing social sharing image');
 console.log(`Verified ${release.routes.length} static route entries, Pages fallback and install icons; compiled LIA live flag: ${release.lia_live_trading}.`)
}
