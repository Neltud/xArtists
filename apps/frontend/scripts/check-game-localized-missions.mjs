import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||'dist'),artifact=resolve(process.env.LOCALE_ARTIFACT_DIR||'locale-browser-proof');
const load=name=>import(pathToFileURL(resolve(root,'game',name)).href);
const {localizedBuildingName,localizedResidentRole}=await load('city-place-names-locale.mjs');
const {hudText}=await load('city-hud-locale.mjs');
const {quests}=await load('city-life.mjs'),{localizedQuiz,quizSpeechLocale}=await load('city-quiz-locale.mjs'),{narrativeText}=await load('city-narrative-locale.mjs');
const {NARRATIVE_ID}=await load('city-narrative.mjs');
const result={scope:'actual guest accessible controls, no WebGL or seeded progress',cases:[],writes:[],externalGets:0,missing:[]};
await mkdir(artifact,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{if(!['GET','HEAD'].includes(req.method)){result.writes.push(req.method+' '+req.url);res.writeHead(405).end();return}
try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');const buf=await readFile(f);res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:buf)}catch{result.missing.push(req.url);res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--disable-webgl','--disable-gpu','--disable-software-rasterizer','--disable-dev-shm-usage']});
 for(const lang of ['es','ar']){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'fr-FR',serviceWorkers:'block'}),errors=[];
 try{
 await context.route('**/*',r=>{const q=r.request();if(!['GET','HEAD'].includes(q.method())){result.writes.push(q.method()+' '+new URL(q.url()).origin);return r.abort()}if(!q.url().startsWith(origin+'/')){result.externalGets++;return r.abort()}return r.continue()});
 const page=await context.newPage();page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
 await page.locator('#renderStatus[data-status-key=accessible]').waitFor();
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('culture-city-progress-v1')||'null'));
 assert.equal(await page.locator('#journeySelect').inputValue(),NARRATIVE_ID);assert.match(await page.locator('#progress').textContent(),/0 XP/);assert(!(await state())?.solved?.length);
 const picker=page.locator('#notebookGameLanguage');await picker.selectOption(lang);assert.equal(await page.locator('#gameLanguage').inputValue(),lang);
 assert.equal(await page.locator('#qualityMode option[value=quality]').textContent().then(s=>s.slice(0,2)),'HD');
 assert.match(await page.locator('#journeyProgress').textContent(),new RegExp(narrativeText(lang,'mission')+' 1/48'));
 await page.locator('#journeyNext').click();assert.equal(await page.locator('#accessiblePlace').inputValue(),'guide');await page.locator('#accessibleVisit').click();await page.locator('#accessibleQuiz').click();
 await page.locator('#portal[open]').waitFor();const q=localizedQuiz('guide',lang).quiz,buttons=page.locator('#questAnswers button');
 assert.equal(await page.locator('#questQuestion').textContent(),q.question);assert.deepEqual(await buttons.allTextContents(),q.answers);
 assert.equal(await page.locator('#quest').getAttribute('data-speech-locale'),quizSpeechLocale(lang));assert.equal(await page.locator('#questQuestion').getAttribute('lang'),lang);assert.equal(await page.locator('#questQuestion').getAttribute('dir'),lang==='ar'?'rtl':'ltr');
 assert.deepEqual((await state()).visited,['guide']);await buttons.nth((quests.guide.correct+1)%3).click();assert.equal((await state()).solved.length,0);assert.match(await page.locator('#progress').textContent(),/10 XP/);
 const wrong=await page.locator('#questFeedback').textContent();assert(wrong&&wrong!=='Essaie une autre réponse.');
 await page.screenshot({path:resolve(artifact,lang+'-wrong.png')});await buttons.nth(quests.guide.correct).click();assert.deepEqual((await state()).solved,['guide']);assert.match(await page.locator('#progress').textContent(),/110 XP/);const visible={};for(const id of ['district','buildingName','buildingArea','navigationCue','renderStatus','progress','skyLook','near','enter','discoveryToast'])visible[id]=await page.locator('#'+id).textContent();assert.equal(visible.district,localizedBuildingName('guide',lang));assert.equal(visible.buildingName,visible.district);assert.equal(visible.buildingArea,localizedResidentRole('Guide de la ville',lang).text);assert.equal(visible.renderStatus,hudText(lang,'accessible'));assert(!Object.values(visible).join(' ').match(/Guide de la ville|Office d[’']accueil|Rejoins la rue|destination suivante|WebGL indisponible|Repères violets|Plafond|lieux|missions|ajouté au carnet|Interagir/),JSON.stringify(visible));const feedback=await page.locator('#questFeedback').textContent();assert(feedback.includes(q.explanation)&&feedback.includes(narrativeText(lang,'next',{n:2})));await page.screenshot({path:resolve(artifact,lang+'-correct.png')});
 await page.locator('#closePortal').evaluate(button=>button.addEventListener('click',()=>{const drawer=document.getElementById('city-directory'),play=document.getElementById('city-play');window.__qaPortalClose={closed:!document.getElementById('portal').open,visible:!drawer.hidden,inert:play.inert,expanded:document.getElementById('menuToggle').getAttribute('aria-expanded'),focus:document.activeElement?.id}},{once:true}));await page.locator('#closePortal').click();assert.deepEqual(await page.evaluate(()=>window.__qaPortalClose),{closed:true,visible:true,inert:true,expanded:'true',focus:'accessibleQuiz'});await page.locator('#city-directory').waitFor({state:'visible'});
 assert.match(await page.locator('#journeyProgress').textContent(),new RegExp(narrativeText(lang,'mission')+' 2/48'));
 await picker.selectOption('en');assert.match(await page.locator('#journeyProgress').textContent(),/Mission 2\/48/);assert.match(await page.locator('#progress').textContent(),/110 XP/);assert.deepEqual((await state()).solved,['guide']);await page.locator('#journeyNext').click();assert.equal(await page.locator('#accessiblePlace').inputValue(),'museum');
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#renderStatus[data-status-key=accessible]').waitFor();assert.equal(await picker.inputValue(),'en');assert.match(await page.locator('#progress').textContent(),/110 XP/);assert.deepEqual((await state()).solved,['guide']);assert.deepEqual(errors,[]);
 result.cases.push({lang,visible,question:q.question,wrong,feedback,score:110,next:'museum',state:await state(),errors});console.log('PASS actual '+lang+' guest wrong/correct and language switch, 110 XP, next museum');
 }finally{await context.close()}
 }
 assert.deepEqual(result.writes,[]);assert(!result.missing.some(p=>/\.(?:mjs|js|css)(?:\?|$)/.test(p)),JSON.stringify(result.missing));result.ok=true;
}catch(e){result.failure=e.stack;console.error(e);process.exitCode=1}finally{await writeFile(resolve(artifact,'proof.json'),JSON.stringify(result,null,2));await browser?.close();server.close()}
