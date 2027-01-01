import {enableExtendedControls} from './check-game-hud-controls.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {buildings} from '../public/game/city-map.mjs';
export async function checkAutomaticEntrances(browser,origin,{screenshots=false}={}){
 for(const [id,mobile] of [['museum',false],['dao',true],['world-rights',false],['market',true]]){
  const b=buildings.find(b=>b.id===id),ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:960,height:750},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  try{
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});page.setDefaultTimeout(120000);page.setDefaultNavigationTimeout(120000);console.log('starting',id,mobile);
   await page.addInitScript(p=>{if(window!==window.top)return;localStorage.setItem('culture-city-checkpoint-v1',JSON.stringify({player:p,car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:0}))},{x:b.door.x,z:b.door.z});
   const wait=(sel,txt)=>page.locator(sel).filter({hasText:txt}).waitFor({timeout:120000});
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
   await wait('#renderStatus','Ville 3D locale');await enableExtendedControls(page);console.log('world',id);
   await page.locator('#qualityMode').evaluate(e=>{e.value='performance';e.dispatchEvent(new Event('change'))});
   await wait('#near',id==='market'?'avance pour entrer':'Porte ouverte');console.log('open',id);
   // Automatic leaves are open without discovery or unlocking by merely standing nearby.
   assert.equal(new URL(page.url()).search,'');await page.locator('#menuToggle').click();
   assert.equal(await page.locator('#directory .notebook-place').count(),0);
   await page.locator('#menuClose').click();
   if(screenshots)await page.screenshot({path:'/tmp/xa-auto-'+id+'-open.png'});
   if(mobile){
    const touch=await ctx.newCDPSession(page),stick=page.locator('#moveJoystick');
    const r=await stick.boundingBox(),c={x:r.x+r.width/2,y:r.y+r.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[c]});
    try{
     await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x,y:c.y-r.height*.55}]});
     await wait('#mode','Intérieur');
    }finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   }else{
    await page.locator('#world').click({position:{x:12,y:12}});
    await page.keyboard.down('ArrowUp');try{await wait('#mode','Intérieur')}catch(e){console.error('entry diagnostic',id,await page.locator('#near').textContent(),await page.locator('#map').evaluate(m=>({...m.dataset})));throw e}finally{await page.keyboard.up('ArrowUp')}
   }
   assert.equal(new URL(page.url()).searchParams.get('place'),id);
   if(screenshots)await page.screenshot({path:'/tmp/xa-auto-'+id+'-hall.png'});
   // Walk back over the matched hall threshold, no leave-button teleport.
   await page.keyboard.down('ArrowDown');try{await wait('#mode','À pied')}finally{await page.keyboard.up('ArrowDown')}
   assert.equal(new URL(page.url()).search,'');
   await wait('#near',id==='market'?'avance pour entrer':'Porte ouverte');
   // Accessible E performs an assisted walk through the same actual threshold.
   await page.locator('#enter').click();await wait('#mode','Intérieur');
   assert.equal(new URL(page.url()).searchParams.get('place'),id);
   assert.equal(await page.locator('#world').evaluate(c=>c.getContext('webgl')?.getError()),0);
   assert.deepEqual(errors,[]);
   console.log('PASS automatic entry, real walk/exit, accessible assisted threshold',id,mobile?'touch':'keyboard');
  }finally{await ctx.close()}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),root=resolve(process.argv[2]||'dist');
 const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary','.ttf':'font/ttf','.woff2':'font/woff2'};
 const server=createServer(async(req,res)=>{try{let f=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403).end();return}if((await stat(f)).isDirectory())f=resolve(f,'index.html');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f))}catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});await checkAutomaticEntrances(browser,origin,{screenshots:true})}finally{await browser?.close();await new Promise(r=>server.close(r))}
}
