import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';import {readFileSync,writeFileSync,existsSync,statSync,mkdirSync} from 'node:fs';import {join,extname,resolve,sep} from 'node:path';import assert from 'node:assert/strict';

const base=resolve(process.argv[2]||'dist'),out=resolve(process.env.MODULE_LOCALE_ARTIFACT_DIR||'module-locale-browser-proof');
const {localizedBuildingName,localizedResidentRole}=await import(pathToFileURL(resolve(base,'game/city-place-names-locale.mjs')).href);
const {hudText}=await import(pathToFileURL(resolve(base,'game/city-hud-locale.mjs')).href);
const {TRANSLATIONS}=await import(pathToFileURL(resolve(base,'game/city-module-translations.mjs')).href);
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.glb':'model/gltf-binary'},report={scope:'actual built native game accessible fallback, no WebGL or seeded progress',steps:[],missing:[],blocked:[],writes:[],errors:[]};let browser;
mkdirSync(out,{recursive:true});
for(const f of ['game/index.html','game/city.mjs','game/city-place-info.mjs','game/city-module-locales.mjs','game/city-module-translations.mjs','game/verified-module-purpose.mjs','fonts/xartists-fonts.css'])assert(statSync(resolve(base,f)).isFile(),'missing built file '+f);
const server=createServer((req,res)=>{try{if(!['GET','HEAD'].includes(req.method)){report.writes.push(req.method+' '+req.url);res.statusCode=405;return res.end()}let f=resolve(base,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));if(f!==base&&!f.startsWith(base+sep)){res.statusCode=403;return res.end()}if(existsSync(f)&&statSync(f).isDirectory())f=join(f,'index.html');if(!existsSync(f)){report.missing.push(req.url);res.statusCode=404;return res.end()}res.setHeader('content-type',types[extname(f)]||'application/octet-stream');res.end(req.method==='HEAD'?undefined:readFileSync(f))}catch{res.statusCode=500;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--disable-gpu','--disable-software-rasterizer','--disable-webgl','--disable-dev-shm-usage','--no-sandbox']});
 for(const lang of ['es','ar']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'fr-FR',serviceWorkers:'block'}),row=TRANSLATIONS[lang].trading;
  await ctx.route('**/*',r=>!r.request().url().startsWith(origin+'/')||!['GET','HEAD'].includes(r.request().method())?(report.blocked.push({url:r.request().url(),method:r.request().method()}),r.abort()):r.continue());
  const page=await ctx.newPage();page.setDefaultTimeout(45000);page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(origin+'/game/?place=trading&lang='+lang,{waitUntil:'domcontentloaded'});
  await page.locator('#renderStatus[data-status-key=accessible]').waitFor();
  await page.locator('#notebookGameLanguage').waitFor({state:'visible'});
  await page.locator('#notebook-trading .notebook-purpose').filter({hasText:row[2]}).waitFor();
  const purpose=page.locator('#notebook-trading .notebook-purpose');
  assert.equal(await purpose.textContent(),row[2]);assert.equal(await purpose.getAttribute('lang'),lang);
  assert.equal(await page.locator('#notebook-trading').getAttribute('aria-description'),row[2]+'. '+row[3]);
  const hall=page.locator('#mode');assert((await hall.textContent()).includes(row[4]),await hall.textContent());
  assert.equal(await hall.getAttribute('lang'),lang);assert.equal(await hall.getAttribute('dir'),lang==='ar'?'rtl':'ltr');
  const quiz=page.locator('#accessibleQuiz');await quiz.waitFor({state:'visible'});await quiz.tap();
  await page.locator('#portal').waitFor({state:'visible'});
  const card=page.locator('#portalPlaceInfo'),title=card.locator('[data-info-title]'),body=card.locator('[data-info-text]'),source=card.locator('[data-info-source]');
  await title.filter({hasText:row[0]}).waitFor({state:'visible'});
  assert.equal(await body.textContent(),row[1]);
  const visible={};for(const id of ['district','buildingName','buildingArea','navigationCue','renderStatus','progress','skyLook','near','enter'])visible[id]=await page.locator('#'+id).textContent();assert.equal(visible.district,localizedBuildingName('trading',lang));assert.equal(visible.buildingName,visible.district);assert.equal(visible.buildingArea,localizedResidentRole('Analyste financier',lang).text);assert.equal(visible.renderStatus,hudText(lang,'accessible'));assert.equal(visible.near,hudText(lang,'markers'));assert.equal(visible.skyLook,hudText(lang,'ceiling'));assert(!Object.values(visible).join(' ').match(/Analyste financier|Bourse de Culture City|Exploration libre|WebGL indisponible|Repères violets|Plafond|lieux|missions|Interagir/),JSON.stringify(visible));assert.equal(await body.getAttribute('lang'),lang);assert.equal(await body.getAttribute('dir'),lang==='ar'?'rtl':'ltr');
  assert.equal(await source.getAttribute('href'),'https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/crypto-actifs-bitcoin-etc/investir-dans-le-bitoin-prudence');
  const link=await page.locator('#moduleLink').getAttribute('href'),target=new URL(link,origin);assert.equal(target.origin,origin);assert.equal(target.pathname,'/finance/trading/');assert.equal(target.searchParams.get('view'),'page');assert.equal(target.searchParams.get('lang'),lang);
  report.steps.push({lang,visible,hall:await hall.textContent(),title:await title.textContent(),body:await body.textContent(),purpose:row[2],warning:row[3],source:await source.getAttribute('href'),href:link});
  await page.screenshot({path:join(out,lang+'-module.png')});
  const state=await page.evaluate(()=>localStorage.getItem('culture-city-progress-v1'));
  await page.locator('#closePortal').evaluate(button=>button.addEventListener('click',()=>{const drawer=document.getElementById('city-directory'),play=document.getElementById('city-play');window.__qaPortalClose={closed:!document.getElementById('portal').open,visible:!drawer.hidden,inert:play.inert,expanded:document.getElementById('menuToggle').getAttribute('aria-expanded'),focus:document.activeElement?.id}},{once:true}));await page.locator('#closePortal').click();assert.deepEqual(await page.evaluate(()=>window.__qaPortalClose),{closed:true,visible:true,inert:true,expanded:'true',focus:'accessibleQuiz'});await page.locator('#city-directory').waitFor({state:'visible'});
  const next=lang==='es'?'ar':'es',nextRow=TRANSLATIONS[next].trading;
  await page.locator('#notebookGameLanguage').selectOption(next);
  await page.locator('#notebook-trading .notebook-purpose').filter({hasText:nextRow[2]}).waitFor();
  assert.equal(await page.locator('#notebook-trading').getAttribute('aria-description'),nextRow[2]+'. '+nextRow[3]);
  assert((await hall.textContent()).includes(nextRow[4]));assert.equal(await hall.getAttribute('lang'),next);
  await page.locator('#accessibleQuiz').click();await page.locator('#portal').waitFor({state:'visible'});
  await title.filter({hasText:nextRow[0]}).waitFor({state:'visible'});
  assert.equal(await body.textContent(),nextRow[1]);assert.equal(await body.getAttribute('lang'),next);assert.equal(await body.getAttribute('dir'),next==='ar'?'rtl':'ltr');
  assert.equal(await source.getAttribute('href'),report.steps.at(-1).source);
  const nextTarget=new URL(await page.locator('#moduleLink').getAttribute('href'),origin);assert.equal(nextTarget.origin,origin);assert.equal(nextTarget.pathname,target.pathname);assert.equal(nextTarget.searchParams.get('view'),'page');assert.equal(nextTarget.searchParams.get('lang'),next);assert.equal(await page.evaluate(()=>localStorage.getItem('culture-city-progress-v1')),state);
  report.steps.at(-1).switchedTo=next;await ctx.close();
 }
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.missing,[]);assert.deepEqual(report.writes,[]);assert(report.blocked.every(q=>q.method==='GET'||q.method==='HEAD'));report.success=true;console.log('PASS actual accessible Spanish and Arabic entry, module purpose, hall, card and source',report.steps.length);
}catch(e){report.failure=e.stack||String(e);console.error(report.failure);process.exitCode=1}finally{writeFileSync(join(out,'accessible.json'),JSON.stringify(report,null,2));await browser?.close();server.close()}
