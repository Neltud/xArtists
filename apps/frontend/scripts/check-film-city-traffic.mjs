// Authentic local browser capture of the experimental film. No external traffic,
// synthetic asset injection, wallet, audio, or video output.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]||'dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.avif':'image/avif'};
const server=createServer(async(req,res)=>{
 try{
  let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(path!==root&&!path.startsWith(root+sep))return res.writeHead(403).end();
  if((await stat(path)).isDirectory())path=resolve(path,'index.html');
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'}).end(await readFile(path));
 }catch{res.writeHead(404).end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;const evidence=[];
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const t of [2.5,6.5,21,34]){
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  try{
   await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/game/?film=heist&filmAt='+t,{waitUntil:'domcontentloaded'});
   const canvas=page.locator('#world');
   await page.locator('#world[data-film-state="playing"][data-film-time="'+t.toFixed(3)+'"]').waitFor({state:'attached',timeout:120000});
   const state=await canvas.evaluate(c=>({phase:c.dataset.filmPhase,seconds:Number(c.dataset.filmTime),cars:Number(c.dataset.filmTrafficDrawn),hero:Number(c.dataset.filmTrafficHero),actor:Number(c.dataset.filmActorDrawn),audio:c.dataset.filmAudio,gl:c.getContext('webgl')?.getError()??-1}));
   assert.equal(state.seconds,t);assert.equal(state.audio,'silent');assert.equal(state.gl,0);
   assert(state.hero>=0&&state.hero<=1);
   if(t<28)assert(state.cars>=1&&state.cars<=12);
   else assert.equal(state.cars,0);
   if(t>=21)assert(state.actor>=1,'real original avatar not drawn');
   const clip=await canvas.boundingBox(),vp=page.viewportSize();
   assert(clip&&vp&&clip.x>=0&&clip.y>=0&&clip.width>=1200&&clip.height>=450&&clip.x+clip.width<=vp.width+1&&clip.y+clip.height<=vp.height+1);
   const name='film-city-'+String(t).replace('.','p')+'.png',png=await page.screenshot({path:name,clip,timeout:90000});
   assert(png.length>10000&&png.readUInt32BE(16)>=1200&&png.readUInt32BE(20)>=450);
   assert.deepEqual(errors,[]);
   evidence.push({...state,name,width:png.readUInt32BE(16),height:png.readUInt32BE(20),bytes:png.length});
   console.log('FILM SHOT '+JSON.stringify(evidence.at(-1)));
  }finally{await context.close()}
 }
 assert.equal(evidence.length,4);await writeFile('film-city-proof.json',JSON.stringify({renderer:'Chromium SwiftShader software only; not movie or hardware FPS',view:'real locally built game experimental film',evidence},null,2));
}finally{await browser?.close();await new Promise(r=>server.close(r))}
