import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist'),dir=process.env.BRAISE_GAIT_SCREEN_DIR||'braise-gait-proof';
await mkdir(dir,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+path);
 if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return}
 if((await stat(file)).isDirectory())file=resolve(file,'index.html');
 res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(file));
}catch{res.writeHead(404).end('not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;const hashes=new Set();
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const d of [{name:'desktop',viewport:{width:1440,height:900},times:[30.4,30.9,31.4]},{name:'mobile',viewport:{width:390,height:844},times:[31.1]}]){
  const ctx=await browser.newContext({viewport:d.viewport,deviceScaleFactor:1,isMobile:d.name==='mobile',hasTouch:d.name==='mobile',reducedMotion:'no-preference'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  for(const time of d.times){
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/game/?film=heist&filmAt='+time,{waitUntil:'domcontentloaded'});
   const view=page.locator('#world[data-film-state="playing"][data-film-actor-drawn="1"][data-film-time="'+time.toFixed(3)+'"]');
   await view.waitFor({timeout:90000});const state=await view.evaluate(c=>({time:c.dataset.filmTime,phase:c.dataset.filmPhase,drawn:c.dataset.filmActorDrawn,error:c.getContext('webgl').getError(),width:c.width,height:c.height}));
   assert.equal(state.phase,'arrival');assert.equal(state.error,0);assert.equal(Number(state.drawn),1);assert(state.width>=320&&state.height>=240);
   const img=await page.screenshot({path:resolve(dir,d.name+'-'+time+'.png'),timeout:120000});
   assert.equal(await view.getAttribute('data-film-time'),time.toFixed(3));assert.deepEqual(errors,[]);
   hashes.add(createHash('sha256').update(img).digest('hex'));console.log(d.name,time,state,'actual screenshot');
   await page.close();
  }
  await ctx.close();
 }
 assert(hashes.size===4,'four real distinct renders');console.log('PASS actual cinematic actor, exact times and both viewports');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
