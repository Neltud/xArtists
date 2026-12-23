import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
export async function checkGameInterface(browser,origin){
 for(const [width,height] of [[1200,900],[390,844],[320,720]]){
  const mobile=width<500,ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await page.locator('#renderStatus').filter({hasText:'Ville 3D locale'}).waitFor({timeout:30000});
   await page.evaluate(()=>document.fonts.ready);
   const result=await page.evaluate(()=>{
    const box=e=>e.getBoundingClientRect();
    const stage=box(document.querySelector('.stage')),head=box(document.querySelector('.hud')),dock=box(document.querySelector('.play-dock'));
    const interactive=[...document.querySelectorAll('.hud-actions button,.play-core button')].filter(e=>e.getClientRects().length).map(e=>[box(e).width,box(e).height]);
    return {loaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),height:stage.height/innerHeight,noOverflow:document.documentElement.scrollWidth<=innerWidth,headClear:head.bottom<=stage.top,dockClear:stage.bottom<=dock.top,interactive};
   });
   assert(result.loaded.includes('Manrope')&&result.loaded.includes('Space Grotesk'));assert(result.noOverflow&&result.headClear&&result.dockClear);
   assert(result.height>(mobile?.43:.60),'scene too short '+result.height);assert(result.interactive.every(([w,h])=>w>=43&&h>=43));
   await page.locator('.play-more>summary').click();await page.locator('#qualityStatus').waitFor({state:'visible'});
   await page.locator('.play-more>summary').click();
   await page.locator('#menuToggle').click();assert(await page.locator('#city-directory').isVisible());
   const a=await page.locator('.stage').boundingBox(),b=await page.locator('#city-directory').boundingBox();
   assert(a.x+a.width<=b.x+1||a.y+a.height<=b.y+1,'drawer covers scene');
   await page.locator('#menuClose').click();assert.deepEqual(errors,[]);
   console.log('PASS readable self-hosted fonts, game-first HUD, separate drawer',width,result.height.toFixed(2));
  }finally{await ctx.close()}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkGameInterface(browser,origin)}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
